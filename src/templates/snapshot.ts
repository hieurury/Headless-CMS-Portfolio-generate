import { randomUUID } from 'node:crypto';
import { BadRequestException } from '@nestjs/common';
import { designLayout, type ProjectDesign } from '@cms/layout-core/design';
import type { LayoutSection, PageLayout } from '@cms/layout-core/layout';
import { childRuleFor } from '@cms/layout-core/rules';
import { copyTemplate } from '@cms/layout-core/template';
import { inspectLayout } from '../dynamic/layout-contract';
import { validateDesignUsage } from '../portfolios/design-validation';
import type { SaveTemplateDto } from './template.dto';

function check(ok: unknown, reason = 'Invalid template block'): asserts ok {
  if (!ok) throw new BadRequestException(reason);
}

function validateProps(value: unknown, depth = 0) {
  check(depth <= 32);
  if (typeof value === 'string')
    check(!/^blob:/i.test(value), 'Upload pending media before saving');
  else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      check(!['__proto__', 'prototype', 'constructor'].includes(key));
      validateProps(item, depth + 1);
    }
  }
}

// The client submits an editable tree, never a resolved public query result.
// Only static props and style settings survive in the private snapshot.
export function snapshot(input: SaveTemplateDto, design?: ProjectDesign) {
  const full = input.kind === 'page';
  const layout: PageLayout = full
    ? input.layout
    : { sections: input.layout.sections, hideHeader: true, hideFooter: true };
  inspectLayout(layout);
  check(layout.sections.length, 'Empty template');
  validateDesignUsage(layout, design);
  const resolved = designLayout(layout, design);
  const ids = new Set<string>();
  let blockCount = 0;
  let disconnected = 0;
  function detach(node: LayoutSection, fixed = false): LayoutSection[] {
    if (
      !node ||
      node.type === 'list-control' ||
      node.type === '_empty' ||
      node.type === '_colpad'
    ) {
      return fixed
        ? [{ id: randomUUID(), type: '_empty', props: {}, children: [] }]
        : [];
    }
    const rule = childRuleFor(node.type);
    check(
      rule &&
        typeof node.id === 'string' &&
        node.id.trim() &&
        !ids.has(node.id) &&
        (node.name === undefined || typeof node.name === 'string') &&
        node.props &&
        typeof node.props === 'object' &&
        !Array.isArray(node.props) &&
        (rule !== 'none' || !node.children?.length),
    );
    ids.add(node.id);
    blockCount++;
    if (node.query) disconnected++;
    const props = { ...node.props };
    for (const key of Object.keys(node.bindings ?? {})) props[key] = '';
    validateProps(props);
    const preserve = rule === 'columns' || rule === 'rows' || rule === 'single';
    const children = node.children?.flatMap((child) => detach(child, preserve));
    return [
      {
        id: node.id,
        type: node.type,
        props,
        ...(node.name && { name: node.name }),
        ...(node.responsive && { responsive: node.responsive }),
        ...(children && { children }),
      },
    ];
  }
  const sections = resolved.sections.flatMap((node) => detach(node));
  check(blockCount, 'Select content, not only list controls');
  const result = copyTemplate(
    {
      sections,
      ...(full &&
        (layout.hideHeader || design?.headerId) && { hideHeader: true }),
      ...(full &&
        (layout.hideFooter || design?.footerId) && { hideFooter: true }),
    },
    () => randomUUID(),
  );
  inspectLayout(result);
  const meta =
    full && input.meta
      ? {
          colors: input.meta.colors,
          fonts: input.meta.fonts,
          pageLayout: input.meta.pageLayout,
        }
      : undefined;
  const data = {
    layout: result,
    blockCount,
    disconnected,
    theme: design?.theme ?? {},
    meta,
  };
  check(
    Buffer.byteLength(JSON.stringify(data)) <= 900000,
    'Template exceeds 900 KB',
  );
  return data;
}
