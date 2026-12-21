import { OmitType, PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsString,
  Matches,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { CreatePostDto } from '../posts/dto/create-post.dto';
import { EntryStatus } from './content.types';

class MetadataDto {
  @IsString()
  @Matches(/\S/)
  name: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  description?: string;
}

export class CreateCollectionDto extends MetadataDto {
  // Prevent implicit Array conversion on each element. The recursive parser validates each field.
  @Type(() => Object)
  @IsArray()
  fields: unknown[];
}

export class UpdateCollectionDto extends PartialType(MetadataDto, {
  skipNullProperties: false,
}) {}

class BlogInput extends PartialType(
  OmitType(CreatePostDto, [
    'postTypeId',
    'customFieldsData',
    'status',
    'publishedAt',
  ] as const),
  { skipNullProperties: false },
) {
  @ValidateIf((_, value) => value !== undefined)
  @IsNotEmpty()
  declare title?: string;

  @Type(() => Object)
  declare isFeatured?: boolean;
}

export class EntryInput {
  @ValidateIf((_, value) => value !== undefined)
  @IsObject()
  data?: Record<string, unknown>;

  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(EntryStatus)
  status?: EntryStatus;

  @ValidateIf((_, value) => value !== undefined)
  @IsDateString()
  publishedAt?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsObject()
  @ValidateNested()
  @Type(() => BlogInput)
  blog?: BlogInput;
}

export class UpdateEntryInput extends EntryInput {
  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  unset?: string[];
}
