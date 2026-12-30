import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, PanelsTopLeft } from 'lucide-react';
import { designLayout, type DesignState } from '@cms/layout-core/design';
import type { PageLayout } from '../../core/types/layout.types';
import { PageSurface } from '../../core/renderer/PageSurface';
import { PageRenderer } from '../../core/renderer/PageRenderer';
import { FrameContext } from '../../core/renderer/responsive';
import { DesignContext } from '../design/DesignContext';
import { getEditablePage, pageService } from '../pages/page.service';
import { nodesOf } from '../dynamic/model';
import { preview } from '../dynamic/service';
import api from '../../services/api';
import { useUIStore } from '../../store/uiStore';

const width = 1280;

async function loadHome(projectId: string, pageId: string, signal: AbortSignal) {
  const [saved, { data }] = await Promise.all([
    pageService.getById(projectId, pageId, signal),
    api.get<DesignState>('/portfolios/' + projectId + '/design', { signal }),
  ]);
  const page = getEditablePage(saved);
  const design = data.draft ?? data.published;
  const template = designLayout(page.layout, design);
  const dynamic = nodesOf(template.sections).some(({ node }) => node.query);
  const resolve = (lists: Parameters<typeof preview>[4], abort: AbortSignal) =>
    preview(projectId, template, abort, undefined, lists);
  const layout: PageLayout = dynamic ? await resolve(undefined, signal) : template;
  // A dashboard preview must never run page-load actions or submit a form.
  return {
    layout: { ...layout, logic: undefined },
    draft: !saved.isPublished || !!saved.draft || !!data.draft,
    meta: page.meta,
    design,
    loadList: dynamic ? resolve : undefined,
  };
}

type Home = Awaited<ReturnType<typeof loadHome>>;

// A separate document isolates IDs, breakpoints and compiled styles between projects.
function ThumbnailFrame({ home, scale }: { home: Home; scale: number }) {
  const [body, setBody] = useState<HTMLElement>();
  const theme = useUIStore((s) => s.theme);
  useEffect(() => {
    body?.ownerDocument.documentElement.classList.toggle('theme-light', theme === 'light');
  }, [body, theme]);
  return (
    <>
      <iframe
        title="Preview"
        tabIndex={-1}
        sandbox="allow-same-origin"
        className="pointer-events-none absolute left-0 top-0 origin-top-left border-0"
        style={{ width, height: 720, transform: 'scale(' + scale + ')' }}
        srcDoc={
          "<!doctype html><html><head><meta http-equiv=\"Content-Security-Policy\" content=\"script-src 'none'; frame-src 'none'; media-src 'none'; form-action 'none'\"></head><body style=\"overflow:hidden;margin:0\"></body></html>"
        }
        onLoad={(e) => {
          const doc = e.currentTarget.contentDocument;
          if (!doc) return;
          document.head.querySelectorAll('style,link[rel="stylesheet"]').forEach((style) => {
            doc.head.appendChild(style.cloneNode(true));
          });
          setBody(doc.body);
        }}
      />
      {body &&
        createPortal(
          <FrameContext.Provider value={width}>
            <DesignContext.Provider value={home.design}>
              <PageSurface meta={home.meta}>
                <PageRenderer layout={home.layout} loadList={home.loadList} />
              </PageSurface>
            </DesignContext.Provider>
          </FrameContext.Provider>,
          body,
        )}
    </>
  );
}

export function ProjectThumbnail({ projectId, pageId }: { projectId: string; pageId?: string }) {
  const vi = useUIStore((s) => s.language === 'vi');
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [visible, setVisible] = useState(false);
  const [home, setHome] = useState<Home>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const node = box.current!;
    const size = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / width));
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      rootMargin: '160px',
    });
    size.observe(node);
    observer.observe(node);
    return () => {
      observer.disconnect();
      size.disconnect();
    };
  }, []);
  useEffect(() => {
    if (!visible || !pageId || home || failed) return;
    const controller = new AbortController();
    loadHome(projectId, pageId, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setHome(value);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [projectId, pageId, visible, home, failed]);

  const message = !pageId
    ? vi
      ? 'Chưa có trang chủ'
      : 'No homepage yet'
    : failed
      ? vi
        ? 'Không tải được bản xem trước'
        : 'Could not load preview'
      : home && !home.layout.sections.length
        ? vi
          ? 'Trang chủ đang trống'
          : 'Empty homepage'
        : null;
  return (
    <div
      ref={box}
      inert
      className="relative grid aspect-video w-full place-items-center overflow-hidden border-b border-[var(--color-border)] bg-[var(--color-bg)] text-xs text-[var(--color-text-muted)]"
    >
      {message ? (
        <span className="grid justify-items-center gap-2">
          <PanelsTopLeft size={22} />
          {message}
        </span>
      ) : visible && home ? (
        <>
          <ThumbnailFrame home={home} scale={scale} />
          {home.draft && (
            <span className="absolute top-2 left-2 rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 text-[var(--color-text)]">
              {vi ? 'Xem trước bản nháp' : 'Draft preview'}
            </span>
          )}
        </>
      ) : (
        <Loader2 size={18} className="animate-spin" />
      )}
    </div>
  );
}
