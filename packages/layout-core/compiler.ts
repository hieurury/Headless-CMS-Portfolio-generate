import { ALIGN_MAP, GAP_MAP, JUSTIFY_MAP, gridGaps, gridLayout } from './geometry';
import {
  breakpoints,
  breakpointAt,
  desktopStart,
  tabletStart,
  styleField,
  validStyle,
  type Breakpoint,
  type StyleValue,
} from './responsive';

import type { LayoutSection as StyleNode } from './layout';

const shadows: Record<string, string> = {
  none: 'none',
  sm: '0 1px 4px rgb(0 0 0 / 0.13)',
  md: '0 6px 18px rgb(0 0 0 / 0.16)',
  lg: '0 16px 42px rgb(0 0 0 / 0.2)',
};

// React-compatible names so the design canvas uses the very same box calculations.
export function boxStyles(style: Record<string, StyleValue>) {
  const box: Record<string, string | number> = {};
  for (const key of ['width', 'height', 'minWidth', 'minHeight', 'maxHeight', 'borderWidth']) {
    if (typeof style[key] === 'string') box[key] = style[key];
  }
  if (typeof style.maxWidthCss === 'string') box.maxWidth = style.maxWidthCss;
  if (typeof style.borderRadiusCss === 'string') box.borderRadius = style.borderRadiusCss;
  if (typeof style.borderColorCss === 'string') box.borderColor = style.borderColorCss;
  if (typeof style.borderStyle === 'string') {
    box.borderStyle = style.borderStyle;
    if (style.borderStyle !== 'none' && style.borderWidth === undefined) box.borderWidth = '1px';
  } else if (style.borderWidth !== undefined) box.borderStyle = 'solid';
  if (typeof style.opacity === 'number') box.opacity = style.opacity / 100;
  if (typeof style.shadow === 'string') box.boxShadow = shadows[style.shadow];
  if (style.hoverEffect && style.hoverEffect !== 'none')
    box['--cms-motion-ms'] = (style.transitionMs ?? 180) + 'ms';
  return box;
}

export function isLayoutBlock(type: string) {
  return type === 'columns' || type === 'rows' || type === 'flex';
}

// These blocks paint an inner element so the outer box remains independently resizable.
export function innerLayoutStyles(type: string, props: Record<string, unknown>): Record<string, string> {
  const styles: Record<string, string> = {};
  for (const [key, value] of Object.entries(props)) {
    if (!styleField(type, key) || typeof value !== 'string' || !validStyle(type, key, value)) continue;
    if (key === 'tracks') styles.gridTemplateColumns = 'repeat(' + value + ',minmax(0,1fr))';
    if (key === 'gap') styles.gap = value;
    if (key === 'padding') styles.padding = value || '0';
    if (key === 'backgroundColor') styles.backgroundColor = value || 'transparent';
    if (key === 'space') styles.height = value;
    if (key === 'thickness') styles.borderTopWidth = value;
    if (key === 'stroke') styles.borderTopStyle = value;
    if (key === 'color') styles.borderTopColor = value || 'currentColor';
  }
  return styles;
}
export function hasInnerLayout(type: string) {
  return ['section', 'grid', 'spacer', 'divider'].includes(type);
}

// Attribute selectors must be safe even for imported legacy IDs. No user-supplied
// identifier, field name, HTML, CSS function or URL is interpolated verbatim.
function selector(id: string) {
  const escaped = id.replace(/[^a-zA-Z0-9_-]/gu, (c) => '\\' + c.codePointAt(0)!.toString(16) + ' ');
  return '.cms-runtime [data-cms-style="' + escaped + '"]';
}

function layoutStyles(node: StyleNode, layer: Record<string, StyleValue>) {
  const result: Record<string, string> = {};
  const flex = node.type === 'flex';
  if (typeof layer.gap === 'string') result.gap = (flex ? GAP_MAP : gridGaps)[layer.gap];
  if (typeof layer.margin === 'string') result.margin = layer.margin || '0';
  if (typeof layer.padding === 'string') result.padding = layer.padding || '0';
  if (typeof layer.backgroundColor === 'string')
    result.backgroundColor = layer.backgroundColor || 'transparent';
  if (typeof layer.textColor === 'string') result.color = layer.textColor || 'inherit';
  if (flex) {
    if (typeof layer.direction === 'string') result.flexDirection = layer.direction;
    if (typeof layer.wrap === 'string') result.flexWrap = layer.wrap;
    if (typeof layer.justify === 'string') result.justifyContent = JUSTIFY_MAP[layer.justify];
    if (typeof layer.align === 'string') result.alignItems = ALIGN_MAP[layer.align];
  } else {
    if (typeof layer.alignX === 'string') result.justifyItems = layer.alignX;
    if (typeof layer.alignY === 'string') result.alignItems = layer.alignY;
    if (node.type === 'columns') {
      // An explicit 'auto' restores the original proportions, including uneven grids.
      const { template } = gridLayout({
        ...node,
        props: { ...node.props, gridColumns: layer.gridColumns },
      });
      if (template) result.gridTemplateColumns = template;
    }
  }
  return result;
}

// These properties are on inner text elements rather than the block box.
// Markers avoid depending on a particular heading level or a wrapper depth.
const textKeys = new Set([
  'size',
  'textAlign',
  'margin',
  'padding',
  'alignX',
  'alignY',
  'letterSpacing',
  'backgroundColor',
]);
export function isTextStyle(type: string, key: string) {
  return (type === 'heading' || type === 'description') && textKeys.has(key);
}

const sizes: Record<string, string> = {
  xs: '.75rem',
  sm: '.875rem',
  base: '1rem',
  lg: '1.125rem',
  xl: '1.25rem',
  '2xl': '1.5rem',
  '3xl': '1.875rem',
  '4xl': '2.25rem',
  '5xl': '3rem',
  '7xl': '4.5rem',
};
const tracking: Record<string, string> = {
  tighter: '-.05em',
  tight: '-.025em',
  normal: '0em',
  wide: '.025em',
  wider: '.05em',
  widest: '.1em',
};
const alignment: Record<string, string> = {
  left: 'flex-start',
  center: 'center',
  right: 'flex-end',
  top: 'flex-start',
  middle: 'center',
  bottom: 'flex-end',
};

function textRules(target: string, values: Record<string, StyleValue>, mode: Breakpoint, width?: number) {
  const outer: Record<string, string> = {};
  const inner: Record<string, string> = {};
  const text: Record<string, string> = {};
  if (typeof values.alignX === 'string') outer.justifyContent = alignment[values.alignX];
  if (typeof values.alignY === 'string') outer.alignItems = alignment[values.alignY];
  if (typeof values.backgroundColor === 'string')
    outer.backgroundColor = values.backgroundColor || 'transparent';
  if (typeof values.margin === 'string') inner.margin = values.margin || '0';
  if (typeof values.padding === 'string') inner.padding = values.padding || '0';
  if (typeof values.textAlign === 'string') inner.textAlign = values.textAlign;
  if (typeof values.letterSpacing === 'string') text.letterSpacing = tracking[values.letterSpacing];
  if (typeof values.size === 'string') {
    const size =
      mode === 'mobile'
        ? values.size
        : values.size === '4xl'
          ? '5xl'
          : values.size === '5xl'
            ? '7xl'
            : values.size;
    text.fontSize = sizes[size];
  }
  const root = target + ' > [data-cms-text]';
  return (
    cssRule(root, outer, width) +
    cssRule(root + ' > div', inner, width) +
    cssRule(root + ' [data-cms-field="text"]', text, width)
  );
}

function cssRule(target: string, fields: Record<string, string | number>, frameWidth?: number) {
  const declarations = Object.entries(fields)
    .map(([key, value]) => {
      const prop = key.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
      const css =
        frameWidth === undefined
          ? String(value)
          : String(value).replace(/(-?[\d.]+)vw\b/g, (_, n: string) => (Number(n) * frameWidth) / 100 + 'px');
      // Only the renderer's inline defaults need overriding.
      return prop + ':' + css + '!important';
    })
    .join(';');
  return declarations ? target + '{' + declarations + '}' : '';
}

const ranges: Record<Breakpoint, string> = {
  desktop: '(min-width:' + desktopStart + 'px)',
  tablet: '(' + tabletStart + 'px <= width < ' + desktopStart + 'px)',
  mobile: '(width < ' + tabletStart + 'px)',
};

// Preview uses the page frame, public pages use the browser viewport.
// A detached drag overlay lives outside the frame and needs its width in px.
export function compileLayoutCss(
  layout: { sections: readonly (StyleNode | null)[] },
  viewport: 'screen' | 'container' | number = 'screen',
): string {
  const frameWidth = typeof viewport === 'number' ? viewport : undefined;
  const query = viewport === 'container' ? '@container cms-page ' : '@media ';
  const groups: Record<Breakpoint, string[]> = { desktop: [], tablet: [], mobile: [] };
  const seen = new Set<string>();
  const base: string[] = [];
  const frame = frameWidth === undefined ? undefined : breakpointAt(frameWidth);
  function compile(node: StyleNode, id: string) {
    const target = selector(id);
    const geometry = isLayoutBlock(node.type);
    const values: Record<string, StyleValue> = {};
    const typography = node.type === 'heading' || node.type === 'description';
    if (geometry || hasInnerLayout(node.type)) {
      for (const [key, value] of Object.entries(node.props ?? {})) {
        if (styleField(node.type, key) && validStyle(node.type, key, value)) values[key] = value;
      }
    }
    const variants = new Map<string, Breakpoint[]>();
    for (const mode of breakpoints) {
      for (const [key, value] of Object.entries(node.responsive?.[mode] ?? {})) {
        if (validStyle(node.type, key, value)) values[key] = value;
      }
      if (frame && frame !== mode) continue;
      const fields: Record<string, string | number> = boxStyles(values);
      if (geometry) Object.assign(fields, layoutStyles(node, values));
      if (values.visible === false) fields.display = 'none';
      let rule = cssRule(target, fields, frameWidth);
      if (hasInnerLayout(node.type))
        rule += cssRule(target + ' > [data-cms-layout]', innerLayoutStyles(node.type, values), frameWidth);
      if (typography) rule += textRules(target, values, mode, frameWidth);
      const effect = values.hoverEffect;
      if (effect && effect !== 'none') {
        const action =
          effect === 'lift' ? 'translate:0 -4px' : effect === 'grow' ? 'scale:1.035' : 'filter:opacity(.7)';
        rule +=
          '@media(prefers-reduced-motion:no-preference){' +
          target +
          '{transition-property:translate,scale,filter;transition-duration:var(--cms-motion-ms);transition-timing-function:ease-out}' +
          target +
          ':has(:focus-visible){' +
          action +
          '}@media(hover:hover){' +
          target +
          ':hover{' +
          action +
          '}}}';
      }
      if (rule) {
        const modes = variants.get(rule) ?? [];
        modes.push(mode);
        variants.set(rule, modes);
      }
    }
    for (const [rule, modes] of variants) {
      if (frame || modes.length === breakpoints.length) base.push(rule);
      else for (const mode of modes) groups[mode].push(rule);
    }
  }
  function visit(nodes: readonly (StyleNode | null)[]) {
    for (const node of nodes) {
      if (!node) continue;
      const id = node.styleId ?? node.id;
      if (typeof id === 'string' && id && !seen.has(id)) {
        seen.add(id);
        if (node.responsive || isLayoutBlock(node.type) || hasInnerLayout(node.type)) compile(node, id);
      }
      if (Array.isArray(node.children)) visit(node.children);
    }
  }
  visit(layout.sections);
  for (const mode of breakpoints) {
    if (groups[mode].length) base.push(query + ranges[mode] + '{' + groups[mode].join('') + '}');
  }
  const css = base.join('\n');
  // Preview uses the full page frame as the nearest inline-size container.
  return viewport === 'container' ? css.replace(/(\d)vw(?=!important|\s)/g, '$1cqw') : css;
}
