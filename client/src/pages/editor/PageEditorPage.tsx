import { LogicDialog } from '../../features/logic/LogicDialog';
import { appendQuiz } from '../../features/logic/quiz';
import { logicIssues } from '@cms/layout-core/logic';
import { componentRegistry } from '../../core/registry/ComponentRegistry';
import { useAlertStore } from '../../store/alertStore';
import { instanceType, type Master } from '@cms/layout-core/design';
import { useProjectDesign } from '../../features/design/useProjectDesign';
import { DesignPanel, InstanceFields } from '../../features/design/DesignPanel';
import { useMasterEditor } from '../../features/design/useMasterEditor';
import { DesignContext } from '../../features/design/DesignContext';
import { useUIStore } from '../../store/uiStore';
import { Input } from '../../components/ui/fields';
import { Button } from '../../components/ui/primitives';
import { TooltipProvider } from '../../components/ui/primitives';
import { breakpointAt } from '@cms/layout-core/responsive';
import { changeStyle } from '../../features/editor/styleCommands';
import { FrameContext } from '../../core/renderer/responsive';
import { frameWidths } from './components/useCanvasView';
import { useBlockTools, useBlockActions } from '../../features/editor/useBlockTools';
import { EditorBreadcrumb } from './components/EditorBreadcrumb';
import './components/workbench.css';
import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { PublishReview } from '../../features/publishing/PublishReview';
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges';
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
  replaceSection,
  findSectionById,
  addChildToSection,
  updateSectionName,
  findParent,
} from '../../core/utils/layoutUtils';
import { makeEmptySlot } from '../../core/renderer/dropTargets';
import { useGridCommands } from '../../features/editor/useGridCommands';
import type { Destination } from './components/insertLibrary';

import { SeoSettingsPanel } from './components/SeoSettingsPanel';
import { EditorToolbar } from './components/EditorToolbar';
import { DynamicDialog } from '../../features/dynamic/DynamicDialog';
import { TemplateDialog } from '../../features/templates/TemplateDialog';
import { selectionRoots } from '../../features/editor/treeActions';
import { nodesOf } from '../../features/dynamic/model';
import { copyTemplate } from '@cms/layout-core/template';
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
  const [frameWidth, setFrameWidth] = useState(frameWidths.desktop);
  const widthMode = breakpointAt(frameWidth);
  const [previewMode, setPreviewMode] = useState(false);

  // ── Panel state ────────────────────────────────────────────────────
  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const { target: insertionTarget, openAddPanel, closeAddPanel } = useInsertionTarget();
  const [params] = useSearchParams();
  const [leftTab, setLeftTab] = useState<LeftTab>(() => {
    const panel = params.get('panel');
    return panel === 'settings' || panel === 'design' ? panel : 'sections';
  });
  const [reviewing, setReviewing] = useState(false);

  // ── AI Panel state ─────────────────────────────────────────
  const [showAiPanel, setShowAiPanel] = useState(false);
  // ── Context Menu state ──────────────────────────────────────────────
  const [contextMenuState, setContextMenuState] = useState<ContextMenuState | null>(null);

  // ── Page Settings Modal state ───────────────────────────────────────
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showData, setShowData] = useState(false);
  const [showLogic, setShowLogic] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);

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
  const vi = useUIStore((state) => state.language === 'vi');
  const project = useProjectDesign(portfolioId);
  const master = useMasterEditor(project);
  const pageHistory = useLayoutHistory();
  const { changed, load, markSaved } = pageHistory;
  const { draftLayout, history, future, handleUndo, handleRedo } = master.item ? master.history : pageHistory;
  const pageTools = useBlockTools(pageHistory.draftLayout, pageHistory.updateLayout);
  const masterTools = useBlockTools(master.history.draftLayout, master.history.updateLayout);
  const tools = master.item ? masterTools : pageTools;
  const selected = selectedId ? findSectionById(draftLayout.sections, selectedId) : null;
  const editingId = master.item?.id;
  const lastEdit = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!editingId && lastEdit.current) {
      setLeftTab('design');
      setSelectedId(null);
      setSelectedFieldKey(null);
      setPreviewMode(false);
      setShowLeftPanel(true);
      setShowRightPanel(true);
    }
    lastEdit.current = editingId;
  }, [editingId, setSelectedId]);
  const { updateLayout, containsLock, isLocked, isHidden, warnLocked } = tools;
  useEffect(() => {
    setSelectedIds((ids) => {
      const present = ids.filter((id) => findSectionById(draftLayout.sections, id));
      return ids.length === present.length ? ids : present;
    });
  }, [draftLayout]);
  const pageSave = useEditorSave({
    page: loaded ? storedPage : null,
    portfolioId,
    pageId,
    draftLayout: pageHistory.draftLayout,
    changed,
    markSaved,
    resetEditor(layout) {
      pageTools.resetTools();
      load(layout);
      setSelectedId(null);
      setSelectedFieldKey(null);
      setContextMenuState(null);
      closeAddPanel();
      setShowSettingsModal(false);
    },
  });
  const { pendingUploads, setPendingUpload, removePendingUpload } = master.item ? master.queue : pageSave;
  const {
    isDirty,
    operation,
    editablePage: page,
    editMeta,
    saveSettings,
    handlePublish,
    handleDiscard,
    savedFeedback,
  } = pageSave;
  const guard = useUnsavedChanges({
    dirty: isDirty || project.dirty || master.dirty,
    busy: !!operation || project.busy || master.saving,
  });
  const handleSave = master.item
    ? master.save
    : async () => {
        if (project.dirty) {
          setShowLeftPanel(true);
          setLeftTab('design');
          if (!(await project.write(false))) return;
        }
        await pageSave.handleSave();
      };
  const openMaster = (item: Master) => {
    if (operation || project.busy) return;
    setPreviewMode(false);
    setShowAiPanel(false);
    setShowLeftPanel(true);
    setShowRightPanel(true);
    setLeftTab('sections');
    setSelectedId(item.root.id);
    setSelectedFieldKey(null);
    masterTools.resetTools();
    master.open(item);
  };
  const replaceSelected = (node: LayoutSection) => {
    if (!selected || containsLock(selected.id)) return;
    const detached = selected.type === instanceType && node.type !== instanceType;
    updateLayout((layout) => ({
      ...layout,
      sections: replaceSection(layout.sections, selected.id, node),
      ...(detached && selected.props.componentId === project.design.headerId && { hideHeader: true }),
      ...(detached && selected.props.componentId === project.design.footerId && { hideFooter: true }),
    }));
    setSelectedId(node.id);
    setSelectedFieldKey(null);
    setShowRightPanel(true);
  };
  const initializedPageId = useRef<string | null>(null);

  useEffect(() => {
    if (page && page._id === pageId && initializedPageId.current !== page._id) {
      initializedPageId.current = page._id;
      const layout = page.layout;
      load(layout);
      setSelectedId(null);
      setSelectedFieldKey(null);
      if (layout.sections.length === 0 && leftTab === 'sections') {
        setShowLeftPanel(false);
        setShowRightPanel(false);
      } else {
        setShowLeftPanel(true);
        setShowRightPanel(true);
      }
    }
  }, [page, pageId, load, setSelectedId, leftTab]);

  // -- Scroll Preview to Selected Block ---------------------------------------
  useEffect(() => {
    if (selectedId && !previewMode) {
      const t = setTimeout(() => {
        const el = document.querySelector<HTMLElement>('[data-block-id="' + CSS.escape(selectedId) + '"]');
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
      setSelectedFieldKey(null);

      setContextMenuState(detail);
      // Ensure we select the section so properties update in real-time correctly
      if (!selectedIds.includes(detail.sectionId)) {
        setSelectedId(detail.sectionId);
      }
    };
    window.addEventListener('cms:openContextMenu', handler);
    return () => window.removeEventListener('cms:openContextMenu', handler);
  }, [selectedIds, setSelectedId]);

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
    (tree: LayoutSection, target: Destination | null = insertionTarget) => {
      if (!target) return false;
      let { parentId } = target;
      const { index } = target;
      // A click adds a field to the selected form. An explicit drop always wins.
      if (target === insertionTarget && !parentId && selected && tree.type !== 'form' &&
          componentRegistry.getEntry(tree.type)?.category === 'forms' && tree.type !== 'list-control') {
        const container = selected.type === 'form' ? selected : findParent(draftLayout.sections, selected.id)?.parent;
        if (container?.type === 'form') parentId = container.id;
      }
      if (parentId && isLocked(parentId)) {
        warnLocked();
        return false;
      }
      const next = insertBlock(draftLayout, tree, parentId, index);
      if (next === draftLayout) return false;
      updateLayout(() => next);
      setSelectedId(tree.id);
      setShowLeftPanel(true);
      setShowRightPanel(true);
      if (!parentId) setLeftTab('sections');
      setSelectedFieldKey(null);
      rightScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return true;
    },
    [insertionTarget, selected, draftLayout, isLocked, warnLocked, updateLayout, setSelectedId],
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
      if (ids.some(containsLock)) return warnLocked();
      updateLayout((layout) => ids.reduce(deleteBlock, layout));
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
    },
    [updateLayout, containsLock, warnLocked],
  );
  const handleRemoveSection = useCallback((id: string) => handleRemoveSections([id]), [handleRemoveSections]);

  const blockActions = useBlockActions(
    draftLayout,
    selectedIds,
    (ids) => {
      setSelectedIds(ids);
      setSelectedFieldKey(null);
    },
    tools,
    handleRemoveSections,
    new Set(pendingUploads.map((upload) => upload.sectionId)),
  );
  const shortcutsDisabled =
    !!guard.dialog ||
    reviewing ||
    master.saving ||
    project.busy ||
    showSettingsModal ||
    showData ||
    showLogic ||
    showTemplates ||
    !!operation ||
    !!insertionTarget ||
    !!contextMenuState;
  useEditorShortcuts({
    disabled: shortcutsDisabled,
    preview: previewMode,
    selected: selectedIds.length > 0,
    handleSave,
    handleUndo,
    handleRedo,
    runBlockAction: blockActions.runBlockAction,
    onEscape: () => {
      if (previewMode) setPreviewMode(false);
      else {
        setSelectedId(null);
        setPointerMode('normal');
      }
    },
    onInsert: () => openAddPanel(),
    onParent: () => {
      if (selectedId) setSelectedId(findParent(draftLayout.sections, selectedId)?.parent?.id ?? null);
    },
  });

  // ── Move a section into a container (or to top level if containerId is null) ──
  const handleMoveToContainer = useCallback(
    (id: string, target: string | null, index?: number) => {
      if (containsLock(id) || (target && isLocked(target))) return warnLocked();
      updateLayout((layout) => moveBlock(layout, id, target, index));
    },
    [updateLayout, containsLock, isLocked, warnLocked],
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
    (id: string, slot: string) => handleMoveToContainer(id, slot),
    [handleMoveToContainer],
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
    updateLayout((current) => ({ ...current, ...layout }));
    setSelectedId(null);
    setSelectedFieldKey(null);
    setLeftTab('sections');
  };

  // ── Selection from preview ─────────────────────────────────────────
  const handleSectionSelect = useCallback(
    (id: string | null, multi?: boolean) => {
      if (id) setShowRightPanel(true);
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

  // Keep shift-selection intact across pointer down and click, even for renamed anchors.
  useEffect(() => {
    const clear = (e: MouseEvent) => {
      const target = e.target;
      if (!(target instanceof Element) || target.closest('[data-editor-chrome],.cms-block,aside,header'))
        return;
      if (target.closest('.editor-preview-container')) handleSectionSelect(null);
    };
    window.addEventListener('mousedown', clear);
    return () => window.removeEventListener('mousedown', clear);
  }, [handleSectionSelect]);

  if (!project.state && project.error)
    return (
      <div role="alert" className="p-6">
        {project.error}{' '}
        <Button className="underline" onClick={project.reload}>
          {vi ? 'Tải lại' : 'Retry'}
        </Button>
      </div>
    );
  if (page?._id !== pageId && error && !isLoading) return <div role="alert">{error}</div>;
  if (page?._id !== pageId || !project.state) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 size={36} className="animate-spin text-[var(--color-text)] font-semibold" />
      </div>
    );
  }

  return (
    <TooltipProvider delayDuration={380} skipDelayDuration={150}>
      <DesignContext.Provider
        value={master.item ? { theme: project.design.theme, components: [] } : project.design}
      >
        <FrameContext.Provider value={frameWidth}>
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
                ...tools,
                ...blockActions,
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
                onAddChild: (id) => (isLocked(id) ? tools.warnLocked() : openAddPanel(id)),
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
              {!previewMode &&
                !shortcutsDisabled &&
                selectedId &&
                !isLocked(selectedId) &&
                !isHidden(selectedId) && <FloatingControlPanel />}

              {/* Editor column wrapper */}
              <div
                inert={master.saving || project.busy || operation === 'discard' || operation === 'publish'}
                className="cms-workbench flex flex-col bg-[var(--color-bg)]"
                style={{ height: '100dvh', overflow: 'hidden', minWidth: 0 }}
              >
                {master.item ? (
                  <header
                    data-editor-chrome
                    className="flex h-12 shrink-0 items-center gap-3 overflow-x-auto whitespace-nowrap border-b border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs"
                  >
                    <span>{vi ? 'Bản gốc' : 'Main component'}</span>
                    <Input
                      aria-label={vi ? 'Tên thành phần' : 'Component name'}
                      className="min-w-28 max-w-52"
                      maxLength={80}
                      value={master.item.name}
                      onChange={(event) => master.rename(event.target.value)}
                    />
                    <Button onClick={() => openAddPanel()}>+ {vi ? 'Thêm khối' : 'Add block'}</Button>
                    <Button disabled={!history.length} onClick={handleUndo}>
                      {vi ? 'Hoàn tác' : 'Undo'}
                    </Button>
                    <Button disabled={!future.length} onClick={handleRedo}>
                      {vi ? 'Làm lại' : 'Redo'}
                    </Button>
                    <Button className="ml-auto" onClick={() => void master.cancel()}>
                      {vi ? 'Quay lại' : 'Back'}
                    </Button>
                    <Button
                      className="rounded-md bg-[var(--color-text)] text-[var(--color-bg)] px-3 py-2"
                      onClick={() => void master.save()}
                    >
                      {vi ? 'Lưu nháp thiết kế' : 'Save design draft'}
                    </Button>
                  </header>
                ) : (
                  <EditorToolbar
                    onDesign={() => {
                      setShowLeftPanel(true);
                      setLeftTab('design');
                    }}
                    designDirty={project.dirty}
                    widthMode={widthMode}
                    onWidthChange={(mode) => setFrameWidth(frameWidths[mode])}
                    showLeft={showLeftPanel}
                    showRight={showRightPanel}
                    toggleLeft={() => setShowLeftPanel((p) => !p)}
                    toggleRight={() => setShowRightPanel((p) => !p)}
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
                    onLogic={() => setShowLogic(true)}
                    onTemplates={() => setShowTemplates(true)}
                    onSave={handleSave}
                    isDirty={isDirty || project.dirty}
                    operation={operation}
                    isPublished={page.isPublished}
                    hasDraft={!!page.draft}
                    onPublish={() => setReviewing(true)}
                    onDiscard={() => void handleDiscard()}
                    savedFeedback={savedFeedback}
                  />
                )}
                {master.item && project.error && (
                  <p role="alert" className="px-3 py-1 text-sm">
                    {project.error}
                  </p>
                )}
                <EditorSidebars
                  designPanel={
                    !master.item && (
                      <DesignPanel
                        layout={draftLayout}
                        setHide={(key, value) => updateLayout((layout) => ({ ...layout, [key]: value }))}
                        project={project}
                        open={openMaster}
                        replace={replaceSelected}
                        insert={(node) => handleAddTemplate(node, { parentId: null })}
                      />
                    )
                  }
                  instanceFields={
                    !master.item && selected?.type === instanceType ? (
                      <InstanceFields
                        node={selected}
                        project={project}
                        open={openMaster}
                        replace={replaceSelected}
                      />
                    ) : undefined
                  }
                  onStyleChange={(id, key, value) =>
                    updateLayout(
                      (layout) => changeStyle(layout, id, widthMode, key, value),
                      key && value !== undefined ? JSON.stringify(['style', id, widthMode, key]) : undefined,
                    )
                  }
                  seoPanel={<SeoSettingsPanel title={page.title} meta={page.meta} onChange={editMeta} />}
                  showLeftPanel={showLeftPanel}
                  showRightPanel={showRightPanel}
                  leftTab={leftTab}
                  setLeftTab={setLeftTab}
                  onAdd={() => openAddPanel()}
                  onClearSelection={() => handleSectionSelect(null)}
                  rightScrollRef={rightScrollRef}
                >
                  <EditorViewport
                    frameWidth={frameWidth}
                    onFrameWidth={setFrameWidth}
                    shortcutsDisabled={shortcutsDisabled}
                    widthMode={widthMode}
                    breadcrumb={<EditorBreadcrumb onRoot={() => handleSectionSelect(null)} />}
                    portfolioId={portfolioId}
                    pageId={pageId}
                    page={page}
                    draftLayout={draftLayout}
                    onSelect={(ids) => setSelectedIds(ids.filter((id) => !isLocked(id) && !isHidden(id)))}
                    onLayoutGenerated={handleAiLayout}
                    onAdd={() => openAddPanel()}
                  />
                </EditorSidebars>
                {/* Add Panel Modal */}
                {insertionTarget && (
                  <AddSectionPanel
                    layout={draftLayout}
                    onAddTemplate={handleAddTemplate}
                    onClose={closeAddPanel}
                    addingToContainer={insertionTarget.parentId !== null}
                  />
                )}

                {/* Context Menu */}
                <BlockContextMenu state={contextMenuState} onClose={() => setContextMenuState(null)} />
              </div>
              {/* end editor column */}
            </EditorProvider>
          </EditorSplitView>

          {showLogic && (
            <LogicDialog
              layout={draftLayout}
              projectId={portfolioId}
              selectedId={selectedId}
              onClose={() => setShowLogic(false)}
              onApply={logic => updateLayout(current => ({...current, logic}))}
              onQuiz={() => {
                const next = appendQuiz(draftLayout, vi);
                const [issue] = logicIssues(next);
                if (issue) {
                  useAlertStore.getState().showAlert(issue, 'error');
                  return;
                }
                updateLayout(() => next);
                setSelectedId(next.sections.at(-1)!.id);
                setShowLogic(false);
                setPreviewMode(false);
              }}
            />
          )}
          {showTemplates && (
            <TemplateDialog
              projectId={portfolioId}
              layout={draftLayout}
              selected={selectionRoots(draftLayout.sections, new Set(selectedIds))}
              meta={page.meta}
              saveBlocked={
                project.dirty || pendingUploads.length
                  ? vi
                    ? 'Hãy lưu nháp để cập nhật thiết kế chung và tải ảnh trước khi lưu mẫu.'
                    : 'Save a draft to update shared design and upload pending images first.'
                  : undefined
              }
              onClose={() => setShowTemplates(false)}
              onInsert={(input) => {
                const occupied = nodesOf(draftLayout.sections).flatMap(({ node }) => [
                  node.id,
                  node.name || node.id,
                ]);
                const copy = copyTemplate(input, () => crypto.randomUUID(), occupied);
                updateLayout((current) => ({
                  ...current,
                  sections: [...current.sections, ...copy.sections],
                }));
                setSelectedIds(copy.sections.map((node) => node.id));
                setSelectedFieldKey(null);
                setShowLeftPanel(true);
                setLeftTab('sections');
                setPreviewMode(false);
                setShowTemplates(false);
              }}
            />
          )}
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
          {guard.dialog}
          {reviewing && (
            <PublishReview
              projectId={portfolioId}
              pageId={pageId}
              onClose={() => setReviewing(false)}
              onPanel={(panel) => {
                setShowLeftPanel(true);
                setLeftTab(panel);
              }}
              onConfirm={() => {
                setReviewing(false);
                void handlePublish();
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
        </FrameContext.Provider>
      </DesignContext.Provider>
    </TooltipProvider>
  );
}
