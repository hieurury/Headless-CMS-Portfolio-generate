import { blockCatalog, blockTypes } from '@cms/layout-core/catalog';
import { STYLE_VERSION } from '@cms/layout-core/version';
import { projectSourceTests } from './project-sources';
import { pageDraftTests } from './page-drafts';
import { dynamicPageTests } from './dynamic-pages';
import { templateTests } from './templates';
import { logicTests } from './logic';
import { submissionTests } from './submissions';
import { SubmissionsModule } from '../../src/submissions/submissions.module';
import { TemplatesModule } from '../../src/templates/templates.module';
import { ProjectsModule } from '../../src/projects/projects.module';
import { collectionSchemaTests } from './collections-m2';
import { ContentModule } from '../../src/content/content.module';
import { randomBytes } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { getConnectionToken, MongooseModule } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import 'dotenv/config';
import { Connection, Types } from 'mongoose';
import request from 'supertest';
import { JwtStrategy } from '../../src/auth/strategies/jwt.strategy';
import { configureHttp } from '../../src/common/configure-http';
import {
  ComponentDefinition,
  ComponentSchema,
} from '../../src/components/schemas/component.schema';
import { PagesModule } from '../../src/pages/pages.module';
import { PublicModule } from '../../src/public/public.module';
import { Media, MediaSchema } from '../../src/upload/schema/media.schema';
import {
  an,
  binh,
  cv,
  fields,
  firstEntry,
  home,
  layout,
  cmsFixture,
  portfolio,
  values,
  works,
} from './cms-fixture';

const secret = randomBytes(32).toString('hex');
const jwt = new JwtService({ secret });
function token(user: typeof an) {
  return (
    'Bearer ' +
    jwt.sign({
      sub: String(user._id),
      username: user.username,
      email: user.email,
    })
  );
}
const owner = token(an);
const other = token(binh);
const api = '/api/v1';
const hub = `${api}/public/user/${an.username}`;
const site = `${api}/portfolios/${portfolio}`;
const collections = api + '/collections';
const createBlog = collections + '/blog';
const allArticles = createBlog + '/entries';
const blog = collections + '/' + works;
const articles = blog + '/entries';
const first = articles + '/' + firstEntry;

describe('CMS contracts on unified collections and entries', () => {
  const database = 'cms_contract_' + randomBytes(16).toString('hex');
  let app: INestApplication;
  let db: Connection;
  let http: ReturnType<typeof request>;

  beforeAll(async () => {
    // Never import AppModule or reuse an application database for these writes.
    const uri: string = require('../docker-uri.cjs')();
    if (
      !uri ||
      !/^mongodb:\/\/(?:[^@/]+@)?127\.0\.0\.1:27018\//.test(uri) ||
      new URL(uri).hostname !== '127.0.0.1'
    )
      throw new Error('Contract checks require the local MongoDB Docker URI');
    const moduleRef = await Test.createTestingModule({
      imports: [
        MongooseModule.forRoot(uri, {
          dbName: database,
          directConnection: true,
        }),
        ContentModule,
        ProjectsModule,
        SubmissionsModule,
        TemplatesModule,
        PagesModule,
        PublicModule,
        MongooseModule.forFeature([
          { name: ComponentDefinition.name, schema: ComponentSchema },
          { name: Media.name, schema: MediaSchema },
        ]),
      ],
      providers: [
        JwtStrategy,
        {
          provide: ConfigService,
          useValue: new ConfigService({ jwt: { accessSecret: secret } }),
        },
      ],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureHttp(app);
    await app.init();
    db = app.get(getConnectionToken());
    if (db.name !== database) throw new Error('Unexpected database');
    await Promise.all(Object.values(db.models).map((model) => model.init()));
    http = request(app.getHttpServer());
  }, 600_000);

  afterAll(async () => {
    try {
      if (db?.name === database) await db.dropDatabase();
    } finally {
      await app?.close();
    }
  });

  beforeEach(async () => {
    if (db.name !== database) throw new Error('Unexpected database');
    await db.collection('templates').deleteMany({});
    await db.collection('submissions').deleteMany({});
    for (const [name, rows] of Object.entries(cmsFixture())) {
      const collection = db.collection(name);
      await collection.deleteMany({});
      await collection.insertMany(rows);
    }
  });

  it('lists owner thumbnail metadata without transferring page layouts or other draft contents', async () => {
    await http
      .patch(site + '/pages/' + home)
      .set('Authorization', owner)
      .send({ title: 'Private working title', slug: '/new-home' })
      .expect(200);
    const path = api + '/portfolios';
    const result = await http.get(path).set('Authorization', owner).expect(200);
    const project = result.body.find(
      (row: { _id: string }) => row._id === String(portfolio),
    );
    const page = project.pages.find(
      (row: { _id: string }) => row._id === String(home),
    );
    expect(page.draft).toEqual({ slug: '/new-home' });
    expect(page.updatedAt).toEqual(expect.any(String));
    expect(page.layout).toBeUndefined();
    const otherProjects = await http
      .get(path)
      .set('Authorization', other)
      .expect(200);
    expect(JSON.stringify(otherProjects.body)).not.toContain(String(home));
  });

  it('requires explicit categories on both website creation routes', async () => {
    for (const route of ['projects', 'portfolios']) {
      for (const categories of [undefined, [], null]) {
        await http
          .post(api + '/' + route)
          .set('Authorization', owner)
          .send({ title: 'New site', slug: 'new-site', categories })
          .expect(400);
      }
    }
  });

  it('omits lastmod when a timestamp is unknown and counts concurrent reads without changing it', async () => {
    const rows = db.collection('entries');
    const path = hub + '/portfolio/blog/work-1';
    const previous = await rows.findOne({ _id: firstEntry });
    await Promise.all(
      Array.from({ length: 6 }, () => http.get(path).expect(200)),
    );
    const current = await rows.findOne({ _id: firstEntry });
    expect(current?.blog.viewCount).toBe(8);
    expect(current?.updatedAt).toEqual(previous?.updatedAt);
    await rows.updateOne(
      { _id: firstEntry },
      { $unset: { createdAt: 1, updatedAt: 1 } },
    );
    const xml = (await http.get(api + '/public/sitemap.xml').expect(200)).text;
    const urls = xml
      .split('<url>')
      .slice(1)
      .map((part) => part.split('</url>')[0]);
    const detail = urls.find((item) =>
      item.includes('/portfolio/post/work-1</loc>'),
    );
    expect(detail).toBeDefined();
    expect(detail).not.toContain('<lastmod>');
    expect(urls[0]).not.toContain('<lastmod>');
    expect(
      urls.find((item) => item.includes('/portfolio/post/work-2</loc>')),
    ).toContain('<lastmod>');
  });

  it('serializes a new Blog entry with deletion of its collection without leaving an orphan', async () => {
    const [created] = await Promise.all([
      http
        .post(articles)
        .set('Authorization', owner)
        .send({ blog: { title: 'Concurrent' } }),
      http.delete(blog).set('Authorization', owner).expect(200),
    ]);
    expect([201, 404]).toContain(created.status);
    expect(
      await db
        .collection('entries')
        .countDocuments({ collectionId: works, createdBy: an._id }),
    ).toBe(0);
    expect(
      await db
        .collection('collection_definitions')
        .countDocuments({ _id: works }),
    ).toBe(0);
  });

  it('rolls back Page changes when MongoDB rejects the portfolio link write', async () => {
    // Constrain only this disposable database to its real initial link count.
    const links = cmsFixture().portfolios[0].pages;
    const validator = {
      $jsonSchema: {
        properties: {
          pages: {
            bsonType: 'array',
            minItems: links.length,
            maxItems: links.length,
          },
        },
      },
    };
    await db.db!.command({ collMod: 'portfolios', validator });
    try {
      await http
        .post(site + '/pages')
        .set('Authorization', owner)
        .send({ title: 'Rejected', slug: '/rejected' })
        .expect(500);
      await http
        .delete(site + '/pages/' + home)
        .set('Authorization', owner)
        .expect(500);
      expect(
        await db.collection('pages').findOne({ slug: '/rejected' }),
      ).toBeNull();
      expect(
        await db.collection('pages').findOne({ _id: home }),
      ).not.toBeNull();
    } finally {
      await db.db!.command({ collMod: 'portfolios', validator: {} });
    }
    const pages = await Promise.all(
      ['alpha', 'beta'].map((slug) =>
        http
          .post(site + '/pages')
          .set('Authorization', owner)
          .send({ title: slug, slug: '/' + slug })
          .expect(201),
      ),
    );
    const updated = await db
      .collection('portfolios')
      .findOne({ _id: portfolio });
    expect(updated?.pages.map(String)).toEqual(
      expect.arrayContaining(pages.map((page) => page.body._id)),
    );
    expect(updated?.pages).toHaveLength(links.length + 2);
  });

  it('M4: preserves old IDs, nested slots and all block types across save, reopen and public reads', async () => {
    const path = site + '/pages/' + home;
    const original = (
      await http.get(path).set('Authorization', owner).expect(200)
    ).body.layout;
    expect(original).toEqual(layout);
    const children = {
      columns: [
        { id: '_empty-1', type: '_empty', props: {}, children: [] },
        ...original.sections,
      ],
      form: [
        {
          id: 'saved-email',
          type: 'text-input',
          props: {
            name: 'email',
            label: 'Email',
            inputType: 'email',
            required: true,
          },
          children: [],
        },
      ],
    };
    const sections = blockTypes.map((type) => ({
      id: 'saved-' + type,
      type,
      props: blockCatalog[type].defaultProps,
      children: children[type] ?? [],
    }));
    const edited = { sections };
    await http
      .patch(path)
      .set('Authorization', owner)
      .send({ layout: edited })
      .expect(200);
    await http
      .post(path + '/publish')
      .set('Authorization', owner)
      .expect(200);
    const reopened = await http
      .get(api + '/projects/' + portfolio + '/pages/' + home)
      .set('Authorization', owner)
      .expect(200);
    expect(reopened.body.layout).toEqual(edited);
    const live = await http.get(hub + '/portfolio/home').expect(200);
    expect(live.body.page.layout).toEqual(edited);
  });

  it('keeps physical names and indexed keys, including compound key order', async () => {
    const expected = {
      Account: ['accounts', 'email_1!', 'username_1!'],
      UserProfile: ['user_profiles', 'accountId_1!', 'username_1!'],
      CollectionRecord: [
        'collection_definitions',
        'createdBy_1',
        'blog.slug_1!',
      ],
      EntryRecord: [
        'entries',
        'createdBy_1_collectionId_1_createdAt_-1',
        'blog.slug_1!',
      ],
      Portfolio: ['portfolios', 'owner_1', 'owner_1_slug_1!'],
      Page: ['pages', 'portfolio_1', 'portfolio_1_slug_1!'],
      SavedTemplate: ['templates', 'owner_1_nameKey_1!'],
      Submission: [
        'submissions',
        'projectId_1_pageId_1_formId_1_requestId_1!',
        'projectId_1_createdAt_-1__id_-1',
        'projectId_1_pageId_1_formId_1_createdAt_-1__id_-1',
      ],
      ComponentDefinition: ['componentdefinitions', 'type_1!'],
      Media: ['media', 'userId_1'],
    };
    for (const [model, [name, ...keys]] of Object.entries(expected)) {
      const collection = db.model(model).collection;
      expect(collection.name).toBe(name);
      const indexes = await collection.indexes();
      if (name === 'entries' || name === 'collection_definitions') {
        expect(
          indexes.find((index) => index.key['blog.slug'] === 1),
        ).toMatchObject({
          unique: true,
          partialFilterExpression: { 'blog.slug': { $type: 'string' } },
        });
      }
      const actual = indexes
        .filter((index) => index.name !== '_id_')
        .map(
          (index) =>
            Object.entries(index.key).flat().join('_') +
            (index.unique ? '!' : ''),
        );
      expect(actual.sort()).toEqual(keys.sort());
    }
  });

  it('serves only Collection and Entry management routes without registering the old stores', async () => {
    const names = (
      await db.db!.listCollections({}, { nameOnly: true }).toArray()
    ).map((row) => row.name);
    for (const name of ['posts', 'posttypes'])
      expect(names).not.toContain(name);
    for (const name of ['Post', 'Posttype'])
      expect(db.modelNames()).not.toContain(name);
    for (const path of [api + '/posts', api + '/posttype']) {
      await http.get(path).set('Authorization', owner).expect(404);
      await http.post(path).set('Authorization', owner).send({}).expect(404);
      await http
        .patch(path + '/' + firstEntry)
        .set('Authorization', owner)
        .send({})
        .expect(404);
      await http
        .delete(path + '/' + firstEntry)
        .set('Authorization', owner)
        .expect(404);
    }
    await http
      .post(api + '/posts/' + firstEntry + '/view')
      .set('Authorization', owner)
      .expect(404);
    await http
      .patch(api + '/posttype/' + works + '/public-fields')
      .set('Authorization', owner)
      .send({ publicFieldIds: [] })
      .expect(404);
  });

  it('requires JWT and keeps Blog ownership, field IDs and slug on PATCH', async () => {
    await http.get(articles).expect(401);
    const list = await http
      .get(collections)
      .set('Authorization', owner)
      .expect(200);
    expect(
      list.body.map((type: { blog: { slug: string } }) => type.blog.slug),
    ).toEqual(['works']);
    await http.get(blog).set('Authorization', other).expect(404);
    const result = await http
      .patch(blog)
      .set('Authorization', owner)
      .send({ name: 'Selected works' })
      .expect(200);
    expect(result.body).toMatchObject({
      id: String(works),
      createdBy: String(an._id),
      name: 'Selected works',
      kind: 'blog',
      blog: { slug: 'works' },
      fields,
    });
    const raw = await db
      .collection('collection_definitions')
      .findOne({ _id: works });
    expect(raw?.createdBy).toEqual(an._id);
    expect(raw?.fields).toEqual(fields);
    expect(raw?.blog.slug).toBe('works');
  });

  it('round-trips a migrated article without assigning it to a website', async () => {
    const read = await http.get(first).set('Authorization', owner).expect(200);
    expect(read.body).toMatchObject({
      id: String(firstEntry),
      createdBy: String(an._id),
      collectionId: String(works),
      data: values,
      status: 'published',
      blog: {
        slug: 'work-1',
        layout,
        tags: ['demo'],
        coverImage: '/cover.png',
        readingTime: 3,
        viewCount: 2,
        isFeatured: true,
        seoMeta: { metaTitle: 'Demo', metaDescription: 'Demo work' },
      },
    });
    await http
      .patch(first)
      .set('Authorization', owner)
      .send({ blog: { title: 'Renamed' } })
      .expect(200);
    const again = await http.get(first).set('Authorization', owner).expect(200);
    expect(again.body).toEqual({
      ...read.body,
      blog: { ...read.body.blog, title: 'Renamed' },
      updatedAt: expect.any(String),
    });
    const raw = await db.collection('entries').findOne({ _id: firstEntry });
    expect(raw?.collectionId).toEqual(works);
    expect(raw?.createdBy).toEqual(an._id);
    expect(raw?.blog.title).toBe('Renamed');
    for (const key of [
      'portfolio',
      'projectId',
      'authorId',
      'postTypeId',
      'customFieldsData',
      'slug',
      'title',
    ])
      expect(raw).not.toHaveProperty(key);
  });

  it('creates Blog entries and keeps scheduled dates, zero and empty strings', async () => {
    const type = await http
      .post(createBlog)
      .set('Authorization', owner)
      .send({
        name: 'New Blog',
        description: '',
        fields: [
          { key: 'level', label: 'Level', schema: { type: 'number' } },
          { key: 'note', label: 'Note', schema: { type: 'text' } },
        ],
      })
      .expect(201);
    expect(type.body.blog.slug).toBe('new-blog');
    const entries = collections + '/' + type.body.id + '/entries';
    const data = { level: 0, note: '' };
    const created = await http
      .post(entries)
      .set('Authorization', owner)
      .send({ blog: { title: 'New Entry!' }, data })
      .expect(201);
    expect(created.body).toMatchObject({
      blog: {
        slug: expect.stringMatching(/^new-entry-\d+$/),
        layout: { sections: [] },
      },
      status: 'draft',
      createdBy: String(an._id),
      data,
    });
    const publishedAt = '2035-04-10T00:00:00.000Z';
    const path = entries + '/' + created.body.id;
    await http
      .patch(path)
      .set('Authorization', owner)
      .send({ status: 'scheduled', publishedAt })
      .expect(200);
    const detail = hub + '/portfolio/blog/' + created.body.blog.slug;
    await http.get(detail).expect(404);
    const archived = await http
      .patch(path)
      .set('Authorization', owner)
      .send({ status: 'archived' })
      .expect(200);
    expect(archived.body).toMatchObject({
      publishedAt,
      status: 'archived',
      blog: { viewCount: 0 },
    });
    await http.get(detail).expect(404);
    const list = await http
      .get(entries)
      .set('Authorization', owner)
      .expect(200);
    expect(list.body).toEqual([archived.body]);
  });

  it('distinguishes ownership, missing IDs and slug conflicts', async () => {
    await http.get(site).set('Authorization', other).expect(403);
    await http.get(`${site}/pages`).set('Authorization', other).expect(404);
    await http
      .get(`${api}/portfolios/${new Types.ObjectId()}`)
      .set('Authorization', owner)
      .expect(404);
    await http
      .patch(site)
      .set('Authorization', owner)
      .send({ slug: 'cv' })
      .expect(409);
    const created = await http
      .post(`${api}/portfolios`)
      .set('Authorization', other)
      .send({ title: 'Another site', slug: 'cv', categories: ['design'] })
      .expect(201);
    expect(created.body.categories).toEqual(['design']);
    await http.get(`${api}/public/user/${binh.username}/cv`).expect(404);
  });

  it('keeps page references, slug uniqueness, layout and ordering within one portfolio', async () => {
    const pages = `${site}/pages`;
    await http
      .get(`${api}/portfolios/${cv}/pages/${home}`)
      .set('Authorization', owner)
      .expect(404);
    await http
      .post(pages)
      .set('Authorization', owner)
      .send({ title: 'Dup', slug: '/' })
      .expect(409);
    const created = await http
      .post(pages)
      .set('Authorization', owner)
      .send({ title: 'New', slug: '/new' })
      .expect(201);
    expect(created.body.layout).toEqual({ sections: [] });
    const path = `${pages}/${created.body._id}`;
    await http
      .patch(path)
      .set('Authorization', owner)
      .send({ layout })
      .expect(200);
    await http
      .post(path + '/publish')
      .set('Authorization', owner)
      .expect(200);
    const detail = await http.get(site).set('Authorization', owner).expect(200);
    expect(
      detail.body.pages.filter((p: { slug: string }) => p.slug === '/new'),
    ).toEqual([expect.objectContaining({ _id: created.body._id, layout })]);
    await http
      .delete(path)
      .set('Authorization', owner)
      .expect(200, { deleted: true });
    const remaining = await db
      .collection('portfolios')
      .findOne({ _id: portfolio });
    expect(remaining?.pages.map(String)).toEqual(
      cmsFixture().portfolios[0].pages.map(String),
    );
    await http.get(path).set('Authorization', owner).expect(404);
    const page = await http.get(`${hub}/portfolio/home`).expect(200);
    expect(page.body.page).toEqual({
      _id: String(home),
      title: '/',
      slug: '/',
      layout,
      compiledCss: expect.any(String),
      styleVersion: STYLE_VERSION,
    });
    expect(
      page.body.allPages.map((p: { urlSlug: string }) => p.urlSlug),
    ).toEqual(['home', 'work', 'about']);
    await http.get(`${hub}/portfolio/hidden`).expect(404);
  });

  it('shows only published Blog entries on both pre-M3 sites, excluding drafts and another author', async () => {
    const profile = await http.get(hub).expect(200);
    expect(profile.body.portfolios).toHaveLength(2);
    for (const slug of ['portfolio', 'cv']) {
      const url = hub + '/' + slug;
      const result = await http.get(url).expect(200);
      expect(
        result.body.blogEntries.map(
          (row: { blog: { slug: string } }) => row.blog.slug,
        ),
      ).toEqual(['work-4', 'work-3', 'work-2', 'work-1']);
      expect(result.body).not.toHaveProperty('posts');
      for (const row of result.body.blogEntries) {
        expect(row).not.toHaveProperty('data');
        expect(row).not.toHaveProperty('createdBy');
        expect(row.blog).not.toHaveProperty('layout');
        expect(row.collectionId).toBe(String(works));
      }
      const detail = await http.get(url + '/blog/work-1').expect(200);
      expect(detail.body.collection).toMatchObject({
        id: String(works),
        kind: 'blog',
        blog: { slug: 'works' },
      });
      expect(detail.body.entry).toMatchObject({
        id: String(firstEntry),
        collectionId: String(works),
        blog: { layout },
      });
      expect(detail.body).not.toHaveProperty('post');
      expect(detail.body).not.toHaveProperty('postType');
      await http.get(url + '/blog/work-5').expect(404);
      await http.get(url + '/blog/work-6').expect(404);
    }
  });

  it('deletes dependent entries only after deleting the owned Blog collection', async () => {
    await http.delete(blog).set('Authorization', other).expect(404);
    const rows = db.collection('entries');
    expect(await rows.countDocuments({ collectionId: works })).toBe(5);
    await http.delete(blog).set('Authorization', owner).expect(200);
    expect(await rows.countDocuments({ collectionId: works })).toBe(0);
    expect(await rows.countDocuments({ createdBy: binh._id })).toBe(1);
  });

  it('keeps shared content and the remaining site when a portfolio is deleted', async () => {
    await http
      .delete(site)
      .set('Authorization', owner)
      .expect(200, { deleted: true });
    await http.get(hub + '/portfolio').expect(404);
    const remaining = await http.get(hub + '/cv/blog/work-1').expect(200);
    expect(remaining.body.entry.id).toBe(String(firstEntry));
    expect(remaining.body.collection.id).toBe(String(works));
    expect(
      await db.collection('entries').countDocuments({ collectionId: works }),
    ).toBe(5);
  });

  it('returns the API error envelope and rejects unknown fields on Blog writes', async () => {
    const path = articles + '/' + new Types.ObjectId();
    const missing = await http
      .get(path)
      .set('Authorization', owner)
      .expect(404);
    expect(missing.body).toEqual({
      statusCode: 404,
      error: 'NotFoundException',
      message: 'Entry not found',
      path,
      timestamp: expect.any(String),
    });
    for (const input of [
      { projectId: String(cv) },
      { createdBy: String(binh._id) },
      { blog: { viewCount: 999 } },
      { postTypeId: String(works) },
    ])
      await http
        .patch(first)
        .set('Authorization', owner)
        .send(input)
        .expect(400);
  });

  it('TD-01: isolates all dashboard actions by JWT subject', async () => {
    const list = await http
      .get(allArticles)
      .set('Authorization', other)
      .expect(200);
    expect(
      list.body.map((row: { blog: { slug: string } }) => row.blog.slug),
    ).toEqual(['work-6']);
    await http.get(articles).set('Authorization', other).expect(404);
    await http.get(first).set('Authorization', other).expect(404);
    await http
      .patch(first)
      .send({ blog: { title: 'Denied' } })
      .set('Authorization', other)
      .expect(404);
    await http.delete(first).set('Authorization', other).expect(404);
    await http
      .post(articles)
      .send({ blog: { title: 'Denied' } })
      .set('Authorization', other)
      .expect(404);
    for (const collectionId of [list.body[0].collectionId, null])
      await http
        .patch(first)
        .send({ collectionId })
        .set('Authorization', owner)
        .expect(400);
    const original = await http
      .get(first)
      .set('Authorization', owner)
      .expect(200);
    expect(original.body).toMatchObject({
      blog: { title: 'Work 1', viewCount: 2 },
      collectionId: String(works),
    });
  });

  it('keeps another author’s entry when deleting a collection referenced by inconsistent data', async () => {
    await db
      .collection('entries')
      .updateOne({ createdBy: binh._id }, { $set: { collectionId: works } });
    await http.delete(blog).set('Authorization', owner).expect(200);
    expect(
      await db.collection('entries').countDocuments({ createdBy: binh._id }),
    ).toBe(1);
  });

  it('TD-14: excludes unapproved values and their schema until the owner opts in', async () => {
    const url = hub + '/cv/blog/work-1',
      path = blog + '/public-fields';
    const old = await http.get(url).expect(200);
    expect(old.body.entry.data).toEqual({});
    expect(old.body.collection.fields).toEqual([]);
    const publicFieldIds = fields.slice(0, 2).map((field) => field.id);
    await http
      .patch(path)
      .set('Authorization', other)
      .send({ publicFieldIds })
      .expect(404);
    await http
      .patch(path)
      .set('Authorization', owner)
      .send({ publicFieldIds: [String(firstEntry)] })
      .expect(404);
    await http
      .patch(path)
      .set('Authorization', owner)
      .send({ publicFieldIds })
      .expect(200);
    await db
      .collection('entries')
      .updateOne(
        { _id: firstEntry },
        { $set: { 'data.unlisted': 'secret-value' } },
      );
    const visible = await http.get(url).expect(200);
    expect(visible.body.entry.data).toEqual({ level: 0, active: false });
    expect(visible.body.collection.fields).toEqual(fields.slice(0, 2));
    expect(visible.body.entry.collectionId).toBe(visible.body.collection.id);
    expect(visible.text).not.toMatch(
      /internalNote|fixture-only|secret-value|publicFieldIds|customFieldsData|postTypeId/,
    );
    expect(
      (await http.get(first).set('Authorization', owner).expect(200)).body.data,
    ).toMatchObject(values);
    await http
      .patch(path)
      .set('Authorization', owner)
      .send({ publicFieldIds: [] })
      .expect(200);
    expect((await http.get(url).expect(200)).body.entry.data).toEqual({});
  });

  it('does not expose another author’s schema when ownership is inconsistent', async () => {
    await db
      .collection('entries')
      .updateOne(
        { _id: firstEntry },
        { $set: { collectionId: cmsFixture().collection_definitions[1]._id } },
      );
    await http.get(hub + '/cv/blog/work-1').expect(404);
    expect(
      (await db.collection('entries').findOne({ _id: firstEntry }))?.blog
        .viewCount,
    ).toBe(2);
  });

  describe('M8.3 collection overview', () => {
    const overview = collections + '?summary=true';

    it('only includes summaries on request and scopes Blog totals to the owner', async () => {
      await http.get(overview).expect(401);
      const normal = await http
        .get(collections)
        .set('Authorization', owner)
        .expect(200);
      expect(normal.body[0]).not.toHaveProperty('summary');
      const result = await http
        .get(overview)
        .set('Authorization', owner)
        .expect(200);
      expect(result.body).toEqual([
        {
          ...normal.body[0],
          summary: {
            entryCount: 5,
            publishedCount: 4,
            lastUpdatedAt: '2025-01-05T00:00:00.000Z',
          },
        },
      ]);
      const second = await http
        .get(overview)
        .set('Authorization', other)
        .expect(200);
      expect(second.body).toHaveLength(1);
      expect(second.body[0]).toMatchObject({
        createdBy: String(binh._id),
        summary: { entryCount: 1, publishedCount: 1 },
      });
    });

    it('tracks empty, draft, published and deleted entries and the latest definition change', async () => {
      const created = await http
        .post(collections)
        .set('Authorization', owner)
        .send({ name: 'Events', fields: [] })
        .expect(201);
      const path = collections + '/' + created.body.id;
      async function verify(
        entryCount: number,
        publishedCount: number,
        lastUpdatedAt: string,
      ) {
        const result = await http
          .get(overview)
          .set('Authorization', owner)
          .expect(200);
        expect(result.body).toContainEqual(
          expect.objectContaining({
            id: created.body.id,
            summary: { entryCount, publishedCount, lastUpdatedAt },
          }),
        );
      }
      await verify(0, 0, created.body.updatedAt);
      const draft = await http
        .post(path + '/entries')
        .set('Authorization', owner)
        .send({ data: {}, status: 'draft' })
        .expect(201);
      await verify(1, 0, draft.body.updatedAt);
      const item = path + '/entries/' + draft.body.id;
      const published = await http
        .patch(item)
        .set('Authorization', owner)
        .send({ status: 'published' })
        .expect(200);
      await verify(1, 1, published.body.updatedAt);
      const renamed = await http
        .patch(path)
        .set('Authorization', owner)
        .send({ name: 'Events 2026' })
        .expect(200);
      await verify(1, 1, renamed.body.updatedAt);
      await http.delete(item).set('Authorization', owner).expect(200);
      await verify(0, 0, renamed.body.updatedAt);
    });
  });

  describe('M1 collections and entries', () => {
    const questions = {
      name: 'Questions',
      fields: [
        {
          key: 'points',
          label: 'Score',
          required: true,
          schema: { type: 'number' },
        },
        {
          key: 'active',
          label: 'Active',
          required: true,
          schema: { type: 'boolean' },
        },
        { key: 'hint', label: 'Hint', schema: { type: 'text' } },
      ],
    };

    it('manages Blog collections, field grants and cascades through the owner API', async () => {
      const path = collections + '/blog';
      const input = {
        name: 'Reading list',
        fields: [
          {
            key: 'stage',
            label: 'Stage',
            schema: { type: 'select', options: ['New', 'Done'] },
          },
        ],
      };
      await http.post(path).send(input).expect(401);
      const created = await http
        .post(path)
        .set('Authorization', owner)
        .send(input)
        .expect(201);
      expect(created.body).toMatchObject({
        ...input,
        createdBy: String(an._id),
        kind: 'blog',
        blog: { slug: 'reading-list', publicFieldIds: [] },
      });
      await http.post(path).set('Authorization', owner).send(input).expect(409);
      const collection = collections + '/' + created.body.id;
      const grants = collection + '/public-fields';
      const publicFieldIds = [created.body.fields[0].id];
      await http
        .patch(grants)
        .set('Authorization', other)
        .send({ publicFieldIds })
        .expect(404);
      await http
        .patch(grants)
        .set('Authorization', owner)
        .send({ publicFieldIds: [fields[0].id] })
        .expect(404);
      const allowed = await http
        .patch(grants)
        .set('Authorization', owner)
        .send({ publicFieldIds })
        .expect(200);
      expect(allowed.body.blog.publicFieldIds).toEqual(publicFieldIds);
      const revoked = await http
        .patch(grants)
        .set('Authorization', owner)
        .send({ publicFieldIds: [] })
        .expect(200);
      expect(revoked.body.blog.publicFieldIds).toEqual([]);
      const entry = await http
        .post(collection + '/entries')
        .set('Authorization', owner)
        .send({ blog: { title: 'Read next' }, data: { stage: 'New' } })
        .expect(201);
      const link = path + '/entries/' + entry.body.id;
      await http.delete(collection).set('Authorization', other).expect(404);
      await http.get(link).set('Authorization', owner).expect(200);
      await http.delete(collection).set('Authorization', owner).expect(200);
      await http.get(link).set('Authorization', owner).expect(404);
      await http.get(collection).set('Authorization', owner).expect(404);
      await http.get(first).set('Authorization', owner).expect(200);
    });

    it('limits account-wide Blog reads to the owner and scopes all writes to a collection', async () => {
      const list = collections + '/blog/entries';
      const link = list + '/' + firstEntry;
      await http.get(list).expect(401);
      const result = await http
        .get(list)
        .set('Authorization', owner)
        .expect(200);
      expect(result.body).toHaveLength(5);
      for (const entry of result.body)
        expect(entry.createdBy).toEqual(String(an._id));
      const entry = await http
        .get(link)
        .set('Authorization', owner)
        .expect(200);
      expect(entry.body).toEqual(
        (await http.get(first).set('Authorization', owner).expect(200)).body,
      );
      await http.get(link).set('Authorization', other).expect(404);
      await http
        .get(list + '/invalid')
        .set('Authorization', owner)
        .expect(404);
      await http
        .patch(link)
        .set('Authorization', owner)
        .send({ blog: { title: 'Invalid' } })
        .expect(404);
      await http.delete(link).set('Authorization', owner).expect(404);
    });

    it('rejects malformed Blog fields and never applies Blog-only mutations to custom collections', async () => {
      const field = {
        key: 'subject',
        label: 'Subject',
        schema: { type: 'text' },
      };
      for (const fields of [
        [field, field],
        [{ ...field, key: '$owner' }],
        [{ ...field, id: String(works) }],
        [{ ...field, schema: { type: 'select', options: [] } }],
        [{ ...field, schema: { type: 'unknown' } }],
      ]) {
        await http
          .post(collections + '/blog')
          .set('Authorization', owner)
          .send({ name: 'Notes', fields })
          .expect(400);
      }
      const custom = await http
        .post(collections)
        .set('Authorization', owner)
        .send(questions)
        .expect(201);
      const path = collections + '/' + custom.body.id;
      await http
        .patch(path + '/public-fields')
        .set('Authorization', owner)
        .send({ publicFieldIds: [] })
        .expect(404);
      await http.delete(path).set('Authorization', owner).expect(404);
      await http.get(path).set('Authorization', owner).expect(200);
    });

    it('keeps migrated Blog fields, publication dates and grants when editing entries', async () => {
      await http.get(collections).expect(401);
      await http.get(blog).set('Authorization', other).expect(404);
      const grants = [fields[0].id];
      await http
        .patch(blog + '/public-fields')
        .set('Authorization', owner)
        .send({ publicFieldIds: grants })
        .expect(200);
      const renamed = await http
        .patch(blog)
        .set('Authorization', owner)
        .send({ name: 'New name' })
        .expect(200);
      expect(renamed.body).toMatchObject({
        id: String(works),
        kind: 'blog',
        name: 'New name',
        createdBy: String(an._id),
        blog: { slug: 'works', publicFieldIds: grants },
        fields,
      });
      const original = cmsFixture().entries[0];
      const entry = (
        await http.get(first).set('Authorization', owner).expect(200)
      ).body;
      expect(entry).toMatchObject({
        id: String(firstEntry),
        collectionId: String(works),
        createdBy: String(an._id),
        data: values,
        status: original.status,
        publishedAt: original.publishedAt!.toISOString(),
        blog: original.blog,
      });
      await http
        .patch(first)
        .set('Authorization', owner)
        .send({
          blog: { title: 'Edited', isFeatured: false },
          status: entry.status,
          data: { internalNote: '' },
        })
        .expect(200);
      const updated = (
        await http.get(first).set('Authorization', owner).expect(200)
      ).body;
      expect(updated).toEqual({
        ...entry,
        blog: { ...entry.blog, title: 'Edited', isFeatured: false },
        data: { ...values, internalNote: '' },
        updatedAt: expect.any(String),
      });
      const list = await http
        .get(articles)
        .set('Authorization', owner)
        .expect(200);
      expect(list.body.find((item) => item.id === entry.id)).toEqual(updated);
      const raw = await db.collection('entries').findOne({ _id: firstEntry });
      expect(raw?.blog).toEqual(updated.blog);
      expect(raw?.publishedAt).toEqual(original.publishedAt);
      expect(raw?.data).toEqual(updated.data);
      expect(await db.collection('entries').countDocuments()).toBe(
        cmsFixture().entries.length,
      );
    });

    it('keeps Blog writes scoped to the collection, even under the same owner', async () => {
      const type = await http
        .post(createBlog)
        .set('Authorization', owner)
        .send({ name: 'Notes', description: '', fields: [] })
        .expect(201);
      const path = collections + '/' + type.body.id + '/entries';
      const wrong = path + '/' + firstEntry;
      await http.get(wrong).set('Authorization', owner).expect(404);
      await http
        .patch(wrong)
        .set('Authorization', owner)
        .send({ blog: { title: 'Wrong' } })
        .expect(404);
      await http.delete(wrong).set('Authorization', owner).expect(404);
      await http
        .patch(first)
        .set('Authorization', other)
        .send({ data: { level: 4 } })
        .expect(404);
      await http.get(first).set('Authorization', owner).expect(200);
      await http
        .post(path)
        .set('Authorization', owner)
        .send({ data: {} })
        .expect(400);
      await http
        .patch(first)
        .set('Authorization', owner)
        .send({ blog: { slug: 'new-slug' } })
        .expect(400);
      const created = await http
        .post(path)
        .set('Authorization', owner)
        .send({
          blog: { title: 'Scheduled note' },
          status: 'scheduled',
          publishedAt: '2030-01-01T12:00:00Z',
        })
        .expect(201);
      expect(created.body.blog.slug).toMatch(/^scheduled-note-/);
      expect(created.body.publishedAt).toBe('2030-01-01T12:00:00.000Z');
      const old = await http
        .get(allArticles + '/' + created.body.id)
        .set('Authorization', owner)
        .expect(200);
      expect(old.body.collectionId).toBe(type.body.id);
      await http
        .delete(path + '/' + created.body.id)
        .set('Authorization', owner)
        .expect(200);
      await http
        .get(allArticles + '/' + created.body.id)
        .set('Authorization', owner)
        .expect(404);
    });

    it('stores custom entries without Blog fields or implicit publication to a site', async () => {
      const created = await http
        .post(collections)
        .set('Authorization', owner)
        .send(questions)
        .expect(201);
      const path = collections + '/' + created.body.id;
      const entries = path + '/entries';
      const renamed = await http
        .patch(path)
        .set('Authorization', owner)
        .send({ name: 'Quiz' })
        .expect(200);
      expect(renamed.body.fields).toEqual(created.body.fields);
      expect(new Set(created.body.fields.map((f) => f.id)).size).toBe(3);
      const all = await http
        .get(collections)
        .set('Authorization', owner)
        .expect(200);
      expect(all.body.map((c) => c.kind).sort()).toEqual(['blog', 'custom']);
      const data = { points: 0, active: false, hint: '' };
      const row = await http
        .post(entries)
        .set('Authorization', owner)
        .send({ data, status: 'published' })
        .expect(201);
      expect(row.body).toMatchObject({
        data,
        collectionId: created.body.id,
        createdBy: String(an._id),
        status: 'published',
      });
      const raw = await db
        .collection('entries')
        .findOne({ _id: new Types.ObjectId(row.body.id) });
      for (const key of [
        'title',
        'slug',
        'layout',
        'blog',
        'portfolio',
        'projectId',
        'postTypeId',
      ])
        expect(raw).not.toHaveProperty(key);
      const item = entries + '/' + row.body.id;
      const result = await http
        .patch(item)
        .set('Authorization', owner)
        .send({ data: { hint: 'Updated' } })
        .expect(200);
      expect(result.body.data).toEqual({ ...data, hint: 'Updated' });
      const page = await http.get(hub + '/portfolio').expect(200);
      expect(page.body.blogEntries).toHaveLength(4);
      await http
        .get(allArticles + '/' + row.body.id)
        .set('Authorization', owner)
        .expect(404);
      await http.get(entries).set('Authorization', other).expect(404);
      await http
        .post(entries)
        .set('Authorization', other)
        .send({ data })
        .expect(404);
      await http
        .patch(item)
        .set('Authorization', other)
        .send({ data })
        .expect(404);
      await http.delete(item).set('Authorization', other).expect(404);
      await http.get(item).set('Authorization', owner).expect(200);
      await http.delete(item).set('Authorization', owner).expect(200);
      await http.get(item).set('Authorization', owner).expect(404);
    });

    it('accepts an empty definition and keeps an empty data object on disk', async () => {
      const type = await http
        .post(collections)
        .set('Authorization', owner)
        .send({ name: 'Events', fields: [] })
        .expect(201);
      const path = collections + '/' + type.body.id + '/entries';
      const created = await http
        .post(path)
        .set('Authorization', owner)
        .send({ data: {} })
        .expect(201);
      const saved = await http
        .get(path + '/' + created.body.id)
        .set('Authorization', owner)
        .expect(200);
      expect(saved.body).toMatchObject({ data: {}, status: 'draft' });
      expect(saved.body).not.toHaveProperty('blog');
      await http
        .post(collections)
        .set('Authorization', owner)
        .send({ name: 'Bad', fields: [[]] })
        .expect(400);
      await http
        .patch(first)
        .set('Authorization', owner)
        .send({ blog: { isFeatured: 'false' } })
        .expect(400);
    });

    it('rejects ambiguous keys, invalid values, owner and Blog injection', async () => {
      const field = questions.fields[0];
      for (const fields of [
        [field, field],
        [{ ...field, key: 'a.b' }],
        [{ ...field, key: 'prototype' }],
        [{ ...field, required: 'false' }],
      ]) {
        await http
          .post(collections)
          .set('Authorization', owner)
          .send({ name: 'Bad', fields })
          .expect(400);
      }
      const type = await http
        .post(collections)
        .set('Authorization', owner)
        .send(questions)
        .expect(201);
      const path = collections + '/' + type.body.id + '/entries';
      const data = { points: 0, active: false };
      for (const input of [
        { data: {} },
        { data: { ...data, points: '0' } },
        { data: { ...data, active: 'false' } },
        { data: { ...data, x: 1 } },
        { data, blog: { title: 'No' } },
        { data, createdBy: String(binh._id) },
        { data, status: null },
        { data, status: 'invalid' },
      ])
        await http
          .post(path)
          .set('Authorization', owner)
          .send(input)
          .expect(400);
      expect(
        (await http.get(path).set('Authorization', owner).expect(200)).body,
      ).toEqual([]);
    });
  });

  describe('M2 recursive schema', () =>
    collectionSchemaTests(() => http, owner, other));

  describe('M3 project access', () =>
    projectSourceTests(() => http, owner, other));

  describe('M5 page drafts', () => pageDraftTests(() => http, owner, other));

  describe('M6 dynamic pages', () =>
    dynamicPageTests(
      () => http,
      owner,
      other,
      () => db,
    ));

  describe('M6.6 private templates', () =>
    templateTests(() => http, owner, other));

  describe('M7 page logic', () => logicTests(() => http, owner, other));

  describe('M8 form submissions', () =>
    submissionTests(
      () => http,
      owner,
      other,
      () => db.collection('submissions').countDocuments(),
    ));

  it('TD-02/03: sitemap and Explore agree with legacy hubs for ObjectId authors', async () => {
    const sitemap = await http.get(`${api}/public/sitemap.xml`).expect(200);
    expect(sitemap.text).toContain('/an-demo/portfolio/home</loc>');
    expect(sitemap.text).toContain('/an-demo/cv</loc>');
    expect(sitemap.text).not.toContain('/hidden</loc>');
    expect(sitemap.text).toContain('/post/work-1</loc>');
    const explore = await http
      .get(`${api}/public`)
      .query({ category: 'technology', limit: 1 })
      .expect(200);
    expect(explore.body).toMatchObject({
      total: 2,
      totalPages: 2,
      page: 1,
      limit: 1,
      data: [
        {
          slug: 'cv',
          ownerUsername: an.username,
          pageCount: 0,
          blogEntryCount: 4,
        },
      ],
    });
  });

  describe('Metadata and Blog collection contracts', () => {
    it('TD-08: only opening a Blog entry increments views', async () => {
      const result = await http
        .get(api + '/public/meta')
        .query({ path: '/an-demo/portfolio/post/work-1' })
        .expect(200);
      expect(result.body).toMatchObject({
        type: 'article',
        title: 'Work 1 — PORTFOLIO',
        image: '/cover.png',
      });
      await http.get(hub + '/portfolio').expect(200);
      await http.get(api + '/public/sitemap.xml').expect(200);
      await http.get(api + '/public').expect(200);
      await http.get(first).set('Authorization', owner).expect(200);
      const row = await db.collection('entries').findOne({ _id: firstEntry });
      expect(row?.blog.viewCount).toBe(2);
      const detail = await http.get(hub + '/portfolio/blog/work-1').expect(200);
      expect(detail.body.entry.blog.viewCount).toBe(3);
      const opened = await db
        .collection('entries')
        .findOne({ _id: firstEntry });
      expect(opened?.blog.viewCount).toBe(3);
      expect(opened?.updatedAt).toEqual(row?.updatedAt);
    });

    it('TD-10: accepts a missing description and enforces global Blog slug uniqueness across owners', async () => {
      const input = { name: 'Notes', fields: [] };
      const result = await http
        .post(createBlog)
        .set('Authorization', owner)
        .send(input)
        .expect(201);
      expect(result.body.blog.slug).toBe('notes');
      await http
        .post(createBlog)
        .set('Authorization', other)
        .send(input)
        .expect(409);
      const existing = cmsFixture().entries[0];
      await expect(
        db.collection('entries').insertOne({
          ...existing,
          _id: new Types.ObjectId(),
          createdBy: binh._id,
          collectionId: cmsFixture().collection_definitions[1]._id,
        }),
      ).rejects.toMatchObject({ code: 11000 });
    });
  });
});
