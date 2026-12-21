import type { ReactNode } from 'react';
import {
  BoxSelect,
  ChevronDown,
  Eye,
  Hand,
  Maximize,
  Minus,
  MousePointer2,
  PenLine,
  Plus,
  Scan,
} from 'lucide-react';
import { PageSurface } from '../../../core/renderer/PageSurface';
import { useUIStore } from '../../../store/uiStore';
import { t } from '../../../i18n';
import { EditorCanvas } from '../../../core/renderer/EditorCanvas';
import { DynamicPreview } from '../../../features/dynamic/DynamicPreview';
import { useEditorContext } from '../../../core/context/EditorContext';
import type { Page, PageLayout } from '../../../core/types/layout.types';
import { MarqueeSelection } from './MarqueeSelection';
import { EmptyCanvasPrompt } from './EmptyCanvasPrompt';
import {
  frameWidths,
  useCanvasView,
  zoomLevels,
  type CanvasWidth,
} from './useCanvasView';
import './canvas.css';

interface ViewportProps {
  portfolioId: string;
  pageId: string;
  page: Page | null;
  draftLayout: PageLayout;
  onSelect: (ids: string[]) => void;
  onLayoutGenerated: (layout: PageLayout) => void;
  onAdd: () => void;
  widthMode: CanvasWidth;
  breadcrumb?: ReactNode;
  shortcutsDisabled?: boolean;
}

function ModeBar({ slug, tools }: { slug?: string; tools?: ReactNode }) {
  const { previewMode, onTogglePreviewMode } = useEditorContext();
  const tr = t(useUIStore((state) => state.language)).editor.topbar;
  return (
    <div data-editor-chrome className="canvas-bar canvas-bar-top">
      <div className="canvas-tools">
        <button
          onClick={() => previewMode && onTogglePreviewMode()}
          title={tr.editModeTitle}
          aria-label={tr.edit}
          aria-pressed={!previewMode}
        >
          <PenLine size={14} />
          <span>{tr.edit}</span>
        </button>
        <button
          onClick={() => !previewMode && onTogglePreviewMode()}
          title={tr.previewModeTitle}
          aria-label={tr.preview}
          aria-pressed={previewMode}
        >
          <Eye size={15} />
          <span>{tr.preview}</span>
        </button>
      </div>
      <span
        className="min-w-0 flex-1 truncate text-center font-mono text-[11px]"
        title={slug}
      >
        {slug}
      </span>
      {tools}
    </div>
  );
}

function CanvasWorkspace({
  page,
  widthMode,
  draftLayout,
  onSelect,
  breadcrumb,
  shortcutsDisabled,
}: ViewportProps) {
  const { pointerMode, onPointerModeChange } = useEditorContext();
  const vi = useUIStore((state) => state.language === 'vi');
  const view = useCanvasView(widthMode, !!shortcutsDisabled);

  const pointerTools = (
    <div className="canvas-tools">
      <button
        title={vi ? 'Chọn và kéo thả' : 'Select and drag'}
        aria-pressed={!view.panning && pointerMode === 'normal'}
        onClick={() => {
          view.setHand(false);
          onPointerModeChange('normal');
        }}
      >
        <MousePointer2 size={15} />
      </button>
      <button
        title={vi ? 'Khoanh vùng chọn' : 'Marquee selection'}
        aria-pressed={!view.panning && pointerMode === 'select'}
        onClick={() => {
          view.setHand(false);
          onPointerModeChange('select');
        }}
      >
        <BoxSelect size={15} />
      </button>
      <button
        title={
          vi
            ? 'Di chuyển khung vẽ (giữ Space và kéo)'
            : 'Pan canvas (hold Space and drag)'
        }
        aria-pressed={view.panning}
        onClick={() => view.setHand(!view.hand)}
      >
        <Hand size={15} />
      </button>
    </div>
  );

  return (
    <>
      <ModeBar slug={page?.slug} tools={pointerTools} />
      <div
        ref={view.viewport}
        className="editor-preview-container canvas-scroll"
      >
        <div className="canvas-stage">
          <div ref={view.sheet} className="canvas-page">
            <PageSurface meta={page?.meta}>
              <EditorCanvas layout={draftLayout} />
            </PageSurface>
          </div>
          <MarqueeSelection
            disabled={pointerMode !== 'select' || view.panning}
            onSelectionComplete={(ids) => {
              if (ids.length > 0) onSelect(ids);
            }}
          />
          {view.panning && (
            <div
              data-editor-chrome
              className="absolute inset-0 z-[60] touch-none select-none"
              style={{ cursor: view.dragging ? 'grabbing' : 'grab' }}
              onPointerDown={view.startPan}
              onPointerMove={view.pan}
              onLostPointerCapture={view.endPan}
              onPointerCancel={view.endPan}
            />
          )}
        </div>
      </div>
      <div data-editor-chrome className="canvas-bar canvas-bar-bottom">
        <div className="min-w-0 flex-1 overflow-x-auto">{breadcrumb}</div>
        <div className="canvas-tools">
          <button
            title={vi ? 'Thu nhỏ (Ctrl −)' : 'Zoom out (Ctrl −)'}
            disabled={view.zoom === 10}
            onClick={() => view.step(-1)}
          >
            <Minus size={14} />
          </button>
          <label className="canvas-zoom">
            {view.zoom}% <ChevronDown size={11} />
            <select
              aria-label={vi ? 'Tỷ lệ thu phóng' : 'Canvas zoom'}
              value={view.zoom}
              onChange={(e) => view.scaleTo(Number(e.target.value))}
            >
              {!zoomLevels.includes(view.zoom) && (
                <option value={view.zoom}>{view.zoom}%</option>
              )}
              {zoomLevels.map((level) => (
                <option key={level} value={level}>
                  {level}%
                </option>
              ))}
            </select>
          </label>
          <button
            title={vi ? 'Phóng to (Ctrl +)' : 'Zoom in (Ctrl +)'}
            disabled={view.zoom === 400}
            onClick={() => view.step(1)}
          >
            <Plus size={14} />
          </button>
          <button
            title={vi ? 'Vừa khung vẽ' : 'Zoom to fit'}
            onClick={view.fit}
          >
            <Maximize size={14} />
          </button>
          <button
            title={vi ? 'Căn giữa trang' : 'Center page'}
            onClick={view.center}
          >
            <Scan size={15} />
          </button>
        </div>
      </div>
    </>
  );
}

export function EditorViewport(props: ViewportProps) {
  const { previewMode } = useEditorContext();
  const {
    page,
    draftLayout,
    portfolioId,
    pageId,
    widthMode,
    onAdd,
    onLayoutGenerated,
  } = props;
  return (
    <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[var(--color-bg)]">
      {!previewMode && draftLayout.sections.length > 0 ? (
        <CanvasWorkspace {...props} />
      ) : (
        <>
          <ModeBar slug={page?.slug} />
          <div className="editor-preview-container relative flex-1 overflow-auto overscroll-contain">
            {previewMode ? (
              <div
                style={{ width: frameWidths[widthMode] }}
                className="mx-auto min-h-full"
              >
                <PageSurface meta={page?.meta}>
                  <DynamicPreview
                    projectId={portfolioId}
                    layout={draftLayout}
                  />
                </PageSurface>
              </div>
            ) : (
              <EmptyCanvasPrompt
                onLayoutGenerated={onLayoutGenerated}
                onAddBlocks={onAdd}
                portfolioId={portfolioId}
                pageId={pageId}
              />
            )}
          </div>
        </>
      )}
    </main>
  );
}
