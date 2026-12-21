import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtPayload } from '../common/types/jwt-payload.type';
import { PosttypeService } from './posttype.service';
import { CreatePosttypeDto } from './dto/create-posttype.dto';
import { UpdatePosttypeDto } from './dto/update-posttype.dto';
import { PublicFieldsDto } from './dto/public-fields.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('posttype')
export class PosttypeController {
  constructor(private readonly posttypeService: PosttypeService) {}

  @Post()
  create(@Body() dto: CreatePosttypeDto, @CurrentUser() user: JwtPayload) {
    return this.posttypeService.create(dto, user.sub);
  }

  @Get()
  findAll(@CurrentUser() user: JwtPayload) {
    return this.posttypeService.findAll(user.sub);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.posttypeService.findOne(id, user.sub);
  }

  @Patch(':id/public-fields')
  setPublicFields(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: PublicFieldsDto,
  ) {
    return this.posttypeService.setPublicFields(
      id,
      user.sub,
      dto.publicFieldIds,
    );
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdatePosttypeDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.posttypeService.update(id, dto, user.sub);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.posttypeService.remove(id, user.sub);
  }
}
