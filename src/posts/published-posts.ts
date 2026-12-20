import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type { Posttype } from '../posttype/schema/posttype.schema';
import { POST_STATUS } from './post-status';
import { Post } from './schemas/post.schema';

@Injectable()
export class PublishedPosts {
  constructor(@InjectModel(Post.name) private readonly model: Model<Post>) {}

  async listByAuthor(authorId: string) {
    const posts = await this.model
      .find({ authorId, status: POST_STATUS.PUBLISHED })
      .select('_id title slug excerpt coverImage viewCount createdAt')
      .sort({ createdAt: -1 })
      .lean()
      .exec();

    return posts.map((post) => ({
      _id: String(post._id),
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      coverImage: post.coverImage,
      views: post.viewCount || 0,
      createdAt: post.createdAt?.toISOString(),
    }));
  }

  async openBySlug(authorId: string, slug: string) {
    const post = await this.model
      .findOne({ slug, authorId, status: POST_STATUS.PUBLISHED })
      .populate<{ postTypeId: Posttype | null }>('postTypeId')
      .exec();

    if (!post) {
      throw new NotFoundException(
        `Post "${slug}" not found or is not published`,
      );
    }

    post.viewCount = (post.viewCount || 0) + 1;
    await post.save();
    return { post: post.toObject(), postType: post.postTypeId };
  }

  listForSitemap(portfolioId: Types.ObjectId) {
    // Giữ bộ lọc portfolio của sitemap cũ, khác với danh sách theo tác giả.
    const filter = { portfolio: portfolioId, status: POST_STATUS.PUBLISHED };
    return this.model
      .find(filter)
      .select('slug updatedAt createdAt')
      .lean<Pick<Post, 'slug' | 'updatedAt' | 'createdAt'>[]>()
      .exec();
  }
}
