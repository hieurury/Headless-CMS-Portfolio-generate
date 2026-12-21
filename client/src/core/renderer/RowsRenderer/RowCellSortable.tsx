import { SectionRenderer } from '../SectionRenderer';
import type { LayoutSection } from '../../types/layout.types';
import { useEditorContext } from '../../context/EditorContext';

// The rendered block owns the sortable ID. Its cell only handles layout.
export default function RowCellSortable({
  child,
  depth,
  span,
}: {
  child: LayoutSection;
  depth: number;
  span?: number;
}) {
  const { isHidden } = useEditorContext();

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        minHeight: 48 * (span || 1),
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {!isHidden(child.id) && <SectionRenderer section={child} isChild depth={depth + 1} parentType="rows" />}
    </div>
  );
}
