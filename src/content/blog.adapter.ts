import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PostsService } from '../posts/posts.service';
import type { Post } from '../posts/schemas/post.schema';
import { PosttypeService } from '../posttype/posttype.service';
import type { Posttype } from '../posttype/schema/posttype.schema';
import type { EntryInput, UpdateCollectionDto } from './content.dto';
import {
  EntryStatus,
  type CollectionDefinition,
  type Entry,
} from './content.types';

export type BlogCollection = Extract<CollectionDefinition, { kind: 'blog' }>;

export interface BlogEntry extends Entry {
  blog: Pick<
    Post,
    | 'title'
    | 'slug'
    | 'excerpt'
    | 'coverImage'
    | 'tags'
    | 'seoMeta'
    | 'layout'
    | 'readingTime'
    | 'isFeatured'
    | 'viewCount'
  >;
}

function fromType(type: Posttype): BlogCollection {
  return {
    id: String(type._id),
    kind: 'blog',
    createdBy: String(type.authorId),
    name: type.name,
    description: type.description,
    createdAt: type.createdAt,
    updatedAt: type.updatedAt,
    fields: type.customFieldsSchema.map((field) => ({
      id: String(field._id),
      key: field.name,
      label: field.label,
      schema: { type: field.type, options: field.options },
    })),
    blog: { slug: type.slug, publicFieldIds: type.publicFieldIds ?? [] },
  };
}

function fromPost(post: Post): BlogEntry {
  const {
    title,
    slug,
    excerpt,
    coverImage,
    tags,
    seoMeta,
    layout,
    readingTime,
    isFeatured,
    viewCount,
  } = post;
  return {
    id: String(post._id),
    collectionId: String(post.postTypeId),
    createdBy: String(post.authorId),
    data: post.customFieldsData ?? {},
    status: post.status,
    publishedAt: post.publishedAt,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
    blog: {
      title,
      slug,
      excerpt,
      coverImage,
      tags,
      seoMeta,
      layout,
      readingTime,
      isFeatured,
      viewCount,
    },
  };
}

function postChanges(input: EntryInput) {
  return {
    ...input.blog,
    ...(input.data !== undefined && { customFieldsData: input.data }),
    ...(input.status !== undefined && { status: input.status }),
    ...(input.publishedAt !== undefined && { publishedAt: input.publishedAt }),
  };
}

// Keep slug generation, publishing rules and public grants in their original modules.
@Injectable()
export class BlogAdapter {
  constructor(
    private readonly types: PosttypeService,
    private readonly posts: PostsService,
  ) {}

  async list(owner: string) {
    return (await this.types.findAll(owner)).map(fromType);
  }

  async get(owner: string, id: string) {
    const type = await this.types.findOne(id, owner);
    if (!type) throw new NotFoundException('Collection not found');
    return fromType(type);
  }

  async update(owner: string, id: string, input: UpdateCollectionDto) {
    const type = await this.types.update(id, input, owner);
    if (!type) throw new NotFoundException('Collection not found');
    return fromType(type);
  }

  matchingIds(owner: string, collectionId: string, ids: string[]) {
    return this.posts.matchingIds(owner, collectionId, ids);
  }

  async entries(owner: string, collectionId: string) {
    return (await this.posts.findAll(owner, collectionId)).map(fromPost);
  }

  async entry(owner: string, collectionId: string, id: string) {
    return fromPost(await this.posts.findOne(owner, id, collectionId));
  }

  async createEntry(owner: string, collectionId: string, input: EntryInput) {
    const title = input.blog?.title;
    if (!title?.trim()) throw new BadRequestException('Blog title required');
    return fromPost(
      await this.posts.create(
        { ...postChanges(input), title, postTypeId: collectionId },
        owner,
      ),
    );
  }

  async updateEntry(
    owner: string,
    collectionId: string,
    id: string,
    input: EntryInput,
  ) {
    const changes = postChanges(input);
    if (changes.title !== undefined && !changes.title?.trim())
      throw new BadRequestException('Blog title required');
    if (
      changes.status === EntryStatus.PUBLISHED &&
      changes.publishedAt === undefined
    ) {
      const current = await this.posts.findOne(owner, id, collectionId);
      if (current.status === changes.status) delete changes.status;
    }
    return fromPost(await this.posts.update(owner, id, changes, collectionId));
  }

  removeEntry(owner: string, collectionId: string, id: string) {
    return this.posts.remove(owner, id, collectionId);
  }
}
