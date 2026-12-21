import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

@Schema()
export class FieldDefinition {
  declare _id?: import('mongoose').Types.ObjectId;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  type: string;

  @Prop({ required: true })
  label: string;

  @Prop({ type: [String] })
  options?: string[];
}
const FieldDefinitionSchema = SchemaFactory.createForClass(FieldDefinition);

@Schema({
  collection: 'posttypes',
  timestamps: true,
})
export class Posttype extends Document {
  declare createdAt: Date;
  declare updatedAt: Date;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true, unique: true })
  slug: string;

  @Prop()
  description: string;

  @Prop({ type: [FieldDefinitionSchema], default: [] })
  customFieldsSchema: FieldDefinition[];

  // No explicit grant means the field is visible only to the owner.
  @Prop({ type: [String], default: undefined })
  publicFieldIds?: string[];

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  authorId: string;
}

export const PosttypeSchema = SchemaFactory.createForClass(Posttype);
