import type { BlogCollection, BlogEntry } from '../collections/types';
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
  blogEntryCount: number;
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
  blogEntries: {
    id: string;
    collectionId: string;
    createdAt: string;
    blog: Pick<BlogEntry['blog'], 'title' | 'slug' | 'excerpt' | 'coverImage' | 'viewCount'>;
  }[];
}

export interface PublicPageNavEntry {
  title: string;
  slug: string;
  urlSlug: string;
}

export interface PublicPageResponse {
  portfolio: {
    _id: string;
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

export interface PublicBlogResponse {
  portfolio: PublicPageResponse['portfolio'];
  entry: Pick<BlogEntry, 'id' | 'collectionId' | 'data' | 'createdAt' | 'publishedAt' | 'blog'>;
  collection: Pick<BlogCollection, 'id' | 'name' | 'kind' | 'description' | 'fields'> & {
    blog: { slug: string };
  };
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
