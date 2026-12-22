import { inspectLayout } from '../dynamic/layout-contract';
import type { ClientSession, UpdateQuery } from 'mongoose';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Page, PageDocument, PageSnapshot } from './schemas/page.schema';
import type { CreatePageDto } from './dto/create-page.dto';
import { normalizeSlug } from '../public/public-url';
import { compilePageStyles } from './page-styles';

@Injectable()
export class PagesRepository {
  constructor(
    @InjectModel(Page.name) private readonly model: Model<PageDocument>,
  ) {}
  async slugExists(portfolioId: string, slug: string, excludeId?: string) {
    // Older records may have been saved with or without leading slashes.
    const key = normalizeSlug(slug);
    const literal = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const alias =
      key === 'home' ? /^\/*(?:home)?$/ : new RegExp('^/*' + literal + '$');
    return (
      (await this.model
        .exists({
          portfolio: new Types.ObjectId(portfolioId),
          slug: alias,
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
    const layout = data.layout ?? { sections: [] };
    const { detail } = inspectLayout(layout, data.slug);
    return new this.model({
      title: data.title,
      slug: data.slug,
      order: data.order,
      meta: data.meta,
      isPublished: data.isPublished,
      layout,
      detailRoute: detail,
      ...(data.isPublished && compilePageStyles(layout)),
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
  saveDraft(page: PageDocument, draft: PageSnapshot) {
    return this.write(page, { $set: { draft } }, false);
  }
  discardDraft(page: PageDocument) {
    return this.write(page, { $unset: { draft: 1 } }, false);
  }
  publish(page: PageDocument) {
    const snapshot = page.draft ?? page;
    const { detail } = inspectLayout(snapshot.layout, snapshot.slug);
    return this.write(
      page,
      {
        $set: {
          ...page.draft,
          ...compilePageStyles(snapshot.layout),
          isPublished: true,
          ...(detail && { detailRoute: detail }),
        },
        $unset: { draft: 1, ...(!detail && { detailRoute: 1 as const }) },
      },
      true,
    );
  }
  hide(page: PageDocument) {
    return this.write(page, { $set: { isPublished: false } }, true);
  }
  private write(
    page: PageDocument,
    update: UpdateQuery<PageDocument>,
    timestamps: boolean,
  ) {
    // Never replace a draft saved between reading the page and committing this command.
    return this.model
      .findOneAndUpdate(
        {
          _id: page._id,
          portfolio: page.portfolio,
          __v: page.__v ?? { $exists: false },
        },
        { ...update, $inc: { __v: 1 } },
        { returnDocument: 'after', runValidators: true, timestamps },
      )
      .exec();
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
