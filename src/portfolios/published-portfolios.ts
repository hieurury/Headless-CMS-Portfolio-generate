import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Portfolio, PortfolioDocument } from './schemas/portfolio.schema';

type PublishedPortfolio = Pick<
  PortfolioDocument,
  '_id' | 'title' | 'slug' | 'description' | 'meta' | 'sourcePolicy'
>;

type ProfilePortfolio = PublishedPortfolio & Pick<Portfolio, 'categories'>;

type SitemapPortfolio = Pick<
  PortfolioDocument,
  '_id' | 'owner' | 'slug' | 'sourcePolicy'
> & {
  createdAt?: Date;
  updatedAt?: Date;
};

@Injectable()
export class PublishedPortfolios {
  constructor(
    @InjectModel(Portfolio.name)
    private readonly model: Model<PortfolioDocument>,
  ) {}

  listByOwner(owner: Types.ObjectId): Promise<ProfilePortfolio[]> {
    return this.model
      .find({ owner, isPublished: true })
      .select('_id title slug description meta categories')
      .lean<ProfilePortfolio[]>()
      .exec();
  }

  findByOwnerAndSlug(
    owner: Types.ObjectId,
    slug: string,
  ): Promise<PublishedPortfolio | null> {
    return this.model
      .findOne({ owner, slug, isPublished: true })
      .select('_id title slug description meta sourcePolicy')
      .lean<PublishedPortfolio | null>()
      .exec();
  }

  listForSitemap(): Promise<SitemapPortfolio[]> {
    return this.model
      .find({ isPublished: true })
      .select('_id owner slug updatedAt createdAt sourcePolicy')
      .lean<SitemapPortfolio[]>()
      .exec();
  }
}
