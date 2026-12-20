import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import type { Types } from 'mongoose';
import type { PortfolioDocument } from './schemas/portfolio.schema';
import { CreatePortfolioDto } from './dto/create-portfolio.dto';
import { UpdatePortfolioDto } from './dto/update-portfolio.dto';
import { PortfoliosRepository } from './portfolios.repository';

@Injectable()
export class PortfoliosService {
  constructor(private readonly portfolios: PortfoliosRepository) {}

  async create(
    ownerId: string,
    dto: CreatePortfolioDto,
  ): Promise<PortfolioDocument> {
    await this.requireAvailableSlug(ownerId, dto.slug);
    return this.portfolios.create(ownerId, {
      ...dto,
      categories: dto.categories?.length ? dto.categories : ['technology'],
    });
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
    const portfolio = await this.findOne(id, ownerId);
    if (dto.slug && dto.slug !== portfolio.slug) {
      await this.requireAvailableSlug(ownerId, dto.slug, id);
    }
    return this.portfolios.update(portfolio, dto);
  }

  async remove(id: string, ownerId: string): Promise<{ deleted: boolean }> {
    await this.findOne(id, ownerId);
    await this.portfolios.remove(id);
    return { deleted: true };
  }

  // Page routes hide ownership failures and need the original, unpopulated array.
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

    return {
      addPage: (pageId: Types.ObjectId) =>
        this.portfolios.addPage(portfolio, pageId),
      removePage: (pageId: Types.ObjectId) =>
        this.portfolios.removePage(portfolioId, pageId),
    };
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
