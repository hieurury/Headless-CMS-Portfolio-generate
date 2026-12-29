import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import type { JwtPayload } from '../common/types/jwt-payload.type';
import { SubmissionRateGuard } from './submission-rate.guard';
import {
  FormParams,
  InboxQuery,
  parseSubmission,
  ProjectParams,
  SubmissionParams,
} from './submissions.dto';
import { SubmissionsService } from './submissions.service';

@Controller(
  'public/projects/:projectId/pages/:pageId/forms/:formId/submissions',
)
export class PublicSubmissionsController {
  constructor(private readonly submissions: SubmissionsService) {}

  @Post()
  @UseGuards(SubmissionRateGuard)
  @Header('Cache-Control', 'no-store')
  submit(@Param() params: FormParams, @Body() body: unknown) {
    return this.submissions.submit(params, parseSubmission(body));
  }
}

@Controller('projects/:projectId/submissions')
@UseGuards(JwtAuthGuard)
export class SubmissionsController {
  constructor(private readonly submissions: SubmissionsService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  list(
    @CurrentUser() user: JwtPayload,
    @Param() params: ProjectParams,
    @Query() query: InboxQuery,
  ) {
    return this.submissions.list(user.sub, params.projectId, query);
  }

  @Delete(':id')
  @Header('Cache-Control', 'no-store')
  remove(@CurrentUser() user: JwtPayload, @Param() params: SubmissionParams) {
    return this.submissions.remove(user.sub, params);
  }
}
