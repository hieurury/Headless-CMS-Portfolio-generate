import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { IsMongoId } from 'class-validator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import type { JwtPayload } from '../common/types/jwt-payload.type';
import { CreatePageDto } from '../pages/dto/create-page.dto';
import { UpdatePageDto } from '../pages/dto/update-page.dto';
import { PagesService } from '../pages/pages.service';
import type { PageDocument } from '../pages/schemas/page.schema';

class ProjectParams {
  @IsMongoId() projectId: string;
}
class PageParams extends ProjectParams {
  @IsMongoId() pageId: string;
}

function projectPage(row: PageDocument) {
  const { title, slug, order, isPublished, layout, meta } = row;
  return {
    id: String(row._id),
    projectId: String(row.portfolio),
    title,
    slug,
    order,
    isPublished,
    layout,
    meta,
    draft: row.draft,
  };
}

@Controller('projects/:projectId/pages')
@UseGuards(JwtAuthGuard)
export class ProjectPagesController {
  constructor(private readonly pages: PagesService) {}

  @Get() async list(
    @CurrentUser() user: JwtPayload,
    @Param() params: ProjectParams,
  ) {
    return (await this.pages.findAll(params.projectId, user.sub)).map(
      projectPage,
    );
  }
  @Get(':pageId') async read(
    @CurrentUser() user: JwtPayload,
    @Param() params: PageParams,
  ) {
    return projectPage(
      await this.pages.findOne(params.projectId, params.pageId, user.sub),
    );
  }
  @Post() async create(
    @CurrentUser() user: JwtPayload,
    @Param() params: ProjectParams,
    @Body() dto: CreatePageDto,
  ) {
    return projectPage(
      await this.pages.create(params.projectId, user.sub, dto),
    );
  }
  @Patch(':pageId') async update(
    @CurrentUser() user: JwtPayload,
    @Param() params: PageParams,
    @Body() dto: UpdatePageDto,
  ) {
    return projectPage(
      await this.pages.update(params.projectId, params.pageId, user.sub, dto),
    );
  }
  @Post(':pageId/publish')
  @HttpCode(200)
  async publish(@CurrentUser() user: JwtPayload, @Param() params: PageParams) {
    return projectPage(
      await this.pages.publish(params.projectId, params.pageId, user.sub),
    );
  }

  @Delete(':pageId/draft')
  async discard(@CurrentUser() user: JwtPayload, @Param() params: PageParams) {
    return projectPage(
      await this.pages.discardDraft(params.projectId, params.pageId, user.sub),
    );
  }

  @Delete(':pageId') remove(
    @CurrentUser() user: JwtPayload,
    @Param() params: PageParams,
  ) {
    return this.pages.remove(params.projectId, params.pageId, user.sub);
  }
}
