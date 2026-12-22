import { SectionRenderer } from '../SectionRenderer';
import type { LayoutSection } from '../../types/layout.types';

// Do not add a wrapping cell. SectionRenderer can hide an item at a breakpoint.
export default function FlexCellSortable({ child, depth }: { child: LayoutSection; depth: number }) {
  return <SectionRenderer section={child} isChild depth={depth + 1} parentType="flex" />;
}
