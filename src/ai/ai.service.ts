import { geminiApiKey, geminiModel } from '../config/gemini';
import { GeminiCallFailure } from './gemini-diagnostics';
import {
  Injectable,
  Logger,
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { GenerateLayoutDto } from './dto/generate-layout.dto';
import { ToolRegistry } from './tool-registry.service';

// Agents
import { administratorAgent } from './agents/administrator/administrator.agent';
import { layoutArchitectAgent } from './agents/laygent/layout.agent';
import { contentCopywriterAgent } from './agents/copywriter/copywriter.agent';

// Copywriter schema for validation
import {
  CopywriterOutputSchema,
  CopywriterOutput,
} from './agents/copywriter/copywriter.schema';

// History service
import { AiHistoryService } from './ai-history.service';

// Intent resolution + Blueprint system
import { intentResolver } from './intent/intent-resolver';
import { normalizeNode } from './normalize-node';
import { classifyRequest, detectLang } from './request-routing';
import {
  computeTopLevelDiff,
  buildFriendlySummary,
  type LayoutDiff,
} from './layout-diff';
import { buildLayoutPrompt, buildEnrichedPrompt } from './layout-prompts';
export type { LayoutDiff } from './layout-diff';
@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly registry: ToolRegistry,
    private readonly historyService: AiHistoryService,
  ) {
    if (!geminiApiKey()) {
      throw new Error(
        'GEMINI_API_KEY is not configured. Add it to your .env file.',
      );
    }
    geminiModel();
    this.logger.log('AI layout engine initialized');
  }

  // ── Public API ──────────────────────────────────────────────────────────────

  async generateLayout(dto: GenerateLayoutDto): Promise<{
    layout: { sections: unknown[] };
    sectionsGenerated: number;
    markdownTree: string;
    mode: string;
    layoutDiff: LayoutDiff | null;
    summary: string;
  }> {
    const mode = dto.mode ?? 'fast';
    const lang = detectLang(dto.prompt);
    this.logger.log(
      mode === 'think'
        ? '[THINK] Generating layout'
        : '[FAST] Generating layout',
    );

    try {
      const validSections = await this.routeRequest(dto, mode);
      if (validSections.length === 0) {
        throw new BadRequestException(
          lang === 'vi'
            ? 'AI chưa tạo được nội dung phù hợp. Bạn thử mô tả cụ thể hơn nhé.'
            : 'AI generated no valid blocks — please try a more specific prompt',
        );
      }

      this.logger.log(`Generated ${validSections.length} top-level blocks`);

      // Compute structural diff (only meaningful when editing existing layout)
      const oldSections = dto.currentLayout?.sections ?? [];
      const layoutDiff =
        oldSections.length > 0
          ? computeTopLevelDiff(oldSections, validSections)
          : null;

      // Record to session history
      this.historyService.record({
        portfolioId: dto.portfolioId,
        pageId: dto.pageId,
        prompt: dto.prompt,
        mode,
        sections: validSections,
        isModification: !!dto.currentLayout,
      });

      // Build markdown diff tree for the response so frontend can display it
      const markdownTree = this.historyService.renderDiffMarkdownTree(
        oldSections,
        validSections,
      );

      // Build friendly summary in user's language
      const summary = buildFriendlySummary(
        lang,
        validSections.length,
        layoutDiff,
        !!dto.currentLayout,
      );

      return {
        layout: { sections: validSections },
        sectionsGenerated: validSections.length,
        markdownTree,
        mode,
        layoutDiff,
        summary,
      };
    } catch (error: unknown) {
      if (error instanceof GeminiCallFailure) {
        throw new ServiceUnavailableException('AI generation failed');
      }
      if (
        error instanceof BadRequestException ||
        error instanceof ServiceUnavailableException
      ) {
        throw error;
      }
      const reason =
        error instanceof SyntaxError
          ? 'INVALID_JSON'
          : error instanceof Error && error.name === 'ZodError'
            ? 'SCHEMA_VALIDATION_FAILED'
            : 'LAYOUT_PROCESSING_FAILED';
      this.logger.error(JSON.stringify({ stage: 'processing', reason }));
      throw new ServiceUnavailableException('AI generation failed');
    }
  }

  /**
   * Route the request to the appropriate agent(s) based on mode.
   * - fast: intent classification → direct agent call, 0 Admin LLM hops
   * - think: AdministratorAgent LLM decides which sub-agent(s) to call
   */
  private async routeRequest(
    dto: GenerateLayoutDto,
    mode: string,
  ): Promise<unknown[]> {
    if (mode === 'think') {
      return this.runThinkMode(dto);
    }
    return this.runFastMode(dto);
  }

  /**
   * Resolve intent to choose the route. Prompt preparation calls the cached resolver again.
   */
  private async runFastMode(dto: GenerateLayoutDto): Promise<unknown[]> {
    const preIntent = await intentResolver.resolve(
      dto.prompt,
      dto.currentLayout,
    );
    const kind = classifyRequest(dto, preIntent);
    this.logger.log(`[FAST] Route: ${kind}`);

    if (kind === 'modify') {
      return this.callLayoutAgent(dto);
    }

    if (kind === 'copy+layout') {
      // Step 1: generate content with Copywriter
      const copyContent = await this.callCopywriter(dto);
      // Step 2: pass enriched content to LayoutArchitect
      const enrichedDto: GenerateLayoutDto = {
        ...dto,
        prompt: buildEnrichedPrompt(dto.prompt, copyContent),
      };
      return this.callLayoutAgent(enrichedDto);
    }

    // Default: layout only
    return this.callLayoutAgent(dto);
  }

  /** Think mode: AdministratorAgent LLM routes to sub-agents */
  private async runThinkMode(dto: GenerateLayoutDto): Promise<unknown[]> {
    this.logger.log('[THINK] Calling AdministratorAgent');
    const prompt = await this.prepareLayoutPrompt(dto);
    return this.extractSectionsFromAdminResult(
      await administratorAgent.run(prompt, []),
      dto,
    );
  }

  // ── Agent calls ─────────────────────────────────────────────────────────────

  /** Call LayoutArchitectAgent with the appropriate prompt */
  private async callLayoutAgent(dto: GenerateLayoutDto): Promise<unknown[]> {
    const prompt = await this.prepareLayoutPrompt(dto);
    const result = await layoutArchitectAgent.run(prompt, []);
    return await this.normalizeSections(result, dto);
  }

  /** Call ContentCopywriterAgent and validate output strictly */
  private async callCopywriter(
    dto: GenerateLayoutDto,
  ): Promise<CopywriterOutput> {
    const result = await contentCopywriterAgent.run(dto.prompt, []);
    return CopywriterOutputSchema.parse(result);
  }
  private async prepareLayoutPrompt(dto: GenerateLayoutDto): Promise<string> {
    const intent = await intentResolver.resolve(dto.prompt, dto.currentLayout);
    const sessionCtx = this.historyService.getSessionContext(
      dto.portfolioId,
      dto.pageId,
    );
    return buildLayoutPrompt(dto, intent, sessionCtx);
  }
  // ── Result normalization ────────────────────────────────────────────────────

  /** Normalize raw agent output (object or JSON string) into validated sections array */
  private async normalizeSections(
    result: unknown,
    dto: GenerateLayoutDto,
  ): Promise<unknown[]> {
    let parsedData: any;

    if (result && typeof result === 'object' && !Array.isArray(result)) {
      parsedData = result;
    } else if (typeof result === 'string') {
      const cleaned = (result as string)
        .replace(/^```json\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();
      parsedData = JSON.parse(cleaned);
    } else {
      throw new Error('Invalid layout response');
    }
    // Branch 1: {modifications:[...]} → execute via generate-layout tool
    if (parsedData?.modifications && Array.isArray(parsedData.modifications)) {
      return await this.applyModificationsTool(parsedData.modifications, dto);
    }

    // Branch 2: {sections:[...]} → normalize directly
    if (!parsedData?.sections || !Array.isArray(parsedData.sections)) {
      this.logger.warn('Agent response missing a "sections" array');
      throw new Error('AI returned an invalid layout');
    }

    return parsedData.sections.map((node: unknown) => normalizeNode(node));
  }
  /** Execute generate-layout tool modifications */
  private async applyModificationsTool(
    modifications: any[],
    dto: GenerateLayoutDto,
  ): Promise<unknown[]> {
    const tool = this.registry.get('generate-layout');
    if (!tool) {
      this.logger.warn('generate-layout tool not found in registry');
      throw new Error('AI returned an invalid layout');
    }
    this.logger.log(
      `Executing "generate-layout" tool with ${modifications.length} modification(s)`,
    );
    const toolArgs = {
      modifications,
      currentlayout: dto.currentLayout?.sections ?? [],
    };
    const resultStr = await tool.execute(toolArgs);
    const toolResult = JSON.parse(resultStr);
    if (Array.isArray(toolResult) && toolResult.length > 0) {
      return toolResult.map((node: unknown) => normalizeNode(node));
    }
    throw new Error('Invalid modification result');
  }

  /**
   * Extract sections from AdministratorAgent result (think mode).
   * Handles both {modifications:[...]} and {sections:[...]} formats.
   */
  private async extractSectionsFromAdminResult(
    result: any,
    dto: GenerateLayoutDto,
  ): Promise<unknown[]> {
    let text = '';
    if (typeof result === 'string') {
      text = result;
    } else if (result?.output && typeof result.output === 'string') {
      text = result.output;
    } else if (result?.messages && Array.isArray(result.messages)) {
      const lastMsg = result.messages[result.messages.length - 1];
      text =
        typeof lastMsg.content === 'string'
          ? lastMsg.content
          : JSON.stringify(lastMsg.content);
    } else if (result?.content) {
      text =
        typeof result.content === 'string'
          ? result.content
          : JSON.stringify(result.content);
    } else {
      text = JSON.stringify(result);
    }
    return this.normalizeSections(text, dto);
  }
}
