import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Submission, SubmissionSchema } from './submission.schema';
import { SubmissionsRepository } from './submissions.repository';

// Project deletion can erase responses without importing the public routes.
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Submission.name, schema: SubmissionSchema },
    ]),
  ],
  providers: [SubmissionsRepository],
  exports: [SubmissionsRepository],
})
export class SubmissionStoreModule {}
