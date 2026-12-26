import { createContext, useContext, useMemo, useSyncExternalStore } from 'react';
import {
  breakpointAt,
  breakpoints,
  desktopStart,
  tabletStart,
  styleField,
  validStyle,
} from '@cms/layout-core/responsive';
import { boxStyles, isTextStyle, hasInnerLayout } from '@cms/layout-core/compiler';
import type { Breakpoint, LayoutSection, StyleValue } from '../types/layout.types';
import './responsive.css';

// The editor's design width is independent of zoom and dashboard chrome.
export const FrameContext = createContext<number | null>(null);
// Only registry components that change their own markup need a breakpoint event.
// Grid, Flex, visibility, box styles and motion are entirely CSS on public pages.
const queries = ['(min-width:' + tabletStart + 'px)', '(min-width:' + desktopStart + 'px)'];
const listeners = new Set<() => void>();
let media: MediaQueryList[] | undefined;
function mediaQueries() {
  return (media ??= queries.map((query) => window.matchMedia(query)));
}
const notifyAll = () => listeners.forEach((listener) => listener());
function subscribeMode(notify: () => void) {
  if (!listeners.size) for (const item of mediaQueries()) item.addEventListener('change', notifyAll);
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
    if (!listeners.size) for (const item of mediaQueries()) item.removeEventListener('change', notifyAll);
  };
}
const idle = () => () => {};
const desktop = () => 'desktop' as const;
function publicMode() {
  const [tablet, desktop] = mediaQueries();
  return desktop.matches ? 'desktop' : tablet.matches ? 'tablet' : 'mobile';
}

export function useComponentProps(raw: LayoutSection) {
  const frame = useContext(FrameContext);
  const active =
    frame === null &&
    !hasInnerLayout(raw.type) &&
    !!raw.responsive &&
    [raw.responsive.tablet, raw.responsive.mobile].some(
      (layer) =>
        layer && Object.keys(layer).some((key) => !!styleField(raw.type, key) && !isTextStyle(raw.type, key)),
    );
  const mode = useSyncExternalStore(active ? subscribeMode : idle, active ? publicMode : desktop);
  return useMemo(
    () =>
      !active && frame === null
        ? raw.props
        : responsiveSection(raw, frame === null ? mode : breakpointAt(frame), frame ?? undefined).section
            .props,
    [raw, frame, mode, active],
  );
}

export function useFrameWidth() {
  const width = useContext(FrameContext);
  return width ?? window.innerWidth;
}
export function useBreakpoint() {
  const frame = useContext(FrameContext);
  const screen = useSyncExternalStore(
    frame === null ? subscribeMode : idle,
    frame === null ? publicMode : desktop,
  );
  return frame === null ? screen : breakpointAt(frame);
}

export function responsiveSection(raw: LayoutSection, mode: Breakpoint, width?: number) {
  const style: Record<string, StyleValue> = {};
  const props = { ...raw.props };
  for (const layer of breakpoints) {
    for (const [key, value] of Object.entries(raw.responsive?.[layer] ?? {})) {
      if (!validStyle(raw.type, key, value)) continue;
      if (styleField(raw.type, key) || key === 'gridColumns') props[key] = value;
      else style[key] = value;
    }
    if (layer === mode) break;
  }
  // In the editor, resolve viewport widths against the page, not the containing dashboard.
  if (width !== undefined && width !== window.innerWidth) {
    const toPixels = (value: string) =>
      value.replace(/(-?[\d.]+)vw\b/g, (_, n: string) => (Number(n) * width) / 100 + 'px');
    for (const [key, value] of Object.entries(style))
      if (typeof value === 'string' && value.includes('vw')) style[key] = toPixels(value);
    for (const key of ['margin', 'padding']) {
      const value = props[key];
      if (typeof value === 'string' && value.includes('vw')) props[key] = toPixels(value);
    }
  }
  return {
    section: { ...raw, props },
    hidden: style.visible === false,
    hover:
      typeof style.hoverEffect === 'string' && style.hoverEffect !== 'none' ? style.hoverEffect : undefined,
    box: boxStyles(style),
  };
}

export function useResponsiveSection(raw: LayoutSection) {
  const width = useFrameWidth();
  return useMemo(() => responsiveSection(raw, breakpointAt(width), width), [raw, width]);
}
