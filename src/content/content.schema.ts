import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';
import {
  EntryStatus,
  type BlogCollection,
  type CollectionDefinition,
  type BlogContent,
} from './content.types';

const blogSettings = new MongoSchema<BlogCollection['blog']>(
  {
    slug: { type: String, required: true },
    publicFieldIds: { type: [String], required: true },
  },
  { _id: false },
);

const blogContent = new MongoSchema<BlogContent>(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true },
    excerpt: { type: String, maxlength: 500 },
    coverImage: String,
    tags: [String],
    seoMeta: MongoSchema.Types.Mixed,
    layout: { type: MongoSchema.Types.Mixed, required: true },
    readingTime: { type: Number, default: 0 },
    isFeatured: { type: Boolean, default: false },
    viewCount: { type: Number, default: 0 },
  },
  { _id: false, minimize: false },
);

// Slugs stay unique across owners, separately for Blog collections and entries.
const slugIndex = {
  unique: true,
  partialFilterExpression: { 'blog.slug': { $type: 'string' } },
};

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
  fields: CollectionDefinition['fields'];

  @Prop({ type: String, enum: ['blog', 'custom'], required: true })
  kind: CollectionDefinition['kind'];

  @Prop({ type: blogSettings })
  blog?: BlogCollection['blog'];
}
export const CollectionSchema = SchemaFactory.createForClass(CollectionRecord);
CollectionSchema.index({ 'blog.slug': 1 }, slugIndex);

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

  @Prop({ type: blogContent })
  blog?: BlogContent;
}
export const EntrySchema = SchemaFactory.createForClass(EntryRecord);
EntrySchema.index({ createdBy: 1, collectionId: 1, createdAt: -1 });
EntrySchema.index({ 'blog.slug': 1 }, slugIndex);
