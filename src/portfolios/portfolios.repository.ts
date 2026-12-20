import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type { CreatePortfolioDto } from './dto/create-portfolio.dto';
import type { UpdatePortfolioDto } from './dto/update-portfolio.dto';
import { Portfolio, PortfolioDocument } from './schemas/portfolio.schema';

@Injectable()
export class PortfoliosRepository {
  constructor(
    @InjectModel(Portfolio.name)
    private readonly model: Model<PortfolioDocument>,
  ) {}

  create(ownerId: string, data: CreatePortfolioDto): Promise<PortfolioDocument> {
    const owner = new Types.ObjectId(ownerId);
    return new this.model({ ...data, owner }).save();
  }

  async slugExists(
    ownerId: string,
    slug: string,
    excludeId?: string,
  ): Promise<boolean> {
    const existing = await this.model
      .exists({
        owner: new Types.ObjectId(ownerId),
        slug,
        ...(excludeId && { _id: { $ne: new Types.ObjectId(excludeId) } }),
      })
      .exec();
    return existing !== null;
  }

  findAllByOwner(ownerId: string): Promise<PortfolioDocument[]> {
    return this.model
      .find({ owner: new Types.ObjectId(ownerId) })
      .populate('pages', 'title slug order isPublished')
      .sort({ createdAt: -1 })
      .exec();
  }

  // Management distinguishes a missing portfolio from one owned by another user.
  async findForManagement(
    id: string,
    ownerId: string,
  ): Promise<{ portfolio: PortfolioDocument; isOwner: boolean } | null> {
    const portfolio = await this.model
      .findById(new Types.ObjectId(id))
      .populate('pages')
      .exec();
    if (!portfolio) return null;

    return {
      portfolio,
      isOwner: portfolio.owner.equals(new Types.ObjectId(ownerId)),
    };
  }

  findByIdAndOwner(
    id: string,
    ownerId: string,
  ): Promise<PortfolioDocument | null> {
    return this.model
      .findOne({
        _id: new Types.ObjectId(id),
        owner: new Types.ObjectId(ownerId),
      })
      .exec();
  }

  update(
    portfolio: PortfolioDocument,
    changes: UpdatePortfolioDto,
  ): Promise<PortfolioDocument> {
    Object.assign(portfolio, changes);
    return portfolio.save();
  }

  async remove(id: string): Promise<void> {
    await this.model.findByIdAndDelete(new Types.ObjectId(id)).exec();
  }

  async addPage(portfolio: PortfolioDocument, pageId: Types.ObjectId) {
    portfolio.pages.push(pageId);
    await portfolio.save();
  }

  async removePage(portfolioId: string, pageId: Types.ObjectId) {
    await this.model
      .findByIdAndUpdate(portfolioId, { $pull: { pages: pageId } })
      .exec();
  }
}
