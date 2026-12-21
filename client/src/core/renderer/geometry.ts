import { editorGridSize } from '../../../../src/blocks/rules.ts';
import type { CSSProperties } from 'react';
import type { LayoutSection } from '../types/layout.types';

const GAP_MAP: Record<string, string> = {
  none: '0',
  sm: '0.5rem',
  md: '1rem',
  lg: '1.5rem',
  xl: '2rem',
  '2xl': '3rem',
  '3xl': '4rem',
  '4xl': '5rem',
};
const JUSTIFY_MAP: Record<string, string> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  between: 'space-between',
  around: 'space-around',
  evenly: 'space-evenly',
};
const ALIGN_MAP: Record<string, string> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  stretch: 'stretch',
  baseline: 'baseline',
};

export function flexLayout(section: LayoutSection): CSSProperties {
  const direction = (section.props?.direction as string) ?? 'row';
  const gap = (section.props?.gap as string) ?? 'md';
  const justify = (section.props?.justify as string) ?? 'start';
  const align = (section.props?.align as string) ?? 'center';
  const wrap = (section.props?.wrap as string) ?? 'wrap';

  return {
    display: 'flex',
    flexDirection: direction as CSSProperties['flexDirection'],
    gap: GAP_MAP[gap] || '0',
    justifyContent: JUSTIFY_MAP[justify] || 'flex-start',
    alignItems: ALIGN_MAP[align] || 'center',
    flexWrap: wrap as CSSProperties['flexWrap'],
    width: '100%',
  };
}

const gridGaps: Record<string, string> = {
  none: '0',
  sm: '0.5rem',
  md: '1rem',
  lg: '2rem',
  xl: '3rem',
  '2xl': '4rem',
  '3xl': '5rem',
  '4xl': '6rem',
};
export function gridLayout(section: LayoutSection) {
  const columns = section.type === 'columns';
  const requested = Number(section.props[columns ? 'columns' : 'rows'] ?? 2);
  const count = Math.max(
    Number.isInteger(requested) && requested >= editorGridSize.min && requested <= editorGridSize.max
      ? requested
      : 0,
    section.children?.length ?? 0,
  );
  const spans = section.props[columns ? 'colSpans' : 'rowSpans'];
  const weights: number[] =
    Array.isArray(spans) && spans.length === count && spans.every((n) => Number.isFinite(n) && n > 0)
      ? spans
      : Array.from({ length: count }, () => 1);
  const template = weights.map((n) => (columns ? n + 'fr' : 'auto')).join(' ');
  const alignX = String(section.props.alignX ?? 'stretch');
  const alignY = String(section.props.alignY ?? 'stretch');
  const gap = gridGaps[String(section.props.gap)] ?? '0';
  return { count, weights, template, alignX, alignY, gap };
}
