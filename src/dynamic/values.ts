import type { PublishedEntries } from '../content/published-entries';
import type { FieldDefinition } from '../content/content.types';
import type { DetailRoute } from './layout-contract';

type ProjectRead = Awaited<ReturnType<PublishedEntries['read']>>;
type Scalar = string | number | boolean;
type Field = {
  id: string;
  label: string;
  key: string;
  type: 'text' | 'number' | 'boolean';
  path: string[];
};
export type Item = { id: string; label: string; values: Map<string, Scalar> };

function valueAt(data: unknown, path: string[]) {
  let current = data;
  for (const key of path) {
    if (!current || typeof current !== 'object' || !Object.hasOwn(current, key))
      return;
    current = (current as Record<string, unknown>)[key];
  }
  if (
    typeof current === 'string' ||
    typeof current === 'boolean' ||
    typeof current === 'number'
  )
    return current;
}

export function sourceValues({ type, allowed, rows }: ProjectRead) {
  const fields: Field[] = [
    { id: '$id', key: 'id', label: 'ID', type: 'text', path: ['id'] },
  ];
  function add(fieldsToRead: FieldDefinition[], path: string[]) {
    for (const f of fieldsToRead) {
      const kind = f.schema.type;
      if (kind === 'object') {
        add(f.schema.fields, [...path, f.key]);
      } else if (
        allowed.has(f.id) &&
        (kind === 'number' || kind === 'text' || kind === 'boolean')
      ) {
        fields.push({
          id: f.id,
          type: kind,
          label: f.label,
          key: [...path, f.key].join('.'),
          path: ['data', ...path, f.key],
        });
      }
    }
  }
  if (type.kind === 'custom') add(type.fields, []);
  else {
    for (const key of ['title', 'slug', 'excerpt', 'coverImage'])
      fields.push({
        id: 'blog:' + key,
        key,
        label: key,
        type: 'text',
        path: ['blog', key],
      });
    for (const f of type.fields) {
      if (!allowed.has(f.id)) continue;
      const kind = f.schema.type;
      fields.push({
        id: f.id,
        key: f.key,
        label: f.label,
        type: kind === 'number' || kind === 'boolean' ? kind : 'text',
        path: ['data', f.key],
      });
    }
  }
  const title = fields.find((f) => f.key === 'title' || f.key === 'name');
  const entries: Item[] = rows.map((row) => {
    const values = new Map<string, Scalar>();
    for (const f of fields) {
      const value = valueAt(row, f.path);
      if (value !== undefined) values.set(f.id, value);
    }
    const name = title && values.get(title.id);
    return {
      id: row.id,
      label: typeof name === 'string' && name.trim() ? name : row.id,
      values,
    };
  });
  const descriptors = fields.map(({ id, key, type, label }) => ({
    id,
    key,
    type,
    label,
  }));
  return {
    entries,
    fields: new Map(descriptors.map((field) => [field.id, field])),
    descriptor: {
      collectionId: type.id,
      name: type.name,
      kind: type.kind,
      fields: descriptors,
      entries: entries.map(({ id, label }) => ({ id, label })),
    },
  };
}
export type DynamicSource = ReturnType<typeof sourceValues>;

// Disallow ambiguous slugs. Both duplicate records must be excluded, including in sitemap and generated links.
export function indexDetails(source: DynamicSource, route: DetailRoute) {
  const bySlug = new Map<string, Item>();
  const seen = new Set<string>();
  if (
    source.fields.get(route.slugFieldId)?.type !== 'text' ||
    route.fieldIds.some((id) => !source.fields.has(id))
  )
    return bySlug;
  for (const item of source.entries) {
    const slug = item.values.get(route.slugFieldId);
    if (
      typeof slug !== 'string' ||
      !/^[\p{L}\p{N}_-][\p{L}\p{M}\p{N}_.-]{0,198}$/u.test(slug)
    )
      continue;
    if (seen.has(slug)) bySlug.delete(slug);
    else {
      seen.add(slug);
      bySlug.set(slug, item);
    }
  }
  return bySlug;
}
