import type { BlockQuery } from '../../blocks/query';
import type { DetailRoute } from '../../dynamic/layout-contract';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import type {
  AioMeta,
  SeoMeta,
} from '../../portfolios/schemas/portfolio.schema';

export type PageDocument = Page & Document & { __v?: number };

/**
 * A section within a layout.
 * type maps to a Component Registry entry.
 * props are validated against that component's schema.
 * children enables nested/recursive sections.
 */
export class LayoutSection {
  id: string;
  name?: string;
  type: string;
  props: Record<string, unknown>;
  query?: BlockQuery;
  bindings?: Record<string, string>;
  children: LayoutSection[];
}

export class PageLayout {
  sections: LayoutSection[];
}

// ─── Design Settings (page-level) ────────────────────────────────────────────

export class PageColorScheme {
  @Prop({ default: '#6366f1' })
  primary: string;

  @Prop({ default: '#8b5cf6' })
  secondary: string;

  @Prop({ type: [String], default: [] })
  accents: string[];
}

export class PageColors {
  @Prop({
    type: PageColorScheme,
    default: () => ({ primary: '#6366f1', secondary: '#8b5cf6', accents: [] }),
  })
  light: PageColorScheme;

  @Prop({
    type: PageColorScheme,
    default: () => ({ primary: '#818cf8', secondary: '#a78bfa', accents: [] }),
  })
  dark: PageColorScheme;
}

export class PageFonts {
  @Prop({ default: 'Inter' })
  main: string;
}

export class PageLayoutPadding {
  @Prop({ default: '0' })
  top: string;

  @Prop({ default: '24' })
  right: string;

  @Prop({ default: '0' })
  bottom: string;

  @Prop({ default: '24' })
  left: string;
}

export class PageLayoutSettings {
  @Prop({ default: 'normal', enum: ['normal', 'fluid', 'custom'] })
  type: 'normal' | 'fluid' | 'custom';

  @Prop({
    type: PageLayoutPadding,
    default: () => ({ top: '0', right: '24', bottom: '0', left: '24' }),
  })
  padding: PageLayoutPadding;
}

export class PageMeta {
  @Prop({ type: Object })
  seo?: SeoMeta;

  @Prop({ type: Object })
  aio?: AioMeta;

  @Prop()
  icon?: string;

  /** Page layout / margin settings */
  @Prop({
    type: PageLayoutSettings,
    default: () => ({
      type: 'normal',
      padding: { top: '0', right: '24', bottom: '0', left: '24' },
    }),
  })
  pageLayout?: PageLayoutSettings;

  /** Color palettes for light and dark modes */
  @Prop({
    type: PageColors,
    default: () => ({
      light: { primary: '#6366f1', secondary: '#8b5cf6', accents: [] },
      dark: { primary: '#818cf8', secondary: '#a78bfa', accents: [] },
    }),
  })
  colors?: PageColors;

  /** Font family settings */
  @Prop({
    type: PageFonts,
    default: () => ({ main: 'Inter' }),
  })
  fonts?: PageFonts;
}

export type PageSnapshot = Pick<
  Page,
  'title' | 'slug' | 'order' | 'layout' | 'meta'
>;

@Schema({ timestamps: true, minimize: false })
export class Page {
  @Prop({ type: Types.ObjectId, ref: 'Portfolio', required: true, index: true })
  portfolio: Types.ObjectId;

  @Prop({ required: true, trim: true })
  title: string;

  /**
   * URL slug for this page, e.g. "/" for home, "/about", "/projects"
   */
  @Prop({ required: true, trim: true })
  slug: string;

  @Prop({ type: Number, default: 0 })
  order: number;

  @Prop({ default: false })
  isPublished: boolean;

  // Keep nested settings intact, including keys from layouts saved by older editors.
  @Prop({ type: Object, default: () => ({}) })
  meta?: PageMeta;

  // Derived from the published template, never supplied by clients.
  @Prop({ type: Object })
  detailRoute?: DetailRoute;

  /** Latest owner-only snapshot. Public reads select only the live fields. */
  @Prop({ type: Object })
  draft?: PageSnapshot;

  /**
   * The JSON layout — the core runtime-renderable structure.
   * Stored as a flexible Mixed type to allow deep nesting.
   */
  @Prop({
    type: Object,
    default: () => ({ sections: [] }),
  })
  layout: PageLayout;
}

export const PageSchema = SchemaFactory.createForClass(Page);

// Unique slug per portfolio
PageSchema.index({ portfolio: 1, slug: 1 }, { unique: true });
