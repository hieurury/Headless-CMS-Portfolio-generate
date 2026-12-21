import { Injectable } from '@nestjs/common';
import { Media, MediaDocument } from './schema/media.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
@Injectable()
export class MediaRepository {
  constructor(
    @InjectModel(Media.name) private readonly mediaModel: Model<MediaDocument>,
  ) {}
  create(userId: string, media: Omit<Media, 'userId'>) {
    return this.mediaModel.create({
      ...media,
      userId: new Types.ObjectId(userId),
    });
  }
  async getMediaByUser(
    userId: string,
    folder?: string,
  ): Promise<MediaDocument[]> {
    const filter: Record<string, unknown> = {
      userId: new Types.ObjectId(userId),
    };
    if (folder) filter.folder = folder;
    return this.mediaModel.find(filter).sort({ createdAt: -1 }).exec();
  }

  listFolders(userId: string) {
    return this.mediaModel
      .distinct('folder', { userId: new Types.ObjectId(userId) })
      .exec();
  }
  findById(mediaId: string) {
    return this.mediaModel.findById(mediaId).exec();
  }
  remove(mediaId: string) {
    return this.mediaModel.findByIdAndDelete(mediaId).exec();
  }
}
