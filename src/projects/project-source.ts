import type {
  CollectionDefinition,
  FieldDefinition,
  ValueSchema,
} from '../content/content.types';

export interface ProjectDataSource {
  collectionId: string;
  kind: 'blog' | 'custom';
  access: 'private' | 'public';
  scope: 'selected' | 'published' | 'featured' | 'equals';
  filterFieldId?: string;
  equals?: string | number | boolean;
  entryIds: string[];
  fieldIds: string[];
}

export interface SourcePolicy {
  revision: number;
  sources: ProjectDataSource[];
}

export function publicSource(policy: SourcePolicy | undefined, id: string) {
  return policy?.sources.find(
    (s) => s.collectionId === id && s.access === 'public',
  );
}

// A container grant must never implicitly include its children.
function element(schema: ValueSchema): ValueSchema {
  return schema.type === 'array' ? element(schema.items) : schema;
}
export function readableBlogFields<T>(
  fields: T[],
  idOf: (field: T) => string,
  keyOf: (field: T) => string,
  approved: readonly string[],
  projectIds?: readonly string[],
): T[] {
  const counts = new Map<string, number>();
  for (const field of fields) {
    const key = keyOf(field);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const global = new Set(approved);
  const local = projectIds && new Set(projectIds);
  return fields.filter(
    (field) =>
      counts.get(keyOf(field)) === 1 &&
      global.has(idOf(field)) &&
      (!local || local.has(idOf(field))),
  );
}

export function readableIds(type: CollectionDefinition) {
  if (type.kind === 'blog')
    return new Set(
      readableBlogFields(
        type.fields,
        (f) => f.id,
        (f) => f.key,
        type.blog.publicFieldIds,
      ).map((f) => f.id),
    );
  const ids = new Set<string>();
  function visit(fields: FieldDefinition[]) {
    for (const field of fields) {
      const item = element(field.schema);
      if (item.type === 'object') visit(item.fields);
      else if (item.type !== 'relation') ids.add(field.id);
    }
  }
  visit(type.fields);
  return ids;
}

export function projectFields(fields: FieldDefinition[], allow: Set<string>) {
  function project(schema: ValueSchema, value: unknown): unknown {
    if (schema.type === 'array')
      return Array.isArray(value)
        ? value.map((item) => project(schema.items, item))
        : undefined;
    if (schema.type === 'object') return select(schema.fields, value);
    return value;
  }
  function visible(field: FieldDefinition): boolean {
    const item = element(field.schema);
    return item.type === 'object'
      ? item.fields.some(visible)
      : item.type !== 'relation' && allow.has(field.id);
  }
  function select(
    list: FieldDefinition[],
    obj: unknown,
  ): Record<string, unknown> {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {};
    const data = obj as Record<string, unknown>;
    return Object.fromEntries(
      list
        .filter((f) => visible(f) && Object.hasOwn(data, f.key))
        .map((f) => [f.key, project(f.schema, data[f.key])]),
    );
  }
  return (data: unknown) => select(fields, data);
}

// Only schema keys can become MongoDB paths. A filter can only inspect a disclosed scalar.
export function equalityFilter(
  type: CollectionDefinition,
  source: ProjectDataSource,
) {
  if (
    type.kind !== 'custom' ||
    !source.filterFieldId ||
    !source.fieldIds.includes(source.filterFieldId)
  )
    return;
  const field = type.fields.find((f) => f.id === source.filterFieldId);
  if (!field) return;
  const value = source.equals;
  if (
    (field.schema.type === 'text' && typeof value === 'string') ||
    (field.schema.type === 'number' &&
      typeof value === 'number' &&
      Number.isFinite(value)) ||
    (field.schema.type === 'boolean' && typeof value === 'boolean')
  )
    return { key: field.key, value };
}
