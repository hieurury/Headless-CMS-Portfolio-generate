import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CirclePlay,
  GalleryHorizontalEnd,
  Headphones,
  Images,
  MapPin,
  Pause,
  Play,
  Video,
} from 'lucide-react';
import { useUIStore } from '../../store/uiStore';

type MediaProps = {
  sectionId?: string;
  isEditing?: boolean;
  title?: string;
  url?: string;
  aspectRatio?: string;
  poster?: string;
  loop?: boolean;
};

function webUrl(input: unknown) {
  if (typeof input !== 'string' || !/^https?:\/\//i.test(input) || /[\\\s]/.test(input)) return;
  try {
    const url = new URL(input);
    if (!url.username && !url.password) return url;
  } catch {
    // The editor may be in the middle of typing a URL.
  }
}

function fileUrl(input: unknown) {
  if (typeof input === 'string' && /^\/(?!\/)/.test(input) && !/[\\\s]/.test(input)) return input;
  return webUrl(input)?.href;
}

// Construct the iframe URL from the allowed identifier, never from raw iframe HTML or query strings.
function embedUrl(kind: 'youtube' | 'map', input: unknown) {
  const url = webUrl(input);
  if (!url || url.protocol !== 'https:' || url.port) return;
  const { hostname, pathname, searchParams } = url;
  if (kind === 'map') {
    const pb = searchParams.get('pb');
    if (hostname === 'www.google.com' && pathname === '/maps/embed' && pb?.startsWith('!')) {
      return 'https://www.google.com/maps/embed?pb=' + encodeURIComponent(pb);
    }
    return;
  }
  let id: string | null | undefined;
  if (hostname === 'youtu.be') {
    id = pathname.slice(1);
  } else if (
    ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'www.youtube-nocookie.com'].includes(hostname)
  ) {
    id = pathname === '/watch' ? searchParams.get('v') : /^\/(?:embed|shorts)\/([^/]+)$/.exec(pathname)?.[1];
  }
  if (id && /^[\w-]{11}$/.test(id)) return 'https://www.youtube-nocookie.com/embed/' + id;
}

function SetupHint({ isEditing, vi, en }: MediaProps & { vi: string; en: string }) {
  const language = useUIStore((s) => s.language);
  if (!isEditing) return null;
  return (
    <div className="cms-block-wrapper w-full rounded-md border border-dashed border-current/30 p-5 text-center text-sm">
      {language === 'vi' ? vi : en}
    </div>
  );
}

function Player({ kind, ...props }: MediaProps & { kind: 'video' | 'audio' }) {
  const src = fileUrl(props.url);
  if (!src)
    return (
      <SetupHint
        {...props}
        vi="Nhập URL trực tiếp đến tệp âm thanh hoặc video."
        en="Enter a direct audio or video file URL."
      />
    );
  const attrs = {
    src,
    controls: true,
    loop: props.loop,
    preload: 'metadata',
    'aria-label': props.title || undefined,
    className: 'block w-full',
  };
  return (
    <div className="cms-block-wrapper w-full" inert={props.isEditing}>
      {kind === 'video' ? (
        <video
          {...attrs}
          playsInline
          poster={fileUrl(props.poster)}
          style={{ aspectRatio: props.aspectRatio }}
        />
      ) : (
        <audio {...attrs} />
      )}
    </div>
  );
}

function Embed({ kind, ...props }: MediaProps & { kind: 'youtube' | 'map' }) {
  const vi = useUIStore((s) => s.language === 'vi');
  const src = embedUrl(kind, props.url);
  const map = kind === 'map';
  if (!src)
    return map ? (
      <SetupHint
        {...props}
        vi="Dán URL src từ Google Maps → Chia sẻ → Nhúng bản đồ."
        en="Paste the src URL from Google Maps → Share → Embed a map."
      />
    ) : (
      <SetupHint
        {...props}
        vi="Nhập URL video YouTube hợp lệ (HTTPS)."
        en="Enter a valid HTTPS YouTube video URL."
      />
    );
  return (
    <div className="cms-block-wrapper w-full" inert={props.isEditing}>
      <iframe
        className="block w-full border-0"
        src={src}
        style={{ aspectRatio: props.aspectRatio }}
        title={props.title || (map ? (vi ? 'Bản đồ' : 'Map') : 'YouTube')}
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    </div>
  );
}

type Photo = { url: string; alt?: string; caption?: string };
type CollectionProps = MediaProps & {
  items?: Photo[];
  perView?: string;
  objectFit?: 'contain' | 'cover';
  gap?: string;
  autoplay?: boolean;
  interval?: number;
};

function photos({ items, aspectRatio, objectFit }: CollectionProps) {
  if (!Array.isArray(items)) return [];
  return items.flatMap((item, index) => {
    const src = fileUrl(item?.url);
    if (!src) return [];
    return (
      <figure key={index} className="m-0 min-w-0">
        <img
          className="block w-full"
          src={src}
          alt={item.alt ?? ''}
          loading="lazy"
          style={{ aspectRatio, objectFit }}
        />
        {typeof item.caption === 'string' && item.caption && (
          <figcaption className="mt-2 text-sm wrap-anywhere">{item.caption}</figcaption>
        )}
      </figure>
    );
  });
}

function imageCount(value?: string) {
  return value && /^[1-6]$/.test(value) ? Number(value) : 1;
}

function Gallery(props: CollectionProps) {
  const images = photos(props);
  if (!images.length)
    return <SetupHint {...props} vi="Thêm ảnh vào thư viện." en="Add images to the gallery." />;
  return (
    <div
      className="cms-block-wrapper grid w-full"
      style={{
        gridTemplateColumns: 'repeat(' + imageCount(props.perView) + ', minmax(0, 1fr))',
        gap: props.gap,
      }}
    >
      {images}
    </div>
  );
}

const control =
  'inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-current/25 hover:border-current focus-visible:outline-2 focus-visible:outline-offset-2';

function Carousel(props: CollectionProps) {
  const vi = useUIStore((s) => s.language === 'vi');
  const images = photos(props);
  const count = imageCount(props.perView);
  const pages = Math.max(1, images.length - count + 1);
  const [position, setPosition] = useState(0);
  const index = Math.min(position, pages - 1);
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [hover, setHover] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const rotating = props.autoplay && !props.isEditing && pages > 1 && !paused && !hover;

  useEffect(() => {
    if (!rotating || typeof props.interval !== 'number' || !Number.isFinite(props.interval)) return;
    const seconds = Math.min(60, Math.max(3, props.interval));
    const timer = window.setInterval(
      () => setPosition((n) => (Math.min(n, pages - 1) + 1) % pages),
      seconds * 1000,
    );
    return () => window.clearInterval(timer);
  }, [rotating, pages, props.interval]);

  function move(next: number) {
    setPaused(true);
    setPosition((next + pages) % pages);
  }

  if (!images.length)
    return <SetupHint {...props} vi="Thêm ảnh vào trình chiếu." en="Add images to the carousel." />;
  return (
    <section
      aria-label={props.title || (vi ? 'Trình chiếu ảnh' : 'Image carousel')}
      className="cms-block-wrapper w-full min-w-0"
      inert={props.isEditing}
      tabIndex={pages > 1 ? 0 : undefined}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setHover(true);
      }}
      onPointerLeave={() => setHover(false)}
      onFocus={(e) => {
        if (e.target.matches(':focus-visible')) setPaused(true);
      }}
      onKeyDown={(e) => {
        if (pages < 2 || e.altKey || e.ctrlKey || e.metaKey) return;
        if (e.key === 'ArrowLeft') move(index - 1);
        else if (e.key === 'ArrowRight') move(index + 1);
        else if (e.key === 'Home') move(0);
        else if (e.key === 'End') move(pages - 1);
        else return;
        e.preventDefault();
      }}
    >
      <div
        className="touch-pan-y touch-pinch-zoom overflow-hidden"
        onTouchStart={(e) => {
          setPaused(true);
          const point = e.touches[0];
          touch.current = e.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
        }}
        onTouchCancel={() => {
          touch.current = null;
        }}
        onTouchEnd={(e) => {
          const start = touch.current;
          touch.current = null;
          if (!start) return;
          const point = e.changedTouches[0];
          const dx = point.clientX - start.x;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(point.clientY - start.y))
            move(index + (dx < 0 ? 1 : -1));
        }}
      >
        <div
          className="flex motion-safe:transition-transform motion-safe:duration-300"
          style={{ marginRight: '-' + props.gap, transform: 'translateX(' + (-100 * index) / count + '%)' }}
        >
          {images.map((image, i) => (
            <div
              key={image.key}
              className="min-w-0 shrink-0"
              style={{ width: 100 / count + '%', paddingRight: props.gap }}
              aria-hidden={i < index || i >= index + count}
            >
              {image}
            </div>
          ))}
        </div>
      </div>
      {pages > 1 && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          {props.autoplay && (
            <button
              type="button"
              className={control}
              onClick={() => setPaused(!paused)}
              aria-label={paused ? (vi ? 'Tự chạy' : 'Play') : vi ? 'Tạm dừng' : 'Pause'}
            >
              {paused ? <Play size={16} /> : <Pause size={16} />}
            </button>
          )}
          <button
            type="button"
            className={control}
            aria-label={vi ? 'Ảnh trước' : 'Previous image'}
            onClick={() => move(index - 1)}
          >
            <ChevronLeft size={18} />
          </button>
          {pages <= 6 && (
            <div className="flex items-center">
              {Array.from({ length: pages }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  className="grid size-6 cursor-pointer place-items-center rounded-full focus-visible:outline-2"
                  aria-label={(vi ? 'Đến ảnh ' : 'Go to image ') + (i + 1)}
                  aria-current={i === index ? 'true' : undefined}
                  onClick={() => move(i)}
                >
                  <span
                    className={
                      i === index
                        ? 'size-2.5 rounded-full bg-current'
                        : 'size-2 rounded-full border border-current'
                    }
                  />
                </button>
              ))}
            </div>
          )}
          <span
            className={pages <= 6 ? 'sr-only' : 'text-sm tabular-nums'}
            aria-live={rotating ? 'off' : 'polite'}
            aria-atomic="true"
          >
            {index + 1} / {pages}
          </span>
          <button
            type="button"
            className={control}
            aria-label={vi ? 'Ảnh sau' : 'Next image'}
            onClick={() => move(index + 1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </section>
  );
}

export const mediaViews = {
  video: { component: (props: MediaProps) => <Player {...props} kind="video" />, Icon: Video },
  audio: { component: (props: MediaProps) => <Player {...props} kind="audio" />, Icon: Headphones },
  gallery: { component: Gallery, Icon: Images },
  carousel: { component: Carousel, Icon: GalleryHorizontalEnd },
  youtube: { component: (props: MediaProps) => <Embed {...props} kind="youtube" />, Icon: CirclePlay },
  map: { component: (props: MediaProps) => <Embed {...props} kind="map" />, Icon: MapPin },
};
