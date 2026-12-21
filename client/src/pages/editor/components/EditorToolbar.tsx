import type { DraftOperation } from '../../../features/editor/useEditorSave';
import { useNavigate } from 'react-router-dom';
import {
  Save,
  ArrowLeft,
  Sparkles,
  Loader2,
  Check,
  ChevronRight,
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
import { Database } from 'lucide-react';

interface ToolbarProps {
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
  onData: () => void;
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
  onData,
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
  const username = useAuthStore((state) => state.user?.username);
  const { language, toggleLanguage } = useUIStore();
  const tr = t(language).editor;
  const draft = tr.draft;
  const busy = operation !== null;
  const isSaving = operation === 'save';
  const canPublish = !busy && !isDirty && (!isPublished || hasDraft);
  return (
    <header
      className="shrink-0 overflow-x-auto whitespace-nowrap border-b border-[var(--color-border)] bg-[var(--color-surface)] backdrop-blur-md flex items-center px-3 gap-2 z-40"
      style={{ height: HEADER_H }}
    >
      <button
        onClick={() => navigate(`/${username}/dashboard/portfolios/${portfolioId}`)}
        className="p-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
      >
        <ArrowLeft size={16} />
      </button>
      <ChevronRight size={12} className="text-slate-700" />
      <span className="text-[var(--color-text-faint)] text-sm truncate max-w-[100px]">{portfolioTitle}</span>
      <ChevronRight size={12} className="text-slate-700" />
      <span className="text-[var(--color-text)] text-sm font-medium truncate max-w-[120px]">{pageTitle}</span>

      <span aria-live="polite" className="hidden xl:inline text-xs text-[var(--color-text-muted)]">
        {isDirty ? draft.dirty : hasDraft ? draft.draft : isPublished ? draft.live : draft.private}
      </span>
      <div className="flex-1" />

      {/* Undo / Redo */}
      <div className="flex items-center gap-1 mr-2">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          className="p-1.5 rounded-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)] disabled:opacity-30 disabled:pointer-events-none transition-colors"
        >
          <Undo2 size={15} />
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          className="p-1.5 rounded-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)] disabled:opacity-30 disabled:pointer-events-none transition-colors"
        >
          <Redo2 size={15} />
        </button>
      </div>

      {/* AI Toggle */}
      <button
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
      </button>

      {/* Language Toggle */}
      <button
        id="editor-lang-toggle"
        onClick={toggleLanguage}
        title={language === 'en' ? tr.topbar.switchToVietnamese : tr.topbar.switchToEnglish}
        className="flex items-center gap-1 px-3 py-1.5 rounded-sm bg-[var(--color-surface-2)] text-[var(--color-text)] hover:bg-[var(--color-surface-2)]/90 text-xs font-medium transition-all"
      >
        <Globe size={13} />
        <span className="hidden sm:inline">{language.toUpperCase()}</span>
      </button>

      {/* Add Block */}
      <button
        onClick={onAdd}
        className="flex items-center gap-1 px-3 py-1.5 rounded-sm bg-[var(--color-text)]/10 text-[var(--color-text)] hover:bg-[var(--color-text)]/20 text-xs font-medium transition-all"
      >
        <Plus size={11} /> {tr.topbar.add}
      </button>

      <button
        type="button"
        onClick={onData}
        disabled={busy}
        className="flex items-center gap-1 px-3 py-1.5 rounded-sm bg-[var(--color-surface-2)] text-xs font-medium hover:bg-[var(--color-text)]/15"
      >
        <Database size={13} />
        {language === 'vi' ? 'Dữ liệu' : 'Data'}
      </button>

      {/* Save Button */}
      <button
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
      </button>

      {(hasDraft || isDirty) && (
        <button
          type="button"
          disabled={busy}
          onClick={onDiscard}
          className="px-2 py-1.5 rounded-sm text-xs text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)] hover:text-red-500 disabled:opacity-50"
        >
          {operation === 'discard' ? draft.discarding : draft.discard}
        </button>
      )}
      <button
        type="button"
        disabled={!canPublish}
        title={isDirty ? draft.saveFirst : draft.publish}
        onClick={onPublish}
        className="px-3 py-1.5 rounded-sm text-xs font-semibold bg-[var(--color-text)] text-[var(--color-bg)] hover:opacity-85 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {operation === 'publish' ? draft.publishing : draft.publish}
      </button>

      {/* Settings Button */}
      <button
        id="editor-page-settings-btn"
        onClick={onSettings}
        title={tr.topbar.pageSettings}
        className="w-8 h-8 flex items-center justify-center rounded-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-black/5 dark:hover:bg-white/5 transition-all shrink-0"
      >
        <Settings size={16} />
      </button>
    </header>
  );
}
