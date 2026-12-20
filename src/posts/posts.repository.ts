import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type { NewPost, PostChanges } from './post-write';
import { Post } from './schemas/post.schema';

@Injectable()
export class PostsRepository {
  constructor(@InjectModel(Post.name) private readonly model: Model<Post>) {}

  create(data: NewPost): Promise<Post> {
    return new this.model(data).save();
  }

  findAll(postTypeId?: string): Promise<Post[]> {
    const filter = postTypeId ? { postTypeId } : {};
    return this.model.find(filter).sort({ createdAt: -1 }).exec();
  }

  findById(id: string): Promise<Post | null> {
    return this.model.findById(id).exec();
  }

  update(id: string, changes: PostChanges): Promise<Post | null> {
    return this.model.findByIdAndUpdate(id, changes, { new: true }).exec();
  }

  remove(id: string): Promise<Post | null> {
    return this.model.findByIdAndDelete(id).exec();
  }

  async removeByPostType(postTypeId: string): Promise<void> {
    await this.model.deleteMany({ postTypeId }).exec();
  }

  async incrementViewCount(id: string): Promise<void> {
    await this.model.findByIdAndUpdate(id, { $inc: { viewCount: 1 } }).exec();
  }
}
