import type { EntryStatus } from '../collections/types';

export type PostStatus = EntryStatus;

export interface Post {
  _id: string;
  title: string;
  slug: string;
  postTypeId: string;
  authorId: string;
  coverImage?: string;
  status: PostStatus;
  customFieldsData?: Record<string, any>;
  tags?: string[];
  // --- Advanced Fields ---
  excerpt?: string;
  publishedAt?: string;
  isFeatured?: boolean;
  viewCount?: number;
  layout?: unknown;
  seoMeta?: { metaTitle: string; metaDescription: string };
  readingTime?: number;
  // -----------------------
  createdAt?: string;
  updatedAt?: string;
}

export interface CreatePostPayload {
  title: string;
  postTypeId: string;
  coverImage?: string;
  customFieldsData?: Record<string, any>;
  tags?: string[];
  status?: PostStatus;
  // --- Advanced Fields ---
  excerpt?: string;
  publishedAt?: string;
  isFeatured?: boolean;
  readingTime?: number;
}
