import { Injectable, type OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { type ClientSession, Model, Types } from 'mongoose';
import { Submission } from './submission.schema';
import type { InboxQuery } from './submissions.dto';

const pageSize = 20;
const newest = { createdAt: -1, _id: -1 } as const;

type FormSummary = {
  id: string;
  name: string;
  pageId: string;
  pageTitle: string;
};

@Injectable()
export class SubmissionsRepository implements OnModuleInit {
  constructor(
    @InjectModel(Submission.name) private readonly model: Model<Submission>,
  ) {}

  async onModuleInit() {
    // Don't accept concurrent retries until the unique index is ready.
    await this.model.init();
  }

  async insert(input: Omit<Submission, 'createdAt'>) {
    try {
      return (await this.model.create(input))._id;
    } catch (error) {
      if (
        error instanceof Error &&
        'code' in error &&
        error.code === 11000 &&
        'keyPattern' in error &&
        error.keyPattern &&
        typeof error.keyPattern === 'object' &&
        'requestId' in error.keyPattern
      )
        return null;
      throw error;
    }
  }

  async list(id: string, { page, pageId, formId }: InboxQuery) {
    const projectId = new Types.ObjectId(id);
    const filter = {
      projectId,
      ...(pageId && { pageId: new Types.ObjectId(pageId) }),
      ...(formId && { formId }),
    };
    const [rows, total, forms] = await Promise.all([
      this.model
        .find(filter)
        .select('pageId pageTitle formId formName fields createdAt')
        .sort(newest)
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .lean()
        .exec(),
      this.model.countDocuments(filter).exec(),
      // The newest snapshot supplies the picker labels even for retired forms.
      this.model
        .aggregate<FormSummary>([
          { $match: { projectId } },
          { $sort: newest },
          {
            $group: {
              _id: { pageId: '$pageId', formId: '$formId' },
              name: { $first: '$formName' },
              pageTitle: { $first: '$pageTitle' },
            },
          },
          {
            $project: {
              _id: 0,
              id: '$_id.formId',
              name: 1,
              pageId: { $toString: '$_id.pageId' },
              pageTitle: 1,
            },
          },
          { $sort: { pageTitle: 1, name: 1, pageId: 1, id: 1 } },
        ])
        .exec(),
    ]);
    const items = rows.map(
      ({ _id, pageId, pageTitle, formId, formName, fields, createdAt }) => ({
        id: _id.toHexString(),
        pageId: pageId.toHexString(),
        pageTitle,
        formId,
        formName,
        fields,
        createdAt: createdAt.toISOString(),
      }),
    );
    return { items, total, page, pageSize, forms };
  }

  async remove(projectId: string, id: string) {
    const result = await this.model
      .deleteOne({
        _id: new Types.ObjectId(id),
        projectId: new Types.ObjectId(projectId),
      })
      .exec();
    return result.deletedCount === 1;
  }

  async eraseProject(projectId: string, session?: ClientSession) {
    await this.model
      .deleteMany({ projectId: new Types.ObjectId(projectId) }, { session })
      .exec();
  }
}
