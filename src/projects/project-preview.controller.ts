import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { IsMongoId, IsObject, ValidateIf } from 'class-validator';
import { Types } from 'mongoose';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import type { JwtPayload } from '../common/types/jwt-payload.type';
import { DynamicLayouts } from '../dynamic/dynamic-layouts';
import { PublishedPages } from '../pages/published-pages';
import type { PageLayout } from '../pages/schemas/page.schema';
import { ProjectsService } from './projects.service';

class PreviewDto {
  @IsObject()
  layout: PageLayout;
  @ValidateIf((_, value) => value !== undefined)
  @IsMongoId()
  entryId?: string;
  @ValidateIf((_, value) => value !== undefined)
  @IsObject()
  lists?: Record<string, unknown>;
}

@Controller('projects/:projectId')
@UseGuards(JwtAuthGuard)
export class ProjectPreviewController {
  constructor(
    private readonly projects: ProjectsService,
    private readonly dynamic: DynamicLayouts,
    private readonly pages: PublishedPages,
  ) {}

  private async session(owner: string, projectId: string) {
    const { sources, revision } = await this.projects.get(owner, projectId);
    return {
      sources,
      renderer: this.dynamic.forProject(owner, { sources, revision }),
    };
  }
  @Get('dynamic-sources')
  async sources(
    @CurrentUser() user: JwtPayload,
    @Param('projectId') id: string,
  ) {
    const { sources, renderer } = await this.session(user.sub, id);
    const results = await Promise.all(
      sources
        .filter((s) => s.access === 'public')
        .map((s) => renderer.describe(s.collectionId)),
    );
    return results.filter((s) => s !== null);
  }

  @Post('preview-layout')
  @HttpCode(200)
  async preview(
    @CurrentUser() user: JwtPayload,
    @Param('projectId') id: string,
    @Body() input: PreviewDto,
  ) {
    const { renderer } = await this.session(user.sub, id);
    const pages = await this.pages.navigation(new Types.ObjectId(id), true);
    const { layout } = await renderer.render(input.layout, {
      pages,
      preview: true,
      entryId: input.entryId,
      lists: input.lists,
    });
    return { layout };
  }
}
