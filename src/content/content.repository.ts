import { EntryStatus } from './content.types';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, type ClientSession } from 'mongoose';
import { CollectionRecord, EntryRecord } from './content.schema';
import { queryPublished, type ListPlan } from './list-query';
import type {
  CollectionDefinition,
  Entry,
  FieldDefinition,
} from './content.types';
import type {
  CreateCollectionDto,
  EntryInput,
  UpdateEntryInput,
  UpdateCollectionDto,
} from './content.dto';

function collection(
  record: CollectionRecord,
): Extract<CollectionDefinition, { kind: 'custom' }> {
  const { _id, createdBy, name, description, fields, createdAt, updatedAt } =
    record;
  return {
    id: String(_id),
    kind: 'custom',
    createdBy: String(createdBy),
    name,
    description,
    fields,
    createdAt,
    updatedAt,
  };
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
    @InjectModel(CollectionRecord.name)
    private readonly definitions: Model<CollectionRecord>,
    @InjectModel(EntryRecord.name) private readonly records: Model<EntryRecord>,
  ) {}

  async list(createdBy: string) {
    return (await this.definitions.find({ createdBy }).lean().exec()).map(
      collection,
    );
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
    input: CreateCollectionDto,
    fields: FieldDefinition[],
    session?: ClientSession,
  ) {
    return collection(
      await new this.definitions({ ...input, fields, createdBy }).save({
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
    input: EntryInput,
    session?: ClientSession,
  ) {
    return entry(
      await new this.records({
        createdBy,
        collectionId,
        status: input.status,
        publishedAt: input.publishedAt,
        data: input.data ?? {},
      }).save({ session }),
    );
  }

  async updateEntry(
    createdBy: string,
    collectionId: string,
    id: string,
    input: UpdateEntryInput,
  ) {
    const changes = {
      ...Object.fromEntries(
        Object.entries(input.data ?? {}).map(([key, value]) => [
          'data.' + key,
          value,
        ]),
      ),
      ...(input.status !== undefined && { status: input.status }),
      ...(input.publishedAt !== undefined && {
        publishedAt: input.publishedAt,
      }),
    };
    return entry(
      await this.records
        .findOneAndUpdate(
          { _id: id, createdBy, collectionId },
          {
            $set: changes,
            $unset: Object.fromEntries(
              (input.unset ?? []).map((key) => ['data.' + key, 1]),
            ),
          },
          { returnDocument: 'after', runValidators: true },
        )
        .exec(),
    );
  }

  async removeEntry(createdBy: string, collectionId: string, id: string) {
    const result = await this.records
      .deleteOne({ _id: id, createdBy, collectionId })
      .exec();
    if (!result.deletedCount) throw new NotFoundException('Entry not found');
  }
}
