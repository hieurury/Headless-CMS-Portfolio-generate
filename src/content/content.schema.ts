import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';
import { EntryStatus, type FieldDefinition } from './content.types';

@Schema({ collection: 'collection_definitions', timestamps: true })
export class CollectionRecord {
  declare _id: Types.ObjectId;
  declare createdAt: Date;
  declare updatedAt: Date;

  @Prop({ type: MongoSchema.Types.ObjectId, required: true, index: true })
  createdBy: Types.ObjectId;

  @Prop({ required: true })
  name: string;

  @Prop()
  description?: string;

  @Prop({ type: [MongoSchema.Types.Mixed], required: true })
  fields: FieldDefinition[];
}
export const CollectionSchema = SchemaFactory.createForClass(CollectionRecord);

@Schema({ collection: 'entries', timestamps: true, minimize: false })
export class EntryRecord {
  declare _id: Types.ObjectId;
  declare createdAt: Date;
  declare updatedAt: Date;

  @Prop({ type: MongoSchema.Types.ObjectId, required: true })
  createdBy: Types.ObjectId;

  @Prop({
    type: MongoSchema.Types.ObjectId,
    required: true,
    ref: CollectionRecord.name,
  })
  collectionId: Types.ObjectId;

  @Prop({ type: MongoSchema.Types.Mixed, required: true })
  data: Record<string, unknown>;

  @Prop({
    type: String,
    enum: EntryStatus,
    required: true,
    default: EntryStatus.DRAFT,
  })
  status: EntryStatus;

  @Prop()
  publishedAt?: Date;
}
export const EntrySchema = SchemaFactory.createForClass(EntryRecord);
EntrySchema.index({ createdBy: 1, collectionId: 1, createdAt: -1 });
