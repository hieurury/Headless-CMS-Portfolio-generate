import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CollectionRecord, EntryRecord } from './content.schema';
import type { CollectionDefinition, Entry } from './content.types';
import type {
  CreateCollectionDto,
  EntryInput,
  UpdateCollectionDto,
} from './content.dto';

function collection(record: CollectionRecord): CollectionDefinition {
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

  async create(createdBy: string, input: CreateCollectionDto) {
    const fields = input.fields.map((field) => ({
      ...field,
      id: new Types.ObjectId().toHexString(),
    }));
    return collection(
      await this.definitions.create({ ...input, fields, createdBy }),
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
  ) {
    return entry(
      await this.records.create({
        createdBy,
        collectionId,
        status: input.status,
        publishedAt: input.publishedAt,
        data: input.data ?? {},
      }),
    );
  }

  async updateEntry(
    createdBy: string,
    collectionId: string,
    id: string,
    input: EntryInput,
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
          { $set: changes },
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
