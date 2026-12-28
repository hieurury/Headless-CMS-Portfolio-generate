// Run with node --expose-gc -r ts-node/register/transpile-only test/m0/list-performance.cjs
require('dotenv/config');
const { randomBytes } = require('node:crypto');
const { strict: assert } = require('node:assert');
const { createConnection, Types } = require('mongoose');
const {
  EntryRecord,
  EntrySchema,
} = require('../../src/content/content.schema');
const { queryPublished } = require('../../src/content/list-query');

async function measure() {
  const uri = new URL(require('../docker-uri.cjs')());
  assert.equal(uri.protocol, 'mongodb:');
  assert.equal(uri.host, '127.0.0.1:27018');
  const dbName = 'cms_list_perf_' + randomBytes(16).toString('hex');
  const db = await createConnection(uri.href, {
    dbName,
    directConnection: true,
  }).asPromise();
  try {
    assert.equal(db.name, dbName);
    const model = db.model(EntryRecord.name, EntrySchema);
    await model.init();
    const scope = {
      createdBy: new Types.ObjectId(),
      collectionId: new Types.ObjectId(),
      status: 'published',
    };
    for (let batch = 0; batch < 20; batch++) {
      await model.collection.insertMany(
        Array.from({ length: 500 }, (_, i) => {
          const n = batch * 500 + i;
          return {
            ...scope,
            createdAt: new Date(1700000000000 + n),
            data: {
              name: 'Project ' + n,
              category: n % 10,
              privateDescription: 'x'.repeat(1024),
            },
          };
        }),
      );
    }
    const name = { type: 'text', path: ['data', 'name'] };
    const category = { type: 'number', path: ['data', 'category'] };
    const read = () =>
      queryPublished(model, scope, 'custom', {
        columns: [name, category],
        filters: [{ field: category, values: [1, 3] }],
        search: { fields: [name], text: 'project' },
        direction: -1,
        page: 25,
        limit: 20,
      });
    const result = await read();
    assert.equal(result.total, 2000);
    assert.equal(result.rows.length, 20);
    assert.deepEqual(result.rows[0].cells, ['Project 7593', 3]);
    assert.equal(result.choices[0].length, 10);
    const samples = [];
    for (let i = 0; i < 10; i++) {
      global.gc();
      const heap = process.memoryUsage().heapUsed;
      const start = performance.now();
      const page = await read();
      samples.push({
        ms: performance.now() - start,
        heapKiB: (process.memoryUsage().heapUsed - heap) / 1024,
      });
      assert.deepEqual(page.rows, result.rows);
    }
    for (const key of ['ms', 'heapKiB']) {
      const values = samples.map((s) => s[key]).sort((a, b) => a - b);
      console.log(key, {
        min: values[0],
        median: (values[4] + values[5]) / 2,
        max: values[9],
      });
    }
  } finally {
    try {
      if (db.name === dbName && db.host === '127.0.0.1' && db.port === 27018)
        await db.dropDatabase();
    } finally {
      await db.close();
    }
  }
}
measure().catch((e) => {
  console.error(e.name, e.code);
  process.exitCode = 1;
});
