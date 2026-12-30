import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reviewPublication } from '../src/features/publishing/review.ts';

const root = '/owner/dashboard';
const english = (_, en) => en;
const list = {
  id: 'list',
  type: 'text',
  props: {},
  query: { collectionId: 'work', mode: 'list' },
  bindings: { text: 'name' },
};

function state() {
  return {
    project: {
      id: 'site',
      isPublished: false,
      sources: [{ collectionId: 'work', access: 'public', scope: 'selected' }],
    },
    pages: [
      {
        _id: 'home',
        title: 'Home',
        slug: '/',
        isPublished: true,
        layout: { sections: [structuredClone(list)] },
        meta: { seo: { description: 'Résumé' } },
      },
    ],
    design: { revision: 0 },
    definitions: [
      {
        id: 'work',
        name: 'Work',
        kind: 'custom',
        summary: { entryCount: 3, publishedCount: 2 },
      },
    ],
    sources: [
      {
        collectionId: 'work',
        name: 'Work',
        fields: [{ id: 'name', type: 'text' }],
        entries: [{ id: 'one' }],
      },
    ],
  };
}

function review(input, page) {
  return reviewPublication(input, page, root, english);
}

test('project review inspects only live snapshots, page review inspects the saved draft', () => {
  const input = state();
  input.pages[0].draft = {
    title: 'New',
    slug: '/new',
    layout: { sections: [] },
    meta: {},
  };
  const before = structuredClone(input);
  const project = review(input);
  assert.deepEqual(
    project.filter((row) => row.warning).map((row) => row.message),
    ['Pages still showing the published version · 1'],
  );
  assert.ok(project.some((row) => row.message === 'Work · Readable entries · 1'));
  const rows = review(input, 'home');
  assert.ok(rows.some((row) => row.message.includes('private')));
  assert.ok(rows.some((row) => row.message.includes('/new')));
  assert.ok(rows.some((row) => row.action?.to === root + '/portfolios/site/pages/home/edit?panel=settings'));
  assert.ok(rows.some((row) => row.message.includes('Empty page')));
  assert.deepEqual(input, before);
});

test('distinguishes missing and private sources even when neither is readable', () => {
  const input = state();
  input.sources = [];
  input.project.sources[0].access = 'private';
  const privateRow = review(input).find((row) => row.message.includes('Private source'));
  assert.equal(privateRow.action.to, root + '/collections/projects/site?source=work');
  input.project.sources = [];
  assert.ok(review(input).some((row) => row.message.includes('Not connected')));
});

test('distinguishes unpublished entries, empty collections and scope exclusions', () => {
  const input = state();
  input.sources[0].entries = [];
  assert.ok(review(input).some((row) => row.message.includes('shared scope')));
  input.definitions[0].summary.publishedCount = 0;
  input.definitions[0].kind = 'blog';
  const row = review(input).find((item) => item.message.includes('No published entries yet'));
  assert.equal(row.action.to, root + '/collections/blog?collectionId=work');
  input.definitions[0].summary.entryCount = 0;
  assert.ok(review(input).some((item) => item.message.includes('collection is empty')));
});

test('checks bindings, server filters, visitor controls and detail links', () => {
  const input = state();
  const node = input.pages[0].layout.sections[0];
  node.bindings.href = '$detail';
  node.query.detailPageId = 'detail';
  assert.equal(review(input).filter((row) => row.warning).length, 1);
  assert.ok(review(input).some((row) => row.message.includes('Detail page')));
  node.query.controls = { search: ['hidden'] };
  assert.ok(review(input).some((row) => row.message.includes('bound field')));
  delete node.query.controls;
  node.query.filter = { fieldId: 'hidden', equals: 'yes' };
  assert.ok(review(input).some((row) => row.message.includes('bound field')));
  delete node.query.filter;
  input.sources[0].fields = [];
  assert.ok(review(input).some((row) => row.message.includes('bound field')));
});

test('flags shared components unavailable in the live design and links to design panel', () => {
  const input = state();
  input.pages[0].layout.sections = [
    {
      id: 'instance',
      type: 'global-component',
      props: { componentId: 'missing' },
    },
  ];
  input.design.draft = { components: [], theme: {} };
  const warnings = review(input).filter((row) => row.warning);
  assert.equal(warnings.length, 2);
  assert.ok(warnings.every((row) => row.action.panel === 'design'));
});

test('unpublished pages are omitted and missing review target cannot be confirmed', () => {
  const input = state();
  input.pages[0].isPublished = false;
  assert.ok(review(input).some((row) => row.message.includes('No pages published')));
  assert.throws(() => review(input, 'deleted'), /Page unavailable/);
});

test('accepts all public home aliases and the built-in $id detail slug, rejects numeric slugs', () => {
  const input = state();
  const node = input.pages[0].layout.sections[0];
  node.query = { collectionId: 'work', mode: 'detail', slugFieldId: '$id' };
  input.sources[0].fields.push({ id: '$id', type: 'text' }, { id: 'n', type: 'number' });
  for (const slug of ['/', '/home', 'home']) {
    input.pages[0].slug = slug;
    assert.deepEqual(
      review(input).filter((row) => row.warning),
      [],
    );
  }
  node.query.slugFieldId = 'n';
  assert.ok(review(input).some((row) => row.message.includes('bound field')));
});
