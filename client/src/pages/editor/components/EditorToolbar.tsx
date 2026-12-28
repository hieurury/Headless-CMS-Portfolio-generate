import { useAlertStore } from '../../../store/alertStore';
import { Button, IconButton } from '../../../components/ui/primitives';
import { useEditorContext } from '../../../core/context/EditorContext';
import { findSectionById } from '../../../core/utils/layoutUtils';
import type { DraftOperation } from '../../../features/editor/useEditorSave';
import { useNavigate } from 'react-router-dom';
import {
  Save,
  ArrowLeft,
  Sparkles,
  Loader2,
  Check,
  PanelLeft,
  PanelRight,
  Monitor,
  Tablet,
  Smartphone,
  Plus,
  Settings,
  Globe,
  Undo2,
  Redo2,
} from 'lucide-react';
import { useAuthStore } from '../../../features/auth/authStore';
import { useUIStore } from '../../../store/uiStore';
import { t } from '../../../i18n';
import clsx from 'clsx';
import { HEADER_H } from './editorDimensions';
import { Component, Database, Library, Workflow } from 'lucide-react';

import type { CanvasWidth } from './useCanvasView';

interface ToolbarProps {
  widthMode: CanvasWidth;
  onWidthChange: (mode: CanvasWidth) => void;
  showLeft: boolean;
  showRight: boolean;
  toggleLeft: () => void;
  toggleRight: () => void;
  portfolioId?: string;
  portfolioTitle?: string;
  pageTitle?: string;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  showAiPanel: boolean;
  onToggleAi: () => void;
  onAdd: () => void;
  onDesign: () => void;
  designDirty: boolean;
  onLogic: () => void;
  onData: () => void;
  onTemplates: () => void;
  onSettings: () => void;
  onSave: () => void;
  isDirty: boolean;
  operation: DraftOperation | null;
  isPublished: boolean;
  hasDraft: boolean;
  onPublish: () => void;
  onDiscard: () => void;
  savedFeedback: boolean;
}

export function EditorToolbar({
  widthMode,
  onWidthChange,
  showLeft,
  showRight,
  toggleLeft,
  toggleRight,
  portfolioId,
  portfolioTitle,
  pageTitle,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  showAiPanel,
  onToggleAi,
  onAdd,
  onLogic,
  onData,
  onTemplates,
  onDesign,
  designDirty,
  onSettings,
  onSave,
  isDirty,
  operation,
  isPublished,
  hasDraft,
  onPublish,
  onDiscard,
  savedFeedback,
}: ToolbarProps) {
  const navigate = useNavigate();
  const { sections, selectedSectionId } = useEditorContext();
  const selection = selectedSectionId ? findSectionById(sections, selectedSectionId) : null;
  const username = useAuthStore((state) => state.user?.username);
  const { language, toggleLanguage } = useUIStore();
  const tr = t(language).editor;
  const draft = tr.draft;
  const vi = language === 'vi';
  const busy = operation !== null;
  const isSaving = operation === 'save';
  const canPublish = !busy && !isDirty && (!isPublished || hasDraft);
  return (
    <header
      className="workbench-top shrink-0 overflow-x-auto whitespace-nowrap border-b border-[var(--color-border)] bg-[var(--color-surface)] backdrop-blur-md flex items-center px-3 gap-2 z-40"
      style={{ height: HEADER_H }}
    >
      <Button
        title={vi ? 'Về danh sách trang' : 'Back to pages'}
        onClick={async () => {
          if (
            isDirty &&
            !(await useAlertStore
              .getState()
              .showConfirm(
                vi
                  ? 'Rời trình chỉnh sửa và bỏ các thay đổi chưa lưu?'
                  : 'Leave the editor and discard unsaved changes?',
              ))
          )
            return;
          navigate(`/${username}/dashboard/portfolios/${portfolioId}`);
        }}
        className="p-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
      >
        <ArrowLeft size={16} />
      </Button>
      <div className="workbench-title" title={[portfolioTitle, pageTitle].join(' / ')}>
        <small>{portfolioTitle}</small>
        <strong>{pageTitle}</strong>
      </div>
      <span aria-live="polite" className="workbench-status" data-dirty={isDirty}>
        {isDirty ? draft.dirty : hasDraft ? draft.draft : isPublished ? draft.live : draft.private}
      </span>
      <div className="workbench-choices">
        <IconButton aria-pressed={showLeft} title={tr.topbar.toggleLeftPanel} onClick={toggleLeft}>
          <PanelLeft size={15} />
        </IconButton>
        <IconButton aria-pressed={showRight} title={tr.topbar.toggleRightPanel} onClick={toggleRight}>
          <PanelRight size={15} />
        </IconButton>
      </div>
      {/* Undo / Redo */}
      <div className="flex items-center gap-1 mr-2">
        <Button
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          className="p-1.5 rounded-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)] disabled:opacity-30 disabled:pointer-events-none transition-colors"
        >
          <Undo2 size={15} />
        </Button>
        <Button
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          className="p-1.5 rounded-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)] disabled:opacity-30 disabled:pointer-events-none transition-colors"
        >
          <Redo2 size={15} />
        </Button>
      </div>

      <div
        className="workbench-choices workbench-devices"
        role="group"
        aria-label={vi ? 'Chiều rộng trang' : 'Page width'}
      >
        {(
          [
            ['desktop', Monitor, vi ? 'Máy tính · 1280px' : 'Desktop · 1280px'],
            ['tablet', Tablet, 'Tablet · 768px'],
            ['mobile', Smartphone, 'Mobile · 390px'],
          ] as const
        ).map(([mode, Icon, label]) => (
          <Button
            key={mode}
            data-has-styles={!!selection?.responsive?.[mode] || undefined}
            title={
              label + (selection?.responsive?.[mode] ? (vi ? ' · Có kiểu riêng' : ' · Local styles') : '')
            }
            aria-label={label}
            aria-pressed={widthMode === mode}
            onClick={() => onWidthChange(mode)}
          >
            <Icon size={15} />
          </Button>
        ))}
      </div>
      {/* AI Toggle */}
      <Button
        onClick={onToggleAi}
        title="AI Assistant"
        className={clsx(
          'flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-medium transition-all',
          showAiPanel
            ? 'bg-[var(--color-surface-3)] text-[var(--color-text)] ring-1 ring-[var(--color-border-strong)]'
            : 'bg-[var(--color-surface-2)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)]/80',
        )}
      >
        <Sparkles size={13} />
        <span className="hidden sm:inline">AI</span>
      </Button>

      {/* Language Toggle */}
      <Button
        id="editor-lang-toggle"
        onClick={toggleLanguage}
        title={language === 'en' ? tr.topbar.switchToVietnamese : tr.topbar.switchToEnglish}
        className="flex items-center gap-1 px-3 py-1.5 rounded-sm bg-[var(--color-surface-2)] text-[var(--color-text)] hover:bg-[var(--color-surface-2)]/90 text-xs font-medium transition-all"
      >
        <Globe size={13} />
        <span className="hidden sm:inline">{language.toUpperCase()}</span>
      </Button>

      {/* Add Block */}
      <Button
        title={tr.topbar.add + ' (A)'}
        aria-label={tr.topbar.add}
        onClick={onAdd}
        className="flex items-center gap-1 px-3 py-1.5 rounded-sm bg-[var(--color-text)]/10 text-[var(--color-text)] hover:bg-[var(--color-text)]/20 text-xs font-medium transition-all"
      >
        <Plus size={15} />
        <span className="workbench-caption">{tr.topbar.add}</span>
      </Button>

      <Button
        title={vi ? 'Thiết kế chung' : 'Shared design'}
        onClick={onDesign}
        disabled={busy}
        className="flex items-center gap-1 px-3 py-1.5 rounded-sm bg-[var(--color-surface-2)] text-xs font-medium hover:bg-[var(--color-text)]/15"
      >
        <Component size={14} />
        <span className="workbench-caption">{vi ? 'Dùng chung' : 'Shared'}</span>
        {designDirty && <span aria-label={vi ? 'Chưa lưu' : 'Unsaved'}>•</span>}
      </Button>
      <Button
        type="button"
        title={vi ? 'Dữ liệu' : 'Data'}
        aria-label={vi ? 'Dữ liệu' : 'Data'}
        onClick={onData}
        disabled={busy}
        className="flex items-center gap-1 px-3 py-1.5 rounded-sm bg-[var(--color-surface-2)] text-xs font-medium hover:bg-[var(--color-text)]/15"
      >
        <Database size={13} />
        <span className="workbench-caption">{vi ? 'Dữ liệu' : 'Data'}</span>
      </Button>

      <Button
        title={vi ? 'Hành vi' : 'Logic'}
        aria-label={vi ? 'Hành vi' : 'Logic'}
        onClick={onLogic}
        disabled={busy}
        className="flex items-center gap-1 px-3 py-1.5 rounded-sm bg-[var(--color-surface-2)] text-xs font-medium hover:bg-[var(--color-text)]/15"
      >
        <Workflow size={14} />
        <span className="workbench-caption">{vi ? 'Hành vi' : 'Logic'}</span>
      </Button>
      <Button
        title={vi ? 'Mẫu của tôi' : 'My templates'}
        onClick={onTemplates}
        disabled={busy}
        className="flex items-center gap-1 px-3 py-1.5 rounded-sm bg-[var(--color-surface-2)] text-xs font-medium hover:bg-[var(--color-text)]/15"
      >
        <Library size={14} />
        <span className="workbench-caption">{vi ? 'Mẫu' : 'Templates'}</span>
      </Button>

      {/* Save Button */}
      <Button
        onClick={onSave}
        title={draft.save}
        aria-label={draft.save}
        disabled={!isDirty || busy}
        className={clsx(
          'flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-semibold transition-all',
          isSaving
            ? 'bg-[var(--color-surface-2)] text-[var(--color-text-muted)] cursor-wait'
            : savedFeedback
              ? 'bg-[var(--color-surface-2)] text-[var(--color-text-faint)] cursor-default opacity-50'
              : isDirty
                ? 'bg-[var(--color-text)]/10 text-[var(--color-text)] hover:bg-[var(--color-text)]/15'
                : 'bg-[var(--color-surface-2)] text-[var(--color-text-faint)] cursor-not-allowed opacity-40',
        )}
      >
        {isSaving ? (
          <Loader2 size={14} className="animate-spin" />
        ) : savedFeedback ? (
          <Check size={14} />
        ) : (
          <Save size={14} />
        )}
        <span className="hidden sm:inline">
          {isSaving ? tr.topbar.saving : savedFeedback ? draft.saved : draft.save}
        </span>
      </Button>

      {(hasDraft || isDirty) && (
        <Button
          type="button"
          disabled={busy}
          onClick={onDiscard}
          className="px-2 py-1.5 rounded-sm text-xs text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)] hover:text-red-500 disabled:opacity-50"
        >
          {operation === 'discard' ? draft.discarding : draft.discard}
        </Button>
      )}
      <Button
        type="button"
        disabled={!canPublish}
        title={isDirty ? draft.saveFirst : draft.publish}
        onClick={onPublish}
        className="px-3 py-1.5 rounded-sm text-xs font-semibold bg-[var(--color-text)] text-[var(--color-bg)] hover:opacity-85 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {operation === 'publish' ? draft.publishing : draft.publish}
      </Button>

      {/* Settings Button */}
      <Button
        id="editor-page-settings-btn"
        onClick={onSettings}
        title={tr.topbar.pageSettings}
        className="w-8 h-8 flex items-center justify-center rounded-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-black/5 dark:hover:bg-white/5 transition-all shrink-0"
      >
        <Settings size={16} />
      </Button>
    </header>
  );
}
