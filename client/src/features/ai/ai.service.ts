import api from '../../services/api';
import type { PageLayout } from '../../core/types/layout.types';
import type { AiMode, GenerateLayoutResponse, PortfolioDesignMeta } from './types';
export const aiService = {
  generateLayout: async (
    prompt: string,
    portfolioId: string,
    pageId?: string,
    currentLayout?: PageLayout,
    portfolioMeta?: PortfolioDesignMeta,
    mode: AiMode = 'fast',
  ): Promise<GenerateLayoutResponse> => {
    const res = await api.post<GenerateLayoutResponse>('/ai/generate-layout', {
      prompt,
      portfolioId,
      pageId,
      currentLayout,
      pageMeta: portfolioMeta,
      mode,
    });
    return res.data;
  },
};
