import { SectionRenderer } from '../SectionRenderer';
import type { LayoutSection } from '../../types/layout.types';
import { useEditorContext } from '../../context/EditorContext';

// The rendered block owns the sortable ID. Its cell only handles layout.
export default function FlexCellSortable({ child, depth }: { child: LayoutSection; depth: number }) {
  const { isHidden } = useEditorContext();
  if (isHidden(child.id)) return null;
  return (
    <div style={{ flexShrink: 0 }}>
      <SectionRenderer section={child} isChild depth={depth + 1} parentType="flex" />
    </div>
  );
}
