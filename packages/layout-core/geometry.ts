import { editorGridSize } from './rules';
export const GAP_MAP: Record<string, string> = {
  none: '0',
  sm: '0.5rem',
  md: '1rem',
  lg: '1.5rem',
  xl: '2rem',
  '2xl': '3rem',
  '3xl': '4rem',
  '4xl': '5rem',
};
export const JUSTIFY_MAP: Record<string, string> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  between: 'space-between',
  around: 'space-around',
  evenly: 'space-evenly',
};
export const ALIGN_MAP: Record<string, string> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  stretch: 'stretch',
  baseline: 'baseline',
};

export const gridGaps: Record<string, string> = {
  none: '0',
  sm: '0.5rem',
  md: '1rem',
  lg: '2rem',
  xl: '3rem',
  '2xl': '4rem',
  '3xl': '5rem',
  '4xl': '6rem',
};
export function gridLayout(section: {
  type: string;
  props: Record<string, unknown>;
  children?: readonly unknown[];
}) {
  const columns = section.type === 'columns';
  const size = section.props[columns ? 'columns' : 'rows'] ?? 2;
  const requested = typeof size === 'number' || typeof size === 'string' ? Number(size) : 0;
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
  // The number of visual tracks must never resize children or rewrite their spans.
  const tracks = section.props.gridColumns;
  const reflow =
    columns &&
    typeof tracks === 'number' &&
    Number.isInteger(tracks) &&
    tracks >= editorGridSize.min &&
    tracks <= editorGridSize.max;
  const template = reflow
    ? `repeat(${tracks}, minmax(0, 1fr))`
    : weights.map((n) => (columns ? n + 'fr' : 'auto')).join(' ');
  const alignX = typeof section.props.alignX === 'string' ? section.props.alignX : 'stretch';
  const alignY = typeof section.props.alignY === 'string' ? section.props.alignY : 'stretch';
  const gap =
    typeof section.props.gap === 'string' && Object.hasOwn(gridGaps, section.props.gap)
      ? gridGaps[section.props.gap]
      : '0';
  return { count, weights, template, alignX, alignY, gap, reflow };
}
