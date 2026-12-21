import type {
  PageLayout,
  PortfolioColors,
  PortfolioFonts,
  PageLayoutSettings,
} from '../../core/types/layout.types';

export type AiMode = 'fast' | 'think';

export interface LayoutDiff {
  added: string[];
  modified: string[];
  deleted: Array<{ id: string; type: string; label: string }>;
}

export interface GenerateLayoutResponse {
  layout: PageLayout;
  sectionsGenerated: number;
  markdownTree: string;
  mode: AiMode;
  layoutDiff: LayoutDiff | null;
  summary: string;
}

export interface PortfolioDesignMeta {
  pageLayout?: PageLayoutSettings;
  colors?: PortfolioColors;
  fonts?: PortfolioFonts;
}
