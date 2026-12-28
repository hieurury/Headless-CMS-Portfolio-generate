import { BadRequestException, ConflictException } from '@nestjs/common';
import { Types } from 'mongoose';
import type { CreateCollectionDto, EntryInput } from './content.dto';
import { invalid, isRecord, MAX_ITEMS, only, validKey } from './field-schema';
import { EntryStatus, type BlogContent, type BlogField } from './content.types';

function blogFields(fields: unknown[]): BlogField[] {
  if (fields.length > MAX_ITEMS) invalid('fields', 'Too many fields');
  const keys = new Set<string>();
  return fields.map((field, index) => {
    const path = 'fields[' + index + ']';
    if (!isRecord(field)) invalid(path, 'Expected field object');
    only(field, ['key', 'label', 'schema'], path);
    const { key, label, schema } = field;
    if (typeof key !== 'string' || key !== key.trim() || !validKey(key))
      invalid(path + '.key', 'Invalid field key');
    if (keys.has(key)) invalid(path + '.key', 'Duplicate field key');
    keys.add(key);
    if (typeof label !== 'string' || !label.trim())
      invalid(path + '.label', 'Label required');
    if (!isRecord(schema)) invalid(path + '.schema', 'Expected schema object');
    only(schema, ['type', 'options'], path + '.schema');
    const { type, options } = schema;
    if (
      typeof type !== 'string' ||
      ![
        'text',
        'textarea',
        'markdown',
        'number',
        'url',
        'date',
        'select',
        'image',
      ].includes(type)
    )
      invalid(path + '.schema.type', 'Unknown Blog field type');
    if (
      options !== undefined &&
      (!Array.isArray(options) ||
        options.some(
          (value: unknown) => typeof value !== 'string' || !value.trim(),
        ))
    )
      invalid(path + '.schema.options', 'Expected non-empty strings');
    if (type === 'select' && !options?.length)
      invalid(path + '.schema.options', 'Select requires options');
    return {
      id: new Types.ObjectId().toHexString(),
      key,
      label,
      schema: { type, options: options as string[] | undefined },
    };
  });
}

export function blogDefinition(input: CreateCollectionDto) {
  const { name, description } = input;
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  if (!slug) invalid('name', 'Name must produce a Blog slug');
  return {
    kind: 'blog' as const,
    name,
    description,
    fields: blogFields(input.fields),
    blog: { slug, publicFieldIds: [] },
  };
}

export function newArticle(input: EntryInput): BlogContent {
  const title = input.blog?.title;
  if (!title?.trim()) throw new BadRequestException('Blog title required');
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  return {
    ...input.blog,
    title,
    slug: base + '-' + Date.now(),
    layout: { sections: [] },
    tags: input.blog?.tags ?? [],
    viewCount: 0,
    readingTime: input.blog?.readingTime ?? 0,
    isFeatured: input.blog?.isFeatured ?? false,
  };
}

// An edit of a published article must not reset the original publication date.
export function articleDate(input: EntryInput, previous?: EntryStatus) {
  if (input.publishedAt !== undefined) return input.publishedAt;
  if (
    input.status === EntryStatus.PUBLISHED &&
    previous !== EntryStatus.PUBLISHED
  )
    return new Date().toISOString();
}

export async function checkSlug<T>(
  operation: Promise<T>,
  entity: 'collection' | 'entry',
) {
  try {
    return await operation;
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 11000)
      throw new ConflictException('Blog ' + entity + ' slug already in use');
    throw error;
  }
}
