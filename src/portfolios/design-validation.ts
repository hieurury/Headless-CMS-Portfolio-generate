import { BadRequestException } from '@nestjs/common';
import {
  AVAILABLE_FONTS,
  designLayout,
  DesignError,
  instanceType,
  type ProjectDesign,
} from '@cms/layout-core/design';
import type { PageLayout, LayoutSection } from '@cms/layout-core/layout';
import { childRuleFor } from '@cms/layout-core/rules';
import { inspectLayout } from '../dynamic/layout-contract';

function ensure(valid: unknown, reason: string): asserts valid {
  if (!valid) throw new BadRequestException(reason);
}
function record(input: unknown): input is Record<string, unknown> {
  return !!input && typeof input === 'object' && !Array.isArray(input);
}
const isId = (value: unknown) =>
  typeof value === 'string' && /^[\w-]{1,100}$/.test(value);
const allowed = (value: object, keys: string[]) =>
  Object.keys(value).every((key) => keys.includes(key));
const hex = /^#(?:[a-f\d]{3,4}|[a-f\d]{6}|[a-f\d]{8})$/i;

export function validateDesign(input: ProjectDesign, previous?: ProjectDesign) {
  ensure(
    record(input) &&
      allowed(input, ['components', 'theme', 'headerId', 'footerId']) &&
      Array.isArray(input.components) &&
      input.components.length <= 100 &&
      record(input.theme),
    'Invalid project design',
  );
  ensure(
    Buffer.byteLength(JSON.stringify(input)) <= 900000,
    'Design exceeds 900 KB',
  );
  for (const [key, value] of Object.entries(input.theme)) {
    if (['primary', 'secondary', 'background', 'text'].includes(key))
      ensure(
        typeof value === 'string' && hex.test(value),
        'Invalid theme color',
      );
    else if (['font', 'headingFont'].includes(key))
      ensure(
        AVAILABLE_FONTS.some((font) => font === value),
        'Invalid theme font',
      );
    else if (key === 'bodySize' || key === 'radius')
      ensure(
        typeof value === 'number' &&
          Number.isInteger(value) &&
          (key === 'bodySize'
            ? value >= 12 && value <= 32
            : value >= 0 && value <= 40),
        'Invalid theme dimension',
      );
    else throw new BadRequestException('Unknown theme field');
  }
  const names = new Set<string>();
  const ids = new Set<string>();
  for (const component of input.components) {
    ensure(
      record(component) &&
        allowed(component, ['id', 'name', 'root', 'archived']) &&
        isId(component.id) &&
        !ids.has(component.id) &&
        typeof component.name === 'string' &&
        component.name.trim().length > 0 &&
        component.name.length <= 80 &&
        (component.archived === undefined ||
          typeof component.archived === 'boolean'),
      'Invalid shared component',
    );
    ids.add(component.id);
    if (!component.archived) {
      const name = component.name.trim().toLowerCase();
      ensure(!names.has(name), 'Component name already in use');
      names.add(name);
    }
    const nodes = new Set<string>();
    function check(node: LayoutSection, depth: number) {
      ensure(
        record(node) &&
          depth <= 24 &&
          nodes.size < 300 &&
          typeof node.id === 'string' &&
          node.id.length > 0 &&
          node.id.length <= 250 &&
          !nodes.has(node.id) &&
          typeof node.type === 'string' &&
          record(node.props) &&
          (node.name === undefined || typeof node.name === 'string'),
        'Invalid shared block or duplicate ID',
      );
      nodes.add(node.id);
      const rule = childRuleFor(node.type);
      ensure(
        (rule || (depth > 0 && node.type === '_empty')) &&
          node.type !== 'form' &&
          node.type !== instanceType &&
          !node.query &&
          !node.bindings &&
          node.styleId === undefined,
        'Shared components cannot contain data bindings or other instances',
      );
      ensure(
        node.children === undefined || Array.isArray(node.children),
        'Invalid shared children',
      );
      if (!rule || rule === 'none')
        ensure(!node.children?.length, 'Unexpected shared children');
      node.children?.forEach((child) => check(child, depth + 1));
    }
    check(component.root, 0);
    inspectLayout({ sections: [component.root] });
  }
  for (const old of previous?.components ?? [])
    ensure(ids.has(old.id), 'Archive components instead of deleting their IDs');
  for (const id of [input.headerId, input.footerId])
    if (id !== undefined)
      ensure(
        input.components.some((item) => item.id === id && !item.archived),
        'Unknown or archived header or footer',
      );
  ensure(
    !input.headerId || input.headerId !== input.footerId,
    'Choose different components for header and footer',
  );
}

export function validateDesignUsage(
  layout: PageLayout,
  design?: ProjectDesign,
) {
  for (const flag of [layout.hideHeader, layout.hideFooter])
    ensure(
      flag === undefined || typeof flag === 'boolean',
      'Invalid project slot visibility',
    );
  function check(node: LayoutSection) {
    if (!node) return;
    if (node.type === instanceType) {
      ensure(
        record(node.props) &&
          allowed(node.props, ['componentId', 'overrides']) &&
          isId(node.props.componentId) &&
          typeof node.id === 'string' &&
          !!node.id &&
          !node.children?.length &&
          !node.query &&
          !node.bindings,
        'Invalid shared component instance',
      );
      const changes = node.props.overrides;
      if (changes !== undefined)
        ensure(
          Array.isArray(changes) &&
            changes.length <= 100 &&
            changes.every(
              (change) =>
                record(change) &&
                allowed(change, ['nodeId', 'field', 'value']) &&
                typeof change.nodeId === 'string' &&
                typeof change.field === 'string' &&
                typeof change.value === 'string' &&
                change.value.length <= 10000,
            ),
          'Invalid instance text',
        );
    }
    node.children?.forEach(check);
  }
  layout.sections.forEach(check);
  try {
    const resolved = designLayout(layout, design);
    if (resolved !== layout) inspectLayout(resolved);
  } catch (err) {
    if (err instanceof DesignError) throw new BadRequestException(err.message);
    throw err;
  }
}
