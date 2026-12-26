import type { StyleValue } from '../../../core/types/layout.types';
import type { ReactNode, RefObject } from 'react';
import { Component, Layers, Globe, Settings, X, Lock } from 'lucide-react';
import { Tabs } from 'radix-ui';
import { ScrollArea } from '../../../components/ui/scroll';
import { Button } from '../../../components/ui/primitives';
import { componentRegistry } from '../../../core/registry/ComponentRegistry';
import { useEditorContext } from '../../../core/context/EditorContext';
import { findParent, findSectionById } from '../../../core/utils/layoutUtils';
import { LayersPanel } from './LayersPanel';
import { SmartPropEditor } from './SmartPropEditor';
import { useUIStore } from '../../../store/uiStore';
import { t } from '../../../i18n';
import clsx from 'clsx';
import { HEADER_H, LAYERS_WIDTH, PROPERTIES_WIDTH } from './editorDimensions';

export type LeftTab = 'sections' | 'settings' | 'design';

interface SidebarProps {
  children: ReactNode;
  seoPanel: ReactNode;
  designPanel?: ReactNode;
  instanceFields?: ReactNode;
  onStyleChange: (id: string, key: string | null, value?: StyleValue) => void;
  showLeftPanel: boolean;
  showRightPanel: boolean;
  leftTab: LeftTab;
  setLeftTab: (tab: LeftTab) => void;
  onAdd: () => void;
  onClearSelection: () => void;
  rightScrollRef: RefObject<HTMLDivElement | null>;
}

export function EditorSidebars({
  children,
  seoPanel,
  designPanel,
  instanceFields,
  onStyleChange,
  showLeftPanel,
  showRightPanel,
  leftTab,
  setLeftTab,
  onAdd,
  onClearSelection,
  rightScrollRef,
}: SidebarProps) {
  const {
    isLocked,
    sections,
    selectedSectionId: selectedId,
    selectedSectionIds: selectedIds,
    selectedFieldKey,
    onSectionSelect,
    onRemoveSection,
    onAddChild,
    onSectionReorder,
    onReorderChildren,
    onMoveToContainer,
    onReplaceEmptySlot,
    onPropsChange,
    onNameChange,
  } = useEditorContext();
  const selectedSection = selectedId ? findSectionById(sections, selectedId) : null;
  const language = useUIStore((state) => state.language);
  const tr = t(language).editor;
  const vi = language === 'vi';
  return (
    <div
      className="workbench-body flex flex-1 min-h-0 overflow-hidden relative"
      style={{ height: `calc(100dvh - ${HEADER_H}px)` }}
    >
      {/* LEFT: Layers / SEO */}
      {showLeftPanel && (
        <Tabs.Root asChild value={leftTab} onValueChange={(tab) => setLeftTab(tab as LeftTab)}>
          <aside
            className="shrink-0 border-r border-[var(--color-border)] bg-[var(--color-surface)] flex flex-col"
            style={{ width: LAYERS_WIDTH }}
          >
            <Tabs.List
              aria-label={vi ? 'Thiết kế trang' : 'Page design'}
              className="flex border-b border-[var(--color-border)] shrink-0"
              style={{ height: HEADER_H }}
            >
              {(
                [
                  { key: 'sections' as LeftTab, label: tr.tabs.layers, icon: Layers },
                  ...(designPanel
                    ? [
                        { key: 'design' as LeftTab, label: vi ? 'Chung' : 'Shared', icon: Component },
                        { key: 'settings' as LeftTab, label: 'SEO', icon: Globe },
                      ]
                    : []),
                ] as const
              ).map(({ key, label, icon: Icon }) => (
                <Tabs.Trigger
                  key={key}
                  value={key}
                  className={clsx(
                    'flex-1 flex cursor-pointer items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-colors border-b-2 focus-visible:-outline-offset-2',
                    leftTab === key
                      ? 'text-[var(--color-text)] border-[var(--color-text)]'
                      : 'text-[var(--color-text-faint)] border-transparent hover:text-[var(--color-text)]',
                  )}
                >
                  <Icon size={13} /> {label}
                </Tabs.Trigger>
              ))}
            </Tabs.List>

            <Tabs.Content value="sections" className="flex-1 min-h-0" tabIndex={-1}>
              <ScrollArea aria-label={tr.tabs.layers} className="h-full" viewportClassName="p-1.5">
                <LayersPanel
                  sections={sections}
                  selectedIds={selectedIds}
                  onSelect={onSectionSelect}
                  onDelete={onRemoveSection}
                  onAddClick={onAdd}
                  onAddChild={onAddChild}
                  onReorder={onSectionReorder}
                  onReorderChildren={onReorderChildren}
                  onMoveToContainer={onMoveToContainer}
                  onReplaceEmptySlot={onReplaceEmptySlot}
                />
              </ScrollArea>
            </Tabs.Content>
            {designPanel && (
              <Tabs.Content value="design" className="flex-1 min-h-0" tabIndex={-1}>
                <ScrollArea
                  aria-label={vi ? 'Thiết kế chung' : 'Shared design'}
                  className="h-full"
                  viewportClassName="p-3"
                >
                  {designPanel}
                </ScrollArea>
              </Tabs.Content>
            )}
            <Tabs.Content value="settings" className="flex-1 min-h-0" tabIndex={-1}>
              <ScrollArea aria-label={tr.tabs.settings} className="h-full" viewportClassName="p-3">
                {seoPanel}
              </ScrollArea>
            </Tabs.Content>

            <div className="px-3 py-2 border-t border-[var(--color-border)] text-xs text-[var(--color-text-muted)] shrink-0 flex justify-between">
              <span>
                {sections.length} {vi ? 'lớp gốc' : 'root layers'}
              </span>
              <span>
                {componentRegistry.getAll().filter((entry) => !entry.isInternal).length}{' '}
                {vi ? 'loại block' : 'block types'}
              </span>
            </div>
          </aside>
        </Tabs.Root>
      )}

      {children}
      {/* RIGHT: Props Editor */}
      {showRightPanel && (
        <aside
          className="shrink-0 border-l border-[var(--color-border)] bg-[var(--color-surface)] flex flex-col"
          style={{ width: PROPERTIES_WIDTH }}
        >
          <div
            className="shrink-0 flex items-center justify-between px-4 border-b border-[var(--color-border)]"
            style={{ height: HEADER_H }}
          >
            {selectedSection ? (
              <div className="flex items-center gap-2 min-w-0">
                <Settings size={13} className="text-[var(--color-text)] font-semibold shrink-0" />
                <span className="text-xs font-semibold text-[var(--color-text)] truncate">
                  {componentRegistry.getEntry(selectedSection.type)?.displayName ?? selectedSection.type}
                </span>
                {selectedId && findParent(sections, selectedId)?.parent && (
                  <span className="text-[10px] text-[var(--color-text-faint)] font-mono">
                    {tr.selectionPanel.child}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-xs text-[var(--color-text-faint)]">{tr.selectionPanel.noSelection}</span>
            )}
            <Button
              title={vi ? 'Bỏ chọn' : 'Clear selection'}
              onClick={onClearSelection}
              className="p-1 rounded text-[var(--color-text-faint)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)] transition-all shrink-0"
            >
              <X size={13} />
            </Button>
          </div>

          <ScrollArea
            aria-label={vi ? 'Thuộc tính' : 'Properties'}
            viewportRef={rightScrollRef}
            className="flex-1"
            viewportClassName="p-4 [&>div]:min-h-full"
          >
            {selectedSection ? (
              <div>
                {isLocked(selectedSection.id) && (
                  <p className="flex items-center gap-2 text-xs mb-3">
                    <Lock size={13} />
                    {vi ? 'Mở khóa trong bảng Lớp để sửa' : 'Unlock in Layers to edit'}
                  </p>
                )}
                <div
                  inert={isLocked(selectedSection.id)}
                  className={isLocked(selectedSection.id) ? 'opacity-60' : ''}
                >
                  {instanceFields ?? (
                    <SmartPropEditor
                      section={selectedSection}
                      onStyleChange={(key, value) => onStyleChange(selectedSection.id, key, value)}
                      bindings={selectedSection.bindings}
                      key={selectedSection.id}
                      sectionId={selectedSection.id}
                      sectionName={selectedSection.name}
                      sectionType={selectedSection.type}
                      props={selectedSection.props || {}}
                      focusFieldKey={selectedFieldKey}
                      onChange={(newProps) => onPropsChange(selectedSection.id, newProps)}
                      onNameChange={(name) => onNameChange(selectedSection.id, name)}
                    />
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center py-16">
                <div className="w-12 h-12 rounded-sm bg-[var(--color-surface-2)] flex items-center justify-center mb-3">
                  <Settings size={20} className="text-[var(--color-text-faint)]" />
                </div>
                <p className="text-sm text-[var(--color-text-faint)] font-medium">
                  {tr.selectionPanel.noSelection}
                </p>
                <p className="text-xs text-[var(--color-text-muted)] mt-1">{tr.selectionPanel.clickToEdit}</p>
                <p className="text-xs text-[var(--color-text)] font-semibold/50 mt-3 text-center leading-relaxed">
                  {tr.selectionPanel.clickTextImages}
                </p>
              </div>
            )}
          </ScrollArea>
        </aside>
      )}
    </div>
  );
}
