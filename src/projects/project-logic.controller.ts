import { Body, Controller, Param, Post, UseGuards } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsMongoId, IsObject, Matches } from 'class-validator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import type { JwtPayload } from '../common/types/jwt-payload.type';
import { ProjectLogicService } from './project-logic.service';

class LogicParams {
  @IsMongoId() projectId: string;
  @IsMongoId() pageId: string;
}

export class DraftActionDto {
  @Type(() => Object)
  @Matches(/\S/)
  flowId: string;

  @Type(() => Object)
  @Matches(/\S/)
  stepId: string;

  @Type(() => Object)
  @Matches(/\S/)
  expected: string;

  @IsObject()
  values: Record<string, unknown>;
}

@Controller('projects/:projectId/pages/:pageId/logic')
@UseGuards(JwtAuthGuard)
export class ProjectLogicController {
  constructor(private readonly logic: ProjectLogicService) {}

  @Post('draft')
  createDraft(
    @CurrentUser() user: JwtPayload,
    @Param() params: LogicParams,
    @Body() input: DraftActionDto,
  ) {
    return this.logic.createDraft(
      user.sub,
      params.projectId,
      params.pageId,
      input,
    );
  }
}
