import type { BlogEntry, EntryStatus } from './types';
import type { BlogInput } from './blog.service';

function localDateTime(iso: string) {
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function blogForm(entry?: BlogEntry) {
  return {
    title: entry?.blog.title ?? '',
    excerpt: entry?.blog.excerpt ?? '',
    coverImage: entry?.blog.coverImage ?? '',
    tags: entry?.blog.tags?.join(', ') ?? '',
    isFeatured: entry?.blog.isFeatured ?? false,
    status: entry?.status ?? ('draft' as EntryStatus),
    publishedAt: entry?.status === 'scheduled' && entry.publishedAt ? localDateTime(entry.publishedAt) : '',
    data: entry?.data ?? {},
  };
}

export function blogInput(form: ReturnType<typeof blogForm>, entry?: BlogEntry): BlogInput {
  const { title, excerpt, coverImage, tags, isFeatured, status, publishedAt, data } = form;
  const original = entry?.status === 'scheduled' ? entry.publishedAt : undefined;
  return {
    blog: {
      title: title.trim(),
      excerpt: excerpt.trim(),
      coverImage,
      tags: tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      isFeatured,
    },
    status,
    publishedAt:
      status === 'scheduled' && publishedAt
        ? original && localDateTime(original) === publishedAt
          ? original
          : new Date(publishedAt).toISOString()
        : undefined,
    data,
  };
}

// Some Blog fields contain Markdown, others hold serialized BlockNote documents.
export function isBlockDocument(value: unknown) {
  if (typeof value === 'string' && value.trimStart().startsWith('[')) {
    try {
      value = JSON.parse(value);
    } catch {
      return false;
    }
  }
  return Array.isArray(value) && value.every((block) => typeof block?.type === 'string');
}
