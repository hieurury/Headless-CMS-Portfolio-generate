import { BadRequestException } from '@nestjs/common';
import { normalizeSlug } from '../public/public-url';
import type { UpdatePageDto } from './dto/update-page.dto';
import type { Page, PageSnapshot } from './schemas/page.schema';

export function pageSlug(input: string) {
  const trimmed = input.trim();
  const key = normalizeSlug(trimmed);
  if (
    !trimmed ||
    key === '.' ||
    key === '..' ||
    /[\s/\\?#%]/.test(key) ||
    key.length > 199
  ) {
    throw new BadRequestException('Invalid page slug');
  }
  // All new writes share a unique key for each public URL, including root.
  return key === 'home' ? '/' : '/' + key;
}

export function validateContent(dto: UpdatePageDto) {
  if (dto.title !== undefined && !dto.title.trim()) {
    throw new BadRequestException('Page title cannot be blank');
  }
  if (dto.layout !== undefined && !Array.isArray(dto.layout.sections)) {
    throw new BadRequestException('Page layout must contain a sections array');
  }
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

// Only validated settings objects merge recursively. Arrays (including []),
// strings (including '') and the entire layout replace their previous values.
function mergeSettings(base: object, patch: object): Record<string, unknown> {
  const next: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    const previous = next[key];
    next[key] = record(value)
      ? mergeSettings(record(previous) ? previous : {}, value)
      : value;
  }
  return next;
}

export function pageDraft(page: Page, dto: UpdatePageDto): PageSnapshot {
  const current = page.draft ?? page;
  return {
    title: dto.title?.trim() ?? current.title,
    slug:
      dto.slug === undefined || dto.slug === current.slug
        ? current.slug
        : pageSlug(dto.slug),
    order: dto.order ?? current.order,
    layout: dto.layout ?? current.layout,
    meta: mergeSettings(current.meta ?? {}, dto.meta ?? {}),
  };
}
