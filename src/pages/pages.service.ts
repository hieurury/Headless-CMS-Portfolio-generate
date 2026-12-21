import { InjectConnection } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';
import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PagesRepository } from './pages.repository';
import type { PageDocument } from './schemas/page.schema';
import { PortfoliosService } from '../portfolios/portfolios.service';
import { CreatePageDto } from './dto/create-page.dto';
import { UpdatePageDto } from './dto/update-page.dto';

@Injectable()
export class PagesService {
  constructor(
    @InjectConnection() private readonly db: Connection,
    private readonly pages: PagesRepository,
    private readonly portfolios: PortfoliosService,
  ) {}

  async create(
    portfolioId: string,
    ownerId: string,
    dto: CreatePageDto,
  ): Promise<PageDocument> {
    await this.portfolios.requireForPages(portfolioId, ownerId);
    await this.requireAvailableSlug(portfolioId, dto.slug);
    try {
      return await this.db.transaction(async (session) => {
        const page = await this.pages.create(
          portfolioId,
          {
            ...dto,
            layout: dto.layout ?? { sections: [] },
          },
          session,
        );
        await this.portfolios.linkPage(
          portfolioId,
          ownerId,
          page._id,
          'add',
          session,
        );
        return page;
      });
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 11000) {
        throw new ConflictException(`Page slug "${dto.slug}" already exists`);
      }
      throw error;
    }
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

    if (dto.slug && dto.slug !== page.slug) {
      await this.requireAvailableSlug(portfolioId, dto.slug, pageId);
    }
    return this.pages.update(page, dto);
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
