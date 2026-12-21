import { OmitType, PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsDateString,
  IsDefined,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsObject,
  IsString,
  Matches,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { CreatePostDto } from '../posts/dto/create-post.dto';
import { EntryStatus } from './content.types';

class ValueSchemaDto {
  @IsIn(['text', 'number', 'boolean'])
  type: 'text' | 'number' | 'boolean';
}

class FieldDto {
  @Matches(/^[a-zA-Z_][a-zA-Z0-9_]*$/)
  key: string;

  @IsString()
  @Matches(/\S/)
  label: string;

  @ValidateIf((_, value) => value !== undefined)
  @Type(() => Object)
  @IsBoolean()
  required?: boolean;

  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => ValueSchemaDto)
  schema: ValueSchemaDto;
}

class MetadataDto {
  @IsString()
  @Matches(/\S/)
  name: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  description?: string;
}

export class CreateCollectionDto extends MetadataDto {
  @IsArray()
  @IsObject({ each: true })
  @ArrayUnique((field: FieldDto) => field?.key)
  @ValidateNested({ each: true })
  @Type(() => FieldDto)
  fields: FieldDto[];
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
