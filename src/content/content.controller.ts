import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayload } from '../common/types/jwt-payload.type';
import {
  CreateCollectionDto,
  PublicFieldsDto,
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
  list(@CurrentUser() user: JwtPayload, @Query('summary') summary?: string) {
    return this.content.list(user.sub, summary === 'true');
  }

  @Post()
  create(@CurrentUser() user: JwtPayload, @Body() input: CreateCollectionDto) {
    return this.content.create(user.sub, input);
  }

  @Post('blog')
  createBlog(
    @CurrentUser() user: JwtPayload,
    @Body() input: CreateCollectionDto,
  ) {
    return this.content.createBlog(user.sub, input);
  }

  // Account profile and saved Blog links do not include a collection ID.
  // Register these reads before the scoped :id/entries routes.
  @Get('blog/entries')
  blogEntries(@CurrentUser() user: JwtPayload) {
    return this.content.blogEntries(user.sub);
  }

  @Get('blog/entries/:entryId')
  blogEntry(
    @CurrentUser() user: JwtPayload,
    @Param('entryId') entryId: string,
  ) {
    return this.content.blogEntry(user.sub, entryId);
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

  @Patch(':id/public-fields')
  setPublicFields(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() input: PublicFieldsDto,
  ) {
    return this.content.setBlogPublicFields(user.sub, id, input.publicFieldIds);
  }

  @Delete(':id')
  removeBlog(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.content.removeBlog(user.sub, id);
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
