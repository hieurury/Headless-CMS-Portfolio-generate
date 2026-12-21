import { Injectable } from '@nestjs/common';
import { AccountsService } from '../accounts/accounts.service';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, type PipelineStage } from 'mongoose';
import {
  Portfolio,
  PortfolioDocument,
} from '../portfolios/schemas/portfolio.schema';
import { POST_STATUS } from '../posts/post-status';
export interface PublicPortfolioCard {
  _id: string;
  title: string;
  slug: string;
  description: string;
  ownerUsername: string;
  ownerName: string; // fullName or username fallback
  ownerAvatar: string;
  ownerEmail: string;
  pageCount: number;
  postCount: number;
  categories?: string[];
  meta: { theme?: string; primaryColor?: string; fontFamily?: string };
  createdAt: string;
}

type DiscoveryRow = Omit<PublicPortfolioCard, '_id' | 'createdAt'> & {
  _id: Types.ObjectId;
  createdAt: Date;
};

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
@Injectable()
export class PortfolioDiscovery {
  constructor(
    @InjectModel(Portfolio.name)
    private readonly portfolioModel: Model<PortfolioDocument>,
    private readonly accounts: AccountsService,
  ) {}
  // ─── Explore / List All Published ───────────────────────────────────────────

  async listAllPublished(
    query?: string,
    page = 1,
    limit = 12,
    excludeUsername?: string,
    category?: string,
  ): Promise<PaginatedResult<PublicPortfolioCard>> {
    const skip = (page - 1) * limit;
    const trimmedQuery = query?.trim() ?? '';

    // Resolve excludeUsername to ObjectId if provided
    let excludeOwnerId: Types.ObjectId | undefined;
    if (excludeUsername) {
      const prof = await this.accounts.findPublicProfile(excludeUsername);
      if (prof) {
        excludeOwnerId = prof.accountId as Types.ObjectId;
      }
    }

    const initialMatch: Record<string, unknown> = { isPublished: true };
    if (category) {
      const cats = category
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      if (cats.length > 0) initialMatch.categories = { $in: cats };
    }
    if (excludeOwnerId) {
      initialMatch.owner = { $ne: excludeOwnerId };
    }

    const pipeline: PipelineStage[] = [
      { $match: initialMatch },

      // Join user_profiles for owner info
      {
        $lookup: {
          from: 'user_profiles',
          localField: 'owner',
          foreignField: 'accountId',
          as: 'ownerProfile',
        },
      },
      { $unwind: { path: '$ownerProfile', preserveNullAndEmptyArrays: true } },

      // Count published pages
      {
        $lookup: {
          from: 'pages',
          let: { pid: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$portfolio', '$$pid'] },
                    { $eq: ['$isPublished', true] },
                  ],
                },
              },
            },
            { $count: 'n' },
          ],
          as: 'pageCounts',
        },
      },

      // Count published posts
      {
        $lookup: {
          from: 'posts',
          let: { ownerId: '$owner' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$authorId', { $toString: '$$ownerId' }] },
                    { $eq: ['$status', POST_STATUS.PUBLISHED] },
                  ],
                },
              },
            },
            { $count: 'n' },
          ],
          as: 'postCounts',
        },
      },
    ];

    if (trimmedQuery.length > 0) {
      pipeline.push({
        $match: {
          $or: [
            { title: { $regex: trimmedQuery, $options: 'i' } },
            { description: { $regex: trimmedQuery, $options: 'i' } },
            {
              'ownerProfile.username': { $regex: trimmedQuery, $options: 'i' },
            },
            {
              'ownerProfile.fullName': { $regex: trimmedQuery, $options: 'i' },
            },
          ],
        },
      });
    }

    pipeline.push({
      $project: {
        _id: 1,
        title: 1,
        slug: 1,
        description: { $ifNull: ['$description', ''] },
        ownerUsername: { $ifNull: ['$ownerProfile.username', 'unknown'] },
        ownerName: {
          $ifNull: [
            '$ownerProfile.fullName',
            { $ifNull: ['$ownerProfile.username', 'Unknown'] },
          ],
        },
        ownerAvatar: { $ifNull: ['$ownerProfile.avatar', ''] },
        ownerEmail: { $ifNull: ['$ownerProfile.email', ''] },
        pageCount: { $ifNull: [{ $arrayElemAt: ['$pageCounts.n', 0] }, 0] },
        postCount: { $ifNull: [{ $arrayElemAt: ['$postCounts.n', 0] }, 0] },
        categories: 1,
        meta: 1,
        createdAt: 1,
      },
    });

    pipeline.push({ $sort: { createdAt: -1 } });

    const countPipeline: PipelineStage[] = [...pipeline, { $count: 'total' }];
    const countResult = await this.portfolioModel
      .aggregate<{ total: number }>(countPipeline)
      .exec();
    const total: number = countResult[0]?.total ?? 0;

    pipeline.push({ $skip: skip }, { $limit: limit });

    const results = await this.portfolioModel
      .aggregate<DiscoveryRow>(pipeline)
      .exec();

    return {
      data: results.map((r) => ({
        _id: String(r._id),
        title: r.title,
        slug: r.slug,
        description: r.description,
        ownerUsername: r.ownerUsername,
        ownerName: r.ownerName,
        ownerAvatar: r.ownerAvatar || '',
        ownerEmail: r.ownerEmail || '',
        pageCount: r.pageCount,
        postCount: r.postCount || 0,
        categories: r.categories || [],
        meta: r.meta ?? {},
        createdAt: r.createdAt.toISOString(),
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
