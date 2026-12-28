import { blockCatalog, blockTypes } from '@cms/layout-core/catalog';
import { STYLE_VERSION } from '@cms/layout-core/version';
import { projectSourceTests } from './project-sources';
import { pageDraftTests } from './page-drafts';
import { dynamicPageTests } from './dynamic-pages';
import { templateTests } from './templates';
import { logicTests } from './logic';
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
  firstPost,
  home,
  layout,
  legacyFixture,
  portfolio,
  values,
  works,
} from './legacy-fixture';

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
const posts = `${api}/posts`;
const types = `${api}/posttype`;

describe('M0 legacy contracts', () => {
  const database = 'cms_contract_' + randomBytes(16).toString('hex');
  let app: INestApplication;
  let db: Connection;
  let http: ReturnType<typeof request>;

  beforeAll(async () => {
    // Never import AppModule or reuse an application database for these writes.
    const uri = process.env.MONGODB_URI;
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
    await db.collection('entries').deleteMany({});
    await db.collection('collection_definitions').deleteMany({});
    await db.collection('templates').deleteMany({});
    for (const [name, rows] of Object.entries(legacyFixture())) {
      const collection = db.collection(name);
      await collection.deleteMany({});
      await collection.insertMany(rows);
    }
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
    const rows = db.collection('posts');
    const path = hub + '/portfolio/post/work-1';
    const previous = await rows.findOne({ _id: firstPost });
    await Promise.all(
      Array.from({ length: 6 }, () => http.get(path).expect(200)),
    );
    const current = await rows.findOne({ _id: firstPost });
    expect(current?.viewCount).toBe(8);
    expect(current?.updatedAt).toEqual(previous?.updatedAt);
    await rows.updateOne(
      { _id: firstPost },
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

  it('serializes a new post with deletion of its type without leaving an orphan', async () => {
    const [created] = await Promise.all([
      http
        .post(posts)
        .set('Authorization', owner)
        .send({ title: 'Concurrent', postTypeId: String(works) }),
      http
        .delete(types + '/' + works)
        .set('Authorization', owner)
        .expect(200),
    ]);
    expect([201, 404]).toContain(created.status);
    expect(
      await db
        .collection('posts')
        .countDocuments({ postTypeId: works, authorId: an._id }),
    ).toBe(0);
    expect(
      await db.collection('posttypes').countDocuments({ _id: works }),
    ).toBe(0);
  });

  it('rolls back Page changes when MongoDB rejects the portfolio link write', async () => {
    // Constrain only this disposable database to its real initial link count.
    const links = legacyFixture().portfolios[0].pages;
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
    const sections = blockTypes.map((type) => ({
      id: 'saved-' + type,
      type,
      props: blockCatalog[type].defaultProps,
      children:
        type === 'columns'
          ? [
              { id: '_empty-1', type: '_empty', props: {}, children: [] },
              ...original.sections,
            ]
          : [],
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
      CollectionRecord: ['collection_definitions', 'createdBy_1'],
      EntryRecord: ['entries', 'createdBy_1_collectionId_1_createdAt_-1'],
      Posttype: ['posttypes', 'slug_1!'],
      Post: ['posts', 'slug_1!'],
      Portfolio: ['portfolios', 'owner_1', 'owner_1_slug_1!'],
      Page: ['pages', 'portfolio_1', 'portfolio_1_slug_1!'],
      SavedTemplate: ['templates', 'owner_1_nameKey_1!'],
      ComponentDefinition: ['componentdefinitions', 'type_1!'],
      Media: ['media', 'userId_1'],
    };
    for (const [model, [name, ...keys]] of Object.entries(expected)) {
      const collection = db.model(model).collection;
      expect(collection.name).toBe(name);
      const indexes = await collection.indexes();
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

  it('requires JWT and keeps PostType ownership, field IDs and slug on PATCH', async () => {
    await http.get(posts).expect(401);
    const list = await http.get(types).set('Authorization', owner).expect(200);
    expect(list.body.map((type: { slug: string }) => type.slug)).toEqual([
      'works',
    ]);
    const path = `${types}/${works}`;
    const denied = await http.get(path).set('Authorization', other).expect(200);
    expect(denied.text).toBe('');
    const result = await http
      .patch(path)
      .set('Authorization', owner)
      .send({ name: 'Selected works' })
      .expect(200);
    expect(result.body).toMatchObject({
      _id: String(works),
      authorId: String(an._id),
      name: 'Selected works',
      slug: 'works',
      customFieldsSchema: fields.map((field) => ({
        ...field,
        _id: String(field._id),
      })),
    });
  });

  it('round-trips a legacy post without assigning it to a website', async () => {
    const path = `${posts}/${firstPost}`;
    const read = await http.get(path).set('Authorization', owner).expect(200);
    expect(read.body).toMatchObject({
      _id: String(firstPost),
      authorId: String(an._id),
      postTypeId: String(works),
      slug: 'work-1',
      customFieldsData: values,
      status: 'published',
      layout,
      tags: ['demo'],
      coverImage: '/cover.png',
      readingTime: 3,
      viewCount: 2,
      isFeatured: true,
      seoMeta: { metaTitle: 'Demo', metaDescription: 'Demo work' },
    });
    await http
      .patch(path)
      .set('Authorization', owner)
      .send({ title: 'Renamed' })
      .expect(200);
    const again = await http.get(path).set('Authorization', owner).expect(200);
    expect(again.body).toEqual({
      ...read.body,
      title: 'Renamed',
      updatedAt: expect.any(String),
    });
    const raw = await db.collection('posts').findOne({ _id: firstPost });
    expect(raw?.postTypeId).toEqual(works);
    expect(raw).not.toHaveProperty('portfolio');
    expect(raw).not.toHaveProperty('projectId');
  });

  it('creates through both legacy endpoints and keeps scheduled dates and falsey fields', async () => {
    const type = await http
      .post(types)
      .set('Authorization', owner)
      .send({
        name: 'New Blog',
        description: '',
        customFieldsSchema: fields.map(({ name, type, label }) => ({
          name,
          type,
          label,
        })),
      })
      .expect(201);
    expect(type.body.slug).toBe('new-blog');
    const created = await http
      .post(posts)
      .set('Authorization', owner)
      .send({
        title: 'New Post!',
        postTypeId: type.body._id,
        customFieldsData: values,
      })
      .expect(201);
    expect(created.body).toMatchObject({
      slug: expect.stringMatching(/^new-post-\d+$/),
      status: 'draft',
      layout: { sections: [] },
      authorId: String(an._id),
      customFieldsData: values,
    });
    const publishedAt = '2035-04-10T00:00:00.000Z';
    const path = `${posts}/${created.body._id}`;
    await http
      .patch(path)
      .set('Authorization', owner)
      .send({ status: 'scheduled', publishedAt })
      .expect(200);
    const archived = await http
      .patch(path)
      .set('Authorization', owner)
      .send({ status: 'archived' })
      .expect(200);
    expect(archived.body).toMatchObject({ publishedAt, status: 'archived' });
    const list = await http
      .get(posts)
      .query({ postTypeId: type.body._id })
      .set('Authorization', owner)
      .expect(200);
    expect(list.body).toEqual([archived.body]);
    await http.post(`${path}/view`).set('Authorization', owner).expect(201);
    const viewed = await http.get(path).set('Authorization', owner).expect(200);
    expect(viewed.body.viewCount).toBe(1);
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
      legacyFixture().portfolios[0].pages.map(String),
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

  it('shows the same published posts on both legacy sites, excluding drafts and the other author', async () => {
    const profile = await http.get(hub).expect(200);
    expect(profile.body.portfolios).toHaveLength(2);
    for (const slug of ['portfolio', 'cv']) {
      const result = await http.get(`${hub}/${slug}`).expect(200);
      expect(
        result.body.posts.map((post: { slug: string }) => post.slug),
      ).toEqual(['work-4', 'work-3', 'work-2', 'work-1']);
      expect(result.body.posts[0]).not.toHaveProperty('customFieldsData');
      const detail = await http.get(`${hub}/${slug}/post/work-1`).expect(200);
      expect(detail.body.postType._id).toBe(String(works));
      expect(detail.body.post.postTypeId).toEqual(detail.body.postType);
      expect(detail.body.post.layout).toEqual(layout);
      await http.get(`${hub}/${slug}/post/work-5`).expect(404);
      await http.get(`${hub}/${slug}/post/work-6`).expect(404);
    }
  });

  it('deletes dependent posts only after deleting the owned PostType', async () => {
    await http
      .delete(`${types}/${works}`)
      .set('Authorization', other)
      .expect(200);
    expect(
      await db.collection('posts').countDocuments({ postTypeId: works }),
    ).toBe(5);
    await http
      .delete(`${types}/${works}`)
      .set('Authorization', owner)
      .expect(200);
    expect(
      await db.collection('posts').countDocuments({ postTypeId: works }),
    ).toBe(0);
    expect(
      await db.collection('posts').countDocuments({ authorId: binh._id }),
    ).toBe(1);
  });

  it('keeps shared content and the remaining site when a portfolio is deleted', async () => {
    await http
      .delete(site)
      .set('Authorization', owner)
      .expect(200, { deleted: true });
    await http.get(`${hub}/portfolio`).expect(404);
    const remaining = await http.get(`${hub}/cv/post/work-1`).expect(200);
    expect(remaining.body.post._id).toBe(String(firstPost));
    expect(remaining.body.postType._id).toBe(String(works));
    expect(
      await db.collection('posts').countDocuments({ postTypeId: works }),
    ).toBe(5);
  });

  it('returns the legacy error body and rejects unknown fields on post writes', async () => {
    const id = new Types.ObjectId();
    const path = `${posts}/${id}`;
    const missing = await http
      .get(path)
      .set('Authorization', owner)
      .expect(404);
    expect(missing.body).toEqual({
      statusCode: 404,
      error: 'NotFoundException',
      message: `Post #${id} not found`,
      path,
      timestamp: expect.any(String),
    });
    await http
      .patch(`${posts}/${firstPost}`)
      .set('Authorization', owner)
      .send({ projectId: String(cv) })
      .expect(400);
    await http.post(`${path}/view`).set('Authorization', owner).expect(404);
  });

  it('TD-01: isolates all dashboard actions by JWT subject', async () => {
    const path = `${posts}/${firstPost}`;
    const list = await http.get(posts).set('Authorization', other).expect(200);
    expect(list.body.map((row: { slug: string }) => row.slug)).toEqual([
      'work-6',
    ]);
    await http
      .get(posts)
      .query({ postTypeId: String(works) })
      .set('Authorization', other)
      .expect(200, []);
    await http.get(path).set('Authorization', other).expect(404);
    await http
      .patch(path)
      .send({ title: 'Denied' })
      .set('Authorization', other)
      .expect(404);
    await http.delete(path).set('Authorization', other).expect(404);
    await http
      .post(path + '/view')
      .set('Authorization', other)
      .expect(404);
    await http
      .post(posts)
      .send({ title: 'Denied', postTypeId: String(works) })
      .set('Authorization', other)
      .expect(404);
    await http
      .patch(path)
      .send({ postTypeId: list.body[0].postTypeId })
      .set('Authorization', owner)
      .expect(404);
    await http
      .patch(path)
      .send({ postTypeId: null })
      .set('Authorization', owner)
      .expect(404);
    const original = await http
      .get(path)
      .set('Authorization', owner)
      .expect(200);
    expect(original.body).toMatchObject({
      title: 'Work 1',
      postTypeId: String(works),
      viewCount: 2,
    });
  });

  it('keeps another author’s post when deleting a type referenced by inconsistent legacy data', async () => {
    await db
      .collection('posts')
      .updateOne({ authorId: binh._id }, { $set: { postTypeId: works } });
    await http
      .delete(`${types}/${works}`)
      .set('Authorization', owner)
      .expect(200);
    expect(
      await db.collection('posts').countDocuments({ authorId: binh._id }),
    ).toBe(1);
  });

  it('TD-14: excludes unapproved values and both copies of their schema until the owner opts in', async () => {
    const url = `${hub}/cv/post/work-1`,
      path = `${types}/${works}/public-fields`;
    const old = await http.get(url).expect(200);
    expect(old.body.post.customFieldsData).toEqual({});
    expect(old.body.postType.customFieldsSchema).toEqual([]);
    const publicFieldIds = fields.slice(0, 2).map((field) => String(field._id));
    await http
      .patch(path)
      .set('Authorization', other)
      .send({ publicFieldIds })
      .expect(404);
    await http
      .patch(path)
      .set('Authorization', owner)
      .send({ publicFieldIds: [String(firstPost)] })
      .expect(404);
    await http
      .patch(path)
      .set('Authorization', owner)
      .send({ publicFieldIds })
      .expect(200);
    await db
      .collection('posts')
      .updateOne(
        { _id: firstPost },
        { $set: { 'customFieldsData.unlisted': 'secret-value' } },
      );
    const visible = await http.get(url).expect(200);
    expect(visible.body.post.customFieldsData).toEqual({
      level: 0,
      active: false,
    });
    expect(
      visible.body.postType.customFieldsSchema.map(
        (f: { name: string }) => f.name,
      ),
    ).toEqual(['level', 'active']);
    expect(visible.body.post.postTypeId).toEqual(visible.body.postType);
    expect(visible.text).not.toMatch(
      /internalNote|fixture-only|secret-value|publicFieldIds/,
    );
    expect(
      (
        await http
          .get(`${posts}/${firstPost}`)
          .set('Authorization', owner)
          .expect(200)
      ).body.customFieldsData,
    ).toMatchObject(values);
    await http
      .patch(path)
      .set('Authorization', owner)
      .send({ publicFieldIds: [] })
      .expect(200);
    expect(
      (await http.get(url).expect(200)).body.post.customFieldsData,
    ).toEqual({});
  });
  it('does not expose another author’s schema through legacy populate', async () => {
    await db
      .collection('posts')
      .updateOne(
        { _id: firstPost },
        { $set: { postTypeId: legacyFixture().posttypes[1]._id } },
      );
    await http.get(`${hub}/cv/post/work-1`).expect(404);
  });

  // Replace the affected observation when its dedicated fix lands.
  describe('M1 collections and entries', () => {
    const collections = api + '/collections';
    const blog = collections + '/' + works;
    const first = blog + '/entries/' + firstPost;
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
        .send({ publicFieldIds: [String(fields[0]._id)] })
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
      const link = list + '/' + firstPost;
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

    it('maps Blog fields and writes back without changing legacy metadata or grants', async () => {
      await http.get(collections).expect(401);
      await http.get(blog).set('Authorization', other).expect(404);
      const grants = [String(fields[0]._id)];
      await http
        .patch(types + '/' + works + '/public-fields')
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
        fields: fields.map(({ _id, name, type, label, options }) => ({
          id: String(_id),
          key: name,
          label,
          schema: { type, options },
        })),
      });
      const path = posts + '/' + firstPost;
      const original = (
        await http.get(path).set('Authorization', owner).expect(200)
      ).body;
      const entry = (
        await http.get(first).set('Authorization', owner).expect(200)
      ).body;
      expect(entry).toMatchObject({
        id: String(firstPost),
        collectionId: String(works),
        createdBy: String(an._id),
        data: values,
        status: original.status,
        publishedAt: original.publishedAt,
        blog: {
          title: original.title,
          slug: original.slug,
          layout,
          seoMeta: original.seoMeta,
          viewCount: 2,
        },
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
      expect(
        (await http.get(path).set('Authorization', owner).expect(200)).body,
      ).toEqual({
        ...original,
        title: 'Edited',
        isFeatured: false,
        customFieldsData: { ...values, internalNote: '' },
        updatedAt: expect.any(String),
      });
      const legacy = await http
        .patch(path)
        .set('Authorization', owner)
        .send({ title: 'Legacy edit' })
        .expect(200);
      const list = await http
        .get(blog + '/entries')
        .set('Authorization', owner)
        .expect(200);
      expect(list.body.find((item) => item.id === entry.id).blog.title).toBe(
        legacy.body.title,
      );
      expect(await db.collection('entries').countDocuments()).toBe(0);
    });

    it('keeps Blog writes scoped to the collection, even under the same owner', async () => {
      const type = await http
        .post(types)
        .set('Authorization', owner)
        .send({ name: 'Notes', description: '', customFieldsSchema: [] })
        .expect(201);
      const path = collections + '/' + type.body._id + '/entries';
      const wrong = path + '/' + firstPost;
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
        .get(posts + '/' + created.body.id)
        .set('Authorization', owner)
        .expect(200);
      expect(old.body.postTypeId).toBe(type.body._id);
      await http
        .delete(path + '/' + created.body.id)
        .set('Authorization', owner)
        .expect(200);
      await http
        .get(posts + '/' + created.body.id)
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
      expect(page.body.posts).toHaveLength(4);
      await http
        .get(posts + '/' + row.body.id)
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
          postCount: 4,
        },
      ],
    });
  });

  describe('Metadata and post type contracts', () => {
    it('TD-08: only a post detail request increments views', async () => {
      const result = await http
        .get(`${api}/public/meta`)
        .query({ path: '/an-demo/portfolio/post/work-1' })
        .expect(200);
      expect(result.body).toMatchObject({
        type: 'article',
        title: 'Work 1 — PORTFOLIO',
        image: '/cover.png',
      });
      const post = await db.collection('posts').findOne({ _id: firstPost });
      expect(post?.viewCount).toBe(2);
      await http.get(hub + '/portfolio/post/work-1').expect(200);
      const opened = await db.collection('posts').findOne({ _id: firstPost });
      expect(opened?.viewCount).toBe(3);
    });

    it('TD-10: PostType creation without description currently fails validation', async () => {
      const result = await http
        .post(types)
        .set('Authorization', owner)
        .send({ name: 'Notes', customFieldsSchema: [] })
        .expect(400);
      expect(result.body.message).toContain('description must be a string');
    });
  });
});
