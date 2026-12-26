import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';
import type { ProjectTheme } from '@cms/layout-core/design';
import type { PageLayout } from '@cms/layout-core/layout';
import type { PageMeta } from '../pages/schemas/page.schema';

@Schema({ collection: 'templates', timestamps: true, minimize: false })
export class SavedTemplate {
  declare _id: Types.ObjectId;
  declare createdAt: Date;

  @Prop({ type: MongoSchema.Types.ObjectId, required: true })
  owner: Types.ObjectId;
  @Prop({ required: true })
  name: string;
  @Prop({ required: true })
  nameKey: string;
  @Prop({ type: String, enum: ['page', 'blocks'], required: true })
  kind: 'page' | 'blocks';
  @Prop({ type: Object, required: true })
  layout: PageLayout;
  @Prop({ type: Object, required: true })
  theme: ProjectTheme;
  @Prop({ type: Object })
  meta?: PageMeta;
  @Prop({ required: true })
  blockCount: number;
  @Prop({ required: true })
  disconnected: number;
}
export const TemplateSchema = SchemaFactory.createForClass(SavedTemplate);
TemplateSchema.index({ owner: 1, nameKey: 1 }, { unique: true });
