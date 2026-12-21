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
  onSettings: () => void;
  onSave: () => void;
  isDirty: boolean;
  isSaving: boolean;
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
  onSettings,
  onSave,
  isDirty,
  isSaving,
  savedFeedback,
}: ToolbarProps) {
  const navigate = useNavigate();
  const username = useAuthStore((state) => state.user?.username);
  const { language, toggleLanguage } = useUIStore();
  const tr = t(language).editor;
  return (
    <header
      className="shrink-0 border-b border-[var(--color-border)] bg-[var(--color-surface)] backdrop-blur-md flex items-center px-3 gap-2 z-40"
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

      {/* Save Button */}
      <button
        onClick={onSave}
        disabled={!isDirty || isSaving}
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
          {isSaving
            ? tr.topbar.saving
            : savedFeedback
              ? tr.topbar.saved
              : isDirty
                ? tr.topbar.unsaved
                : tr.topbar.save}
        </span>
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
