import { gridLayout } from '../geometry';
import type { LayoutSection } from '../../types/layout.types';
import _RowsEditGrid from './RowsEditGrid';

const RowsGridRenderer: React.FC<{
  section: LayoutSection;
  depth: number;
}> = ({ section, depth }) => {
  const { count: rowCount, weights: rowSpans, template: gridTemplate, alignX, alignY } = gridLayout(section);
  const totalSpan = rowSpans.reduce((sum, n) => sum + n, 0);
  const ALIGN_MAP: Record<string, string> = {
    start: 'flex-start',
    center: 'center',
    end: 'flex-end',
    stretch: 'stretch',
  };
  const allChildren = section.children ?? [];
  const cells = Array.from({ length: rowCount }, (_, i) => {
    const raw = allChildren[i] ?? null;
    const isEmpty = !raw || raw.type === '_colpad' || raw.type === '_empty';
    const emptyNode = raw && raw.type === '_empty' ? raw : null;
    return { index: i, span: rowSpans[i], child: isEmpty ? null : raw, emptyNode, isEmpty };
  });

  const cumulativeSpans = rowSpans.reduce<number[]>((acc, s) => {
    acc.push((acc[acc.length - 1] ?? 0) + s);
    return acc;
  }, []);

  return (
    <_RowsEditGrid
      section={section}
      depth={depth}
      rowCount={rowCount}
      alignX={alignX}
      alignY={alignY}
      rowSpans={rowSpans}
      totalSpan={totalSpan}
      gridTemplate={gridTemplate}
      cells={cells}
      cumulativeSpans={cumulativeSpans}
      ALIGN_MAP={ALIGN_MAP}
    />
  );
};

export default RowsGridRenderer;
