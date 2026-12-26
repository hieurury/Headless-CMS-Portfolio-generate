import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import type { JwtPayload } from '../common/types/jwt-payload.type';
import { CreatePortfolioDto } from '../portfolios/dto/create-portfolio.dto';
import {
  NewTemplatePageDto,
  SaveTemplateDto,
  TemplateNameDto,
} from './template.dto';
import { TemplatesService } from './templates.service';

@Controller('templates')
@UseGuards(JwtAuthGuard)
export class TemplatesController {
  constructor(private readonly service: TemplatesService) {}
  @Get()
  list(@CurrentUser() user: JwtPayload) {
    return this.service.list(user.sub);
  }
  @Post()
  save(@CurrentUser() user: JwtPayload, @Body() dto: SaveTemplateDto) {
    return this.service.save(user.sub, dto);
  }
  @Get(':id')
  read(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.service.read(user.sub, id);
  }
  @Patch(':id')
  rename(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: TemplateNameDto,
  ) {
    return this.service.rename(user.sub, id, dto.name);
  }
  @Delete(':id')
  remove(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.service.remove(user.sub, id);
  }
  @Post(':id/projects')
  project(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: CreatePortfolioDto,
  ) {
    return this.service.project(user.sub, id, dto);
  }
  @Post(':id/pages')
  page(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: NewTemplatePageDto,
  ) {
    return this.service.page(user.sub, id, dto);
  }
}
