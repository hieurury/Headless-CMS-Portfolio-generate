import { ALIGN_MAP, GAP_MAP, JUSTIFY_MAP } from '@cms/layout-core/geometry';
export { gridLayout } from '@cms/layout-core/geometry';
import type { CSSProperties } from 'react';
import type { LayoutSection } from '../types/layout.types';

// These three layouts bypass the registry component. Paint their outer box once,
// outside the editor's grid controls and the runtime's cell wrappers.
export function layoutPaint({ props }: LayoutSection): CSSProperties {
  const value = (key: string) => {
    const raw = props[key];
    return typeof raw === 'string' && raw.length ? raw : undefined;
  };
  return {
    margin: value('margin'),
    padding: value('padding'),
    color: value('textColor'),
    backgroundColor: value('backgroundColor'),
  };
}

// A flex child sizes against its actual parent instead of a shrink-wrapped
// intermediate cell. Hidden children then consume neither space nor a gap.
export function flexChildBox(box: CSSProperties): CSSProperties {
  return { width: 'auto', height: 'auto', minWidth: 0, flexShrink: 0, ...box };
}

export function flexLayout(section: LayoutSection): CSSProperties {
  const direction = (section.props?.direction as string) ?? 'row';
  const gap = (section.props?.gap as string) ?? 'md';
  const justify = (section.props?.justify as string) ?? 'start';
  const align = (section.props?.align as string) ?? 'center';
  const wrap = (section.props?.wrap as string) ?? 'wrap';

  return {
    display: 'flex',
    flexDirection: direction as CSSProperties['flexDirection'],
    gap: GAP_MAP[gap] || '0',
    justifyContent: JUSTIFY_MAP[justify] || 'flex-start',
    alignItems: ALIGN_MAP[align] || 'center',
    flexWrap: wrap as CSSProperties['flexWrap'],
    width: '100%',
  };
}
