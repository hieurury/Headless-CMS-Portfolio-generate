import type { CSSProperties } from 'react';
import { Eye, PenLine, MousePointer2, BoxSelect } from 'lucide-react';
import clsx from 'clsx';
import { useUIStore } from '../../../store/uiStore';
import { t } from '../../../i18n';
import { EditorCanvas } from '../../../core/renderer/EditorCanvas';
import { PageRenderer } from '../../../core/renderer/PageRenderer';
import { useEditorContext } from '../../../core/context/EditorContext';
import type { Page, PageLayout } from '../../../core/types/layout.types';
import { MarqueeSelection } from './MarqueeSelection';
import { EmptyCanvasPrompt } from './EmptyCanvasPrompt';
import { HEADER_H } from './editorDimensions';

interface ViewportProps {
  portfolioId: string;
  pageId: string;
  page: Page | null;
  draftLayout: PageLayout;
  onSelect: (ids: string[]) => void;
  onLayoutGenerated: (layout: PageLayout) => void;
  onAdd: () => void;
}

export function EditorViewport({
  portfolioId,
  pageId,
  page,
  draftLayout,
  onSelect,
  onLayoutGenerated,
  onAdd,
}: ViewportProps) {
  const { previewMode, pointerMode, onPointerModeChange, onTogglePreviewMode } = useEditorContext();
  const tr = t(useUIStore((state) => state.language)).editor;
  const settings = page?.meta?.pageLayout;
  const padding = settings?.type === 'custom' ? settings.padding : undefined;

  return (
    <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[var(--color-bg)]">
      <div
        className="shrink-0 relative z-50 flex items-center gap-2 px-4 bg-[var(--color-surface)]/90 backdrop-blur-sm border-b border-[var(--color-border)]"
        style={{ height: HEADER_H }}
      >
        <div className="flex items-center rounded-sm border border-[var(--color-border)] overflow-hidden bg-white/3">
          <button
            onClick={() => previewMode && onTogglePreviewMode()}
            title={tr.topbar.editModeTitle}
            className={clsx(
              'flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-all',
              !previewMode
                ? 'bg-[var(--color-surface-2)] text-[var(--color-text)]'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]',
            )}
          >
            <PenLine size={13} />
            <span className="hidden sm:inline">{tr.topbar.edit}</span>
          </button>
          <button
            onClick={() => !previewMode && onTogglePreviewMode()}
            title={tr.topbar.previewModeTitle}
            className={clsx(
              'flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-all',
              previewMode
                ? 'bg-[var(--color-surface-2)] text-[var(--color-text)]'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]',
            )}
          >
            <Eye size={13} />
            <span className="hidden sm:inline">{tr.topbar.preview}</span>
          </button>
        </div>
        <span className="text-xs text-slate-700 font-mono">{page?.slug}</span>

        <div className="flex-1" />

        <div className="flex items-center rounded-sm border border-[var(--color-border)] overflow-hidden bg-white/3">
          <button
            onClick={() => onPointerModeChange('normal')}
            title="Chế độ thường (Kéo thả)"
            className={clsx(
              'flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-all',
              pointerMode === 'normal'
                ? 'bg-[var(--color-surface-2)] text-[var(--color-text)]'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]',
            )}
          >
            <MousePointer2 size={13} />
            <span className="hidden sm:inline">Thường</span>
          </button>
          <button
            onClick={() => onPointerModeChange('select')}
            title="Chế độ chọn (Khoanh vùng)"
            className={clsx(
              'flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-all',
              pointerMode === 'select'
                ? 'bg-[var(--color-surface-2)] text-[var(--color-text)]'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]',
            )}
          >
            <BoxSelect size={13} />
            <span className="hidden sm:inline">Chọn</span>
          </button>
        </div>
      </div>

      <div
        className={`relative flex-1 overflow-y-auto overscroll-contain editor-preview-container${draftLayout.sections.length > 0 ? ' editor-canvas-top-pad' : ''}`}
        style={
          {
            fontFamily: page?.meta?.fonts?.main
              ? `'${page.meta.fonts.main}', sans-serif`
              : "'Inter', sans-serif",
            '--color-primary': page?.meta?.colors?.light?.primary,
            '--color-secondary': page?.meta?.colors?.light?.secondary,
          } as CSSProperties
        }
      >
        <MarqueeSelection
          disabled={pointerMode !== 'select' || previewMode}
          onSelectionComplete={(ids) => {
            if (ids.length > 0) {
              onSelect(ids);
            }
          }}
        />
        {!previewMode && draftLayout.sections.length === 0 ? (
          <EmptyCanvasPrompt
            onLayoutGenerated={onLayoutGenerated}
            onAddBlocks={onAdd}
            portfolioId={portfolioId}
            pageId={pageId}
          />
        ) : (
          <div
            className={clsx(
              'w-full min-h-full transition-all duration-300',
              settings?.type === 'fluid' && 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8',
            )}
            style={{
              paddingTop: padding?.top ? `${padding.top}px` : undefined,
              paddingBottom: padding?.bottom ? `${padding.bottom}px` : undefined,
              paddingLeft: padding?.left ? `${padding.left}px` : undefined,
              paddingRight: padding?.right ? `${padding.right}px` : undefined,
            }}
          >
            {previewMode ? <PageRenderer layout={draftLayout} /> : <EditorCanvas layout={draftLayout} />}
          </div>
        )}
      </div>
    </main>
  );
}
