import { PublishedPages } from '../pages/published-pages';
import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, isObjectIdOrHexString } from 'mongoose';
import type { DesignState, ProjectDesign } from '@cms/layout-core/design';
import type { PageLayout } from '@cms/layout-core/layout';
import { Portfolio, type PortfolioDocument } from './schemas/portfolio.schema';
import { validateDesign, validateDesignUsage } from './design-validation';

@Injectable()
export class ProjectDesignService {
  constructor(
    private readonly pages: PublishedPages,
    @InjectModel(Portfolio.name)
    private readonly model: Model<PortfolioDocument>,
  ) {}
  async read(id: string, owner: string): Promise<DesignState> {
    if (!isObjectIdOrHexString(id))
      throw new NotFoundException('Project not found');
    const row = await this.model
      .findOne({ _id: id, owner: new Types.ObjectId(owner) })
      .select('_id design')
      .lean<{ design?: DesignState }>()
      .exec();
    if (!row) throw new NotFoundException('Project not found');
    return row.design ?? { revision: 0 };
  }
  async validatePage(
    id: string,
    owner: string,
    layout: PageLayout,
    live: boolean,
  ) {
    const state = await this.read(id, owner);
    validateDesignUsage(
      layout,
      live ? state.published : (state.draft ?? state.published),
    );
  }
  async write(
    id: string,
    owner: string,
    body: { revision: number; design?: ProjectDesign },
    publish: boolean,
  ) {
    if (!body || !Number.isSafeInteger(body.revision) || body.revision < 0)
      throw new BadRequestException('Invalid design revision');
    const state = await this.read(id, owner);
    const conflict = () =>
      new ConflictException('Project design changed. Reload before saving.');
    if (state.revision !== body.revision) throw conflict();
    const design = publish ? state.draft : body.design;
    if (!design) throw new BadRequestException('Design draft required');
    validateDesign(design, state.draft ?? state.published);
    if (publish) {
      for await (const page of this.pages.liveLayouts(new Types.ObjectId(id))) {
        try {
          validateDesignUsage(page.layout, design);
        } catch (err) {
          if (err instanceof BadRequestException)
            throw new BadRequestException(
              'Design cannot be applied to page ' +
                page.slug +
                ': ' +
                err.message,
            );
          throw err;
        }
      }
    }
    const revision = state.revision + 1;
    const next: DesignState = publish
      ? { revision, published: design }
      : { ...state, revision, draft: design };
    const result = await this.model
      .updateOne(
        {
          _id: id,
          owner: new Types.ObjectId(owner),
          'design.revision': state.revision || { $exists: false },
        },
        { $set: { design: next } },
      )
      .exec();
    if (result.matchedCount !== 1) throw conflict();
    return next;
  }
}
