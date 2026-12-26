import { BadRequestException } from '@nestjs/common';
import type { BlockQuery, ListState, ListValue } from '@cms/layout-core/query';
import type { PublishedEntries } from '../content/published-entries';
import type { SourcePolicy } from '../projects/project-source';
import { BindingError } from './bind';
import type { DetailRoute } from './layout-contract';
import { indexDetails, sourceFields, sourceRows } from './values';

function compatible(type: 'text' | 'number' | 'boolean', value: ListValue) {
  return type === 'text'
    ? typeof value === 'string'
    : type === 'number'
      ? Number.isFinite(value)
      : typeof value === 'boolean';
}

export async function readList(
  entries: PublishedEntries,
  owner: string,
  policy: SourcePolicy | undefined,
  q: BlockQuery,
  state: ListState,
  route?: DetailRoute,
  previewEntryId?: string,
) {
  const grant = await entries.grant(owner, policy, q.collectionId);
  const columns = sourceFields(grant);
  const fields = new Map(columns.map((field) => [field.id, field]));
  function field(id: string) {
    const f = fields.get(id);
    if (!f) throw new BindingError('List field unavailable');
    return f;
  }

  const fixed = q.filter && {
    field: field(q.filter.fieldId),
    value: q.filter.equals,
  };
  if (fixed && !compatible(fixed.field.type, fixed.value))
    throw new BindingError('Filter field unavailable or incompatible');
  const controls = q.controls;
  const search = (controls?.search ?? []).map(field);
  if (search.some((f) => f.type !== 'text'))
    throw new BindingError('Search requires text fields');
  const text = state.search?.trim();
  if (text?.includes('\0'))
    throw new BadRequestException('Invalid search text');
  const filters = (controls?.filters ?? []).map(({ fieldId }, i) => {
    const f = field(fieldId);
    const values = state.filters?.[i] ?? [];
    if (!values.every((value) => compatible(f.type, value)))
      throw new BadRequestException('Invalid list filter value');
    return { field: f, values };
  });
  const sortField = controls?.sortField ? field(controls.sortField) : undefined;
  if (sortField?.type === 'boolean')
    throw new BindingError('Sort requires a number or text field');
  const order = state.sort ?? q.sort ?? 'newest';
  const slug = route && fields.get(route.slugFieldId);
  const page = await grant.page({
    columns,
    fixed,
    filters,
    previewEntryId,
    slug,
    search: text ? { fields: search, text } : undefined,
    order: order === 'asc' || order === 'desc' ? sortField : undefined,
    direction: order === 'oldest' || order === 'asc' ? 1 : -1,
    page: state.page ?? 1,
    limit: q.limit ?? 20,
  });
  const source = sourceRows(
    grant.type,
    columns,
    page.rows,
    (row, _, index) => row.cells[index],
  );
  const uniqueSlugs = new Map<string, string>();
  if (route && slug) {
    for (const [value, item] of indexDetails(source, route))
      if (slug.id === '$id' || page.unique.has(value))
        uniqueSlugs.set(item.id, value);
  }
  return { source, total: page.total, choices: page.choices, uniqueSlugs };
}
