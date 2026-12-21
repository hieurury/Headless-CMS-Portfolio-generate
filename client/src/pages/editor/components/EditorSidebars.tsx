import type { ReactNode, RefObject } from 'react';
import { Layers, Globe, Settings, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { componentRegistry } from '../../../core/registry/ComponentRegistry';
import { useEditorContext } from '../../../core/context/EditorContext';
import { findParent, findSectionById } from '../../../core/utils/layoutUtils';
import { LayersPanel } from './LayersPanel';
import { SeoSettingsPanel } from './SeoSettingsPanel';
import { SmartPropEditor } from './SmartPropEditor';
import { useUIStore } from '../../../store/uiStore';
import { t } from '../../../i18n';
import clsx from 'clsx';
import { HEADER_H, LAYERS_WIDTH, PROPERTIES_WIDTH } from './editorDimensions';

export type LeftTab = 'sections' | 'settings';

interface SidebarProps {
  children: ReactNode;
  showLeftPanel: boolean;
  showRightPanel: boolean;
  onToggleLeft: () => void;
  onToggleRight: () => void;
  leftTab: LeftTab;
  setLeftTab: (tab: LeftTab) => void;
  onAdd: () => void;
  onClearSelection: () => void;
  rightScrollRef: RefObject<HTMLDivElement | null>;
}

export function EditorSidebars({
  children,
  showLeftPanel,
  showRightPanel,
  onToggleLeft,
  onToggleRight,
  leftTab,
  setLeftTab,
  onAdd,
  onClearSelection,
  rightScrollRef,
}: SidebarProps) {
  const {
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
  const tr = t(useUIStore((state) => state.language)).editor;
  return (
    <div
      className="flex flex-1 min-h-0 overflow-hidden relative"
      style={{ height: `calc(100dvh - ${HEADER_H}px)` }}
    >
      {/* Left panel toggle button */}
      <button
        onClick={onToggleLeft}
        title={tr.topbar.toggleLeftPanel}
        className="absolute left-0 top-1/2 z-50 p-2 drop-shadow-md text-[var(--color-text-faint)] hover:text-[var(--color-text)] transition-all flex items-center justify-center cursor-pointer"
        style={{
          transform: `translateY(-50%) translateX(${showLeftPanel ? LAYERS_WIDTH + 'px' : '0'})`,
        }}
      >
        {showLeftPanel ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
      </button>

      {/* Right panel toggle button */}
      <button
        onClick={onToggleRight}
        title={tr.topbar.toggleRightPanel}
        className="absolute right-0 top-1/2 z-50 p-2 drop-shadow-md text-[var(--color-text-faint)] hover:text-[var(--color-text)] transition-all flex items-center justify-center cursor-pointer"
        style={{
          transform: `translateY(-50%) translateX(${showRightPanel ? -PROPERTIES_WIDTH + 'px' : '0'})`,
        }}
      >
        {showRightPanel ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
      </button>

      {/* LEFT: Layers / SEO */}
      {showLeftPanel && (
        <aside
          className="shrink-0 border-r border-[var(--color-border)] bg-[var(--color-surface)] flex flex-col"
          style={{ width: LAYERS_WIDTH }}
        >
          <div className="flex border-b border-[var(--color-border)] shrink-0" style={{ height: HEADER_H }}>
            {(
              [
                { key: 'sections' as LeftTab, label: tr.tabs.layers, icon: Layers },
                { key: 'settings' as LeftTab, label: tr.tabs.settings, icon: Globe },
              ] as const
            ).map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setLeftTab(key)}
                className={clsx(
                  'flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-all border-b-2',
                  leftTab === key
                    ? 'text-[var(--color-text)] border-[var(--color-text)]'
                    : 'text-[var(--color-text-faint)] border-transparent hover:text-[var(--color-text)]',
                )}
              >
                <Icon size={13} /> {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain p-3 space-y-2">
            {leftTab === 'sections' && (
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
            )}
            {leftTab === 'settings' && <SeoSettingsPanel />}
          </div>

          <div className="px-3 py-2 border-t border-[var(--color-border)] text-xs text-slate-700 shrink-0 flex justify-between">
            <span>{sections.length} top-level</span>
            <span>{componentRegistry.getTypes().length} types</span>
          </div>
        </aside>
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
            <button
              onClick={onClearSelection}
              className="p-1 rounded text-[var(--color-text-faint)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)] transition-all shrink-0"
            >
              <X size={13} />
            </button>
          </div>

          <div ref={rightScrollRef} className="flex-1 overflow-y-auto overscroll-contain p-4">
            {selectedSection ? (
              <SmartPropEditor
                key={selectedSection.id}
                sectionId={selectedSection.id}
                sectionName={selectedSection.name}
                sectionType={selectedSection.type}
                props={selectedSection.props || {}}
                focusFieldKey={selectedFieldKey}
                onChange={(newProps) => onPropsChange(selectedSection.id, newProps)}
                onNameChange={(name) => onNameChange(selectedSection.id, name)}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center py-16">
                <div className="w-12 h-12 rounded-sm bg-[var(--color-surface-2)] flex items-center justify-center mb-3">
                  <Settings size={20} className="text-[var(--color-text-faint)]" />
                </div>
                <p className="text-sm text-[var(--color-text-faint)] font-medium">
                  {tr.selectionPanel.noSelection}
                </p>
                <p className="text-xs text-slate-700 mt-1">{tr.selectionPanel.clickToEdit}</p>
                <p className="text-xs text-[var(--color-text)] font-semibold/50 mt-3 text-center leading-relaxed">
                  {tr.selectionPanel.clickTextImages}
                </p>
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
