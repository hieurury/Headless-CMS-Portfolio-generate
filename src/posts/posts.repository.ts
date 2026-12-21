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

  findAll(authorId: string, postTypeId?: string): Promise<Post[]> {
    const filter = { authorId, ...(postTypeId ? { postTypeId } : {}) };
    return this.model.find(filter).sort({ createdAt: -1 }).exec();
  }

  findById(authorId: string, id: string): Promise<Post | null> {
    return this.model.findOne({ _id: id, authorId }).exec();
  }

  update(
    authorId: string,
    id: string,
    changes: PostChanges,
  ): Promise<Post | null> {
    return this.model
      .findOneAndUpdate(
        { _id: id, authorId },
        { $set: changes },
        { returnDocument: 'after' },
      )
      .exec();
  }

  remove(authorId: string, id: string): Promise<Post | null> {
    return this.model.findOneAndDelete({ _id: id, authorId }).exec();
  }

  async removeByPostType(postTypeId: string, authorId: string): Promise<void> {
    await this.model.deleteMany({ postTypeId, authorId }).exec();
  }

  async incrementViewCount(authorId: string, id: string): Promise<boolean> {
    const { matchedCount } = await this.model
      .updateOne({ _id: id, authorId }, { $inc: { viewCount: 1 } })
      .exec();
    return matchedCount === 1;
  }
}
