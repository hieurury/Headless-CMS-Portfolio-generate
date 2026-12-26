import { ProjectDesignService } from '../portfolios/project-design.service';
import { validateDesignUsage } from '../portfolios/design-validation';
import type { CreatePortfolioDto } from '../portfolios/dto/create-portfolio.dto';
import type { ProjectTheme } from '@cms/layout-core/design';
import { inspectLayout } from '../dynamic/layout-contract';
import { InjectConnection } from '@nestjs/mongoose';
import type { ClientSession, Connection } from 'mongoose';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PagesRepository } from './pages.repository';
import type { PageDocument, PageLayout, PageMeta } from './schemas/page.schema';
import { PortfoliosService } from '../portfolios/portfolios.service';
import { CreatePageDto } from './dto/create-page.dto';
import { UpdatePageDto } from './dto/update-page.dto';
import { pageDraft, pageSlug, validateContent } from './page-draft';

@Injectable()
export class PagesService {
  constructor(
    @InjectConnection() private readonly db: Connection,
    private readonly designs: ProjectDesignService,
    private readonly pages: PagesRepository,
    private readonly portfolios: PortfoliosService,
  ) {}

  async create(
    portfolioId: string,
    ownerId: string,
    dto: CreatePageDto,
  ): Promise<PageDocument> {
    await this.portfolios.requireForPages(portfolioId, ownerId);
    validateContent(dto);
    if (dto.layout)
      await this.designs.validatePage(
        portfolioId,
        ownerId,
        dto.layout,
        !!dto.isPublished,
      );
    const slug = pageSlug(dto.slug);
    await this.requireAvailableSlug(portfolioId, slug);
    try {
      return await this.db.transaction((session) =>
        this.createLinked(portfolioId, ownerId, { ...dto, slug }, session),
      );
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 11000) {
        throw new ConflictException(`Page slug "${dto.slug}" already exists`);
      }
      throw error;
    }
  }

  private async createLinked(
    portfolioId: string,
    ownerId: string,
    dto: CreatePageDto,
    session: ClientSession,
  ) {
    const page = await this.pages.create(portfolioId, dto, session);
    await this.portfolios.linkPage(
      portfolioId,
      ownerId,
      page._id,
      'add',
      session,
    );
    return page;
  }

  async createProjectFromTemplate(
    owner: string,
    dto: CreatePortfolioDto,
    layout: PageLayout,
    theme: ProjectTheme,
    meta?: PageMeta,
  ): Promise<{ projectId: string; pageId: string }> {
    validateContent({ title: dto.title });
    if (inspectLayout(layout, '/').count)
      throw new BadRequestException('Template cannot contain data queries');
    // New projects have no shared components or data sources to resolve.
    validateDesignUsage(layout);
    const home: CreatePageDto = {
      title: dto.title,
      slug: '/',
      isPublished: false,
      layout,
      meta: meta && {
        pageLayout: meta.pageLayout,
        colors: meta.colors,
        fonts: meta.fonts,
      },
    };
    return this.db.transaction(async (session) => {
      const project = await this.portfolios.createFromTemplate(
        owner,
        dto,
        theme,
        session,
      );
      const projectId = String(project._id);
      const page = await this.createLinked(projectId, owner, home, session);
      return { projectId, pageId: String(page._id) };
    });
  }

  async findAll(portfolioId: string, ownerId: string): Promise<PageDocument[]> {
    await this.portfolios.requireForPages(portfolioId, ownerId);
    return this.pages.list(portfolioId);
  }

  async findOne(
    portfolioId: string,
    pageId: string,
    ownerId: string,
  ): Promise<PageDocument> {
    await this.portfolios.requireForPages(portfolioId, ownerId);
    return this.findInPortfolio(portfolioId, pageId);
  }

  private async findInPortfolio(
    portfolioId: string,
    pageId: string,
  ): Promise<PageDocument> {
    const page = await this.pages.findInPortfolio(portfolioId, pageId);
    if (!page) {
      throw new NotFoundException(`Page "${pageId}" not found`);
    }
    return page;
  }

  async update(
    portfolioId: string,
    pageId: string,
    ownerId: string,
    dto: UpdatePageDto,
  ): Promise<PageDocument> {
    const page = await this.findOne(portfolioId, pageId, ownerId);

    const hasContent = [
      dto.title,
      dto.slug,
      dto.order,
      dto.layout,
      dto.meta,
    ].some((value) => value !== undefined);
    if (dto.isPublished !== undefined) {
      if (hasContent) {
        throw new BadRequestException(
          'Save page content separately from publication',
        );
      }
      return dto.isPublished
        ? this.publishPage(page, ownerId)
        : this.commit(this.pages.hide(page));
    }
    if (!hasContent) throw new BadRequestException('No page changes supplied');
    validateContent(dto);
    if (dto.layout)
      await this.designs.validatePage(portfolioId, ownerId, dto.layout, false);
    const draft = pageDraft(page, dto);
    if (dto.slug !== undefined && draft.slug !== page.slug) {
      await this.requireAvailableSlug(portfolioId, draft.slug, pageId);
    }
    return this.commit(this.pages.saveDraft(page, draft));
  }

  async publish(portfolioId: string, pageId: string, ownerId: string) {
    return this.publishPage(
      await this.findOne(portfolioId, pageId, ownerId),
      ownerId,
    );
  }

  private async publishPage(page: PageDocument, ownerId: string) {
    await this.designs.validatePage(
      String(page.portfolio),
      ownerId,
      (page.draft ?? page).layout,
      true,
    );
    const slug = page.draft?.slug ?? page.slug;
    await this.requireAvailableSlug(
      String(page.portfolio),
      slug,
      String(page._id),
    );
    try {
      return await this.commit(this.pages.publish(page));
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 11000) {
        throw new ConflictException(`Page slug "${slug}" already exists`);
      }
      throw error;
    }
  }

  async discardDraft(portfolioId: string, pageId: string, ownerId: string) {
    const page = await this.findOne(portfolioId, pageId, ownerId);
    return page.draft ? this.commit(this.pages.discardDraft(page)) : page;
  }

  private async commit(write: Promise<PageDocument | null>) {
    const saved = await write;
    if (!saved) {
      throw new ConflictException(
        'Page changed during this operation. Reload the page and try again.',
      );
    }
    return saved;
  }
  private async requireAvailableSlug(
    portfolioId: string,
    slug: string,
    excludeId?: string,
  ) {
    if (await this.pages.slugExists(portfolioId, slug, excludeId)) {
      throw new ConflictException(
        `A page with slug "${slug}" already exists in this portfolio`,
      );
    }
  }
  async remove(
    portfolioId: string,
    pageId: string,
    ownerId: string,
  ): Promise<{ deleted: boolean }> {
    await this.portfolios.requireForPages(portfolioId, ownerId);
    await this.db.transaction(async (session) => {
      const page = await this.pages.remove(portfolioId, pageId, session);
      if (!page) throw new NotFoundException(`Page "${pageId}" not found`);
      await this.portfolios.linkPage(
        portfolioId,
        ownerId,
        page._id,
        'remove',
        session,
      );
    });
    return { deleted: true };
  }
}
