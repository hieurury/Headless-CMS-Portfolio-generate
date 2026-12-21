import type { ClientSession } from 'mongoose';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type { CreatePosttypeDto } from './dto/create-posttype.dto';
import type { UpdatePosttypeDto } from './dto/update-posttype.dto';
import { Posttype } from './schema/posttype.schema';

type NewPosttype = CreatePosttypeDto & { authorId: string; slug: string };

@Injectable()
export class PosttypeRepository {
  constructor(
    @InjectModel(Posttype.name) private readonly model: Model<Posttype>,
  ) {}

  create(data: NewPosttype): Promise<Posttype> {
    return this.model.create(data);
  }

  async ownedIds(authorId: string) {
    const types = await this.model
      .find({ authorId })
      .select('_id')
      .lean()
      .exec();
    return types.map((row) => String(row._id));
  }

  findAllByAuthor(authorId: string): Promise<Posttype[]> {
    return this.model.find({ authorId }).exec();
  }

  findOne(id: string, authorId: string): Promise<Posttype | null> {
    return this.model.findOne({ _id: id, authorId }).exec();
  }

  update(
    id: string,
    authorId: string,
    changes: UpdatePosttypeDto,
  ): Promise<Posttype | null> {
    return this.model
      .findOneAndUpdate({ _id: id, authorId }, changes, {
        returnDocument: 'after',
      })
      .exec();
  }

  setPublicFields(
    id: string,
    authorId: string,
    publicFieldIds: string[],
  ): Promise<Posttype | null> {
    return this.model
      .findOneAndUpdate(
        {
          _id: id,
          authorId,
          ...(publicFieldIds.length
            ? { 'customFieldsSchema._id': { $all: publicFieldIds } }
            : {}),
        },
        { $set: { publicFieldIds } },
        { returnDocument: 'after' },
      )
      .exec();
  }

  // Serialize a new reference with deletion of its parent, including the first post.
  async lockForPost(id: string, authorId: string, session: ClientSession) {
    const result = await this.model
      .updateOne(
        { _id: id, authorId },
        { $inc: { __v: 1 } },
        { session, timestamps: false },
      )
      .exec();
    return result.matchedCount === 1;
  }

  remove(
    id: string,
    authorId: string,
    session: ClientSession,
  ): Promise<Posttype | null> {
    return this.model
      .findOneAndDelete({ _id: id, authorId })
      .session(session)
      .exec();
  }
}
