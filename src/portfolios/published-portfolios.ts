import { instanceType, type ProjectDesign } from '@cms/layout-core/design';
import type { PageLayout, LayoutSection } from '@cms/layout-core/layout';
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

  async isPublished(id: Types.ObjectId): Promise<boolean> {
    return !!(await this.model.exists({ _id: id, isPublished: true }).exec());
  }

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

  async readDesign(
    id: Types.ObjectId,
    owner: Types.ObjectId,
    layout: PageLayout,
  ) {
    const ids = new Set<string>();
    function collect(nodes: LayoutSection[]) {
      for (const node of nodes) {
        if (!node) continue;
        if (
          node.type === instanceType &&
          typeof node.props?.componentId === 'string'
        )
          ids.add(node.props.componentId);
        if (node.children) collect(node.children);
      }
    }
    collect(layout.sections);
    // Project only the live theme, slots and referenced masters. Never load the draft here.
    const [design] = await this.model
      .aggregate<ProjectDesign>([
        {
          $match: {
            _id: new Types.ObjectId(id),
            owner: new Types.ObjectId(owner),
            isPublished: true,
            'design.published': { $exists: true },
          },
        },
        {
          $project: {
            _id: 0,
            theme: '$design.published.theme',
            headerId: '$design.published.headerId',
            footerId: '$design.published.footerId',
            components: {
              $filter: {
                input: '$design.published.components',
                as: 'component',
                cond: {
                  $or: [
                    { $in: ['$component.id', { $literal: [...ids] }] },
                    { $eq: ['$component.id', '$design.published.headerId'] },
                    { $eq: ['$component.id', '$design.published.footerId'] },
                  ],
                },
              },
            },
          },
        },
      ])
      .exec();
    return design;
  }

  listForSitemap(): Promise<SitemapPortfolio[]> {
    return this.model
      .find({ isPublished: true })
      .select('_id owner slug updatedAt createdAt sourcePolicy')
      .lean<SitemapPortfolio[]>()
      .exec();
  }
}
