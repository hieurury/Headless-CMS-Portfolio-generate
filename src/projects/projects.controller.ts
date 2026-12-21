import {
  Body,
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Delete,
  Param,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayload } from '../common/types/jwt-payload.type';
import { CreatePortfolioDto } from '../portfolios/dto/create-portfolio.dto';
import { UpdatePortfolioDto } from '../portfolios/dto/update-portfolio.dto';
import { SourcePolicyDto } from './source-policy.dto';
import { ProjectsService } from './projects.service';

@Controller('projects')
@UseGuards(JwtAuthGuard)
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get() list(@CurrentUser() user: JwtPayload) {
    return this.projects.list(user.sub);
  }
  @Get(':id') get(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.projects.get(user.sub, id);
  }

  @Post() create(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreatePortfolioDto,
  ) {
    return this.projects.create(user.sub, dto);
  }

  @Patch(':id') update(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: UpdatePortfolioDto,
  ) {
    return this.projects.update(user.sub, id, dto);
  }

  @Delete(':id') remove(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
  ) {
    return this.projects.remove(user.sub, id);
  }

  @Put(':id/sources') replace(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() input: SourcePolicyDto,
  ) {
    return this.projects.replace(user.sub, id, input);
  }
}
