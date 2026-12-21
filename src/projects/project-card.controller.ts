import { Body, Controller, Param, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import type { JwtPayload } from '../common/types/jwt-payload.type';
import { ProjectCardDto } from './project-card.dto';
import { ProjectCardService } from './project-card.service';

@Controller('projects/:projectId')
@UseGuards(JwtAuthGuard)
export class ProjectCardController {
  constructor(private readonly cards: ProjectCardService) {}

  @Post('from-card')
  create(
    @CurrentUser() user: JwtPayload,
    @Param('projectId') projectId: string,
    @Body() input: ProjectCardDto,
  ) {
    return this.cards.create(user.sub, projectId, input);
  }
}
