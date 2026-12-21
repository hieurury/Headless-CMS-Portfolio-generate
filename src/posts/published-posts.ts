import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, type Document } from 'mongoose';
import type { Posttype } from '../posttype/schema/posttype.schema';
import { POST_STATUS } from './post-status';
import { Post } from './schemas/post.schema';

type PublicType = Pick<
  Posttype,
  '_id' | 'name' | 'slug' | 'description' | 'customFieldsSchema'
>;
type PublicPost = Omit<Post, keyof Document | 'postTypeId'> & {
  _id: Types.ObjectId;
  postTypeId: PublicType;
};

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

  async openBySlug(
    authorId: string,
    slug: string,
  ): Promise<{ post: PublicPost; postType: PublicType }> {
    const post = await this.model
      .findOne({ slug, authorId, status: POST_STATUS.PUBLISHED })
      .populate<{
        postTypeId: Posttype | null;
      }>({ path: 'postTypeId', match: { authorId } })
      .exec();

    if (!post || !post.postTypeId) {
      throw new NotFoundException(
        `Post "${slug}" not found or is not published`,
      );
    }

    post.viewCount = (post.viewCount || 0) + 1;
    await post.save();
    // Public responses carry the definition twice because the legacy API populates postTypeId.
    const type = post.postTypeId;
    const allowed = new Set(type.publicFieldIds);
    const fields = type.customFieldsSchema.filter(
      (field) =>
        allowed.has(String(field._id)) &&
        type.customFieldsSchema.filter((other) => other.name === field.name)
          .length === 1,
    );
    const publicKeys = new Set(fields.map((field) => field.name));
    const customFieldsData = Object.fromEntries(
      Object.entries(post.customFieldsData ?? {}).filter(([key]) =>
        publicKeys.has(key),
      ),
    );
    const postType = {
      _id: type._id,
      name: type.name,
      slug: type.slug,
      description: type.description,
      customFieldsSchema: fields,
    };
    return {
      post: {
        ...post.toObject<PublicPost>(),
        postTypeId: postType,
        customFieldsData,
      },
      postType,
    };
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
