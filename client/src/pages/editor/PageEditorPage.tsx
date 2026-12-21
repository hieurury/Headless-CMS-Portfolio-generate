import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { usePageStore } from '../../features/pages/pageStore';
import { usePortfolioStore } from '../../features/portfolios/portfolioStore';
import { useLayoutHistory } from '../../features/editor/useLayoutHistory';
import {
  changeProps,
  deleteBlock,
  moveBlock,
  reorderBlocks,
  insertBlock,
} from '../../features/editor/commands';
import { EditorProvider } from '../../core/context/EditorContext';
import { useEditorSave } from '../../features/editor/useEditorSave';
import { useEditorShortcuts } from '../../features/editor/useEditorShortcuts';
import { useInsertionTarget } from '../../features/editor/useInsertionTarget';
import { FloatingControlPanel } from '../../components/editor/FloatingControlPanel';
import { AddSectionPanel } from './components/AddSectionPanel';
import { AiGeneratePanel } from './components/AiGeneratePanel';
import { BlockContextMenu } from './components/BlockContextMenu';
import { PageSettingsModal } from './components/PageSettingsModal';
import type { ContextMenuState } from './components/BlockContextMenu';
import type { LayoutSection, PageLayout } from '../../core/types/layout.types';
import { Loader2 } from 'lucide-react';
import { EditorSplitView } from './components/EditorSplitView';
import { EditorViewport } from './components/EditorViewport';
import { arrayMove } from '@dnd-kit/sortable';
import {
  findSectionById,
  addChildToSection,
  replaceSection,
  updateSectionName,
  findParent,
  cloneSection,
  insertSectionAfter,
} from '../../core/utils/layoutUtils';
import { makeEmptySlot } from '../../core/renderer/dropTargets';
import { useGridCommands } from '../../features/editor/useGridCommands';
import { buildSection } from '../../features/editor/sections';

import { SeoSettingsPanel } from './components/SeoSettingsPanel';
import { EditorToolbar } from './components/EditorToolbar';
import { DynamicDialog } from '../../features/dynamic/DynamicDialog';
import { EditorSidebars, type LeftTab } from './components/EditorSidebars';

export function PageEditorPage() {
  const { portfolioId, pageId } = useParams<{ portfolioId: string; pageId: string }>();
  if (!portfolioId || !pageId) return null;
  return <PageEditor key={portfolioId + '/' + pageId} portfolioId={portfolioId} pageId={pageId} />;
}

// A new page starts a fresh editing session, including its upload queue and history.
function PageEditor({ portfolioId, pageId }: { portfolioId: string; pageId: string }) {
  const { current: storedPage, fetchOne, isLoading, error } = usePageStore();
  const { current: portfolio, fetchOne: fetchPortfolio } = usePortfolioStore();

  // ── Draft ──────────────────────────────────────────────────────────
  // Selected section id (works at any depth)
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const selectedId = selectedIds.length === 1 ? selectedIds[0] : null;
  const setSelectedId = useCallback((val: string | null | ((prev: string | null) => string | null)) => {
    setSelectedIds((prev) => {
      const prevId = prev.length === 1 ? prev[0] : null;
      const nextId = typeof val === 'function' ? val(prevId) : val;
      return nextId ? [nextId] : [];
    });
  }, []);
  const [pointerMode, setPointerMode] = useState<'normal' | 'select'>('normal');
  const [selectedFieldKey, setSelectedFieldKey] = useState<string | null>(null);

  // ── Preview / Edit mode ────────────────────────────────────────────
  const [previewMode, setPreviewMode] = useState(false);

  // ── Panel state ────────────────────────────────────────────────────
  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const { target: insertionTarget, openAddPanel, closeAddPanel } = useInsertionTarget();
  const [leftTab, setLeftTab] = useState<LeftTab>('sections');

  // ── AI Panel state ─────────────────────────────────────────
  const [showAiPanel, setShowAiPanel] = useState(false);
  // ── Context Menu state ──────────────────────────────────────────────
  const [contextMenuState, setContextMenuState] = useState<ContextMenuState | null>(null);

  // ── Page Settings Modal state ───────────────────────────────────────
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showData, setShowData] = useState(false);

  const rightScrollRef = useRef<HTMLDivElement>(null);

  // Ignore store snapshots cached by the dashboard or another editor session.
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let active = true;
    void fetchOne(portfolioId, pageId).then(() => {
      if (active) setLoaded(true);
    });
    void fetchPortfolio(portfolioId);
    return () => {
      active = false;
    };
  }, [portfolioId, pageId, fetchOne, fetchPortfolio]);

  // -- Sync draft when page loads ---------------------------------------------
  const { draftLayout, history, future, changed, load, updateLayout, handleUndo, handleRedo, markSaved } =
    useLayoutHistory();
  const {
    pendingUploads,
    setPendingUpload,
    removePendingUpload,
    isDirty,
    operation,
    editablePage: page,
    editMeta,
    saveSettings,
    handlePublish,
    handleDiscard,
    savedFeedback,
    handleSave,
  } = useEditorSave({
    page: loaded ? storedPage : null,
    portfolioId,
    pageId,
    draftLayout,
    changed,
    markSaved,
    resetEditor(layout) {
      load(layout);
      setSelectedId(null);
      setSelectedFieldKey(null);
      setContextMenuState(null);
      closeAddPanel();
      setShowSettingsModal(false);
    },
  });
  useEditorShortcuts({
    disabled: showSettingsModal || showData || !!operation,
    handleSave,
    handleUndo,
    handleRedo,
  });

  const initializedPageId = useRef<string | null>(null);

  useEffect(() => {
    if (page && page._id === pageId && initializedPageId.current !== page._id) {
      initializedPageId.current = page._id;
      const layout = page.layout;
      load(layout);
      setSelectedId(null);
      setSelectedFieldKey(null);
      if (layout.sections.length === 0) {
        setShowLeftPanel(false);
        setShowRightPanel(false);
      } else {
        setShowLeftPanel(true);
        setShowRightPanel(true);
      }
    }
  }, [page, pageId, load, setSelectedId]);

  // -- Scroll Preview to Selected Block ---------------------------------------
  useEffect(() => {
    if (selectedId && !previewMode) {
      const t = setTimeout(() => {
        const el = document.getElementById(selectedId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 50);
      return () => clearTimeout(t);
    }
  }, [selectedId, previewMode]);

  // ── Listen for cms:openContextMenu ────────────────────────────────────────
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<ContextMenuState>).detail;

      setContextMenuState(detail);
      // Ensure we select the section so properties update in real-time correctly
      if (detail.sectionId !== selectedId) {
        setSelectedId(detail.sectionId);
      }
    };
    window.addEventListener('cms:openContextMenu', handler);
    return () => window.removeEventListener('cms:openContextMenu', handler);
  }, [selectedId]);

  // ── Listen for cms:addEmptySlot — "+" button on container control ──
  // For non-columns containers: adds an _empty placeholder child.
  useEffect(() => {
    const handler = (e: Event) => {
      const { parentId } = (e as CustomEvent<{ parentId: string }>).detail;
      updateLayout((layout) => {
        const slot = makeEmptySlot();
        return {
          ...layout,
          sections: addChildToSection(layout.sections, parentId, slot),
        };
      });
    };
    window.addEventListener('cms:addEmptySlot', handler);
    return () => window.removeEventListener('cms:addEmptySlot', handler);
  }, [updateLayout]);
  useGridCommands(updateLayout);

  const handleAddTemplate = useCallback(
    (tree: LayoutSection) => {
      if (!insertionTarget) return;
      const { parentId, index } = insertionTarget;
      updateLayout((layout) => insertBlock(layout, tree, parentId, index));
      setSelectedId(tree.id);
      if (!parentId) setLeftTab('sections');
      setSelectedFieldKey(null);
      rightScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [insertionTarget, updateLayout, setSelectedId],
  );

  const handleAddSection = useCallback(
    (type: string) => handleAddTemplate(buildSection(type)),
    [handleAddTemplate],
  );

  // ── Top-level reorder ──────────────────────────────────────────────
  const handleTopLevelReorder = useCallback(
    (oldIndex: number, newIndex: number) => {
      updateLayout((layout) => ({
        ...layout,
        sections: arrayMove(layout.sections, oldIndex, newIndex),
      }));
    },
    [updateLayout],
  );

  // ── Remove any section (by id, any depth) ─────────────────────────
  const handleRemoveSections = useCallback(
    (ids: string[]) => {
      updateLayout((layout) => ids.reduce(deleteBlock, layout));
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
    },
    [updateLayout],
  );
  const handleRemoveSection = useCallback((id: string) => handleRemoveSections([id]), [handleRemoveSections]);

  // ── Paste a section ───────────────────────────────────────────────────
  const handlePasteSection = useCallback(
    (targetId: string, sectionToPaste: LayoutSection) => {
      const newSection = cloneSection(sectionToPaste);
      updateLayout((layout) => {
        // Check if the focused target is a container with an empty slot
        const targetSection = findSectionById(layout.sections, targetId);
        if (!targetSection) return layout;
        const parent = findParent(layout.sections, targetId)?.parent;
        if (parent && (parent.type === 'rows' || parent.type === 'columns'))
          return insertBlock(layout, newSection, parent.id);
        if (targetSection.children) {
          const emptySlotIndex = targetSection.children.findIndex((c) => c && c.type === '_empty');
          if (emptySlotIndex !== -1) {
            const emptySlotId = targetSection.children[emptySlotIndex].id;
            const newSections = replaceSection(layout.sections, emptySlotId, newSection);
            return { ...layout, sections: newSections };
          }
        }

        // Default: insert after the target
        const newSections = insertSectionAfter(layout.sections, targetId, newSection);
        return { ...layout, sections: newSections };
      });
      setSelectedId(newSection.id);
    },
    [updateLayout],
  );

  // ── Listen for cms:pasteSection ───────────────────────────────────────────
  useEffect(() => {
    const handler = (e: CustomEvent<{ targetId: string; pastedData: any }>) => {
      if (e.detail && e.detail.targetId && e.detail.pastedData) {
        handlePasteSection(e.detail.targetId, e.detail.pastedData);
      }
    };
    window.addEventListener('cms:pasteSection', handler as EventListener);
    return () => window.removeEventListener('cms:pasteSection', handler as EventListener);
  }, [handlePasteSection]);

  // ── Move a section into a container (or to top level if containerId is null) ──
  const handleMoveToContainer = useCallback(
    (id: string, target: string | null, index?: number) =>
      updateLayout((layout) => moveBlock(layout, id, target, index)),
    [updateLayout],
  );

  // ── Reorder children within a container ───────────────────────────
  const handleReorderChildren = useCallback(
    (parentId: string, oldIndex: number, newIndex: number) => {
      updateLayout((layout) => reorderBlocks(layout, parentId, oldIndex, newIndex));
    },
    [updateLayout],
  );

  // ── Replace an _empty slot with a dragged block ───────────────────────────
  // Called by EditorCanvas (or LayersPanel) when a block is dropped onto an _empty slot.
  // We simply remove the block from its old location and put it where the slot was.
  const handleReplaceEmptySlot = useCallback(
    (id: string, slot: string) => updateLayout((layout) => moveBlock(layout, id, slot)),
    [updateLayout],
  );

  const handlePropsChange = useCallback(
    (id: string, props: Record<string, unknown>) => {
      const keys = Object.keys(props);
      const group =
        keys.length === 1 && !['rows', 'columns'].includes(keys[0])
          ? JSON.stringify([id, keys[0]])
          : undefined;
      updateLayout((layout) => changeProps(layout, id, props), group);
    },
    [updateLayout],
  );

  // ── Name change (by section id, any depth) ────────────────────────
  const handleNameChange = useCallback(
    (sectionId: string, name: string) => {
      updateLayout(
        (layout) => ({
          ...layout,
          sections: updateSectionName(layout.sections, sectionId, name),
        }),
        'name:' + sectionId,
      );
    },
    [updateLayout],
  );

  // ── AI layout replace ─────────────────────────────────────────────
  const handleAiLayout = (layout: PageLayout) => {
    updateLayout(() => layout);
    setSelectedId(null);
    setSelectedFieldKey(null);
    setLeftTab('sections');
  };

  // ── Selection from preview ─────────────────────────────────────────
  const handleSectionSelect = useCallback(
    (id: string | null, multi?: boolean) => {
      if (multi && id) {
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
      } else {
        setSelectedId(id);
      }
      setSelectedFieldKey(null);
      setTimeout(() => rightScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' }), 80);
    },
    [setSelectedId],
  );

  const handleFieldSelect = useCallback((sectionId: string, fieldKey: string) => {
    setSelectedId(sectionId);
    setSelectedFieldKey(fieldKey);
  }, []);

  // ── Global click outside to deselect ─────────────────────────────────────
  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-editor-chrome]')) return;
      if (target.closest('aside')) return;
      if (target.closest('header')) return;

      // If a block is selected, check if we clicked inside it
      if (selectedId) {
        const activeBlock = document.querySelector('.cms-block.z-10');
        if (activeBlock && activeBlock.contains(target)) {
          return; // Clicked inside the active block, do nothing
        }
      }

      // If we clicked on the canvas area (including other blocks or empty space)
      if (target.closest('.editor-preview-container')) {
        handleSectionSelect(null);
      }
    };

    // Use mousedown to trigger before focus/blur events
    window.addEventListener('mousedown', handleGlobalClick);
    return () => window.removeEventListener('mousedown', handleGlobalClick);
  }, [handleSectionSelect, selectedId]);

  if (page?._id !== pageId && error && !isLoading) return <div role="alert">{error}</div>;
  if (page?._id !== pageId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 size={36} className="animate-spin text-[var(--color-text)] font-semibold" />
      </div>
    );
  }

  return (
    <>
      <EditorSplitView
        showAiPanel={showAiPanel}
        onClose={() => setShowAiPanel(false)}
        assistant={
          <AiGeneratePanel
            portfolioId={portfolioId}
            pageId={pageId}
            currentLayout={draftLayout}
            onLayoutGenerated={handleAiLayout}
          />
        }
      >
        <EditorProvider
          value={{
            isEditorMode: true,
            previewMode,
            pointerMode,
            selectedSectionId: selectedId,
            selectedSectionIds: selectedIds,
            selectedFieldKey,
            sections: draftLayout.sections,
            onSectionSelect: handleSectionSelect,
            onFieldSelect: handleFieldSelect,
            onPointerModeChange: setPointerMode,
            onTogglePreviewMode: () => setPreviewMode((p) => !p),
            onSectionReorder: handleTopLevelReorder,
            onAddChild: openAddPanel,
            onRemoveSections: handleRemoveSections,
            onRemoveSection: handleRemoveSection,
            onMoveToContainer: handleMoveToContainer,
            onReorderChildren: handleReorderChildren,
            onReplaceEmptySlot: handleReplaceEmptySlot,
            onPropsChange: handlePropsChange,
            onNameChange: handleNameChange,
            pendingUploads,
            setPendingUpload,
            removePendingUpload,
          }}
        >
          {/* Floating control panel */}
          {!previewMode && <FloatingControlPanel />}

          {/* Editor column wrapper */}
          <div
            inert={operation === 'discard' || operation === 'publish'}
            className="flex flex-col bg-[var(--color-bg)]"
            style={{ height: '100dvh', overflow: 'hidden', minWidth: 0 }}
          >
            <EditorToolbar
              portfolioId={portfolioId}
              portfolioTitle={portfolio?.title}
              pageTitle={page?.title}
              canUndo={history.length > 0}
              canRedo={future.length > 0}
              onUndo={handleUndo}
              onRedo={handleRedo}
              showAiPanel={showAiPanel}
              onToggleAi={() => setShowAiPanel((p) => !p)}
              onAdd={() => openAddPanel()}
              onSettings={() => setShowSettingsModal(true)}
              onData={() => setShowData(true)}
              onSave={handleSave}
              isDirty={isDirty}
              operation={operation}
              isPublished={page.isPublished}
              hasDraft={!!page.draft}
              onPublish={() => void handlePublish(!portfolio?.isPublished)}
              onDiscard={() => void handleDiscard()}
              savedFeedback={savedFeedback}
            />
            <EditorSidebars
              seoPanel={<SeoSettingsPanel title={page.title} meta={page.meta} onChange={editMeta} />}
              showLeftPanel={showLeftPanel}
              showRightPanel={showRightPanel}
              onToggleLeft={() => setShowLeftPanel((p) => !p)}
              onToggleRight={() => setShowRightPanel((p) => !p)}
              leftTab={leftTab}
              setLeftTab={setLeftTab}
              onAdd={() => openAddPanel()}
              onClearSelection={() => handleSectionSelect(null)}
              rightScrollRef={rightScrollRef}
            >
              <EditorViewport
                portfolioId={portfolioId}
                pageId={pageId}
                page={page}
                draftLayout={draftLayout}
                onSelect={setSelectedIds}
                onLayoutGenerated={handleAiLayout}
                onAdd={() => openAddPanel()}
              />
            </EditorSidebars>
            {/* Add Panel Modal */}
            {insertionTarget && (
              <AddSectionPanel
                onAdd={handleAddSection}
                onAddTemplate={handleAddTemplate}
                onClose={closeAddPanel}
                addingToContainer={insertionTarget.parentId !== null}
              />
            )}

            {/* Context Menu */}
            <BlockContextMenu
              state={contextMenuState}
              onClose={() => setContextMenuState(null)}
              onRemove={handleRemoveSection}
              onPaste={handlePasteSection}
            />
          </div>
          {/* end editor column */}
        </EditorProvider>
      </EditorSplitView>

      {/* Page Settings Modal */}
      {showData && (
        <DynamicDialog
          projectId={portfolioId}
          pageId={pageId}
          pageSlug={page.slug}
          layout={draftLayout}
          selectedId={selectedId}
          onClose={() => setShowData(false)}
          onApply={(id, apply) => {
            updateLayout(apply);
            setSelectedId(id);
            setSelectedFieldKey(null);
            setShowLeftPanel(true);
            setShowData(false);
          }}
        />
      )}
      {showSettingsModal && (
        <PageSettingsModal
          page={page}
          isSaving={operation === 'save'}
          onSave={saveSettings}
          onClose={() => setShowSettingsModal(false)}
        />
      )}
    </>
  );
}
