import { Injectable, NotFoundException } from '@nestjs/common';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { prepareNewPost, preparePostUpdate } from './post-write';
import { PostsRepository } from './posts.repository';
import type { Post } from './schemas/post.schema';

@Injectable()
export class PostsService {
  constructor(private readonly posts: PostsRepository) {}

  create(dto: CreatePostDto, authorId: string): Promise<Post> {
    return this.posts.create(prepareNewPost(dto, authorId));
  }

  findAll(postTypeId?: string): Promise<Post[]> {
    return this.posts.findAll(postTypeId);
  }

  async findOne(id: string): Promise<Post> {
    return this.requirePost(id, await this.posts.findById(id));
  }

  async update(id: string, dto: UpdatePostDto): Promise<Post> {
    const post = await this.posts.update(id, preparePostUpdate(dto));
    return this.requirePost(id, post);
  }

  async remove(id: string): Promise<void> {
    this.requirePost(id, await this.posts.remove(id));
  }

  removeByPostType(postTypeId: string): Promise<void> {
    return this.posts.removeByPostType(postTypeId);
  }

  incrementViewCount(id: string): Promise<void> {
    return this.posts.incrementViewCount(id);
  }

  private requirePost(id: string, post: Post | null): Post {
    if (!post) throw new NotFoundException(`Post #${id} not found`);
    return post;
  }
}
