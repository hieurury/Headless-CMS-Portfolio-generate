import { Type } from 'class-transformer';
import {
  Allow,
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  ValidateIf,
  IsIn,
  IsInt,
  IsObject,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator';

const id = /^[0-9a-f]{24}$/;
export const MAX_PROJECT_SOURCES = 100;
class SourceInput {
  @Type(() => Object)
  @Matches(id)
  collectionId: string;

  @IsIn(['public', 'private'])
  access: 'private' | 'public';

  @IsIn(['published', 'selected', 'featured', 'equals'])
  scope: 'published' | 'selected' | 'featured' | 'equals';

  @Allow()
  @Type(() => Object)
  filterFieldId?: string;

  @Allow()
  @Type(() => Object)
  equals?: string | number | boolean;

  @Type(() => Object)
  @IsArray()
  @ArrayMaxSize(1000)
  @ArrayUnique()
  @Matches(id, { each: true })
  entryIds: string[];

  @Type(() => Object)
  @IsArray()
  @ArrayMaxSize(200)
  @ArrayUnique()
  @Matches(id, { each: true })
  fieldIds: string[];
}

export class SourcePolicyDto {
  @Type(() => Object)
  @IsInt()
  @Min(0)
  revision: number;

  @Type(() => Object)
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  confirmLegacy?: boolean;

  @IsArray()
  @ArrayMaxSize(MAX_PROJECT_SOURCES)
  @IsObject({ each: true })
  @ArrayUnique((s: SourceInput) => s?.collectionId)
  @ValidateNested({ each: true })
  @Type(() => SourceInput)
  sources: SourceInput[];
}
