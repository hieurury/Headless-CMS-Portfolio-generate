import { bindItem } from './bind';
import { inspectLayout } from './layout-contract';
import type { Item } from './values';
import type { LayoutSection } from '../pages/schemas/page.schema';

describe('dynamic page contracts', () => {
  const row: Item = {
    id: 'entry-1',
    label: 'first',
    values: new Map<string, string | number | boolean>([
      ['count', 0],
      ['enabled', false],
      ['link', '/works/example'],
      ['invalid', 'javascript:void(0)'],
    ]),
  };
  const card: LayoutSection & { children: LayoutSection[] } = {
    id: 'card',
    type: 'container',
    props: {},
    query: { collectionId: '000000000000000000000001', mode: 'list' },
    children: [
      {
        id: 'title',
        type: 'heading',
        props: { text: 'old' },
        bindings: { text: 'count' },
        children: [],
      },
      {
        id: 'link',
        type: 'button',
        props: { href: '/old' },
        bindings: { label: 'enabled', href: 'link' },
        children: [],
      },
    ],
  };

  it('preserves zero and false, isolates IDs and keeps original values in the editor only', () => {
    const rendered = bindItem(card, row, true);
    expect(rendered.children?.[0].id).toBe('title--entry-1');
    expect(rendered.children?.[0].styleId).toBe('title');
    expect(rendered.children?.[0].props.text).toBe('0');
    expect(rendered.children?.[1].props).toEqual({
      label: 'false',
      href: '/works/example',
    });
    expect(rendered).not.toHaveProperty('query');
    expect(rendered.children?.[0]).not.toHaveProperty('bindings');
    expect(card.children[0].props.text).toBe('old');
  });

  it('leaves missing content empty and does not use a static or unsafe URL', () => {
    const link = {
      ...card.children[1],
      bindings: { label: 'missing', href: 'invalid' },
    };
    expect(bindItem(link, row, false).props).toEqual({ href: '', label: '' });
  });

  it('rejects bindings outside an item, unsupported targets and ambiguous detail routes', () => {
    expect(() => inspectLayout({ sections: card.children })).toThrow();
    expect(() =>
      inspectLayout({
        sections: [{ ...card, bindings: { className: 'count' } }],
      }),
    ).toThrow();
    const detail: LayoutSection = {
      ...card,
      query: {
        mode: 'detail',
        collectionId: card.query!.collectionId,
        slugFieldId: '$id',
      },
    };
    expect(() => inspectLayout({ sections: [detail, detail] })).toThrow();
    expect(() => inspectLayout({ sections: [detail] }, '/post')).toThrow();
  });
});
