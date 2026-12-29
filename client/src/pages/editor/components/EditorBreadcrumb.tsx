import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  Button,
} from '../../../components/ui';
import { File } from 'lucide-react';
import { Fragment, useEffect, useRef } from 'react';
import { useEditorContext } from '../../../core/context/EditorContext';
import { componentRegistry } from '../../../core/registry/ComponentRegistry';
import { blockPath } from '../../../features/editor/treeActions';
import { useUIStore } from '../../../store/uiStore';

export function EditorBreadcrumb({ onRoot }: { onRoot: () => void }) {
  const { selectedSectionId, selectedSectionIds, sections, onSectionSelect, setHoveredId } =
    useEditorContext();
  const path = selectedSectionId ? blockPath(sections, selectedSectionId) : [];
  const vi = useUIStore((s) => s.language === 'vi');
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const parent = nav.current?.parentElement;
    if (parent) parent.scrollLeft = parent.scrollWidth;
  }, [selectedSectionId]);
  return (
    <Breadcrumb
      ref={nav}
      aria-label={vi ? 'Đường dẫn lớp' : 'Layer path'}
      className="editor-path"
      onPointerLeave={() => setHoveredId(null)}
    >
      <BreadcrumbList className="flex-nowrap text-inherit">
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Button onClick={onRoot}>
              <File size={12} />
              {vi ? 'Trang' : 'Page'}
            </Button>
          </BreadcrumbLink>
        </BreadcrumbItem>
        {selectedSectionIds.length > 1 && (
          <BreadcrumbItem>
            {selectedSectionIds.length} {vi ? 'lớp đã chọn' : 'layers selected'}
          </BreadcrumbItem>
        )}
        {path.map((node, i) => {
          const label = node.name || componentRegistry.getEntry(node.type)?.displayName || node.type;
          return (
            <Fragment key={node.id}>
              <BreadcrumbSeparator className="[&>svg]:size-3" />
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Button
                    aria-current={i === path.length - 1 ? 'location' : undefined}
                    title={label}
                    onPointerEnter={() => setHoveredId(node.id)}
                    onClick={() => {
                      setHoveredId(null);
                      onSectionSelect(node.id);
                    }}
                  >
                    <span className="truncate">{label}</span>
                  </Button>
                </BreadcrumbLink>
              </BreadcrumbItem>
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
