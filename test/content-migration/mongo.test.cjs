require('dotenv/config');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const {
  mongo: { MongoClient, ObjectId },
} = require('mongoose');
const { legacyFixture } = require('./legacy-fixture');
const {
  audit,
  migrate,
  compareDatabases,
} = require('../../scripts/content-migration/migrate.cjs');

test('M7.1 migration preserves raw M0 Blog documents, recovers from interruptions and refuses conflicts', async () => {
  const url = new URL(require('../docker-uri.cjs')());
  assert.equal(url.host, '127.0.0.1:27018');
  const client = new MongoClient(url.href);
  const token = randomBytes(16).toString('hex');
  const source = client.db('cms71_test_' + token),
    target = client.db('cms71_next_' + token);
  const fixture = legacyFixture();
  const first = fixture.posts[0];
  const type = fixture.posttypes[0];
  type.publicFieldIds = type.customFieldsSchema
    .slice(0, 2)
    .map((f) => String(f._id));
  first.customFieldsData['a.b'] = 'literal key';
  fixture.portfolios[0].sourcePolicy = {
    revision: 1,
    sources: [
      {
        collectionId: String(type._id),
        kind: 'blog',
        access: 'public',
        scope: 'selected',
        entryIds: [String(first._id)],
        fieldIds: type.publicFieldIds,
      },
    ],
  };
  const existing = await client
    .db('admin')
    .admin()
    .listDatabases({ nameOnly: true });
  assert.ok(
    !existing.databases.some((d) =>
      [source.databaseName, target.databaseName].includes(d.name),
    ),
  );
  try {
    for (const [name, rows] of Object.entries(fixture)) {
      await source.collection(name).insertMany(rows);
      if (!['posttypes', 'posts'].includes(name))
        await target.collection(name).insertMany(rows);
    }
    const custom = {
      _id: new ObjectId(),
      createdBy: first.authorId,
      name: 'Links',
      fields: [
        {
          id: 'field',
          key: 'link',
          label: 'Link',
          schema: {
            type: 'relation',
            targetCollectionId: String(type._id),
            multiple: false,
          },
        },
      ],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const link = {
      _id: new ObjectId(),
      createdBy: first.authorId,
      collectionId: custom._id,
      data: { link: String(first._id) },
      status: 'draft',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    for (const db of [source, target]) {
      await db.collection('collection_definitions').insertOne(custom);
      await db.collection('entries').insertOne(link);
    }
    await compareDatabases(source, target, 'prepared');
    assert.equal((await audit(source)).entries, 7);
    const posts = source.collection('posts');
    const update = (patch) => posts.updateOne({ _id: first._id }, patch);
    await update({ $set: { postTypeId: new ObjectId() } });
    await assert.rejects(audit(source), /Audit failed/);
    await update({
      $set: { postTypeId: first.postTypeId, authorId: fixture.accounts[1]._id },
    });
    await assert.rejects(audit(source), /Audit failed/);
    await update({ $set: { authorId: first.authorId, extra: true } });
    await assert.rejects(audit(source), /Audit failed/);
    await update({ $unset: { extra: '' } });
    await assert.rejects(migrate(source, source), /destination/);
    await assert.rejects(
      migrate(source, target, ({ from }) => {
        if (from === 'posttypes') throw Error('interrupted');
      }),
      /interrupted/,
    );
    const result = await migrate(source, target);
    assert.equal(result.written, 6);
    assert.equal(result.collections, 3);
    assert.equal((await migrate(source, target)).written, 0);
    const article = await target
      .collection('entries')
      .findOne({ _id: first._id });
    assert.deepEqual(article.data, first.customFieldsData);
    assert.deepEqual(article.collectionId, first.postTypeId);
    assert.deepEqual(article.createdBy, first.authorId);
    for (const k of ['createdAt', 'updatedAt', 'publishedAt', 'status'])
      assert.deepEqual(article[k], first[k]);
    for (const k of [
      'title',
      'slug',
      'coverImage',
      'layout',
      'seoMeta',
      'excerpt',
      'tags',
      'viewCount',
      'readingTime',
      'isFeatured',
    ])
      assert.deepEqual(article.blog[k], first[k]);
    const def = await target
      .collection('collection_definitions')
      .findOne({ _id: type._id });
    assert.deepEqual(def.blog.publicFieldIds, type.publicFieldIds);
    assert.equal(def.fields[0].id, String(type.customFieldsSchema[0]._id));
    await target
      .collection('entries')
      .updateOne({ _id: first._id }, { $inc: { 'blog.viewCount': 1 } });
    await assert.rejects(migrate(source, target), /Conflict/);
    assert.deepEqual(await posts.findOne({ _id: first._id }), first);
  } finally {
    try {
      await source.dropDatabase();
      await target.dropDatabase();
    } finally {
      await client.close();
    }
  }
});
