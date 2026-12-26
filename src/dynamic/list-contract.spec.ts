import { BadRequestException } from '@nestjs/common';
import type { ListControls } from '@cms/layout-core/query';
import { inspectLayout } from './layout-contract';
import { listStates, parseLists, validateControls } from './list-contract';

describe('interactive lists', () => {
  const controls: ListControls = {
    search: ['title'],
    filters: [{ fieldId: 'published', kind: 'select' }],
    sort: true,
    pagination: 'pages',
  };
  const card = {
    type: 'heading',
    id: 'works',
    props: {},
    query: {
      mode: 'list' as const,
      collectionId: '000000000000000000000001',
      controls,
    },
  };
  const input = {
    type: 'list-control',
    id: 'input',
    props: { listId: card.id, slot: 'search' },
  };

  it('resolves controls placed before their list and preserves typed false', () => {
    const layout = inspectLayout({ sections: [input, card] });
    const request = { works: { filters: [[false]], page: 2 } };
    expect(
      listStates(parseLists(JSON.stringify(request)), layout.controls).get(
        'works',
      ),
    ).toEqual(request.works);
  });

  it('rejects ambiguous and repeated positions', () => {
    expect(() =>
      inspectLayout({ sections: [input, { ...input, id: 'input2' }, card] }),
    ).toThrow(BadRequestException);
    expect(() =>
      inspectLayout({ sections: [{ ...card, children: [input] }] }),
    ).toThrow(BadRequestException);
    expect(() => inspectLayout({ sections: [card, card] })).toThrow(
      BadRequestException,
    );
  });

  it('rejects malformed controls and direct response nodes', () => {
    expect(() => validateControls({ search: ['title', 'title'] })).toThrow();
    expect(() => validateControls({ sortField: 'price' })).toThrow();
    expect(() => validateControls({ empty: 'a'.repeat(201) })).toThrow();
    expect(() =>
      inspectLayout({ sections: [{ ...input, type: '_list' }] }),
    ).toThrow();
  });

  it('isolates visitor settings by list ID', () => {
    const lists = new Map([
      ['works', controls],
      ['recent', {}],
    ]);
    expect(() => listStates({ recent: { page: 2 } }, lists)).toThrow();
    expect(() => listStates({ works: { sort: 'asc' } }, lists)).toThrow();
    expect(() => listStates({ works: { filters: [[0, 1]] } }, lists)).toThrow();
    expect(() =>
      listStates({ works: { search: 'x'.repeat(121) } }, lists),
    ).toThrow();
    expect(() => parseLists('[]]')).toThrow();
  });
});
