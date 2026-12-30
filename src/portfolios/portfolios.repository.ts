import type { ClientSession } from 'mongoose';
import type { DesignState } from '@cms/layout-core/design';
import type { ProjectDataSource } from '../projects/project-source';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type { CreatePortfolioDto } from './dto/create-portfolio.dto';
import type { UpdatePortfolioDto } from './dto/update-portfolio.dto';
import { Portfolio, PortfolioDocument } from './schemas/portfolio.schema';

@Injectable()
export class PortfoliosRepository {
  constructor(
    @InjectModel(Portfolio.name)
    private readonly model: Model<PortfolioDocument>,
  ) {}

  create(
    ownerId: string,
    data: CreatePortfolioDto,
    session?: ClientSession,
    design?: DesignState,
  ): Promise<PortfolioDocument> {
    const owner = new Types.ObjectId(ownerId);
    return new this.model({
      ...data,
      owner,
      design,
      sourcePolicy: { revision: 1, sources: [] },
    }).save({ session });
  }

  projectRecords(owner: string, id?: string): Promise<PortfolioDocument[]> {
    return this.model
      .find({ owner: new Types.ObjectId(owner), ...(id && { _id: id }) })
      .select('+sourcePolicy')
      .sort({ createdAt: -1 })
      .exec();
  }

  saveSources(
    owner: string,
    id: string,
    revision: number,
    sources: ProjectDataSource[],
    session?: ClientSession,
  ): Promise<PortfolioDocument | null> {
    const version =
      revision === 0
        ? { sourcePolicy: { $exists: false } }
        : { 'sourcePolicy.revision': revision };
    return this.model
      .findOneAndUpdate(
        { _id: id, owner: new Types.ObjectId(owner), ...version },
        { $set: { sourcePolicy: { revision: revision + 1, sources } } },
        { returnDocument: 'after', session },
      )
      .select('+sourcePolicy')
      .exec();
  }

  async slugExists(
    ownerId: string,
    slug: string,
    excludeId?: string,
  ): Promise<boolean> {
    const existing = await this.model
      .exists({
        owner: new Types.ObjectId(ownerId),
        slug,
        ...(excludeId && { _id: { $ne: new Types.ObjectId(excludeId) } }),
      })
      .exec();
    return existing !== null;
  }

  findAllByOwner(ownerId: string): Promise<PortfolioDocument[]> {
    return this.model
      .find({ owner: new Types.ObjectId(ownerId) })
      .populate('pages', 'title slug order isPublished updatedAt draft.slug')
      .sort({ createdAt: -1 })
      .exec();
  }

  // Management distinguishes a missing portfolio from one owned by another user.
  async findForManagement(
    id: string,
    ownerId: string,
  ): Promise<{ portfolio: PortfolioDocument; isOwner: boolean } | null> {
    const portfolio = await this.model
      .findById(new Types.ObjectId(id))
      .populate('pages')
      .exec();
    if (!portfolio) return null;

    return {
      portfolio,
      isOwner: portfolio.owner.equals(new Types.ObjectId(ownerId)),
    };
  }

  findByIdAndOwner(
    id: string,
    ownerId: string,
  ): Promise<PortfolioDocument | null> {
    return this.model
      .findOne({
        _id: new Types.ObjectId(id),
        owner: new Types.ObjectId(ownerId),
      })
      .exec();
  }

  update(
    portfolio: PortfolioDocument,
    changes: UpdatePortfolioDto,
  ): Promise<PortfolioDocument> {
    Object.assign(portfolio, changes);
    return portfolio.save();
  }

  async remove(id: string, ownerId: string, session: ClientSession) {
    const result = await this.model
      .deleteOne({
        _id: new Types.ObjectId(id),
        owner: new Types.ObjectId(ownerId),
      })
      .session(session)
      .exec();
    return result.deletedCount === 1;
  }

  async changePageLink(
    id: string,
    owner: string,
    pageId: Types.ObjectId,
    action: 'add' | 'remove',
    session: ClientSession,
  ) {
    const change =
      action === 'add'
        ? { $addToSet: { pages: pageId } }
        : { $pull: { pages: pageId } };
    const result = await this.model
      .updateOne(
        { _id: new Types.ObjectId(id), owner: new Types.ObjectId(owner) },
        change,
        { session },
      )
      .exec();
    return result.matchedCount === 1;
  }
}
