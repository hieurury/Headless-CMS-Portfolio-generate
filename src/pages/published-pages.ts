import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Page, PageDocument } from './schemas/page.schema';
type NavigationPage = Pick<PageDocument, '_id' | 'title' | 'slug' | 'order'>;
type SitemapPage = Pick<Page, 'slug' | 'detailRoute'> & {
  createdAt?: Date;
  updatedAt?: Date;
};
@Injectable()
export class PublishedPages {
  constructor(
    @InjectModel(Page.name) private readonly model: Model<PageDocument>,
  ) {}
  count(portfolio: Types.ObjectId) {
    return this.model.countDocuments({ portfolio, isPublished: true }).exec();
  }
  private ordered(portfolio: Types.ObjectId) {
    return this.model
      .find({ portfolio, isPublished: true })
      .sort({ order: 1, createdAt: 1 });
  }
  list(portfolio: Types.ObjectId) {
    return this.ordered(portfolio)
      .where({ detailRoute: { $exists: false } })
      .select('_id title slug order meta')
      .lean<(NavigationPage & Pick<Page, 'meta'>)[]>()
      .exec();
  }
  navigation(portfolio: Types.ObjectId, includeTemplates = false) {
    return this.ordered(portfolio)
      .where(includeTemplates ? {} : { detailRoute: { $exists: false } })
      .select('_id title slug order detailRoute')
      .lean<(NavigationPage & Pick<Page, 'detailRoute'>)[]>()
      .exec();
  }
  readLayout(portfolio: Types.ObjectId, pageId: Types.ObjectId) {
    return this.model
      .findOne({ _id: pageId, portfolio, isPublished: true })
      .select('_id title slug layout meta +compiledCss +styleVersion')
      .lean<Pick<
        PageDocument,
        | '_id'
        | 'title'
        | 'slug'
        | 'layout'
        | 'meta'
        | 'compiledCss'
        | 'styleVersion'
      > | null>()
      .exec();
  }
  liveLayouts(portfolio: Types.ObjectId) {
    return this.model
      .find({ portfolio, isPublished: true })
      .select('layout slug')
      .lean()
      .cursor();
  }

  listForSitemap(portfolio: Types.ObjectId) {
    return this.model
      .find({ portfolio, isPublished: true })
      .select('slug updatedAt createdAt detailRoute')
      .lean<SitemapPage[]>()
      .exec();
  }
}
