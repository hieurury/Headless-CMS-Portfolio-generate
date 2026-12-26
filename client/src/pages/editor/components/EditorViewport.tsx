import { useRef, useState, type ReactNode } from 'react';
import { DropdownMenu } from 'radix-ui';
import {
  BoxSelect,
  Check,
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
import { NumberInput } from '../../../components/ui/fields';
import { Button } from '../../../components/ui/primitives';
import { ScrollArea } from '../../../components/ui/scroll';
import { PageSurface } from '../../../core/renderer/PageSurface';
import { useUIStore } from '../../../store/uiStore';
import { t } from '../../../i18n';
import { EditorCanvas } from '../../../core/renderer/EditorCanvas';
import { CanvasShell, DesignPreview } from '../../../features/design/DesignContext';
import { useEditorContext } from '../../../core/context/EditorContext';
import type { Page, PageLayout } from '../../../core/types/layout.types';
import { MarqueeSelection } from './MarqueeSelection';
import { EmptyCanvasPrompt } from './EmptyCanvasPrompt';
import { clampFrame, frameLimits, useCanvasView, zoomLevels, type CanvasWidth } from './useCanvasView';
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
  frameWidth: number;
  onFrameWidth: (width: number) => void;
  breadcrumb?: ReactNode;
  shortcutsDisabled?: boolean;
}

type FrameProps = Pick<ViewportProps, 'widthMode' | 'frameWidth' | 'onFrameWidth'>;

function WidthField({ widthMode, frameWidth, onFrameWidth }: FrameProps) {
  const vi = useUIStore((state) => state.language === 'vi');
  const label = vi ? 'Chiều rộng khung vẽ (px)' : 'Canvas width (px)';
  const names = vi
    ? { desktop: 'Máy tính', tablet: 'Máy tính bảng', mobile: 'Điện thoại' }
    : { desktop: 'Desktop', tablet: 'Tablet', mobile: 'Mobile' };
  return (
    <div className="canvas-width">
      <NumberInput
        label={label}
        scrubLabel={names[widthMode]}
        commitOnBlur
        min={frameLimits.min}
        max={frameLimits.max}
        value={frameWidth}
        onValueChange={(value) => onFrameWidth(clampFrame(value))}
      />
      px
    </div>
  );
}

function ZoomMenu({ view, vi }: { view: ReturnType<typeof useCanvasView>; vi: boolean }) {
  const [canFit, setCanFit] = useState(false);
  const levels = zoomLevels.includes(view.zoom)
    ? zoomLevels
    : [...zoomLevels, view.zoom].sort((a, b) => a - b);
  const label = vi ? 'Tỷ lệ thu phóng' : 'Canvas zoom';
  return (
    <DropdownMenu.Root onOpenChange={(open) => open && setCanFit(view.canFitSelection())}>
      <DropdownMenu.Trigger className="canvas-zoom" aria-label={label + ' ' + view.zoom + '%'}>
        {view.zoom}% <ChevronDown size={12} />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          data-editor-chrome
          aria-label={label}
          className="ui-floating w-56 text-xs tabular-nums"
          side="top"
          align="end"
          sideOffset={8}
          collisionPadding={8}
        >
          <ScrollArea
            viewportClassName="max-h-[calc(var(--radix-dropdown-menu-content-available-height)-1rem)]"
            tabIndex={-1}
          >
            <DropdownMenu.Item className="ui-option" onSelect={view.fit} aria-keyshortcuts="Shift+1">
              <Maximize size={14} />
              {vi ? 'Vừa khung vẽ' : 'Zoom to fit'}
              <kbd className="ml-auto text-[var(--color-text-muted)]">⇧ 1</kbd>
            </DropdownMenu.Item>
            <DropdownMenu.Item
              className="ui-option"
              disabled={!canFit}
              onSelect={view.fitSelection}
              aria-keyshortcuts="Shift+2"
            >
              <BoxSelect size={14} />
              {vi ? 'Vừa vùng chọn' : 'Zoom to selection'}
              <kbd className="ml-auto text-[var(--color-text-muted)]">⇧ 2</kbd>
            </DropdownMenu.Item>
            <DropdownMenu.Separator className="my-1 h-px bg-[var(--color-border)]" />
            <DropdownMenu.RadioGroup
              value={String(view.zoom)}
              onValueChange={(next) => view.scaleTo(Number(next))}
            >
              {levels.map((level) => (
                <DropdownMenu.RadioItem
                  key={level}
                  className="ui-option"
                  value={String(level)}
                  textValue={level + '%'}
                >
                  <span className="size-3.5">
                    <DropdownMenu.ItemIndicator>
                      <Check size={14} />
                    </DropdownMenu.ItemIndicator>
                  </span>
                  {level}%
                </DropdownMenu.RadioItem>
              ))}
            </DropdownMenu.RadioGroup>
          </ScrollArea>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function ModeBar({ slug, tools, ...frame }: FrameProps & { slug?: string; tools?: ReactNode }) {
  const { previewMode, onTogglePreviewMode } = useEditorContext();
  const tr = t(useUIStore((state) => state.language)).editor.topbar;
  return (
    <div data-editor-chrome className="canvas-bar canvas-bar-top">
      <div className="canvas-tools">
        <Button
          title={tr.editModeTitle}
          onClick={() => previewMode && onTogglePreviewMode()}
          aria-label={tr.edit}
          aria-pressed={!previewMode}
        >
          <PenLine size={14} />
          <span>{tr.edit}</span>
        </Button>
        <Button
          title={tr.previewModeTitle}
          onClick={() => !previewMode && onTogglePreviewMode()}
          aria-label={tr.preview}
          aria-pressed={previewMode}
        >
          <Eye size={15} />
          <span>{tr.preview}</span>
        </Button>
      </div>
      <span className="min-w-0 flex-1 truncate text-center font-mono text-[11px]" title={slug}>
        {slug}
      </span>
      <WidthField {...frame} />
      {tools}
    </div>
  );
}

function CanvasWorkspace({
  page,
  widthMode,
  frameWidth,
  onFrameWidth,
  draftLayout,
  onSelect,
  breadcrumb,
  shortcutsDisabled,
}: ViewportProps) {
  const { pointerMode, onPointerModeChange } = useEditorContext();
  const vi = useUIStore((state) => state.language === 'vi');
  const view = useCanvasView(frameWidth, !!shortcutsDisabled);
  const drag = useRef<{ id: number; x: number; start: number; scale: number } | null>(null);
  const resizeLabel = vi ? 'Kéo để thay đổi chiều rộng' : 'Drag to resize page';
  const selectLabel = vi ? 'Chọn và kéo thả' : 'Select and drag';
  const marqueeLabel = vi ? 'Khoanh vùng chọn' : 'Marquee selection';
  const panLabel = vi ? 'Di chuyển khung vẽ (giữ Space và kéo)' : 'Pan canvas (hold Space and drag)';

  const pointerTools = (
    <div className="canvas-tools">
      <Button
        title={selectLabel}
        aria-pressed={!view.panning && pointerMode === 'normal'}
        onClick={() => {
          view.setHand(false);
          onPointerModeChange('normal');
        }}
      >
        <MousePointer2 size={15} />
      </Button>
      <Button
        title={marqueeLabel}
        aria-pressed={!view.panning && pointerMode === 'select'}
        onClick={() => {
          view.setHand(false);
          onPointerModeChange('select');
        }}
      >
        <BoxSelect size={15} />
      </Button>
      <Button title={panLabel} aria-pressed={view.panning} onClick={() => view.setHand(!view.hand)}>
        <Hand size={15} />
      </Button>
    </div>
  );

  return (
    <>
      <ModeBar
        slug={page?.slug}
        widthMode={widthMode}
        frameWidth={frameWidth}
        onFrameWidth={onFrameWidth}
        tools={pointerTools}
      />
      <div
        ref={view.viewport}
        tabIndex={0}
        role="region"
        aria-label={vi ? 'Khung vẽ' : 'Canvas'}
        className="editor-preview-container canvas-scroll"
      >
        <div className="canvas-stage">
          <div ref={view.sheet} className="canvas-page">
            <PageSurface meta={page?.meta}>
              <CanvasShell layout={draftLayout}><EditorCanvas layout={draftLayout} /></CanvasShell>
            </PageSurface>
          </div>
          <div
            data-editor-chrome
            role="slider"
            tabIndex={0}
            aria-label={resizeLabel}
            title={resizeLabel}
            aria-valuemin={frameLimits.min}
            aria-valuemax={frameLimits.max}
            aria-valuenow={frameWidth}
            aria-valuetext={frameWidth + ' px'}
            className="canvas-width-grip"
            onKeyDown={(event) => {
              const step = event.shiftKey ? 10 : 1;
              const next = {
                ArrowLeft: frameWidth - step,
                ArrowDown: frameWidth - step,
                ArrowRight: frameWidth + step,
                ArrowUp: frameWidth + step,
                Home: frameLimits.min,
                End: frameLimits.max,
              };
              if (!Object.hasOwn(next, event.key)) return;
              event.preventDefault();
              onFrameWidth(clampFrame(next[event.key as keyof typeof next]));
            }}
            onPointerDown={(event) => {
              if (event.button !== 0 || drag.current || shortcutsDisabled) return;
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
              event.currentTarget.dataset.active = 'true';
              view.resizing.current = true;
              drag.current = {
                id: event.pointerId,
                x: event.clientX,
                start: frameWidth,
                scale: view.zoom / 100,
              };
            }}
            onPointerMove={(event) => {
              const current = drag.current;
              if (!current || current.id !== event.pointerId) return;
              onFrameWidth(clampFrame(current.start + (event.clientX - current.x) / current.scale));
            }}
            onLostPointerCapture={(event) => {
              if (drag.current?.id !== event.pointerId) return;
              delete event.currentTarget.dataset.active;
              drag.current = null;
              view.resizing.current = false;
            }}
          >
            <span />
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
        <ScrollArea className="flex-1" orientation="horizontal">
          {breadcrumb}
        </ScrollArea>
        <div className="canvas-tools">
          <Button
            title={vi ? 'Thu nhỏ (Ctrl −)' : 'Zoom out (Ctrl −)'}
            aria-label={vi ? 'Thu nhỏ' : 'Zoom out'}
            disabled={view.zoom === 10}
            onClick={() => view.step(-1)}
          >
            <Minus size={14} />
          </Button>
          <ZoomMenu vi={vi} view={view} />
          <Button
            title={vi ? 'Phóng to (Ctrl +)' : 'Zoom in (Ctrl +)'}
            aria-label={vi ? 'Phóng to' : 'Zoom in'}
            disabled={view.zoom === 400}
            onClick={() => view.step(1)}
          >
            <Plus size={14} />
          </Button>
          <Button
            title={vi ? 'Vừa khung vẽ (Shift + 1)' : 'Zoom to fit (Shift + 1)'}
            aria-label={vi ? 'Vừa khung vẽ' : 'Zoom to fit'}
            onClick={view.fit}
          >
            <Maximize size={14} />
          </Button>
          <Button title={vi ? 'Căn giữa trang' : 'Center page'} onClick={view.center}>
            <Scan size={15} />
          </Button>
        </div>
      </div>
    </>
  );
}

export function EditorViewport(props: ViewportProps) {
  const { previewMode } = useEditorContext();
  const vi = useUIStore((state) => state.language === 'vi');
  const {
    page,
    draftLayout,
    portfolioId,
    pageId,
    widthMode,
    frameWidth,
    onFrameWidth,
    onAdd,
    onLayoutGenerated,
  } = props;
  return (
    <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[var(--color-bg)]">
      {!previewMode && draftLayout.sections.length > 0 ? (
        <CanvasWorkspace {...props} />
      ) : (
        <>
          <ModeBar
            slug={page?.slug}
            widthMode={widthMode}
            frameWidth={frameWidth}
            onFrameWidth={onFrameWidth}
          />
          <ScrollArea
            orientation="both"
            className="flex-1"
            viewportClassName="editor-preview-container relative [&>div]:h-full"
            aria-label={vi ? 'Khung xem trang' : 'Page viewport'}
          >
            {previewMode ? (
              <div
                style={{ width: frameWidth, container: 'cms-page / inline-size' }}
                className="mx-auto min-h-full"
              >
                <PageSurface meta={page?.meta}>
                  <DesignPreview projectId={portfolioId} layout={draftLayout} />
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
          </ScrollArea>
        </>
      )}
    </main>
  );
}
