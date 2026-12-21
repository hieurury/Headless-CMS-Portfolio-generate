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
      !/^mongodb:\/\/(?:[^@/]+@)?127\.0\.0\.1:27017\//.test(uri) ||
      new URL(uri).hostname !== '127.0.0.1'
    )
      throw new Error('Contract checks require the local MongoDB Docker URI');
    const moduleRef = await Test.createTestingModule({
      imports: [
        MongooseModule.forRoot(uri, {
          dbName: database,
          directConnection: true,
        }),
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
    for (const [name, rows] of Object.entries(legacyFixture())) {
      const collection = db.collection(name);
      await collection.deleteMany({});
      await collection.insertMany(rows);
    }
  });

  it('keeps physical names and indexed keys, including compound key order', async () => {
    const expected = {
      Account: ['accounts', 'email_1!', 'username_1!'],
      UserProfile: ['user_profiles', 'accountId_1!', 'username_1!'],
      Posttype: ['posttypes', 'slug_1!'],
      Post: ['posts', 'slug_1!'],
      Portfolio: ['portfolios', 'owner_1', 'owner_1_slug_1!'],
      Page: ['pages', 'portfolio_1', 'portfolio_1_slug_1!'],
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
      .send({ title: 'Another site', slug: 'cv' })
      .expect(201);
    expect(created.body.categories).toEqual(['technology']);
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
  describe('known gaps on synthetic data only, not future requirements', () => {
    it('TD-02/03: sitemap and Explore disagree with the hub for ObjectId authors', async () => {
      const sitemap = await http.get(`${api}/public/sitemap.xml`).expect(200);
      expect(sitemap.text).toContain('/an-demo/portfolio/home</loc>');
      expect(sitemap.text).toContain('/an-demo/cv</loc>');
      expect(sitemap.text).not.toContain('/hidden</loc>');
      expect(sitemap.text).not.toContain('/post/work-1</loc>');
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
            postCount: 0,
          },
        ],
      });
    });

    it('TD-08: post metadata currently records a view', async () => {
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
      expect(post?.viewCount).toBe(3);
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
