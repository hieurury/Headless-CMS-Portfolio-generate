import type { BlockQuery } from './query';
import type { PageLogic } from './logic';
import type { ResponsiveStyles } from './responsive';

export interface LayoutSection {
  id: string;
  type: string;
  name?: string;
  props: Record<string, unknown>;
  responsive?: ResponsiveStyles;
  query?: BlockQuery;
  bindings?: Record<string, string>;
  children?: LayoutSection[];
  // Output only. Dynamic copies use their template ID, synthetic groups use ''.
  styleId?: string;
}

export interface PageLayout {
  logic?: PageLogic;
  hideHeader?: boolean;
  hideFooter?: boolean;
  sections: LayoutSection[];
}
