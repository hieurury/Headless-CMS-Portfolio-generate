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
    private readonly pages: PagesRepository,
    private readonly portfolios: PortfoliosService,
  ) {}

  async create(
    portfolioId: string,
    ownerId: string,
    dto: CreatePageDto,
  ): Promise<PageDocument> {
    const portfolio = await this.portfolios.requireForPages(
      portfolioId,
      ownerId,
    );
    await this.requireAvailableSlug(portfolioId, dto.slug);
    const page = await this.pages.create(portfolioId, {
      ...dto,
      layout: dto.layout ?? { sections: [] },
    });
    await portfolio.addPage(page._id);

    return page;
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
    const portfolio = await this.portfolios.requireForPages(
      portfolioId,
      ownerId,
    );
    const page = await this.findInPortfolio(portfolioId, pageId);
    await portfolio.removePage(page._id);
    await this.pages.remove(pageId);
    return { deleted: true };
  }
}
