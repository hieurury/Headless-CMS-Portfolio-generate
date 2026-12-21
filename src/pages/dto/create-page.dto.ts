import {
  IsString,
  ValidateIf,
  IsBoolean,
  IsNumber,
  IsObject,
  MinLength,
  MaxLength,
  ValidateNested,
  IsIn,
  IsArray,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import type { PageLayout } from '../schemas/page.schema';

// Omitted fields are unchanged. Null must not erase an entire settings group.
const IfProvided = () => ValidateIf((_, value) => value !== undefined);

export class PageSeoDto {
  @IfProvided()
  @IsString()
  title?: string;

  @IfProvided()
  @IsString()
  description?: string;

  @IfProvided()
  @IsString()
  ogImage?: string;

  @IfProvided()
  @IsArray()
  @IsString({ each: true })
  keywords?: string[];
}

export class PageAioDto {
  @IfProvided()
  @IsString()
  authorName?: string;

  @IfProvided()
  @IsString()
  jobTitle?: string;

  @IfProvided()
  @IsString()
  bio?: string;

  @IfProvided()
  @IsArray()
  @IsString({ each: true })
  socialLinks?: string[];
}

export class ColorSchemeDto {
  @IfProvided()
  @IsString()
  primary?: string;

  @IfProvided()
  @IsString()
  secondary?: string;

  @IfProvided()
  @IsArray()
  @IsString({ each: true })
  accents?: string[];
}

export class PageColorsDto {
  @IfProvided()
  @IsObject()
  @ValidateNested()
  @Type(() => ColorSchemeDto)
  light?: ColorSchemeDto;

  @IfProvided()
  @IsObject()
  @ValidateNested()
  @Type(() => ColorSchemeDto)
  dark?: ColorSchemeDto;
}

export class PageFontsDto {
  @IfProvided()
  @IsString()
  main?: string;
}

export class PageLayoutPaddingDto {
  @IfProvided()
  @IsString()
  top?: string;

  @IfProvided()
  @IsString()
  right?: string;

  @IfProvided()
  @IsString()
  bottom?: string;

  @IfProvided()
  @IsString()
  left?: string;
}

export class PageLayoutSettingsDto {
  @IfProvided()
  @IsIn(['normal', 'fluid', 'custom'])
  type?: 'normal' | 'fluid' | 'custom';

  @IfProvided()
  @IsObject()
  @ValidateNested()
  @Type(() => PageLayoutPaddingDto)
  padding?: PageLayoutPaddingDto;
}

export class PageMetaDto {
  @IfProvided()
  @IsObject()
  @ValidateNested()
  @Type(() => PageSeoDto)
  seo?: PageSeoDto;

  @IfProvided()
  @IsObject()
  @ValidateNested()
  @Type(() => PageAioDto)
  aio?: PageAioDto;

  @IfProvided()
  @IsString()
  icon?: string;

  /** Page layout / margin settings */
  @IfProvided()
  @IsObject()
  @ValidateNested()
  @Type(() => PageLayoutSettingsDto)
  pageLayout?: PageLayoutSettingsDto;

  /** Color palettes for light and dark modes */
  @IfProvided()
  @IsObject()
  @ValidateNested()
  @Type(() => PageColorsDto)
  colors?: PageColorsDto;

  /** Font family settings */
  @IfProvided()
  @IsObject()
  @ValidateNested()
  @Type(() => PageFontsDto)
  fonts?: PageFontsDto;
}

export class CreatePageDto {
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  title: string;

  /**
   * URL slug, e.g. "/", "/about", "/projects"
   */
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  slug: string;

  @IfProvided()
  @IsNumber()
  order?: number;

  @IfProvided()
  @Transform(({ obj, key }) => obj[key])
  @IsBoolean()
  isPublished?: boolean;

  @IfProvided()
  @IsObject()
  @ValidateNested()
  @Type(() => PageMetaDto)
  meta?: PageMetaDto;

  /**
   * The JSON layout object.
   * Structure: { sections: [ { id, type, props, children } ] }
   * Each section.type must correspond to a Component Registry entry.
   */
  @IfProvided()
  @IsObject()
  layout?: PageLayout;
}
