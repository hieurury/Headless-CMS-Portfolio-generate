const {
  mongo: { BSON },
} = require('mongoose');
const { isDeepStrictEqual } = require('node:util');
const { audit, records } = require('./audit.cjs');

function requireMatch(value, what) {
  if (!value) throw new Error('Mismatch: ' + what);
}
async function names(db) {
  return (await db.listCollections().toArray()).map((c) => c.name).sort();
}
async function* batches(collection) {
  const cursor = collection
    .find({}, { promoteValues: false })
    .sort({ _id: 1 })
    .batchSize(100);
  let rows = [];
  for await (const doc of cursor) {
    rows.push(doc);
    if (rows.length === 100) {
      yield rows;
      rows = [];
    }
  }
  if (rows.length) yield rows;
}
function equal(a, b) {
  return !!b && BSON.serialize(a).equals(BSON.serialize(b));
}
async function compare(
  source,
  target,
  from,
  to,
  convert,
  write = false,
  progress = () => {},
) {
  const dest = target.collection(to);
  let count = 0;
  for await (const rows of batches(source.collection(from))) {
    const ids = rows.map((r) => r._id);
    const matches = new Map();
    for await (const doc of dest.find(
      { _id: { $in: ids } },
      { promoteValues: false },
    )) {
      matches.set(String(doc._id), doc);
    }
    const writes = [];
    for (const row of rows) {
      const old = matches.get(String(row._id)),
        expected = convert(row);
      if (equal(expected, old)) continue;
      requireMatch(write, from + ' / ' + String(row._id));
      if (
        from === 'collection_definitions' &&
        !Object.hasOwn(row, 'kind') &&
        equal(row, old)
      ) {
        writes.push({
          updateOne: {
            filter: { _id: row._id, kind: { $exists: false } },
            update: { $set: { kind: 'custom' } },
          },
        });
      } else if (from !== to && !old) {
        writes.push({ insertOne: { document: expected } });
      } else throw new Error('Conflict: ' + from + ' / ' + String(row._id));
    }
    if (writes.length) {
      const result = await dest.bulkWrite(writes, {
        ordered: true,
        writeConcern: { w: 'majority' },
      });
      requireMatch(
        result.modifiedCount + result.insertedCount === writes.length,
        'batch writes',
      );
      count += writes.length;
      progress({ from, lastId: String(ids.at(-1)), written: writes.length });
    }
  }
  return count;
}

const legacy = ['posts', 'posttypes'];
const content = ['collection_definitions', 'entries'];
const indexSpec = { 'blog.slug': 1 };
const options = {
  unique: true,
  partialFilterExpression: { 'blog.slug': { $type: 'string' } },
};

async function compareDatabases(source, target, mode) {
  const migrated = mode === 'migrated';
  const original = await names(source);
  const wanted = original.filter(
    (n) => mode === 'restore' || !legacy.includes(n),
  );
  if (migrated)
    for (const n of content) if (!wanted.includes(n)) wanted.push(n);
  requireMatch(
    isDeepStrictEqual(wanted.sort(), await names(target)),
    'collection names',
  );
  for (const n of wanted) {
    const src = source.collection(n),
      dest = target.collection(n);
    const changed = migrated && content.includes(n);
    let count = await src.countDocuments();
    if (changed) {
      const old = n === 'entries' ? 'posts' : 'posttypes';
      count += await source.collection(old).countDocuments();
    }
    requireMatch(count === (await dest.countDocuments()), n + ' count');
    const expected = original.includes(n) ? await src.indexes() : [];
    const actual = await dest.indexes();
    for (const idx of expected)
      requireMatch(
        actual.some((x) => isDeepStrictEqual(idx, x)),
        n + ' index ' + idx.name,
      );
    if (changed) {
      const unique = actual.find((i) => isDeepStrictEqual(i.key, indexSpec));
      requireMatch(
        unique?.unique &&
          isDeepStrictEqual(
            unique.partialFilterExpression,
            options.partialFilterExpression,
          ),
        n + ' slug index',
      );
    } else {
      requireMatch(actual.length === expected.length, n + ' index count');
      await compare(source, target, n, n, (x) => x);
    }
  }
  if (migrated)
    for (const args of records) await compare(source, target, ...args);
}

async function migrate(source, target, progress) {
  requireMatch(
    source.databaseName !== target.databaseName &&
      /^cms71_next_[a-f0-9]{8,32}$/.test(target.databaseName),
    'destination',
  );
  requireMatch(
    !(await names(target)).some((n) => legacy.includes(n)),
    'unexpected legacy namespace',
  );
  const report = await audit(source);
  let written = 0;
  for (const args of records)
    written += await compare(source, target, ...args, true, progress);
  for (const name of content)
    await target.collection(name).createIndex(indexSpec, options);
  await compareDatabases(source, target, 'migrated');
  return { written, ...report };
}
module.exports = { audit, migrate, compareDatabases };
