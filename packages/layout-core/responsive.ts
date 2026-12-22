import { blockCatalog, type BlockType, type FieldSchema } from './catalog';

export const breakpoints = ['desktop', 'tablet', 'mobile'] as const;
export type Breakpoint = (typeof breakpoints)[number];
export type StyleValue = string | number | boolean;
export type ResponsiveStyles = Partial<
  Record<Breakpoint, Record<string, StyleValue>>
>;
export const tabletStart = 768;
export const desktopStart = 992;

export function breakpointAt(width: number): Breakpoint {
  if (width >= desktopStart) return 'desktop';
  return width >= tabletStart ? 'tablet' : 'mobile';
}

// A missing value inherits. Zero, false and an explicitly cleared color are values.
export function resolveStyle(
  styles: ResponsiveStyles | undefined,
  mode: Breakpoint,
  key: string,
): { source: Breakpoint | undefined; value: StyleValue | undefined } {
  for (let i = breakpoints.indexOf(mode); i >= 0; i--) {
    const source = breakpoints[i];
    const layer = styles?.[source];
    if (layer && Object.hasOwn(layer, key))
      return { source, value: layer[key] };
  }
  return { source: undefined, value: undefined };
}

const presentationKeys = new Set([
  'alignX',
  'alignY',
  'textAlign',
  'direction',
  'justify',
  'align',
  'wrap',
  'gap',
  'margin',
  'padding',
  'size',
  'letterSpacing',
  'gradient',
  'fullWidth',
  'shape',
  'variant',
  'background',
  'backgroundColor',
  'textColor',
  'color',
  'style',
  'maxWidth',
  'borderRadius',
  'objectFit',
  'aspectRatio',
  'filter',
  'transparent',
  'sticky',
  'striped',
  'bordered',
  'headerBackgroundColor',
  'borderColor',
  'iconPosition',
  'showIcon',
]);

export function styleField(type: string, key: string): FieldSchema | undefined {
  if (!presentationKeys.has(key) || !Object.hasOwn(blockCatalog, type)) return;
  const fields: Record<string, FieldSchema> =
    blockCatalog[type as BlockType].schema;
  return fields[key];
}

const lengthPattern =
  /^(?:0|(?:\d{1,5}(?:\.\d{1,4})?|\.\d{1,4})(?:px|rem|em|vw|vh|%))$/;
const hex = /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i;
function validLength(value: unknown): boolean {
  return typeof value === 'string' && lengthPattern.test(value);
}
export function validSpacing(key: string, value: string) {
  if (value === '') return true;
  const terms = value.trim().split(/\s+/);
  return (
    value.length <= 100 &&
    terms.length <= 4 &&
    terms.every(
      (part) =>
        validLength(part) ||
        (key === 'margin' &&
          (part === 'auto' ||
            (part.startsWith('-') && validLength(part.slice(1))))),
    )
  );
}

export function validStyle(
  type: string,
  key: string,
  value: unknown,
): value is StyleValue {
  switch (key) {
    case 'visible':
      return typeof value === 'boolean';
    case 'width':
    case 'height':
      return validLength(value) || value === 'auto' || value === 'fit-content';
    case 'maxWidthCss':
    case 'maxHeight':
      return validLength(value) || value === 'none';
    case 'minWidth':
    case 'minHeight':
    case 'borderRadiusCss':
      return validLength(value);
    case 'borderWidth':
      return (
        typeof value === 'string' && validLength(value) && !value.endsWith('%')
      );
    case 'borderStyle':
      return (
        typeof value === 'string' &&
        ['none', 'solid', 'dashed', 'dotted'].includes(value)
      );
    case 'borderColorCss':
      return typeof value === 'string' && hex.test(value);
    case 'opacity':
      return typeof value === 'number' && value >= 0 && value <= 100;
    case 'shadow':
      return (
        typeof value === 'string' && ['none', 'sm', 'md', 'lg'].includes(value)
      );
    case 'hoverEffect':
      return (
        typeof value === 'string' &&
        ['none', 'lift', 'grow', 'fade'].includes(value)
      );
    case 'transitionMs':
      return (
        typeof value === 'number' &&
        Number.isInteger(value) &&
        value >= 0 &&
        value <= 2000
      );
    case 'gridColumns':
      return (
        type === 'columns' &&
        (value === 'auto' ||
          (typeof value === 'number' &&
            Number.isInteger(value) &&
            value >= 1 &&
            value <= 12))
      );
  }
  const field = styleField(type, key);
  switch (field?.type) {
    case 'select':
      return typeof value === 'string' && !!field.options?.includes(value);
    case 'boolean':
      return typeof value === 'boolean';
    case 'color':
      return (
        typeof value === 'string' &&
        (value === '' || value === 'transparent' || hex.test(value))
      );
    case 'spacing':
      return typeof value === 'string' && validSpacing(key, value);
    default:
      return false;
  }
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

// Existing desktop component fields stay in props. Only new box styles need a desktop layer.
export function validResponsive(
  type: string,
  styles: unknown,
): styles is ResponsiveStyles {
  return (
    record(styles) &&
    Object.entries(styles).every(
      ([mode, layer]) =>
        breakpoints.some((bp) => bp === mode) &&
        record(layer) &&
        Object.entries(layer).every(
          ([key, value]) =>
            (mode !== 'desktop' || !styleField(type, key)) &&
            validStyle(type, key, value),
        ),
    )
  );
}
