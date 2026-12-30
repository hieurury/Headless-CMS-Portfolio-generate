import { create } from 'zustand';
import type { Page, PageLayout } from '../../core/types/layout.types';
import { pageService, type PagePatch } from './page.service';

interface PageState {
  pages: Page[];
  current: Page | null;
  isLoading: boolean;
  error: string | null;

  fetchAll: (portfolioId: string, signal?: AbortSignal) => Promise<void>;
  fetchOne: (portfolioId: string, pageId: string) => Promise<void>;
  create: (
    portfolioId: string,
    data: { title: string; slug: string; order?: number; layout?: PageLayout; meta?: { icon?: string } },
  ) => Promise<Page>;
  update: (portfolioId: string, pageId: string, data: PagePatch) => Promise<Page>;
  publish: (portfolioId: string, pageId: string) => Promise<Page>;
  discardDraft: (portfolioId: string, pageId: string) => Promise<Page>;
  remove: (portfolioId: string, pageId: string) => Promise<void>;
  clearCurrent: () => void;
  clearPages: () => void;
  reset: () => void;
}

const replacePage = (updated: Page) => (state: PageState) => ({
  pages: state.pages.map((page) => (page._id === updated._id ? updated : page)),
  current: state.current?._id === updated._id ? updated : state.current,
});

export const usePageStore = create<PageState>((set) => ({
  pages: [],
  current: null,
  isLoading: false,
  error: null,

  fetchAll: async (portfolioId, signal) => {
    set({ isLoading: true, error: null, pages: [] });
    try {
      const pages = await pageService.getAll(portfolioId, signal);
      if (signal?.aborted) return;
      set({ pages, isLoading: false });
    } catch (err: unknown) {
      if (signal?.aborted) return;
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status !== 401) {
        set({ error: 'Failed to load pages', isLoading: false });
      } else {
        set({ isLoading: false });
      }
    }
  },

  fetchOne: async (portfolioId, pageId) => {
    set({ isLoading: true, error: null });
    try {
      const page = await pageService.getById(portfolioId, pageId);
      set({ current: page, isLoading: false });
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status !== 401) {
        set({ error: 'Failed to load page', isLoading: false });
      } else {
        set({ isLoading: false });
      }
    }
  },

  create: async (portfolioId, data) => {
    const page = await pageService.create(portfolioId, data);
    set((state) => ({ pages: [...state.pages, page] }));
    return page;
  },

  update: async (portfolioId, pageId, data) => {
    const updated = await pageService.update(portfolioId, pageId, data);
    set(replacePage(updated));
    return updated;
  },

  publish: async (portfolioId, pageId) => {
    const published = await pageService.publish(portfolioId, pageId);
    set(replacePage(published));
    return published;
  },

  discardDraft: async (portfolioId, pageId) => {
    const restored = await pageService.discardDraft(portfolioId, pageId);
    set(replacePage(restored));
    return restored;
  },

  remove: async (portfolioId, pageId) => {
    await pageService.remove(portfolioId, pageId);
    set((state) => ({
      pages: state.pages.filter((p) => p._id !== pageId),
      current: state.current?._id === pageId ? null : state.current,
    }));
  },

  clearCurrent: () => set({ current: null }),
  clearPages: () => set({ pages: [], current: null }),
  reset: () => set({ pages: [], current: null, error: null, isLoading: false }),
}));
