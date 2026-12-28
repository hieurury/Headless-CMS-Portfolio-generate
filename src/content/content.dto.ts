import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsDateString,
  IsEnum,
  IsBoolean,
  IsMongoId,
  IsNumber,
  MaxLength,
  IsObject,
  IsString,
  Matches,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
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

export class PublicFieldsDto {
  @IsArray()
  @ArrayUnique()
  @IsMongoId({ each: true })
  publicFieldIds: string[];
}

class BlogInput {
  @ValidateIf((_, value) => value !== undefined)
  @Type(() => Object)
  @IsString()
  @Matches(/\S/)
  title?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ValidateIf((_, value) => value !== undefined)
  @Type(() => Object)
  @IsString()
  coverImage?: string;

  @ValidateIf((_, value) => value !== undefined)
  @Type(() => Object)
  @IsString()
  @MaxLength(500)
  excerpt?: string;

  @ValidateIf((_, value) => value !== undefined)
  @Type(() => Object)
  @IsBoolean()
  isFeatured?: boolean;

  @ValidateIf((_, value) => value !== undefined)
  @Type(() => Object)
  @IsNumber()
  readingTime?: number;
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
