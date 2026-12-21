import type { GenerateLayoutDto } from './dto/generate-layout.dto';
import type { IntentResult } from './intent/intent-resolver';
import { blueprintLoader } from './intent/blueprint-loader';
import type { CopywriterOutput } from './agents/copywriter/copywriter.schema';
import { buildModificationContext } from './modification-context';

export function buildLayoutPrompt(
  dto: GenerateLayoutDto,
  intent: IntentResult,
  sessionCtx: string | null | undefined,
): string {
  const parts: string[] = [];
  if (sessionCtx) {
    parts.push(
      `[SESSION HISTORY]\n${sessionCtx}\n` +
        `Use this context to avoid repeating the same structure or block types already applied in this session.`,
    );
  }

  // ── 3. Design system ────────────────────────────────────────────────────────
  const designSection = buildDesignSystemSection(dto);
  if (designSection) parts.push(designSection);

  // ── 4. Section Blueprints (dynamic, based on intent) ─────────────────────
  const blueprints = blueprintLoader.load(intent.targetSectionIds);
  if (blueprints) parts.push(blueprints);

  // ── 5. User context (profession + tone) ────────────────────────────────────
  if (intent.userProfession !== 'unknown' || intent.toneStyle !== 'auto') {
    const ctxLines: string[] = ['[USER CONTEXT]'];
    if (intent.userProfession !== 'unknown') {
      ctxLines.push(`Domain/Profession: ${intent.userProfession}`);
      ctxLines.push(
        `→ Tailor ALL content, imagery (Unsplash photos), and section structure to match this profession.`,
      );
    }
    if (intent.toneStyle !== 'auto') {
      ctxLines.push(`Visual tone: ${intent.toneStyle}`);
      const toneHint: Record<string, string> = {
        professional:
          'Clean, structured, serious — muted colors, strong typography hierarchy.',
        creative:
          'Bold, expressive, unexpected — rich colors, asymmetric layouts, visual variety.',
        minimal:
          'White space, simplicity — few elements, generous spacing, restrained palette.',
        bold: 'High contrast, large type, strong visual statements — commanding presence.',
        warm: 'Inviting, human, friendly — earthy or soft tones, rounded elements, approachable.',
      };
      if (toneHint[intent.toneStyle])
        ctxLines.push(`→ ${toneHint[intent.toneStyle]}`);
    }
    ctxLines.push(
      `Output language for content: ${intent.language === 'vi' ? 'Vietnamese (Tiếng Việt)' : 'English'}`,
    );
    parts.push(ctxLines.join('\n'));
  }

  // ── 6. Modification context OR creation instruction ──────────────────────
  if (dto.currentLayout) {
    parts.push(buildModificationContext(dto, intent));
  }

  // ── 7. Final user request ─────────────────────────────────────────────────
  const isModification = !!dto.currentLayout;
  parts.push(
    `[USER REQUEST]\n${dto.prompt}\n\n` +
      (isModification
        ? 'Apply the modification described above. Target only the specific section(s) indicated. Copy all other sections exactly as they appear in CURRENT LAYOUT.'
        : 'Generate a complete, unique, and content-rich portfolio page layout. Be creative with structure — choose different variations for different sections. Avoid repeating the same block pattern across sections.') +
      ' Output ONLY valid JSON: { "sections": [ ... ] }',
  );

  if (dto.currentLayout && intent.changeType !== 'full-redesign') {
    parts.push(
      'Mental diff check before finalizing:\n' +
        `- Target section: "${intent.modificationTarget || 'as described by user'}" — ONLY this should change.\n` +
        '- Section count in output MUST equal CURRENT LAYOUT section count (unless adding/removing was requested).\n' +
        '- All nav links must remain identical.\n' +
        '- columns/rows children count must match their prop exactly.',
    );
  }

  return parts.join('\n\n');
}

/** Enriches the layout prompt with structured copywriter content */
export function buildEnrichedPrompt(
  originalPrompt: string,
  content: CopywriterOutput,
): string {
  const sections = content.sections
    .map((s) => {
      const lines = [`## ${s.section.toUpperCase()}`];
      for (const [k, v] of Object.entries(s)) {
        if (k === 'section') continue;
        if (Array.isArray(v)) {
          lines.push(`- ${k}: ${JSON.stringify(v)}`);
        } else {
          lines.push(`- ${k}: ${v}`);
        }
      }
      return lines.join('\n');
    })
    .join('\n\n');

  return (
    `${originalPrompt}\n\n` +
    `COPYWRITER CONTENT — Use these exact texts when placing heading, description, badge, and button blocks:\n\n` +
    `${sections}`
  );
}

/** Builds a DESIGN SYSTEM section to inject into the AI prompt from page meta */
function buildDesignSystemSection(dto: GenerateLayoutDto): string {
  const meta = dto.pageMeta;
  if (!meta) return '';

  const lines: string[] = [
    '═══════════════════════════════════════════════════',
    'DESIGN SYSTEM — APPLY THESE SETTINGS TO YOUR OUTPUT',
    '═══════════════════════════════════════════════════',
    '',
    'The portfolio owner has configured a custom design system. You MUST respect these settings:',
    '',
  ];

  if (meta.colors?.light) {
    const l = meta.colors.light;
    lines.push('COLOR PALETTE (Light Mode):');
    if (l.primary) lines.push(`  - Primary color: ${l.primary}`);
    if (l.secondary) lines.push(`  - Secondary color: ${l.secondary}`);
    if (l.accents?.length)
      lines.push(`  - Accent colors: ${l.accents.join(', ')}`);
    lines.push('');
  }
  if (meta.colors?.dark) {
    const d = meta.colors.dark;
    lines.push('COLOR PALETTE (Dark Mode):');
    if (d.primary) lines.push(`  - Primary color: ${d.primary}`);
    if (d.secondary) lines.push(`  - Secondary color: ${d.secondary}`);
    if (d.accents?.length)
      lines.push(`  - Accent colors: ${d.accents.join(', ')}`);
    lines.push('');
  }

  if (meta.fonts) {
    lines.push('TYPOGRAPHY:');
    if (meta.fonts.main) lines.push(`  - Main font family: ${meta.fonts.main}`);
    lines.push('');
  }

  if (meta.pageLayout) {
    lines.push('PAGE LAYOUT:');
    lines.push(`  - Layout type: ${meta.pageLayout.type}`);
    if (meta.pageLayout.type === 'custom' && meta.pageLayout.padding) {
      const p = meta.pageLayout.padding;
      lines.push(
        `  - Custom padding: top=${p.top}px, right=${p.right}px, bottom=${p.bottom}px, left=${p.left}px`,
      );
    } else if (meta.pageLayout.type === 'fluid') {
      lines.push(
        '  - Page content is constrained with horizontal side margins',
      );
    } else {
      lines.push('  - Page content spans the full frame width');
    }
    lines.push('');
  }

  lines.push(
    'RULES FOR DESIGN SYSTEM:',
    '1. Use the primary color for main CTAs, hero backgrounds, accent elements, and highlighted text.',
    '2. Use the secondary color for secondary actions, gradients, and supporting elements.',
    '3. Use accent colors for tags, badges, icons, and decorative elements.',
    '4. When setting textColor or backgroundColor on blocks, prefer hex values from the palette above.',
    '5. Do NOT override user-specified colors — these are the brand guidelines.',
    '',
  );

  return lines.join('\n') + '\n';
}
