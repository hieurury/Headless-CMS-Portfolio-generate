import { useBreakpoint } from '../../../core/renderer/responsive';
import { resolveStyle } from '@cms/layout-core/responsive';
import { MonitorOff } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Database,
  Eye,
  EyeOff,
  Lock,
  LockOpen,
  Plus,
  SquareDashed,
  Trash2,
} from 'lucide-react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragMoveEvent,
} from '@dnd-kit/core';
import { useEditorContext } from '../../../core/context/EditorContext';
import { Input } from '../../../components/ui/fields';
import { Button } from '../../../components/ui/primitives';
import { componentRegistry } from '../../../core/registry/ComponentRegistry';
import type { LayoutSection } from '../../../core/types/layout.types';
import { useAlertStore } from '../../../store/alertStore';
import { useUIStore } from '../../../store/uiStore';
import { t } from '../../../i18n';
import { findSectionById } from '../../../core/utils/layoutUtils';
import './layers.css';

interface LayerProps {
  sections: LayoutSection[];
  selectedIds: string[];
  onSelect: (id: string, multi?: boolean) => void;
  onDelete: (id: string) => void;
  onAddClick: () => void;
  onAddChild: (parentId: string) => void;
  onReorder: (oldIndex: number, newIndex: number) => void;
  onReorderChildren: (
    parentId: string,
    oldIndex: number,
    newIndex: number,
  ) => void;
  onMoveToContainer: (
    id: string,
    parentId: string | null,
    index?: number,
  ) => void;
  onReplaceEmptySlot: (id: string, slotId: string) => void;
}

interface Layer {
  node: LayoutSection;
  ancestors: string[];
  branch: boolean;
  acceptsChildren: boolean;
  label: string;
}
type Position = 'before' | 'after' | 'inside';

function buildTree(sections: LayoutSection[]) {
  const tree = new Map<string, Layer>();
  function visit(nodes: LayoutSection[], ancestors: string[]) {
    for (const node of nodes) {
      if (!node || node.type === '_colpad') continue;
      const entry = componentRegistry.getEntry(node.type);
      const branch = !!node.children?.some(
        (child) => child && child.type !== '_colpad',
      );
      const grid = node.type === 'rows' || node.type === 'columns';
      const full =
        grid &&
        (node.children ?? []).filter(
          (child) =>
            child && child.type !== '_empty' && child.type !== '_colpad',
        ).length >= Number(node.props[node.type]);
      tree.set(node.id, {
        node,
        ancestors,
        branch,
        acceptsChildren: !!entry?.isContainer && !full,
        label: node.name || entry?.displayName || node.type,
      });
      if (branch) visit(node.children!, [...ancestors, node.id]);
    }
  }
  visit(sections, []);
  return tree;
}

// Rows alone are drop targets. Including an expanded subtree in its parent's
// rectangle would make a drop on a child ambiguous.
const layerCollision: CollisionDetection = (args) => {
  const hit = pointerWithin(args)[0];
  if (!hit || !args.pointerCoordinates) return [];
  const rect = args.droppableRects.get(hit.id);
  if (!rect) return [];
  const fraction = (args.pointerCoordinates.y - rect.top) / rect.height;
  return [{ ...hit, data: { ...hit.data, fraction } }];
};

function destination(event: DragMoveEvent, tree: Map<string, Layer>) {
  const hit = event.collisions?.[0];
  const source = tree.get(String(event.active.id));
  if (!hit || !source) return;
  const target = tree.get(String(hit.id));
  if (!target || source === target || target.ancestors.includes(source.node.id))
    return;
  const fraction = hit.data?.fraction;
  const slot = target.node.type === '_empty';
  let position: Position = fraction < 0.5 ? 'before' : 'after';
  if (
    slot ||
    (target.acceptsChildren && fraction >= 0.25 && fraction <= 0.75)
  ) {
    position = 'inside';
  } else {
    const parentId = target.ancestors.at(-1);
    const parent = parentId ? tree.get(parentId)?.node : undefined;
    if (
      parent &&
      (parent.type === 'rows' || parent.type === 'columns') &&
      source.ancestors.at(-1) !== parentId
    )
      return;
  }
  return { source: source.node.id, target: target.node.id, position, slot };
}

interface RowProps {
  layer: Layer;
  panel: LayerProps;
  expanded: boolean;
  toggle: () => void;
  drop?: Position;
  vi: boolean;
}

function LayerRow({ layer, panel, expanded, toggle, drop, vi }: RowProps) {
  const { node, ancestors, branch } = layer;
  const { id } = node;
  const {
    isLocked,
    isHidden,
    toggleLock,
    toggleHidden,
    onNameChange,
    setHoveredId,
    hoveredId,
    moveRelative,
    previewMode,
  } = useEditorContext();
  const tr = t(vi ? 'vi' : 'en').editor.layersPanel;
  const selected = panel.selectedIds.includes(id);
  const parent = ancestors.at(-1);
  const locked = isLocked(id);
  const hidden = isHidden(id);
  const mode = useBreakpoint();
  const visibility = resolveStyle(node.responsive, mode, 'visible');
  const hiddenByStyle = visibility.value === false;
  const count = Object.keys(node.responsive?.[mode] ?? {}).length;
  const slot = node.type === '_empty';
  const label = slot ? (vi ? 'Ô trống' : 'Empty slot') : layer.label;
  const [editing, setEditing] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const disabled = locked || previewMode;
  const drag = useDraggable({ id, disabled: disabled || slot || editing });
  const zone = useDroppable({ id, disabled });
  const entry = componentRegistry.getEntry(node.type);

  useEffect(() => {
    if (selected) ref.current?.scrollIntoView({ block: 'nearest' });
  }, [selected]);

  function rename(value: string) {
    setEditing(false);
    if (disabled || value === node.name) return;
    const name = value.trim().toLowerCase().replace(/\s+/g, '-');
    if (name === (node.name ?? '')) return;
    // Layout references can use either the block ID or its anchor.
    function conflicts(items: LayoutSection[]): boolean {
      return items.some(
        (item) =>
          item &&
          (item.id === name ||
            (item.id !== id && item.name === name) ||
            (item.children && conflicts(item.children))),
      );
    }
    if (name && conflicts(panel.sections)) {
      useAlertStore
        .getState()
        .showAlert(
          vi ? 'Tên neo đã được dùng.' : 'This anchor is already in use.',
          'error',
        );
      return;
    }
    onNameChange(id, name);
  }

  const hideLabel = hidden ? (vi ? 'Hiện' : 'Show') : vi ? 'Ẩn' : 'Hide';
  const lockLabel = locked ? (vi ? 'Mở khóa' : 'Unlock') : vi ? 'Khóa' : 'Lock';
  const session = vi ? 'trong phiên chỉnh sửa' : 'in this editing session';
  const renameHint = vi
    ? 'Nhấp đúp hoặc F2 để đổi tên neo'
    : 'Double-click or F2 to rename anchor';
  const layerHint = slot
    ? tr.addBlockInside
    : disabled
      ? label
      : label + ' · ' + renameHint + ' · Alt + ↑/↓';

  return (
    <div
      ref={ref}
      className="cms-layer"
      data-layer={id}
      data-drop={drop}
      data-selected={selected}
      data-hover={hoveredId === id}
      data-hidden={hidden}
      data-moving={drag.isDragging}
      style={{ paddingLeft: Math.min(ancestors.length, 6) * 11 }}
      onPointerEnter={() => {
        if (!slot && !hidden) setHoveredId(id);
      }}
      onPointerLeave={() => setHoveredId(null)}
      onContextMenu={(event) => {
        if (editing || slot || previewMode) return;
        event.preventDefault();
        event.stopPropagation();
        if (!selected) panel.onSelect(id);
        window.dispatchEvent(
          new CustomEvent('cms:openContextMenu', {
            detail: { sectionId: id, x: event.clientX, y: event.clientY },
          }),
        );
      }}
    >
      <div className="cms-layer__target" ref={zone.setNodeRef} />
      {parent && <span className="cms-layer__guide" aria-hidden="true" />}
      {branch ? (
        <Button
          type="button"
          className="cms-layer__arrow"
          aria-expanded={expanded}
          aria-label={
            (expanded
              ? vi
                ? 'Thu gọn'
                : 'Collapse'
              : vi
                ? 'Mở rộng'
                : 'Expand') +
            ' ' +
            label
          }
          onClick={toggle}
        >
          <ChevronRight size={13} />
        </Button>
      ) : (
        <span className="cms-layer__arrow" />
      )}

      {editing ? (
        <Input
          bare
          autoFocus
          className="cms-layer__name"
          aria-label={vi ? 'Tên neo của lớp' : 'Layer anchor name'}
          placeholder={entry?.displayName}
          defaultValue={node.name}
          onFocus={(event) => event.currentTarget.select()}
          onBlur={(event) => rename(event.currentTarget.value)}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Enter') event.currentTarget.blur();
            if (event.key === 'Escape') {
              event.currentTarget.value = node.name ?? '';
              event.currentTarget.blur();
            }
          }}
        />
      ) : (
        <Button
          title={layerHint}
          aria-label={label}
          type="button"
          className="cms-layer__label"
          data-draggable={!disabled && !slot}
          ref={drag.setNodeRef}
          {...drag.listeners}
          aria-pressed={selected}
          aria-keyshortcuts="F2 Alt+ArrowUp Alt+ArrowDown"
          onClick={(event) => {
            if (slot) {
              if (!disabled) panel.onAddChild(id);
            } else
              panel.onSelect(
                id,
                event.shiftKey || event.ctrlKey || event.metaKey,
              );
          }}
          onDoubleClick={() => {
            if (!disabled && !slot) setEditing(true);
          }}
          onKeyDown={(event) => {
            if (disabled || slot) return;
            if (event.key === 'F2') {
              event.preventDefault();
              event.stopPropagation();
              setEditing(true);
            }
            if (
              event.altKey &&
              (event.key === 'ArrowUp' || event.key === 'ArrowDown')
            ) {
              event.preventDefault();
              event.stopPropagation();
              const siblings = parent
                ? findSectionById(panel.sections, parent)?.children
                : panel.sections;
              const items =
                siblings?.filter(
                  (s) => s && s.type !== '_colpad' && s.type !== '_empty',
                ) ?? [];
              const up = event.key === 'ArrowUp';
              const neighbor =
                items[items.findIndex((s) => s.id === id) + (up ? -1 : 1)];
              if (neighbor && !isLocked(neighbor.id))
                moveRelative(id, neighbor.id, up ? 'before' : 'after');
            }
          }}
        >
          {entry?.icon ?? <SquareDashed size={13} />}
          <span>{label}</span>
          {hiddenByStyle && (
            <MonitorOff
              size={13}
              aria-label={
                vi
                  ? 'Ẩn trên trang ở kích thước này'
                  : 'Hidden on page at this width'
              }
            />
          )}
          {count > 0 && (
            <small
              className="cms-layer-override"
              aria-label={
                vi
                  ? 'Thuộc tính đặt riêng ở kích thước này'
                  : 'Local styles for this width'
              }
            >
              {count}
            </small>
          )}
          {node.query && <Database size={11} aria-label={node.query.mode} />}
        </Button>
      )}
      {!editing && !previewMode && (
        <div className="cms-layer__actions">
          {!disabled && (entry?.isContainer || slot) && (
            <Button
              title={tr.addBlockInside}
              type="button"
              onClick={() => panel.onAddChild(id)}
            >
              <Plus size={13} />
            </Button>
          )}
          {!slot && (
            <>
              <Button
                title={lockLabel + ' ' + session}
                type="button"
                aria-pressed={locked}
                disabled={!!parent && isLocked(parent)}
                onClick={() => toggleLock(id)}
              >
                {locked ? <Lock size={12} /> : <LockOpen size={12} />}
              </Button>
              <Button
                title={hideLabel + ' ' + session}
                type="button"
                aria-pressed={hidden}
                disabled={!!parent && isHidden(parent)}
                onClick={() => {
                  setHoveredId(null);
                  toggleHidden(id);
                }}
              >
                {hidden ? <EyeOff size={13} /> : <Eye size={13} />}
              </Button>
            </>
          )}
          {!disabled && (
            <Button
              title={tr.remove}
              type="button"
              className="cms-layer__delete"
              onClick={async () => {
                if (
                  await useAlertStore
                    .getState()
                    .showConfirm(tr.removeConfirm.replace('{type}', label))
                ) {
                  panel.onDelete(id);
                }
              }}
            >
              <Trash2 size={12} />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export function LayersPanel(panel: LayerProps) {
  const { moveRelative, isLocked, setHoveredId, previewMode } =
    useEditorContext();
  const language = useUIStore((state) => state.language);
  const tr = t(language).editor.layersPanel;
  const vi = language === 'vi';
  const tree = useMemo(() => buildTree(panel.sections), [panel.sections]);
  const [collapsed, setCollapsed] = useState(new Set<string>());
  const [moving, setMoving] = useState<string | null>(null);
  const [hint, setHint] = useState<ReturnType<typeof destination>>(undefined);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );
  const selected = panel.selectedIds.at(-1);
  const rows = Array.from(tree.values());
  const branches = rows.filter((item) => item.branch);
  const canExpand = branches.some(({ node }) => collapsed.has(node.id));
  const toggleLabel = canExpand
    ? vi
      ? 'Mở rộng tất cả'
      : 'Expand all'
    : vi
      ? 'Thu gọn tất cả'
      : 'Collapse all';

  // A selection from the canvas may be inside a collapsed branch.
  useEffect(() => {
    const ancestors = selected && tree.get(selected)?.ancestors;
    if (!ancestors || !ancestors.length) return;
    const frame = requestAnimationFrame(() => {
      setCollapsed((previous) => {
        if (!ancestors.some((id) => previous.has(id))) return previous;
        const next = new Set(previous);
        for (const id of ancestors) next.delete(id);
        return next;
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [tree, selected]);

  function toggleBranch(id: string, open: boolean) {
    setCollapsed((previous) => {
      const next = new Set(previous);
      if (open) next.delete(id);
      else next.add(id);
      return next;
    });
    setHoveredId(null);
  }

  function endDrag() {
    setMoving(null);
    setHint(undefined);
    setHoveredId(null);
  }

  return (
    <div className="cms-layers">
      <div className="cms-layers__bar">
        <span>{tr.title}</span>
        <span className="cms-layers__count">
          {rows.filter(({ node }) => node.type !== '_empty').length}
        </span>
        {!!branches.length && (
          <Button
            title={toggleLabel}
            type="button"
            onClick={() => {
              setCollapsed(
                new Set(canExpand ? [] : branches.map(({ node }) => node.id)),
              );
              setHoveredId(null);
            }}
          >
            {canExpand ? (
              <ChevronsUpDown size={14} />
            ) : (
              <ChevronsDownUp size={14} />
            )}
          </Button>
        )}
        {!previewMode && (
          <Button type="button" onClick={panel.onAddClick}>
            <Plus size={15} /> {tr.add}
          </Button>
        )}
      </div>
      {!tree.size && <p className="cms-layers__empty">{tr.emptyState}</p>}
      <DndContext
        sensors={sensors}
        collisionDetection={layerCollision}
        onDragStart={({ active }) => setMoving(String(active.id))}
        onDragMove={(event) => setHint(destination(event, tree))}
        onDragCancel={endDrag}
        onDragEnd={(event) => {
          const drop = destination(event, tree);
          endDrag();
          if (!drop || isLocked(drop.target) || isLocked(drop.source)) return;
          if (drop.slot) panel.onReplaceEmptySlot(drop.source, drop.target);
          else {
            moveRelative(drop.source, drop.target, drop.position);
            if (drop.position === 'inside') toggleBranch(drop.target, true);
          }
        }}
      >
        {rows.map((layer) => {
          if (layer.ancestors.some((id) => collapsed.has(id))) return null;
          const id = layer.node.id;
          return (
            <LayerRow
              key={id}
              layer={layer}
              panel={panel}
              vi={vi}
              expanded={!collapsed.has(id)}
              toggle={() => toggleBranch(id, collapsed.has(id))}
              drop={hint?.target === id ? hint.position : undefined}
            />
          );
        })}
        <DragOverlay dropAnimation={null}>
          {moving && (
            <div className="cms-layers__drag">{tree.get(moving)?.label}</div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
