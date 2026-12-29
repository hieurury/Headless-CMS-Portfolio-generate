import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup as render } from 'react-dom/server';
import { createServer } from 'vite';

// Load the actual TSX and its CSS imports without starting a web server.
const vite = await createServer({
  configFile: false,
  root: fileURLToPath(new URL('..', import.meta.url)),
  resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } },
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
after(() => vite.close());
const {
  Button,
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
  Select,
  Input,
} = await vite.ssrLoadModule('/src/components/ui/index.ts');
const { DataTable } = await vite.ssrLoadModule('/src/components/shared/DataTable.tsx');
const { EmptyState, ErrorState, LoadingState } = await vite.ssrLoadModule(
  '/src/components/shared/Feedback.tsx',
);

test('buttons do not submit by default and asChild renders a single link', () => {
  const button = render(h(Button, { variant: 'outline', className: 'min-h-12' }, 'Save'));
  assert.match(button, /type="button"/);
  assert.match(button, /min-h-12/);
  assert.doesNotMatch(button, /min-h-10/);
  const link = render(h(Button, { variant: 'default', asChild: true }, h('a', { href: '/blog' }, 'Blog')));
  assert.match(link, /^<a .*href="\/blog"/);
  assert.doesNotMatch(link, /<button|type="button"/);
});

test('breadcrumb has a single current page and decorative separators', () => {
  const markup = render(
    h(
      Breadcrumb,
      { 'aria-label': 'Location' },
      h(
        BreadcrumbList,
        null,
        h(BreadcrumbItem, null, h(BreadcrumbLink, { href: '/' }, 'Home')),
        h(BreadcrumbSeparator),
        h(BreadcrumbItem, null, h(BreadcrumbPage, null, 'Collections')),
      ),
    ),
  );
  assert.match(markup, /<nav aria-label="Location"/);
  assert.match(markup, /<ol /);
  assert.match(markup, /role="presentation" aria-hidden="true"/);
  assert.equal(markup.match(/aria-current="page"/g)?.length, 1);
});

test('data table preserves scoped column headings and escapes user content', () => {
  const html = render(
    h(DataTable, {
      label: 'Collections',
      rows: [{ id: '1', name: '<img>' }],
      rowKey: (row) => row.id,
      columns: [{ key: 'name', header: 'Name', cell: (row) => row.name }],
    }),
  );
  assert.match(html, /<table [^>]*aria-label="Collections"/);
  assert.match(html, /<th [^>]*scope="col"/);
  assert.match(html, /<td [^>]*>&lt;img&gt;/);
});

test('a select exposes a labeled Radix trigger and an input keeps the supplied attributes', () => {
  const markup = render(
    h(Select, { label: 'Status', value: 'draft', options: [{ value: 'draft', label: 'Draft' }] }),
  );
  assert.match(markup, /<button [^>]*role="combobox"/);
  assert.match(markup, /aria-label="Status"/);
  assert.match(render(h(Input, { name: 'query', required: true })), /name="query"/);
});

test('feedback distinguishes loading, error and empty content', () => {
  assert.match(render(h(LoadingState, { label: 'Loading' })), /role="status"/);
  assert.match(render(h(ErrorState, { message: 'Unavailable' })), /role="alert"/);
  const empty = render(h(EmptyState, { title: 'No entries', action: h(Button, null, 'New') }));
  assert.match(empty, /No entries/);
  assert.match(empty, /<button [^>]*>New<\/button>/);
});
