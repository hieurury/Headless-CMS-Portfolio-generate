const { validateData } = require('../../src/content/entry-validation');
const {
  readableIds,
  equalityFilter,
} = require('../../src/projects/project-source');
const { blogCollection, blogEntry } = require('./map.cjs');

const records = [
  [
    'collection_definitions',
    'collection_definitions',
    (doc) => ({ ...doc, kind: 'custom' }),
  ],
  ['posttypes', 'collection_definitions', blogCollection],
  ['entries', 'entries', (doc) => doc],
  ['posts', 'entries', blogEntry],
];

function check(condition, reason) {
  if (!condition) throw new Error('Audit: ' + reason);
}
function unique(ids, key) {
  check(key && !ids.has(key), 'missing or duplicate key');
  ids.add(key);
}
function fieldIndex(fields, ids = new Set(), relations = []) {
  const keys = new Set();
  for (const field of fields) {
    unique(keys, field.key);
    unique(ids, field.id);
    let schema = field.schema;
    while (schema.type === 'array') schema = schema.items;
    if (schema.type === 'object') fieldIndex(schema.fields, ids, relations);
    if (schema.type === 'relation') relations.push(schema.targetCollectionId);
  }
  return { ids, relations };
}

function checkLayout(layout, project, definitions, pages) {
  const sources = new Map(
    (project.sourcePolicy?.sources ?? []).map((s) => [s.collectionId, s]),
  );
  function walk(node, fields) {
    if (!node) return;
    const q = node.query;
    if (q) {
      const def = definitions.get(q.collectionId);
      const source = sources.get(q.collectionId);
      check(def && source?.access === 'public', 'page source');
      fields = new Set(['$id', ...source.fieldIds]);
      if (def.kind === 'blog')
        for (const key of ['title', 'slug', 'excerpt', 'coverImage'])
          fields.add('blog:' + key);
      const ids = [
        q.slugFieldId,
        q.filter?.fieldId,
        q.controls?.sortField,
        ...(q.controls?.search ?? []),
        ...(q.controls?.filters ?? []).map((f) => f.fieldId),
      ];
      check(
        ids.every((id) => id === undefined || fields.has(id)),
        'query field',
      );
      if (q.detailPageId)
        check(pages.get(q.detailPageId) === String(project._id), 'detail page');
    }
    for (const id of Object.values(node.bindings ?? {}))
      check(id === '$detail' || fields?.has(id), 'binding');
    for (const child of node.children ?? []) walk(child, fields);
  }
  for (const root of layout?.sections ?? []) walk(root);
  for (const flow of layout?.logic?.flows ?? [])
    for (const step of flow.steps) {
      if (step.kind !== 'createDraft') continue;
      const source = sources.get(step.collectionId);
      check(
        source?.kind === 'custom' &&
          source.access === 'public' &&
          step.fields.every((pair) => source.fieldIds.includes(pair.fieldId)),
        'draft action',
      );
    }
}

async function audit(db) {
  const owners = new Set(
    (await db.collection('accounts').distinct('_id')).map(String),
  );
  const defs = new Map(),
    entries = new Map(),
    relations = [],
    reports = [];
  const counts = {},
    failures = [];
  const fail = (c, id, err) =>
    failures.push({
      collection: c,
      id: String(id),
      reason: err.message?.startsWith('Audit:')
        ? err.message
        : 'invalid document',
    });
  const slugs = { collection_definitions: new Set(), entries: new Set() };
  for (const [from, to, convert] of records) {
    counts[from] = 0;
    for await (const raw of db.collection(from).find()) {
      counts[from]++;
      try {
        const row = convert(raw);
        const id = String(row._id),
          owner = String(row.createdBy);
        check(
          row._id?._bsontype === 'ObjectId' &&
            row.createdBy?._bsontype === 'ObjectId' &&
            owners.has(owner),
          'owner or ID',
        );
        check(
          row.createdAt instanceof Date && row.updatedAt instanceof Date,
          'timestamps',
        );
        if (from === to)
          check(
            !Object.hasOwn(raw, 'blog') &&
              (!Object.hasOwn(raw, 'kind') || raw.kind === 'custom'),
            'source already migrated',
          );
        else unique(slugs[to], row.blog.slug);
        if (to === 'collection_definitions') {
          check(!defs.has(id), 'collection ID collision');
          const { ids, relations: targets } = fieldIndex(row.fields);
          if (row.kind === 'blog')
            check(
              row.blog.publicFieldIds.every((x) => ids.has(x)),
              'public field',
            );
          for (const target of targets) relations.push({ owner, target, id });
          defs.set(id, row);
        } else {
          check(!entries.has(id), 'entry ID collision');
          const target = String(row.collectionId),
            type = defs.get(target);
          check(
            row.collectionId?._bsontype === 'ObjectId' &&
              type &&
              String(type.createdBy) === owner &&
              type.kind === (from === 'posts' ? 'blog' : 'custom'),
            'entry ownership',
          );
          check(
            ['draft', 'published', 'scheduled', 'archived'].includes(
              row.status,
            ),
            'status',
          );
          check(
            row.publishedAt == null || row.publishedAt instanceof Date,
            'publishedAt',
          );
          if (type.kind === 'custom') {
            const refs = validateData(type.fields, row.data, true);
            for (const [collection, links] of refs)
              for (const key of links.keys())
                relations.push({ id, owner, target: collection, key });
          } else {
            check(
              typeof row.blog.title === 'string' &&
                row.blog.layout &&
                row.data &&
                typeof row.data === 'object' &&
                !Array.isArray(row.data),
              'blog content',
            );
            for (const f of type.fields) {
              const v = row.data[f.key];
              if (v == null || v === '') continue;
              if (f.schema.type === 'number')
                check(Number.isFinite(v), 'numeric field');
              if (['checkbox', 'boolean'].includes(f.schema.type))
                check(typeof v === 'boolean', 'boolean field');
            }
          }
          entries.set(id, target);
          reports.push([owner, target, row.status]);
        }
      } catch (e) {
        fail(from, raw._id, e);
      }
    }
  }
  for (const { id, target, key, owner } of relations) {
    if (
      String(defs.get(target)?.createdBy) !== owner ||
      (key && entries.get(key) !== target)
    )
      fail('relation', id, new Error('Audit: unresolved relation'));
  }
  const projects = new Map();
  for await (const project of db.collection('portfolios').find()) {
    projects.set(String(project._id), project);
    try {
      for (const s of project.sourcePolicy?.sources ?? []) {
        const def = defs.get(s.collectionId);
        check(
          def &&
            def.kind === s.kind &&
            String(def.createdBy) === String(project.owner),
          'project source',
        );
        const allowed = readableIds(def);
        check(
          s.fieldIds.every((id) => allowed.has(id)),
          'source field',
        );
        check(
          s.entryIds.every((id) => entries.get(id) === s.collectionId),
          'source entry',
        );
        if (s.scope === 'equals')
          check(equalityFilter(def, s), 'source filter');
      }
    } catch (e) {
      fail('portfolios', project._id, e);
    }
  }
  const pages = new Map();
  for await (const p of db
    .collection('pages')
    .find({}, { projection: { portfolio: 1 } }))
    pages.set(String(p._id), String(p.portfolio));
  for await (const page of db.collection('pages').find()) {
    try {
      const project = projects.get(String(page.portfolio));
      check(project, 'page project');
      for (const layout of [page.layout, page.draft?.layout])
        if (layout) checkLayout(layout, project, defs, pages);
    } catch (e) {
      fail('pages', page._id, e);
    }
  }
  if (failures.length)
    throw Object.assign(new Error('Audit failed'), { failures });
  const grouped = {};
  for (const parts of reports) {
    const key = parts.join('/');
    grouped[key] = (grouped[key] ?? 0) + 1;
  }
  return { counts, grouped, collections: defs.size, entries: entries.size };
}
module.exports = { audit, records };
