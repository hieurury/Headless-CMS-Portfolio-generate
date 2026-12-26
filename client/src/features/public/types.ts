import type { ProjectTheme } from '@cms/layout-core/design';
import type { PageLayout, PageMeta, PortfolioMeta } from '../../core/types/layout.types';
export interface PublicPortfolioCard {
  _id: string;
  title: string;
  slug: string;
  description: string;
  ownerUsername: string;
  ownerName: string; // fullName or username fallback
  ownerAvatar: string;
  ownerEmail: string;
  pageCount: number;
  postCount: number;
  categories?: string[];
  meta: { theme?: string; primaryColor?: string; fontFamily?: string };
  createdAt: string;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/** A page entry in the hub page list */
export interface PublicPageEntry {
  _id: string;
  title: string;
  slug: string;
  /** Normalized slug safe for use in URLs */
  urlSlug: string;
  order: number;
  meta?: { icon?: string };
}

export interface PublicPortfolioHub {
  username: string;
  ownerName: string;
  ownerAvatar: string;
  ownerEmail: string;
  title: string;
  slug: string;
  description: string;
  meta: Record<string, unknown>;
  pages: PublicPageEntry[];
  posts: {
    _id: string;
    title: string;
    slug: string;
    excerpt?: string;
    coverImage?: string;
    views: number;
    createdAt: string;
  }[];
}

export interface PublicPageNavEntry {
  title: string;
  slug: string;
  urlSlug: string;
}

export interface PublicPageResponse {
  portfolio: {
    title: string;
    slug: string;
    description?: string;
    ownerName?: string;
    ownerUsername?: string;
    meta: PortfolioMeta;
  };
  page: {
    _id: string;
    title: string;
    slug: string;
    layout: PageLayout;
    projectTheme?: ProjectTheme;
    compiledCss: string;
    styleVersion: number;
    meta?: PageMeta;
  };
  allPages: PublicPageNavEntry[];
}

export interface PublicPostResponse {
  portfolio: {
    title: string;
    slug: string;
    description?: string;
    ownerName?: string;
    ownerUsername?: string;
    meta: Record<string, any>;
  };
  post: {
    title: string;
    slug: string;
    customFieldsData: Record<string, any>;
    coverImage?: string;
    tags?: string[];
    createdAt?: string;
    readingTime?: number;
    viewCount?: number;
  };
  postType: { customFieldsSchema: any[] };
  allPages: PublicPageNavEntry[];
}

export interface UserPublicProfile {
  username: string;
  fullName?: string | null;
  age?: number | null;
  email: string;
  avatar?: string | null;
  background?: string | null;
  slogan?: string | null;
  occupation?: string | null;
  interests?: string[];
  portfolios: {
    _id: string;
    title: string;
    slug: string;
    description: string;
    meta: any;
    categories: string[];
    pageCount: number;
  }[];
}
