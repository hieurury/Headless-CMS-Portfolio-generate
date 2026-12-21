import type { ClientSession } from 'mongoose';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type { NewPost, PostChanges } from './post-write';
import { Post } from './schemas/post.schema';

@Injectable()
export class PostsRepository {
  constructor(@InjectModel(Post.name) private readonly model: Model<Post>) {}

  private scope(authorId: string, id: string, collectionId?: string) {
    return {
      _id: id,
      authorId,
      ...(collectionId !== undefined ? { postTypeId: collectionId } : {}),
    };
  }

  create(data: NewPost, session: ClientSession): Promise<Post> {
    return new this.model(data).save({ session });
  }

  async matchingIds(authorId: string, postTypeId: string, ids: string[]) {
    const rows = await this.model
      .find({ authorId, postTypeId, _id: { $in: ids } })
      .select('_id')
      .lean()
      .exec();
    return new Set(rows.map((row) => String(row._id)));
  }

  findAll(authorId: string, postTypeId?: string): Promise<Post[]> {
    const filter = { authorId, ...(postTypeId ? { postTypeId } : {}) };
    return this.model.find(filter).sort({ createdAt: -1 }).exec();
  }

  findById(
    authorId: string,
    id: string,
    collectionId?: string,
  ): Promise<Post | null> {
    return this.model.findOne(this.scope(authorId, id, collectionId)).exec();
  }

  update(
    authorId: string,
    id: string,
    changes: PostChanges,
    collectionId?: string,
    session?: ClientSession,
  ): Promise<Post | null> {
    // Entry PATCH changes individual keys. The legacy /posts DTO replaces the entire object.
    const { customFieldsData, ...rest } = changes;
    const patch =
      collectionId !== undefined && customFieldsData !== undefined
        ? {
            ...rest,
            ...Object.fromEntries(
              Object.entries(customFieldsData).map(([key, value]) => [
                'customFieldsData.' + key,
                value,
              ]),
            ),
          }
        : changes;
    return this.model
      .findOneAndUpdate(
        this.scope(authorId, id, collectionId),
        { $set: patch },
        { returnDocument: 'after', session },
      )
      .exec();
  }

  remove(
    authorId: string,
    id: string,
    collectionId?: string,
  ): Promise<Post | null> {
    return this.model
      .findOneAndDelete(this.scope(authorId, id, collectionId))
      .exec();
  }

  async removeByPostType(
    postTypeId: string,
    authorId: string,
    session: ClientSession,
  ): Promise<void> {
    await this.model
      .deleteMany({ postTypeId, authorId })
      .session(session)
      .exec();
  }

  async incrementViewCount(authorId: string, id: string): Promise<boolean> {
    const { matchedCount } = await this.model
      .updateOne({ _id: id, authorId }, { $inc: { viewCount: 1 } })
      .exec();
    return matchedCount === 1;
  }
}
