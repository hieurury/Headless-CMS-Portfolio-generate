import { PosttypeRepository } from '../posttype/posttype.repository';
import { isObjectIdOrHexString } from 'mongoose';
import { Injectable, NotFoundException } from '@nestjs/common';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { prepareNewPost, preparePostUpdate } from './post-write';
import { PostsRepository } from './posts.repository';
import type { Post } from './schemas/post.schema';

@Injectable()
export class PostsService {
  constructor(
    private readonly posts: PostsRepository,
    private readonly types: PosttypeRepository,
  ) {}

  async create(dto: CreatePostDto, authorId: string): Promise<Post> {
    await this.requireOwnedType(dto.postTypeId, authorId);
    return this.posts.create(prepareNewPost(dto, authorId));
  }

  matchingIds(owner: string, collectionId: string, ids: string[]) {
    return this.posts.matchingIds(owner, collectionId, ids);
  }

  findAll(authorId: string, postTypeId?: string): Promise<Post[]> {
    if (postTypeId && !isObjectIdOrHexString(postTypeId))
      return Promise.resolve([]);
    return this.posts.findAll(authorId, postTypeId);
  }

  async findOne(
    authorId: string,
    id: string,
    collectionId?: string,
  ): Promise<Post> {
    return this.requirePost(
      id,
      await this.posts.findById(authorId, this.validId(id), collectionId),
    );
  }

  async update(
    authorId: string,
    id: string,
    dto: UpdatePostDto,
    collectionId?: string,
  ): Promise<Post> {
    if (dto.postTypeId !== undefined)
      await this.requireOwnedType(dto.postTypeId, authorId);
    const post = await this.posts.update(
      authorId,
      this.validId(id),
      preparePostUpdate(dto),
      collectionId,
    );
    return this.requirePost(id, post);
  }

  async remove(
    authorId: string,
    id: string,
    collectionId?: string,
  ): Promise<void> {
    this.requirePost(
      id,
      await this.posts.remove(authorId, this.validId(id), collectionId),
    );
  }

  removeByPostType(postTypeId: string, authorId: string): Promise<void> {
    return this.posts.removeByPostType(postTypeId, authorId);
  }

  async incrementViewCount(authorId: string, id: string): Promise<void> {
    if (!(await this.posts.incrementViewCount(authorId, this.validId(id))))
      throw new NotFoundException(`Post #${id} not found`);
  }
  private validId(id: string) {
    if (!isObjectIdOrHexString(id))
      throw new NotFoundException(`Post #${id} not found`);
    return id;
  }
  private async requireOwnedType(id: string, authorId: string) {
    if (!isObjectIdOrHexString(id) || !(await this.types.findOne(id, authorId)))
      throw new NotFoundException('Post type not found');
  }
  private requirePost(id: string, post: Post | null): Post {
    if (!post) throw new NotFoundException(`Post #${id} not found`);
    return post;
  }
}
