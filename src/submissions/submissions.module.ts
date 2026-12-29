import { Module } from '@nestjs/common';
import { PublishedPagesModule } from '../pages/published-pages.module';
import { PortfoliosModule } from '../portfolios/portfolios.module';
import { SubmissionRateGuard } from './submission-rate.guard';
import { SubmissionStoreModule } from './submission-store.module';
import {
  PublicSubmissionsController,
  SubmissionsController,
} from './submissions.controller';
import { SubmissionsService } from './submissions.service';

@Module({
  imports: [SubmissionStoreModule, PortfoliosModule, PublishedPagesModule],
  controllers: [PublicSubmissionsController, SubmissionsController],
  providers: [SubmissionsService, SubmissionRateGuard],
})
export class SubmissionsModule {}
