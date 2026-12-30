import api from '../../services/api';
import type { Page, PageLayout, PageSnapshot } from '../../core/types/layout.types';

/** Use only on owner views. The top-level fields always describe the live version. */
export function getEditablePage(page: Page): Page {
  if (!page.draft) return page;
  const { title, slug, order, layout, meta } = page.draft;
  return { ...page, title, slug, order, layout, meta };
}

export type PagePatch = Partial<PageSnapshot> | { isPublished: false };

export const pageService = {
  getAll: async (portfolioId: string, signal?: AbortSignal): Promise<Page[]> => {
    const res = await api.get<Page[]>(`/portfolios/${portfolioId}/pages`, { signal });
    return res.data;
  },

  getById: async (portfolioId: string, pageId: string, signal?: AbortSignal): Promise<Page> => {
    const res = await api.get<Page>(`/portfolios/${portfolioId}/pages/${pageId}`, { signal });
    return res.data;
  },

  create: async (
    portfolioId: string,
    data: {
      title: string;
      slug: string;
      order?: number;
      layout?: PageLayout;
    },
  ): Promise<Page> => {
    const res = await api.post<Page>(`/portfolios/${portfolioId}/pages`, data);
    return res.data;
  },

  update: async (portfolioId: string, pageId: string, data: PagePatch): Promise<Page> => {
    const res = await api.patch<Page>(`/portfolios/${portfolioId}/pages/${pageId}`, data);
    return res.data;
  },

  publish: async (portfolioId: string, pageId: string): Promise<Page> => {
    const res = await api.post<Page>(`/portfolios/${portfolioId}/pages/${pageId}/publish`);
    return res.data;
  },

  discardDraft: async (portfolioId: string, pageId: string): Promise<Page> => {
    const res = await api.delete<Page>(`/portfolios/${portfolioId}/pages/${pageId}/draft`);
    return res.data;
  },

  remove: async (portfolioId: string, pageId: string): Promise<void> => {
    await api.delete(`/portfolios/${portfolioId}/pages/${pageId}`);
  },
};
