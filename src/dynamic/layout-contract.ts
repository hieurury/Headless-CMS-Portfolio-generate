import { formsOf } from '@cms/layout-core/forms';
import { logicIssues } from '@cms/layout-core/logic';
import { validateControls } from './list-contract';
import { validResponsive } from '@cms/layout-core/responsive';
import { BadRequestException } from '@nestjs/common';
import { isObjectIdOrHexString } from 'mongoose';
import {
  bindableProps,
  type BlockQuery,
  type ListControls,
} from '@cms/layout-core/query';
import type { LayoutSection, PageLayout } from '../pages/schemas/page.schema';
import { normalizeSlug } from '../public/public-url';

export interface DetailRoute {
  collectionId: string;
  slugFieldId: string;
  fieldIds: string[];
}

function requireValid(condition: unknown, message: string): asserts condition {
  if (!condition) throw new BadRequestException(message);
}
function object(value: unknown) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function validateQuery(q: BlockQuery) {
  requireValid(
    object(q) && isObjectIdOrHexString(q.collectionId),
    'Invalid query collection',
  );
  requireValid(q.mode === 'list' || q.mode === 'detail', 'Invalid query mode');
  const keys =
    q.mode === 'detail'
      ? ['slugFieldId']
      : ['limit', 'sort', 'filter', 'detailPageId', 'controls'];
  requireValid(
    Object.keys(q).every((k) => ['mode', 'collectionId', ...keys].includes(k)),
    'Unexpected query option',
  );
  if (q.mode === 'detail') {
    requireValid(
      typeof q.slugFieldId === 'string' && q.slugFieldId.length,
      'Choose a detail slug field',
    );
    return;
  }
  if (q.controls !== undefined) validateControls(q.controls);
  if (q.limit !== undefined)
    requireValid(
      Number.isInteger(q.limit) && q.limit >= 1 && q.limit <= 50,
      'List limit must be 1–50',
    );
  if (q.sort !== undefined)
    requireValid(q.sort === 'newest' || q.sort === 'oldest', 'Invalid sort');
  if (q.detailPageId !== undefined)
    requireValid(isObjectIdOrHexString(q.detailPageId), 'Invalid detail page');
  const f = q.filter;
  if (f !== undefined)
    requireValid(
      object(f) &&
        typeof f.fieldId === 'string' &&
        f.fieldId.length &&
        Object.keys(f).length === 2 &&
        (typeof f.equals === 'boolean' ||
          typeof f.equals === 'string' ||
          Number.isFinite(f.equals)),
      'Invalid query filter',
    );
}

// Derive the route at publication, in the same write as the live layout. No source values are cached here.
export function inspectLayout(layout: PageLayout, slug?: string) {
  requireValid(Array.isArray(layout?.sections), 'Invalid page sections');
  let detail: DetailRoute | undefined;
  const controls = new Map<string, ListControls>();
  const slots = new Set<string>();
  let count = 0;
  let nodes = 0;
  let expanded = 0;
  function visit(node: LayoutSection, depth: number, parent?: BlockQuery) {
    if (node == null) return; // sparse cells from earlier editors
    requireValid(
      object(node) && depth <= 48 && ++nodes <= 5000,
      'Invalid or oversized block tree',
    );
    requireValid(!Object.hasOwn(node, 'styleId'), 'Reserved layout style ID');
    if (node.responsive !== undefined) {
      requireValid(
        validResponsive(node.type, node.responsive),
        'Invalid responsive block styles',
      );
    }
    requireValid(node.type !== '_list', 'Reserved list block');
    if (node.type === 'list-control') {
      const { listId, slot } = node.props ?? {};
      const key = JSON.stringify([listId, slot]);
      requireValid(
        !parent &&
          !node.query &&
          !node.children?.length &&
          typeof listId === 'string' &&
          listId.length > 0 &&
          listId.length <= 128 &&
          typeof slot === 'string' &&
          /^(search|reset|sort|empty|pager|filter:.{1,128})$/u.test(slot) &&
          !slots.has(key),
        'Invalid list control position',
      );
      slots.add(key);
    }
    if (node.query !== undefined) {
      requireValid(
        !parent && ++count <= 20,
        'Queries cannot nest or exceed 20 per page',
      );
      validateQuery(node.query);
      if (node.query.controls) {
        requireValid(
          typeof node.id === 'string' &&
            !!node.id &&
            node.id.length <= 128 &&
            !controls.has(node.id),
          'List controls require a unique ID',
        );
        controls.set(node.id, node.query.controls);
      }
      if (node.query.mode === 'detail') {
        requireValid(!detail, 'Only one detail query is allowed per page');
        requireValid(
          !slug || normalizeSlug(slug) !== 'post',
          'The post route is reserved for Blog',
        );
        detail = {
          collectionId: node.query.collectionId,
          slugFieldId: node.query.slugFieldId!,
          fieldIds: [],
        };
      }
    }
    const scope = node.query ?? parent;
    expanded += scope?.mode === 'list' ? (scope.limit ?? 20) : 1;
    requireValid(expanded <= 15000, 'The repeated layout is too large');
    if (node.bindings !== undefined) {
      requireValid(object(node.bindings), 'Invalid block bindings');
      for (const [prop, field] of Object.entries(node.bindings)) {
        requireValid(
          scope &&
            typeof field === 'string' &&
            field.length &&
            Object.hasOwn(bindableProps, node.type) &&
            bindableProps[node.type].includes(prop),
          'Invalid binding target',
        );
        if (field === '$detail')
          requireValid(
            prop === 'href' && scope.mode === 'list' && scope.detailPageId,
            'Select a detail page for this link',
          );
        if (scope.mode === 'detail' && !detail!.fieldIds.includes(field))
          detail!.fieldIds.push(field);
      }
    }
    if (node.children != null) {
      requireValid(Array.isArray(node.children), 'Invalid children');
      for (const child of node.children) visit(child, depth + 1, scope);
    }
  }
  for (const section of layout.sections) visit(section, 0);
  try {
    formsOf(layout);
  } catch (error) {
    throw new BadRequestException(
      error instanceof Error ? error.message : 'Invalid form',
    );
  }
  const issues = logicIssues(layout);
  if (issues.length) throw new BadRequestException(issues[0]);
  return { detail, count, controls };
}
