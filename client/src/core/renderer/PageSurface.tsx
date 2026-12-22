import { useContext } from 'react';
import { FrameContext } from './responsive';
import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { useUIStore } from '../../store/uiStore';
import type { PageMeta } from '../types/layout.types';

export function PageSurface({ meta, children }: { meta?: PageMeta; children: ReactNode }) {
  const width = useContext(FrameContext);
  const theme = useUIStore((state) => state.theme);
  const palette = meta?.colors?.[theme];
  const layout = meta?.pageLayout;
  const padding = layout?.type === 'custom' ? layout.padding : undefined;
  const family = meta?.fonts?.main;
  useEffect(() => {
    if (!family || family === 'Inter' || document.getElementById('cms-google-fonts')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(family) + '&display=swap';
    document.head.appendChild(link);
    return () => link.remove();
  }, [family]);

  const style = {
    fontFamily: family ? JSON.stringify(family) : undefined,
    '--color-primary': palette?.primary,
    '--color-secondary': palette?.secondary,
    ...Object.fromEntries(
      (palette?.accents ?? []).map((value, index) => ['--color-accent-' + (index + 1), value]),
    ),
    ...(layout?.type === 'fluid' && width !== null
      ? { paddingInline: width >= 1024 ? '2rem' : width >= 640 ? '1.5rem' : '1rem' }
      : {}),
    paddingTop: padding?.top ? padding.top + 'px' : undefined,
    paddingRight: padding?.right ? padding.right + 'px' : undefined,
    paddingBottom: padding?.bottom ? padding.bottom + 'px' : undefined,
    paddingLeft: padding?.left ? padding.left + 'px' : undefined,
  } as CSSProperties;

  return (
    <div
      className={`w-full min-h-full ${layout?.type === 'fluid' ? 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8' : ''}`}
      style={style}
    >
      {children}
    </div>
  );
}
