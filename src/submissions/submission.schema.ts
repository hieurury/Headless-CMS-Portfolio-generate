import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ _id: false })
export class SubmittedField {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  label: string;

  @Prop({ type: MongoSchema.Types.Mixed, required: true })
  value: string | number | boolean;
}

@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class Submission {
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Portfolio', required: true })
  projectId: Types.ObjectId;

  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Page', required: true })
  pageId: Types.ObjectId;

  @Prop({ required: true })
  pageTitle: string;

  @Prop({ required: true })
  formId: string;

  @Prop({ required: true })
  formName: string;

  @Prop({ required: true })
  version: string;

  @Prop({ required: true, select: false })
  requestId: string;

  @Prop({
    type: [SchemaFactory.createForClass(SubmittedField)],
    required: true,
  })
  fields: SubmittedField[];

  createdAt: Date;
}

export const SubmissionSchema = SchemaFactory.createForClass(Submission);
SubmissionSchema.index(
  { projectId: 1, pageId: 1, formId: 1, requestId: 1 },
  { unique: true },
);
SubmissionSchema.index({ projectId: 1, createdAt: -1, _id: -1 });
SubmissionSchema.index({
  projectId: 1,
  pageId: 1,
  formId: 1,
  createdAt: -1,
  _id: -1,
});
