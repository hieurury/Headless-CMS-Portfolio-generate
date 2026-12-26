import { BadRequestException } from '@nestjs/common';
import type { ListControls, ListState } from '@cms/layout-core/query';

function check(
  ok: unknown,
  message = 'Invalid visitor list options',
): asserts ok {
  if (!ok) throw new BadRequestException(message);
}
function record(x: unknown, keys?: string[]) {
  return (
    x &&
    typeof x === 'object' &&
    !Array.isArray(x) &&
    (!keys || Object.keys(x).every((k) => keys.includes(k)))
  );
}
function field(id: unknown) {
  return (
    typeof id === 'string' && id !== '$id' && id.trim() && id.length <= 128
  );
}
function label(v: unknown, length = 100) {
  return v === undefined || (typeof v === 'string' && v.length <= length);
}

export function validateControls(c: ListControls) {
  check(
    record(c, [
      'search',
      'filters',
      'sort',
      'sortField',
      'pagination',
      'language',
      'placeholder',
      'moreLabel',
      'empty',
    ]),
  );
  check(label(c.placeholder) && label(c.moreLabel) && label(c.empty, 200));
  check(c.language === undefined || c.language === 'vi' || c.language === 'en');
  check(c.sort === undefined || typeof c.sort === 'boolean');
  check(c.sortField === undefined || (c.sort && field(c.sortField)));
  check(
    c.pagination === undefined ||
      c.pagination === 'pages' ||
      c.pagination === 'more',
  );
  if (c.search !== undefined) {
    check(
      Array.isArray(c.search) &&
        c.search.length <= 5 &&
        c.search.every(field) &&
        new Set(c.search).size === c.search.length,
    );
  }
  if (c.filters !== undefined) {
    check(
      Array.isArray(c.filters) &&
        c.filters.length <= 5 &&
        c.filters.every(
          (f) =>
            record(f, ['fieldId', 'label', 'kind']) &&
            field(f.fieldId) &&
            label(f.label) &&
            (f.kind === 'select' || f.kind === 'checkbox'),
        ),
    );
    check(new Set(c.filters.map((f) => f.fieldId)).size === c.filters.length);
  }
}

export function parseLists(input: unknown): unknown {
  if (input === undefined) return;
  check(typeof input === 'string' && input.length <= 12000);
  try {
    return JSON.parse(input);
  } catch {
    throw new BadRequestException('Invalid lists JSON');
  }
}

// A visitor can only address controls already declared by the published template.
// Field IDs, database operators and limits never come from the request.
export function listStates(
  input: unknown,
  controls: Map<string, ListControls>,
) {
  const states = new Map<string, ListState>();
  if (input === undefined) return states;
  check(record(input));
  for (const [id, state] of Object.entries(
    input as Record<string, ListState>,
  )) {
    const c = controls.get(id);
    check(c && record(state, ['page', 'search', 'sort', 'filters']));
    if (state.page !== undefined)
      check(
        c.pagination &&
          Number.isSafeInteger(state.page) &&
          state.page > 0 &&
          state.page <= 1000000,
      );
    if (state.search !== undefined)
      check(c.search?.length && label(state.search, 120));
    if (state.sort !== undefined)
      check(
        c.sort &&
          (state.sort === 'newest' ||
            state.sort === 'oldest' ||
            (c.sortField && (state.sort === 'asc' || state.sort === 'desc'))),
      );
    if (state.filters !== undefined) {
      check(
        c.filters?.length &&
          Array.isArray(state.filters) &&
          state.filters.length <= c.filters.length,
      );
      for (const [i, values] of state.filters.entries()) {
        check(
          Array.isArray(values) &&
            values.length <= (c.filters[i].kind === 'checkbox' ? 10 : 1) &&
            values.every(
              (v) =>
                typeof v === 'boolean' ||
                Number.isFinite(v) ||
                (typeof v === 'string' && v.length <= 200),
            ),
        );
      }
    }
    states.set(id, state);
  }
  return states;
}
