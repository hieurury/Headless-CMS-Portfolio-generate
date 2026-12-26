import { DesignContext } from '../../features/design/DesignContext';
import type { ProjectTheme } from '@cms/layout-core/design';
import './projectTheme.css';
import { useContext } from 'react';
import { FrameContext } from './responsive';
import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { useUIStore } from '../../store/uiStore';
import type { PageMeta } from '../types/layout.types';

export function PageSurface({
  meta,
  projectTheme,
  children,
}: {
  meta?: PageMeta;
  projectTheme?: ProjectTheme;
  children: ReactNode;
}) {
  const current = useContext(DesignContext);
  const shared = projectTheme ?? current?.theme;
  const width = useContext(FrameContext);
  const theme = useUIStore((state) => state.theme);
  const palette = meta?.colors?.[theme];
  const layout = meta?.pageLayout;
  const padding = layout?.type === 'custom' ? layout.padding : undefined;
  const family = shared?.font ?? meta?.fonts?.main;
  const heading = shared?.headingFont;
  useEffect(() => {
    const fonts = new Set([family, heading]);
    const links: HTMLLinkElement[] = [];
    for (const font of fonts) {
      if (!font || font === 'Inter') continue;
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(font) + '&display=swap';
      document.head.appendChild(link);
      links.push(link);
    }
    return () => links.forEach((link) => link.remove());
  }, [family, heading]);

  const style = {
    fontFamily: family ? JSON.stringify(family) : undefined,
    color: shared?.text,
    backgroundColor: shared?.background,
    fontSize: shared?.bodySize,
    '--cms-heading-font': heading ? JSON.stringify(heading) : undefined,
    '--cms-desc-color': shared?.text,
    '--cms-primary': shared?.primary,
    '--cms-secondary': shared?.secondary,
    '--cms-background': shared?.background,
    '--cms-text': shared?.text,
    '--cms-radius': shared?.radius === undefined ? undefined : shared.radius + 'px',
    '--color-primary': shared?.primary ?? palette?.primary,
    '--color-secondary': shared?.secondary ?? palette?.secondary,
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
      data-project-headings={!!heading || undefined}
      data-project-size={shared?.bodySize}
      data-project-radius={shared?.radius}
      data-project-primary={shared?.primary}
      className={`w-full min-h-full ${layout?.type === 'fluid' ? 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8' : ''}`}
      style={style}
    >
      {children}
    </div>
  );
}
