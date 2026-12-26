import { PosttypeRepository } from '../posttype/posttype.repository';
import { queryPublished, type ListPlan } from '../content/list-query';
import {
  publicSource,
  readableBlogFields,
  type SourcePolicy,
} from '../projects/project-source';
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
  constructor(
    @InjectModel(Post.name) private readonly model: Model<Post>,
    private readonly types: PosttypeRepository,
  ) {}

  // All public Blog reads use this predicate. Only pre-M3 documents have no policy.
  private async scope(authorId: string, policy: SourcePolicy | undefined) {
    const base = { authorId, status: POST_STATUS.PUBLISHED };
    if (
      policy &&
      !policy.sources.some((s) => s.kind === 'blog' && s.access === 'public')
    )
      return { ...base, _id: { $in: [] } };
    const owned = await this.types.ownedIds(authorId);
    if (policy === undefined) return { ...base, postTypeId: { $in: owned } };
    const filters = policy.sources
      .filter(
        (s) =>
          s.kind === 'blog' &&
          s.access === 'public' &&
          owned.includes(s.collectionId),
      )
      .map((s) => ({
        postTypeId: s.collectionId,
        ...(s.scope === 'selected' && { _id: { $in: s.entryIds } }),
        ...(s.scope === 'featured' && { isFeatured: true }),
      }));
    return filters.length
      ? { ...base, $or: filters }
      : { ...base, _id: { $in: [] } };
  }

  async count(authorId: string, policy: SourcePolicy | undefined) {
    return this.model.countDocuments(await this.scope(authorId, policy)).exec();
  }

  async listForProject(authorId: string, policy: SourcePolicy | undefined) {
    const posts = await this.model
      .find(await this.scope(authorId, policy))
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

  async metadataBySlug(
    authorId: string,
    slug: string,
    policy: SourcePolicy | undefined,
  ) {
    const post = await this.model
      .findOne({ slug, ...(await this.scope(authorId, policy)) })
      .select('title excerpt coverImage')
      .lean()
      .exec();
    if (!post)
      throw new NotFoundException(
        `Post "${slug}" not found or is not published`,
      );
    return post;
  }

  async openBySlug(
    authorId: string,
    slug: string,
    policy: SourcePolicy | undefined,
  ): Promise<{ post: PublicPost; postType: PublicType }> {
    const post = await this.model
      .findOne({ slug, ...(await this.scope(authorId, policy)) })
      .populate<{
        postTypeId: Posttype | null;
      }>({ path: 'postTypeId', match: { authorId } })
      .exec();

    if (!post || !post.postTypeId) {
      throw new NotFoundException(
        `Post "${slug}" not found or is not published`,
      );
    }

    const viewed = await this.model
      .findOneAndUpdate(
        { _id: post._id, authorId, status: POST_STATUS.PUBLISHED },
        { $inc: { viewCount: 1 } },
        { returnDocument: 'after', timestamps: false },
      )
      .select('viewCount')
      .lean()
      .exec();
    if (!viewed)
      throw new NotFoundException(
        `Post "${slug}" not found or is not published`,
      );
    post.viewCount = viewed.viewCount;
    const type = post.postTypeId;
    const fields = readableBlogFields(
      type.customFieldsSchema,
      (f) => String(f._id),
      (f) => f.name,
      type.publicFieldIds ?? [],
      policy === undefined
        ? undefined
        : (publicSource(policy, String(type._id))?.fieldIds ?? []),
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

  async sourcePage(
    authorId: string,
    policy: SourcePolicy,
    collectionId: string,
    plan: ListPlan,
  ) {
    return queryPublished(
      this.model,
      {
        $and: [
          await this.scope(authorId, policy),
          { postTypeId: collectionId },
        ],
      },
      'blog',
      plan,
    );
  }

  async sourceEntries(
    authorId: string,
    policy: SourcePolicy,
    collectionId: string,
    id?: string,
  ) {
    return this.model
      .find({
        $and: [
          await this.scope(authorId, policy),
          { postTypeId: collectionId, ...(id && { _id: id }) },
        ],
      })
      .select(
        '_id title slug excerpt coverImage customFieldsData' +
          (id ? ' layout' : ''),
      )
      .sort({ createdAt: -1 })
      .lean<
        Array<
          Pick<
            Post,
            | '_id'
            | 'title'
            | 'slug'
            | 'excerpt'
            | 'coverImage'
            | 'customFieldsData'
          > &
            Partial<Pick<Post, 'layout'>>
        >
      >()
      .exec();
  }

  async listForSitemap(authorId: string, policy: SourcePolicy | undefined) {
    const filter = await this.scope(authorId, policy);
    return this.model
      .find(filter)
      .select('slug updatedAt createdAt')
      .lean<Pick<Post, 'slug' | 'updatedAt' | 'createdAt'>[]>()
      .exec();
  }
}
