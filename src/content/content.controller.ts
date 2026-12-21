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
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayload } from '../common/types/jwt-payload.type';
import {
  CreateCollectionDto,
  EntryInput,
  UpdateEntryInput,
  UpdateCollectionDto,
} from './content.dto';
import { ContentService } from './content.service';

@Controller('collections')
@UseGuards(JwtAuthGuard)
export class ContentController {
  constructor(private readonly content: ContentService) {}

  @Get()
  list(@CurrentUser() user: JwtPayload) {
    return this.content.list(user.sub);
  }

  @Post()
  create(@CurrentUser() user: JwtPayload, @Body() input: CreateCollectionDto) {
    return this.content.create(user.sub, input);
  }

  @Get(':id')
  get(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.content.get(user.sub, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() input: UpdateCollectionDto,
  ) {
    return this.content.update(user.sub, id, input);
  }

  @Get(':id/entries')
  entries(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.content.entries(user.sub, id);
  }

  @Post(':id/entries')
  createEntry(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() input: EntryInput,
  ) {
    return this.content.createEntry(user.sub, id, input);
  }

  @Get(':id/entries/:entryId')
  entry(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Param('entryId') entryId: string,
  ) {
    return this.content.entry(user.sub, id, entryId);
  }

  @Patch(':id/entries/:entryId')
  updateEntry(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Param('entryId') entryId: string,
    @Body() input: UpdateEntryInput,
  ) {
    return this.content.updateEntry(user.sub, id, entryId, input);
  }

  @Delete(':id/entries/:entryId')
  removeEntry(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Param('entryId') entryId: string,
  ) {
    return this.content.removeEntry(user.sub, id, entryId);
  }
}
