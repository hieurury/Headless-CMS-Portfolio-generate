import type { ListState } from '@cms/layout-core/query';
import api from '../../services/api';
import type {
  PaginatedResult,
  PublicPortfolioCard,
  UserPublicProfile,
  PublicPortfolioHub,
  PublicPageResponse,
  PublicBlogResponse,
} from './types';
export const publicService = {
  /**
   * List all published portfolios with optional search + pagination.
   * Pass excludeUsername to hide the current user's own portfolios.
   */
  listAll: async (
    query?: string,
    page = 1,
    limit = 12,
    excludeUsername?: string,
    category?: string,
  ): Promise<PaginatedResult<PublicPortfolioCard>> => {
    const params = new URLSearchParams();
    if (query && query.trim()) params.set('q', query.trim());
    params.set('page', String(page));
    params.set('limit', String(limit));
    if (excludeUsername) params.set('excludeUsername', excludeUsername);
    if (category && category !== 'all') params.set('category', category);
    const res = await api.get<PaginatedResult<PublicPortfolioCard>>(`/public?${params.toString()}`);
    return res.data;
  },

  /** Get user's public profile + portfolios */
  getUserProfile: async (username: string): Promise<UserPublicProfile> => {
    const res = await api.get<UserPublicProfile>(`/public/user/${username}`);
    return res.data;
  },

  /** Get hub page for a portfolio (meta + page list with urlSlugs) */
  getPortfolio: async (username: string, portfolioSlug: string): Promise<PublicPortfolioHub> => {
    const res = await api.get<PublicPortfolioHub>(`/public/user/${username}/${portfolioSlug}`);
    return res.data;
  },

  /** Get full layout + navigation for a specific page */
  getPage: async (
    username: string,
    portfolioSlug: string,
    pageUrlSlug: string,
    entrySlug?: string,
    lists?: Record<string, ListState>,
    signal?: AbortSignal,
  ): Promise<PublicPageResponse> => {
    // Disambiguate a dynamic detail template named /blog from the built-in Blog route.
    const prefix = entrySlug !== undefined && pageUrlSlug.toLowerCase() === 'blog' ? 'pages/' : '';
    const res = await api.get<PublicPageResponse>(
      `/public/user/${username}/${portfolioSlug}/${prefix}${encodeURIComponent(pageUrlSlug)}` +
        (entrySlug === undefined ? '' : '/' + encodeURIComponent(entrySlug)),
      { signal, params: lists && { lists: JSON.stringify(lists) } },
    );
    return res.data;
  },

  /** Get a published Blog entry */
  getBlogEntry: async (
    username: string,
    portfolioSlug: string,
    entrySlug: string,
    signal: AbortSignal,
  ): Promise<PublicBlogResponse> => {
    const res = await api.get<PublicBlogResponse>(
      `/public/user/${username}/${portfolioSlug}/blog/${encodeURIComponent(entrySlug)}`,
      { signal },
    );
    return res.data;
  },
};
