import type React from 'react';

import {
  SortableContext,
  horizontalListSortingStrategy,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';

import type { LayoutSection } from '../../types/layout.types';
import FlexCellSortable from './FlexCellSortable';
import { EmptySlotBlock } from '../SectionRenderer';
import type { EmptySlotVariant } from '../SectionRenderer';

const _FlexEditGrid: React.FC<{
  section: LayoutSection;
  depth: number;
  flexStyle: React.CSSProperties;
}> = ({ section, depth, flexStyle }) => {
  const direction = (section.props?.direction as string) ?? 'row';
  const isRow = direction === 'row' || direction === 'row-reverse';

  // Determine the correct empty slot variant based on flex direction
  const emptyVariant: EmptySlotVariant = isRow ? 'flex-h' : 'flex-v';

  // ── Split children into real blocks vs empty slots ─────────────────
  const allChildren = section.children ?? [];
  const realChildren = allChildren.filter((c) => c && c.type !== '_colpad' && c.type !== '_empty');
  const emptySlots = allChildren.filter((c) => c?.type === '_empty');

  const filledIds = realChildren.map((c) => c.id);

  return (
    <SortableContext
      items={filledIds}
      strategy={isRow ? horizontalListSortingStrategy : verticalListSortingStrategy}
    >
      <div style={{ ...flexStyle, height: '100%' }}>
        {/* Real children — sortable */}
        {realChildren.map((child) => (
          <FlexCellSortable key={child.id} child={child} depth={depth} />
        ))}
        {/* Empty slots at end — droppable + clickable add zones */}
        {emptySlots.map((slot) => (
          <EmptySlotBlock key={slot.id} section={slot} variant={emptyVariant} />
        ))}
      </div>
    </SortableContext>
  );
};

export default _FlexEditGrid;
