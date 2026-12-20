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

  remove(id: string, authorId: string): Promise<Posttype | null> {
    return this.model.findOneAndDelete({ _id: id, authorId }).exec();
  }
}
