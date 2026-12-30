import { EntryStatus } from './content.types';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import { Model, Types, type ClientSession, type Connection } from 'mongoose';
import { CollectionRecord, EntryRecord } from './content.schema';
import { queryPublished, type ListPlan } from './list-query';
import type {
  CollectionDefinition,
  Entry,
  BlogContent,
  CollectionInput,
  FieldDefinition,
} from './content.types';
import type {
  EntryInput,
  UpdateEntryInput,
  UpdateCollectionDto,
} from './content.dto';

type NewEntry = Omit<EntryInput, 'blog'> & { blog?: BlogContent };

function collection(record: CollectionRecord): CollectionDefinition {
  const {
    _id,
    createdBy,
    name,
    description,
    fields,
    kind,
    blog,
    createdAt,
    updatedAt,
  } = record;
  const identity = {
    id: String(_id),
    createdBy: String(createdBy),
    name,
    description,
    createdAt,
    updatedAt,
  };
  if (kind === 'blog' && blog) return { ...identity, kind, fields, blog };
  if (kind === 'custom' && !blog)
    return { ...identity, kind, fields: fields as FieldDefinition[] };
  throw new Error('Invalid collection kind or Blog settings');
}

function entry(record: EntryRecord | null): Entry {
  if (!record) throw new NotFoundException('Entry not found');
  const {
    _id,
    createdBy,
    collectionId,
    data,
    status,
    publishedAt,
    createdAt,
    updatedAt,
  } = record;
  return {
    id: String(_id),
    createdBy: String(createdBy),
    collectionId: String(collectionId),
    ...(record.blog && { blog: record.blog }),
    data,
    status,
    publishedAt,
    createdAt,
    updatedAt,
  };
}

@Injectable()
export class ContentRepository {
  constructor(
    @InjectConnection() private readonly db: Connection,
    @InjectModel(CollectionRecord.name)
    private readonly definitions: Model<CollectionRecord>,
    @InjectModel(EntryRecord.name) private readonly records: Model<EntryRecord>,
  ) {}

  async list(createdBy: string) {
    return (
      await this.definitions.find({ createdBy }).sort({ kind: 1 }).lean().exec()
    ).map(collection);
  }

  entrySummaries(createdBy: string) {
    // Mongoose does not cast aggregation filters. Match the indexed owner first.
    return this.records
      .aggregate<{
        _id: Types.ObjectId;
        entryCount: number;
        publishedCount: number;
        lastUpdatedAt: Date;
      }>([
        { $match: { createdBy: new Types.ObjectId(createdBy) } },
        {
          $group: {
            _id: '$collectionId',
            entryCount: { $sum: 1 },
            publishedCount: {
              $sum: {
                $cond: [{ $eq: ['$status', EntryStatus.PUBLISHED] }, 1, 0],
              },
            },
            lastUpdatedAt: { $max: '$updatedAt' },
          },
        },
      ])
      .exec();
  }

  async get(createdBy: string, id: string) {
    const record = await this.definitions
      .findOne({ _id: id, createdBy })
      .lean()
      .exec();
    return record && collection(record);
  }

  async create(
    createdBy: string,
    input: CollectionInput,
    session?: ClientSession,
  ) {
    return collection(
      await new this.definitions({ ...input, createdBy }).save({
        session,
      }),
    );
  }

  async update(createdBy: string, id: string, input: UpdateCollectionDto) {
    const record = await this.definitions
      .findOneAndUpdate(
        { _id: id, createdBy },
        { $set: input },
        { returnDocument: 'after' },
      )
      .exec();
    if (!record) throw new NotFoundException('Collection not found');
    return collection(record);
  }

  async setBlogPublicFields(
    createdBy: string,
    id: string,
    publicFieldIds: string[],
  ) {
    const record = await this.definitions
      .findOneAndUpdate(
        {
          _id: id,
          createdBy,
          kind: 'blog',
          ...(publicFieldIds.length > 0 && {
            'fields.id': { $all: publicFieldIds },
          }),
        },
        { $set: { 'blog.publicFieldIds': publicFieldIds } },
        { returnDocument: 'after', runValidators: true },
      )
      .lean()
      .exec();
    if (!record)
      throw new NotFoundException('Blog collection or field not found');
    return collection(record);
  }

  async removeBlog(createdBy: string, id: string) {
    await this.db.transaction(async (session) => {
      const removed = await this.definitions
        .deleteOne({ _id: id, createdBy, kind: 'blog' }, { session })
        .exec();
      if (!removed.deletedCount)
        throw new NotFoundException('Blog collection not found');
      await this.records
        .deleteMany({ createdBy, collectionId: id }, { session })
        .exec();
    });
  }

  private publishedScope(
    createdBy: string,
    collectionId: string,
    selected: string[] | undefined,
    filter?: { key: string; value: string | number | boolean },
  ) {
    return {
      createdBy,
      collectionId,
      status: EntryStatus.PUBLISHED,
      ...(filter && { ['data.' + filter.key]: filter.value }),
      ...(selected && { _id: { $in: selected } }),
    };
  }

  publishedPage(
    createdBy: string,
    collectionId: string,
    selected: string[] | undefined,
    filter: { key: string; value: string | number | boolean } | undefined,
    plan: ListPlan,
  ) {
    return queryPublished(
      this.records,
      this.publishedScope(createdBy, collectionId, selected, filter),
      'custom',
      plan,
    );
  }

  async published(
    createdBy: string,
    collectionId: string,
    selected: string[] | undefined,
    id?: string,
    filter?: { key: string; value: string | number | boolean },
  ) {
    return this.records
      .find({
        ...this.publishedScope(createdBy, collectionId, selected, filter),
        ...(id && { $and: [{ _id: id }] }),
      })
      .select('_id data')
      .sort({ createdAt: -1 })
      .lean<Pick<EntryRecord, '_id' | 'data'>[]>()
      .exec();
  }

  async matchingIds(createdBy: string, collectionId: string, ids: string[]) {
    const rows = await this.records
      .find({ createdBy, collectionId, _id: { $in: ids } })
      .select('_id')
      .lean()
      .exec();
    return new Set(rows.map((row) => String(row._id)));
  }

  private async accountBlogScope(createdBy: string) {
    const ids = await this.definitions
      .distinct('_id', { createdBy, kind: 'blog' })
      .exec();
    return { createdBy, collectionId: { $in: ids } };
  }

  async blogEntries(createdBy: string) {
    const scope = await this.accountBlogScope(createdBy);
    return (
      await this.records.find(scope).sort({ createdAt: -1 }).lean().exec()
    ).map(entry);
  }

  async blogEntry(createdBy: string, id: string) {
    const scope = await this.accountBlogScope(createdBy);
    return entry(
      await this.records
        .findOne({ ...scope, _id: id })
        .lean()
        .exec(),
    );
  }

  async entries(createdBy: string, collectionId: string) {
    return (
      await this.records
        .find({ createdBy, collectionId })
        .sort({ createdAt: -1 })
        .lean()
        .exec()
    ).map(entry);
  }

  async entry(createdBy: string, collectionId: string, id: string) {
    return entry(
      await this.records
        .findOne({ _id: id, createdBy, collectionId })
        .lean()
        .exec(),
    );
  }

  async createEntry(
    createdBy: string,
    collectionId: string,
    input: NewEntry,
    session?: ClientSession,
  ) {
    const insert = async (tx?: ClientSession) =>
      entry(
        await new this.records({
          createdBy,
          collectionId,
          status: input.status,
          publishedAt: input.publishedAt,
          data: input.data ?? {},
          blog: input.blog,
        }).save({ session: tx }),
      );
    if (!input.blog) return insert(session);
    // Serialize first and subsequent Blog inserts with deleting their parent.
    return this.db.transaction(async (tx) => {
      const locked = await this.definitions
        .updateOne(
          { _id: collectionId, createdBy, kind: 'blog' },
          { $inc: { __v: 1 } },
          { session: tx, timestamps: false },
        )
        .exec();
      if (!locked.matchedCount)
        throw new NotFoundException('Blog collection not found');
      return insert(tx);
    });
  }

  async updateEntry(
    createdBy: string,
    collectionId: string,
    id: string,
    input: UpdateEntryInput,
  ) {
    const scope = { _id: id, createdBy, collectionId };
    const save = async (
      data: Record<string, unknown>,
      session?: ClientSession,
    ) => {
      const changes = {
        ...Object.fromEntries(
          Object.entries(input.blog ?? {})
            .filter(([, value]) => value !== undefined)
            .map(([key, value]) => ['blog.' + key, value]),
        ),
        ...data,
        ...(input.status !== undefined && { status: input.status }),
        ...(input.publishedAt !== undefined && {
          publishedAt: input.publishedAt,
        }),
      };
      return entry(
        await this.records
          .findOneAndUpdate(
            scope,
            {
              $set: changes,
              $unset: Object.fromEntries(
                (input.unset ?? []).map((key) => ['data.' + key, 1]),
              ),
            },
            { returnDocument: 'after', runValidators: true, session },
          )
          .exec(),
      );
    };
    const pairs = Object.entries(input.data ?? {});
    if (pairs.some(([key]) => key.includes('.'))) {
      // Pre-M7 Blog fields can have literal dots. Never turn them into paths
      // that could overwrite a nested field with a different public grant.
      return this.db.transaction(async (session) => {
        const current = await this.records
          .findOne(scope)
          .select('data')
          .session(session)
          .lean()
          .exec();
        if (!current) throw new NotFoundException('Entry not found');
        return save({ data: { ...current.data, ...input.data } }, session);
      });
    }
    return save(
      Object.fromEntries(pairs.map(([key, value]) => ['data.' + key, value])),
    );
  }

  async removeEntry(createdBy: string, collectionId: string, id: string) {
    const result = await this.records
      .deleteOne({ _id: id, createdBy, collectionId })
      .exec();
    if (!result.deletedCount) throw new NotFoundException('Entry not found');
  }
}
