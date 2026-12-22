import { styleField, validStyle } from '@cms/layout-core/responsive';
import { findSectionById, replaceSection } from '../../core/utils/layoutUtils';
import type { Breakpoint, PageLayout, StyleValue } from '../../core/types/layout.types';
import { changeProps } from './commands';

// Keep original component settings as the base. Never copy resolved props into a smaller viewport.
export function changeStyle(
  layout: PageLayout,
  id: string,
  mode: Breakpoint,
  key: string | null,
  value?: StyleValue,
) {
  const block = findSectionById(layout.sections, id);
  if (!block) return layout;
  if (key !== null && value !== undefined && !validStyle(block.type, key, value)) return layout;
  if (key !== null && mode === 'desktop' && styleField(block.type, key)) {
    return value === undefined ? layout : changeProps(layout, id, { [key]: value });
  }
  const responsive = { ...block.responsive };
  const layer = { ...responsive[mode] };
  if (key === null) {
    if (!responsive[mode]) return layout;
    delete responsive[mode];
  } else {
    if (Object.is(layer[key], value)) return layout;
    if (value === undefined) delete layer[key];
    else layer[key] = value;
    if (Object.keys(layer).length) responsive[mode] = layer;
    else delete responsive[mode];
  }
  const next = { ...block };
  if (Object.keys(responsive).length) next.responsive = responsive;
  else delete next.responsive;
  return { ...layout, sections: replaceSection(layout.sections, id, next) };
}
