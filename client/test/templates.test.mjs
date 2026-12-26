import test from 'node:test';
import assert from 'node:assert/strict';
import { copyTemplate } from '@cms/layout-core/template';
import { selectedLayout } from '../src/features/templates/selection.ts';

test('selected descendants lose inherited values without changing the original or intact lists', () => {
  const label = {
    id: 'text',
    type: 'heading',
    bindings: { text: 'name' },
    props: { text: 'Old name', color: 'blue' },
  };
  const group = { id: 'parent', type: 'container', children: [label] };
  const source = { ...group, query: { mode: 'list', collectionId: 'news' } };
  const copy = selectedLayout([group, source]);
  assert.equal(copy.sections[0].children[0].bindings, undefined);
  assert.deepEqual(copy.sections[0].children[0].props, { text: '', color: 'blue' });
  assert.equal(copy.sections[1].children[0].bindings.text, 'name');
  assert.equal(label.props.text, 'Old name');
});

test('inserting the same template twice preserves sibling anchors, labels, mobile styles and external links', () => {
  const layout = {
    sections: [
      { id: 'field', name: 'name', type: 'text-input', props: {}, responsive: { mobile: { width: '100%' } } },
      { id: 'label', type: 'label', props: { target: 'field' } },
      {
        id: 'menu',
        type: 'navbar',
        props: { links: [{ href: '#name' }, { href: 'https://example.org/#name' }] },
      },
    ],
  };
  let id = 0;
  const first = copyTemplate(layout, () => String(++id));
  const second = copyTemplate(layout, () => String(++id), ['name', 'name-2']);
  assert.equal(first.sections[0].name, 'name');
  assert.equal(second.sections[0].name, 'name-3');
  assert.equal(second.sections[1].props.target, 'name-3');
  assert.equal(second.sections[2].props.links[0].href, '#name-3');
  assert.equal(second.sections[2].props.links[1].href, 'https://example.org/#name');
  assert.notEqual(second.sections[0].id, first.sections[0].id);
  second.sections[0].responsive.mobile.width = '50%';
  assert.equal(layout.sections[0].responsive.mobile.width, '100%');
});
