import { InjectConnection } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';
import { Injectable, NotFoundException } from '@nestjs/common';
import { isObjectIdOrHexString } from 'mongoose';
import { PostsService } from '../posts/posts.service';
import { CreatePosttypeDto } from './dto/create-posttype.dto';
import { UpdatePosttypeDto } from './dto/update-posttype.dto';
import { PosttypeRepository } from './posttype.repository';

@Injectable()
export class PosttypeService {
  constructor(
    @InjectConnection() private readonly db: Connection,
    private readonly posttypes: PosttypeRepository,
    private readonly posts: PostsService,
  ) {}

  create(dto: CreatePosttypeDto, authorId: string) {
    const slug = dto.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    return this.posttypes.create({ ...dto, slug, authorId });
  }

  findAll(authorId: string) {
    return this.posttypes.findAllByAuthor(authorId);
  }

  findOne(id: string, authorId: string) {
    return this.posttypes.findOne(id, authorId);
  }

  update(id: string, dto: UpdatePosttypeDto, authorId: string) {
    return this.posttypes.update(id, authorId, dto);
  }

  async setPublicFields(id: string, authorId: string, ids: string[]) {
    const type =
      isObjectIdOrHexString(id) &&
      (await this.posttypes.setPublicFields(id, authorId, ids));
    if (!type) throw new NotFoundException('Post type or field not found');
    return type;
  }

  async remove(id: string, authorId: string) {
    return this.db.transaction(async (session) => {
      const deleted = await this.posttypes.remove(id, authorId, session);
      if (deleted) await this.posts.removeByPostType(id, authorId, session);
      return deleted;
    });
  }
}
