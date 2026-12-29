import type { ProjectDataSource } from '../projects/project-source';
import type { ProjectTheme } from '@cms/layout-core/design';
import { validateDesign } from './design-validation';
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import type { Types, ClientSession, Connection } from 'mongoose';
import { SubmissionsRepository } from '../submissions/submissions.repository';
import type { PortfolioDocument } from './schemas/portfolio.schema';
import { CreatePortfolioDto } from './dto/create-portfolio.dto';
import { UpdatePortfolioDto } from './dto/update-portfolio.dto';
import { PortfoliosRepository } from './portfolios.repository';

@Injectable()
export class PortfoliosService {
  constructor(
    @InjectConnection() private readonly db: Connection,
    private readonly portfolios: PortfoliosRepository,
    private readonly submissions: SubmissionsRepository,
  ) {}

  async create(
    ownerId: string,
    dto: CreatePortfolioDto,
  ): Promise<PortfolioDocument> {
    await this.requireAvailableSlug(ownerId, dto.slug);
    return this.portfolios.create(ownerId, dto);
  }

  async createFromTemplate(
    ownerId: string,
    dto: CreatePortfolioDto,
    theme: ProjectTheme,
    session: ClientSession,
  ) {
    const draft = { components: [], theme };
    validateDesign(draft);
    const { title, slug, description, categories } = dto;
    // Rely on the unique (owner, slug) index inside the transaction, including
    // when two requests try to instantiate the same template concurrently.
    try {
      return await this.portfolios.create(
        ownerId,
        {
          title,
          slug,
          description,
          categories,
          isPublished: false,
          ...(dto.meta?.icon && { meta: { icon: dto.meta.icon } }),
        },
        session,
        Object.keys(theme).length ? { revision: 1, draft } : undefined,
      );
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 11000)
        throw new ConflictException(
          `A portfolio with slug "${slug}" already exists`,
        );
      throw error;
    }
  }

  projectRecords(owner: string, id?: string): Promise<PortfolioDocument[]> {
    return this.portfolios.projectRecords(owner, id);
  }

  saveSources(
    owner: string,
    id: string,
    revision: number,
    sources: ProjectDataSource[],
    session?: ClientSession,
  ): Promise<PortfolioDocument | null> {
    return this.portfolios.saveSources(owner, id, revision, sources, session);
  }

  findAllByOwner(ownerId: string): Promise<PortfolioDocument[]> {
    return this.portfolios.findAllByOwner(ownerId);
  }

  async findOne(id: string, ownerId: string): Promise<PortfolioDocument> {
    const result = await this.portfolios.findForManagement(id, ownerId);
    if (!result) {
      throw new NotFoundException(`Portfolio with ID "${id}" not found`);
    }
    if (!result.isOwner) {
      throw new ForbiddenException('You do not have access to this portfolio');
    }
    return result.portfolio;
  }

  async update(
    id: string,
    ownerId: string,
    dto: UpdatePortfolioDto,
  ): Promise<PortfolioDocument> {
    return this.updateRecord(await this.findOne(id, ownerId), dto);
  }

  async updateRecord(portfolio: PortfolioDocument, dto: UpdatePortfolioDto) {
    if (dto.slug && dto.slug !== portfolio.slug) {
      await this.requireAvailableSlug(
        String(portfolio.owner),
        dto.slug,
        String(portfolio._id),
      );
    }
    return this.portfolios.update(portfolio, dto);
  }

  async remove(id: string, ownerId: string): Promise<{ deleted: boolean }> {
    await this.findOne(id, ownerId);
    await this.removeOwned(id, ownerId);
    return { deleted: true };
  }

  async removeOwned(id: string, ownerId: string) {
    const removed = await this.db.transaction(async (session) => {
      if (!(await this.portfolios.remove(id, ownerId, session))) return false;
      await this.submissions.eraseProject(id, session);
      return true;
    });
    // A concurrent insert can finish between the transaction's snapshot
    // and commit. Later inserts recheck publication and remove themselves.
    if (removed) await this.submissions.eraseProject(id);
    return removed;
  }

  // Page routes hide ownership failures.
  async requireForPages(portfolioId: string, ownerId: string) {
    const portfolio = await this.portfolios.findByIdAndOwner(
      portfolioId,
      ownerId,
    );
    if (!portfolio) {
      throw new NotFoundException(
        `Portfolio "${portfolioId}" not found or you do not have access`,
      );
    }
  }

  async linkPage(
    id: string,
    ownerId: string,
    pageId: Types.ObjectId,
    action: 'add' | 'remove',
    session: ClientSession,
  ) {
    if (
      !(await this.portfolios.changePageLink(
        id,
        ownerId,
        pageId,
        action,
        session,
      ))
    )
      throw new NotFoundException(
        `Portfolio "${id}" not found or you do not have access`,
      );
  }

  private async requireAvailableSlug(
    ownerId: string,
    slug: string,
    excludeId?: string,
  ) {
    if (await this.portfolios.slugExists(ownerId, slug, excludeId)) {
      throw new ConflictException(
        `A portfolio with slug "${slug}" already exists`,
      );
    }
  }
}
