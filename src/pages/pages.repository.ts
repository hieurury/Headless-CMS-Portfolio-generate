import type { ClientSession } from 'mongoose';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Page, PageDocument } from './schemas/page.schema';
import type { CreatePageDto } from './dto/create-page.dto';
import type { UpdatePageDto } from './dto/update-page.dto';
@Injectable()
export class PagesRepository {
  constructor(
    @InjectModel(Page.name) private readonly model: Model<PageDocument>,
  ) {}
  async slugExists(portfolioId: string, slug: string, excludeId?: string) {
    return (
      (await this.model
        .exists({
          portfolio: new Types.ObjectId(portfolioId),
          slug,
          ...(excludeId && { _id: { $ne: new Types.ObjectId(excludeId) } }),
        })
        .exec()) !== null
    );
  }
  create(
    portfolioId: string,
    data: CreatePageDto,
    session: ClientSession,
  ): Promise<PageDocument> {
    return new this.model({
      ...data,
      portfolio: new Types.ObjectId(portfolioId),
    }).save({ session });
  }
  list(portfolioId: string): Promise<PageDocument[]> {
    return this.model
      .find({ portfolio: new Types.ObjectId(portfolioId) })
      .sort({ order: 1, createdAt: 1 })
      .exec();
  }
  findInPortfolio(
    portfolioId: string,
    pageId: string,
  ): Promise<PageDocument | null> {
    return this.model
      .findOne({
        _id: new Types.ObjectId(pageId),
        portfolio: new Types.ObjectId(portfolioId),
      })
      .exec();
  }
  update(page: PageDocument, changes: UpdatePageDto): Promise<PageDocument> {
    Object.assign(page, changes);
    return page.save();
  }
  remove(portfolioId: string, pageId: string, session: ClientSession) {
    return this.model
      .findOneAndDelete({
        _id: new Types.ObjectId(pageId),
        portfolio: new Types.ObjectId(portfolioId),
      })
      .session(session)
      .exec();
  }
}
