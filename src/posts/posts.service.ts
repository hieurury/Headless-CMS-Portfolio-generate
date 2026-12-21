import { InjectConnection } from '@nestjs/mongoose';
import type { Connection, ClientSession } from 'mongoose';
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
    @InjectConnection() private readonly db: Connection,
    private readonly posts: PostsRepository,
    private readonly types: PosttypeRepository,
  ) {}

  async create(dto: CreatePostDto, authorId: string): Promise<Post> {
    return this.withType(dto.postTypeId, authorId, (session) =>
      this.posts.create(prepareNewPost(dto, authorId), session),
    );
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
    const write = async (session?: ClientSession) =>
      this.requirePost(
        id,
        await this.posts.update(
          authorId,
          this.validId(id),
          preparePostUpdate(dto),
          collectionId,
          session,
        ),
      );
    return dto.postTypeId === undefined
      ? write()
      : this.withType(dto.postTypeId, authorId, write);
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

  removeByPostType(
    postTypeId: string,
    authorId: string,
    session: ClientSession,
  ): Promise<void> {
    return this.posts.removeByPostType(postTypeId, authorId, session);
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
  private withType(
    id: string,
    authorId: string,
    write: (session: ClientSession) => Promise<Post>,
  ) {
    return this.db.transaction(async (session) => {
      if (
        !isObjectIdOrHexString(id) ||
        !(await this.types.lockForPost(id, authorId, session))
      )
        throw new NotFoundException('Post type not found');
      return write(session);
    });
  }
  private requirePost(id: string, post: Post | null): Post {
    if (!post) throw new NotFoundException(`Post #${id} not found`);
    return post;
  }
}
