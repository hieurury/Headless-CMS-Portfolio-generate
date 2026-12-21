/**
 * Layout JSON types — mirror the backend Page schema.
 * These are the runtime contracts between CMS data and the renderer.
 */

import type {BlockQuery} from '../../../../src/blocks/query';
export type {BlockQuery};

export interface LayoutSection {
  query?: BlockQuery;
  bindings?: Record<string, string>;
  id: string;
  type: string; // Maps to ComponentRegistry key (e.g. 'hero', 'navbar')
  name?: string; // Anchor/class name for scroll-link targeting (e.g. 'hero', 'about')
  props: Record<string, unknown>;
  children?: LayoutSection[]; // Nested sections support
}

export interface PageLayout {
  sections: LayoutSection[];
}

// ─── CMS Data Models ─────────────────────────────────────────────────────────

export interface SeoMeta {
  title?: string;
  description?: string;
  ogImage?: string;
  keywords?: string[];
}

export interface AioMeta {
  authorName?: string;
  jobTitle?: string;
  bio?: string;
  socialLinks?: string[];
}

// ─── Design System Types ──────────────────────────────────────────────────────

/** A color palette for light or dark mode */
export interface ColorScheme {
  primary: string;
  secondary: string;
  accents: string[];
}

/** Combined color palettes for both modes */
export interface PortfolioColors {
  light: ColorScheme;
  dark: ColorScheme;
}

/** Font settings: a single font for the entire system */
export interface PortfolioFonts {
  main: string;
}

/** Page layout margin/padding settings */
export interface PageLayoutPadding {
  top: string;
  right: string;
  bottom: string;
  left: string;
}

export interface PageLayoutSettings {
  type: 'normal' | 'fluid' | 'custom';
  padding: PageLayoutPadding;
}

export interface PortfolioMeta {
  /** @deprecated Use colors.light.primary */
  primaryColor?: string;
  /** @deprecated Use fonts.heading or fonts.body */
  fontFamily?: string;
  theme?: string;
  icon?: string;
  seo?: SeoMeta;
  aio?: AioMeta;
  /** Page layout / margin settings */
  pageLayout?: PageLayoutSettings;
  /** Color palettes for light and dark modes */
  colors?: PortfolioColors;
  /** Font family settings */
  fonts?: PortfolioFonts;
}

// ─── Design System Constants ──────────────────────────────────────────────────

/** Available Google Fonts */
export const AVAILABLE_FONTS = [
  'Inter',
  'Roboto',
  'Poppins',
  'Lato',
  'Outfit',
  'Nunito',
  'Raleway',
  'Open Sans',
  'Source Sans Pro',
  'DM Sans',
  'Playfair Display',
  'Merriweather',
  'Lora',
  'EB Garamond',
  'Source Code Pro',
] as const;

export type AvailableFont = typeof AVAILABLE_FONTS[number];

// ─── Portfolio Categories ─────────────────────────────────────────────────────

/** Canonical list of portfolio industry/profession category keys */
export const PORTFOLIO_CATEGORIES = [
  'technology',
  'design',
  'marketing',
  'photography',
  'music',
  'writing',
  'architecture',
  'education',
  'business',
  'finance',
  'healthcare',
  'legal',
  'engineering',
  'data_science',
  'art',
  'fashion',
  'hospitality',
  'sports',
  'real_estate',
  'media',
  'nonprofit',
  'gaming',
  'research',
] as const;

export type PortfolioCategory = (typeof PORTFOLIO_CATEGORIES)[number];

/** Display labels for each category key in Vietnamese and English */
export const CATEGORY_LABELS: Record<string, { vi: string; en: string }> = {
  technology:   { vi: 'Công nghệ & Lập trình',       en: 'Technology & Programming' },
  design:       { vi: 'Thiết kế & Sáng tạo',          en: 'Design & Creative' },
  marketing:    { vi: 'Marketing & Truyền thông',      en: 'Marketing & Communications' },
  photography:  { vi: 'Nhiếp ảnh & Quay phim',        en: 'Photography & Videography' },
  music:        { vi: 'Âm nhạc & Âm thanh',           en: 'Music & Audio' },
  writing:      { vi: 'Viết lách & Nội dung',          en: 'Writing & Content' },
  architecture: { vi: 'Kiến trúc & Nội thất',         en: 'Architecture & Interior' },
  education:    { vi: 'Giáo dục & Đào tạo',           en: 'Education & Training' },
  business:     { vi: 'Kinh doanh & Khởi nghiệp',     en: 'Business & Entrepreneurship' },
  finance:      { vi: 'Tài chính & Đầu tư',           en: 'Finance & Investment' },
  healthcare:   { vi: 'Y tế & Sức khỏe',              en: 'Healthcare & Medicine' },
  legal:        { vi: 'Pháp lý & Tư vấn',             en: 'Legal & Consulting' },
  engineering:  { vi: 'Kỹ thuật & Cơ khí',            en: 'Engineering & Manufacturing' },
  data_science: { vi: 'Khoa học Dữ liệu & AI',        en: 'Data Science & AI' },
  art:          { vi: 'Nghệ thuật & Thủ công',        en: 'Art & Crafts' },
  fashion:      { vi: 'Thời trang & Làm đẹp',         en: 'Fashion & Beauty' },
  hospitality:  { vi: 'Du lịch & Khách sạn',          en: 'Hospitality & Tourism' },
  sports:       { vi: 'Thể thao & Fitness',           en: 'Sports & Fitness' },
  real_estate:  { vi: 'Bất động sản',                 en: 'Real Estate' },
  media:        { vi: 'Truyền thông & Báo chí',       en: 'Media & Journalism' },
  nonprofit:    { vi: 'Tổ chức phi lợi nhuận',        en: 'Nonprofit & Social Impact' },
  gaming:       { vi: 'Game & Giải trí số',            en: 'Gaming & Digital Entertainment' },
  research:     { vi: 'Nghiên cứu & Học thuật',       en: 'Research & Academia' },
};

/** Default design settings for a new portfolio */
export const DEFAULT_PORTFOLIO_SETTINGS: Required<Pick<PortfolioMeta, 'pageLayout' | 'colors' | 'fonts'>> = {
  pageLayout: {
    type: 'normal',
    padding: { top: '0', right: '24', bottom: '0', left: '24' },
  },
  colors: {
    light: { primary: '#6366f1', secondary: '#8b5cf6', accents: [] },
    dark: { primary: '#818cf8', secondary: '#a78bfa', accents: [] },
  },
  fonts: {
    main: 'Inter',
  },
};

export interface Portfolio {
  _id: string;
  title: string;
  slug: string;
  description?: string;
  isPublished: boolean;
  meta: PortfolioMeta;
  /** Industry/profession categories — min 1, max 3. */
  categories: string[];
  pages: Page[] | string[];
  owner: string;
  createdAt: string;
  updatedAt: string;
}

export interface PageMeta {
  seo?: SeoMeta;
  aio?: AioMeta;
  icon?: string;
  /** Page layout / margin settings */
  pageLayout?: PageLayoutSettings;
  /** Color palettes for light and dark modes */
  colors?: PortfolioColors;
  /** Font family settings */
  fonts?: PortfolioFonts;
}

export interface PageSnapshot {
  title: string;
  slug: string;
  order: number;
  meta?: PageMeta;
  layout: PageLayout;
}

export interface Page extends PageSnapshot {
  _id: string;
  portfolio: string;
  isPublished: boolean;
  draft?: PageSnapshot;
  createdAt: string;
  updatedAt: string;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface User {
  _id: string;
  email: string;          // public per product requirements
  username: string;       // unique URL identifier
  fullName?: string | null; // optional display name
  isEmailVerified: boolean;
  isActive: boolean;
  avatar?: string;
  background?: string;
  age?: number;
  slogan?: string;
  occupation?: string;
  interests?: string[];
  createdAt?: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

/** Returned by register endpoint before email verification */
export interface RegisterResponse {
  accountId: string;
  message: string;
}

/** Returned by login when account is unverified */
export interface UnverifiedLoginResponse {
  requiresVerification: true;
  accountId: string;
}
