import { PickType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsObject,
  IsString,
  Matches,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { SourcePolicyDto } from './source-policy.dto';

class CardFieldDto {
  @Type(() => Object)
  @IsString()
  key: string;

  @Type(() => Object)
  @IsString()
  label: string;

  @Type(() => Object)
  @IsString()
  value: string;
}

export class ProjectCardDto extends PickType(SourcePolicyDto, [
  'revision',
  'confirmLegacy',
] as const) {
  @Type(() => Object)
  @Matches(/\S/)
  name: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(200)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => CardFieldDto)
  fields: CardFieldDto[];

  @Type(() => Object)
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  confirmPublic?: boolean;
}
