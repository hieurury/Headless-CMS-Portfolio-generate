import { Type, Transform } from 'class-transformer';
import {
  IsIn,
  IsMongoId,
  IsNumber,
  IsObject,
  IsString,
  Length,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import type { PageLayout } from '@cms/layout-core/layout';
import { PageMetaDto } from '../pages/dto/create-page.dto';

export class TemplateNameDto {
  @Transform(({ obj }) =>
    typeof obj.name === 'string' ? obj.name.trim().normalize('NFC') : obj.name,
  )
  @IsString()
  @Length(1, 80)
  name: string;
}

export class SaveTemplateDto extends TemplateNameDto {
  @IsMongoId()
  projectId: string;

  @IsIn(['page', 'blocks'])
  kind: 'page' | 'blocks';

  @IsObject()
  layout: PageLayout;

  @ValidateIf((_, value) => value !== undefined)
  @IsObject()
  @ValidateNested()
  @Type(() => PageMetaDto)
  meta?: PageMetaDto;
}

export class NewTemplatePageDto {
  @IsMongoId()
  projectId: string;
  @IsString()
  @Length(1, 150)
  title: string;
  @IsString()
  @Length(1, 200)
  slug: string;
  @ValidateIf((_, value) => value !== undefined)
  @IsNumber()
  order?: number;
}
