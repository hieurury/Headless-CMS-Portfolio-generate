import type request from 'supertest';
import {
  an,
  portfolio,
  cv,
  works,
  firstEntry,
  layout,
  fields,
  home,
} from './cms-fixture';

export function projectSourceTests(
  getHttp: () => ReturnType<typeof request>,
  owner: string,
  other: string,
) {
  const api = '/api/v1',
    projects = api + '/projects',
    collections = api + '/collections';
  const hub = api + '/public/user/' + an.username + '/';
  const first = String(firstEntry),
    type = String(works),
    level = fields[0].id,
    active = fields[1].id;
  const source = {
    collectionId: type,
    access: 'public',
    scope: 'selected',
    entryIds: [first],
    fieldIds: [],
  };
  const get = (path: string, who = owner) =>
    getHttp().get(path).set('Authorization', who);
  const post = (path: string, body: object, who = owner) =>
    getHttp().post(path).set('Authorization', who).send(body);
  const save = (
    id: unknown,
    sources: object[],
    revision = 0,
    confirmLegacy = true,
    who = owner,
  ) =>
    getHttp()
      .put(projects + '/' + String(id) + '/sources')
      .set('Authorization', who)
      .send({ revision, sources, confirmLegacy });
  const setGrants = (publicFieldIds: string[]) =>
    getHttp()
      .patch(collections + '/' + type + '/public-fields')
      .set('Authorization', owner)
      .send({ publicFieldIds })
      .expect(200);
  const meta = (site: string, slug: string) =>
    getHttp()
      .get(api + '/public/meta')
      .query({ path: '/' + an.username + '/' + site + '/post/' + slug });
  const entries = (site: string, id: string) =>
    hub + site + '/sources/' + id + '/entries';

  it('maps projects and pages, starts both creation routes empty and requires explicit legacy confirmation', async () => {
    await getHttp().get(projects).expect(401);
    const sites = (await get(projects).expect(200)).body;
    expect(sites).toHaveLength(2);
    expect(
      sites.every(
        (s) => s.mode === 'legacy' && !s.sources.length && s.revision === 0,
      ),
    ).toBe(true);
    const pages = await get(projects + '/' + portfolio + '/pages').expect(200);
    expect(pages.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: String(home),
          projectId: String(portfolio),
        }),
      ]),
    );
    await get(projects + '/' + portfolio, other).expect(404);
    await save(portfolio, [source], 0, false).expect(409);
    await getHttp()
      .put(projects + '/' + portfolio + '/sources')
      .set('Authorization', owner)
      .send({ revision: 0, sources: [source] })
      .expect(409);
    await save(portfolio, [source], 0, true, other).expect(404);
    for (const slug of ['projects', 'portfolios']) {
      const result = await post(api + '/' + slug, {
        slug,
        title: 'Site',
        categories: ['design'],
        isPublished: true,
      }).expect(201);
      if (slug === 'portfolios')
        expect(result.body).not.toHaveProperty('sourcePolicy');
      const id = slug === 'projects' ? result.body.id : result.body._id;
      expect((await get(projects + '/' + id).expect(200)).body).toMatchObject({
        id,
        mode: 'scoped',
        revision: 1,
        sources: [],
      });
      expect(
        (
          await getHttp()
            .get(hub + slug)
            .expect(200)
        ).body.blogEntries,
      ).toEqual([]);
      await getHttp()
        .get(hub + slug + '/blog/work-1')
        .expect(404);
      await meta(slug, 'work-1').expect(404);
      await save(id, [source], 1, false).expect(200);
      await save(id, [], 1, false).expect(409);
      await getHttp()
        .get(hub + slug + '/blog/work-1')
        .expect(200);
    }
  });

  it('allows only one of two concurrent replacements at the same revision', async () => {
    const results = await Promise.all([
      save(portfolio, [source]),
      save(portfolio, []),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    const winner = results.find((r) => r.status === 200)!;
    const current = (await get(projects + '/' + portfolio).expect(200)).body;
    expect(current.revision).toBe(1);
    expect(current.sources).toEqual(winner.body.sources);
    await getHttp()
      .get(hub + 'portfolio/blog/work-1')
      .expect(current.sources.length ? 200 : 404);
  });

  it('retains scoped grants across project changes and rejects foreign edits and deletes', async () => {
    const path = projects + '/' + portfolio;
    const policy = (await save(portfolio, [source]).expect(200)).body;
    const changes = { slug: 'renamed', meta: { theme: 'dark' } };
    await getHttp()
      .patch(path)
      .set('Authorization', other)
      .send(changes)
      .expect(404);
    await getHttp().delete(path).set('Authorization', other).expect(404);
    await getHttp()
      .get(hub + 'portfolio/blog/work-1')
      .expect(200);
    const updated = await getHttp()
      .patch(path)
      .set('Authorization', owner)
      .send(changes)
      .expect(200);
    expect(updated.body).toMatchObject({
      slug: 'renamed',
      settings: changes.meta,
      revision: policy.revision,
      sources: policy.sources,
    });
    await getHttp()
      .get(hub + 'portfolio/blog/work-1')
      .expect(404);
    await getHttp()
      .get(hub + 'renamed/blog/work-1')
      .expect(200);
    await getHttp()
      .get(hub + 'renamed/blog/work-2')
      .expect(404);
  });

  it('updates a published scope when a custom entry is published, archived or deleted', async () => {
    const collectionId = (
      await post(collections, { name: 'Notes', fields: [] }).expect(201)
    ).body.id;
    const path = collections + '/' + collectionId + '/entries';
    const list = entries('portfolio', collectionId);
    await save(portfolio, [
      { ...source, collectionId, scope: 'published', entryIds: [] },
    ]).expect(200);
    const id = (await post(path, { data: {} }).expect(201)).body.id;
    const check = async (visible: boolean) => {
      const result = await getHttp().get(list).expect(200);
      expect(result.body.map((entry: { id: string }) => entry.id)).toEqual(
        visible ? [id] : [],
      );
      await getHttp()
        .get(list + '/' + id)
        .expect(visible ? 200 : 404);
    };
    await check(false);
    for (const status of ['published', 'archived', 'published']) {
      await getHttp()
        .patch(path + '/' + id)
        .set('Authorization', owner)
        .send({ status })
        .expect(200);
      await check(status === 'published');
    }
    await getHttp()
      .delete(path + '/' + id)
      .set('Authorization', owner)
      .expect(200);
    await check(false);
  });

  it('shares the physical page across both API contracts and rejects wrong owner or site', async () => {
    const path = projects + '/' + portfolio + '/pages';
    const created = await post(path, {
      title: 'News',
      slug: '/news',
      isPublished: true,
    }).expect(201);
    const id = created.body.id;
    expect(created.body.projectId).toBe(String(portfolio));
    await get(path + '/' + id, other).expect(404);
    await get(projects + '/' + cv + '/pages/' + id).expect(404);
    await get(path + '/bad-id').expect(400);
    await getHttp()
      .patch(path + '/' + id)
      .set('Authorization', owner)
      .send({ title: 'Updated' })
      .expect(200);
    const legacy = api + '/portfolios/' + portfolio + '/pages/' + id;
    expect((await get(legacy).expect(200)).body).toMatchObject({
      title: 'News',
      draft: { title: 'Updated' },
    });
    await post(path + '/' + id + '/publish', {}).expect(200);
    expect((await get(legacy).expect(200)).body).toMatchObject({
      _id: id,
      title: 'Updated',
      portfolio: String(portfolio),
    });
    await getHttp()
      .delete(path + '/' + id)
      .set('Authorization', owner)
      .expect(200);
    await get(legacy).expect(404);
  });

  it('uses the same Blog scope for list, direct detail, metadata, sitemap, Explore and source entries', async () => {
    await setGrants([level, active]);
    await save(portfolio, [
      { ...source, scope: 'featured', entryIds: [], fieldIds: [level] },
    ]).expect(200);
    await save(cv, [
      { ...source, scope: 'published', entryIds: [], fieldIds: [active] },
    ]).expect(200);
    const site = await getHttp()
      .get(hub + 'portfolio')
      .expect(200);
    expect(site.body.blogEntries.map((p) => p.blog.slug)).toEqual([
      'work-2',
      'work-1',
    ]);
    expect(site.body).not.toHaveProperty('sourcePolicy');
    const detail = await getHttp()
      .get(hub + 'portfolio/blog/work-1')
      .expect(200);
    expect(detail.body.entry.data).toEqual({ level: 0 });
    expect(detail.body.collection.fields.map((f) => f.key)).toEqual(['level']);
    expect(detail.body.entry.collectionId).toBe(detail.body.collection.id);
    await getHttp()
      .get(hub + 'portfolio/blog/work-3')
      .expect(404);
    await meta('portfolio', 'work-3').expect(404);
    await meta('cv', 'work-3').expect(200);
    const list = await getHttp().get(entries('cv', type)).expect(200);
    expect(list.body).toHaveLength(4);
    expect(list.body[0].blog).not.toHaveProperty('layout');
    const entry = await getHttp()
      .get(entries('cv', type) + '/' + first)
      .expect(200);
    expect(entry.body.blog.layout).toEqual(layout);
    expect(entry.body.data).toEqual({ active: false });
    expect(list.body[0].data).toEqual({ active: false });
    await getHttp()
      .get(entries('portfolio', type) + '/' + list.body[0].id)
      .expect(404);
    const explore = (
      await getHttp()
        .get(api + '/public')
        .expect(200)
    ).body.data;
    expect(explore.map((s) => [s.slug, s.blogEntryCount])).toEqual([
      ['cv', 4],
      ['portfolio', 2],
    ]);
    const xml = (
      await getHttp()
        .get(api + '/public/sitemap.xml')
        .expect(200)
    ).text;
    expect(xml).toContain('/cv/post/work-3</loc>');
    expect(xml).toContain('/portfolio/post/work-1</loc>');
    expect(xml).not.toContain('/portfolio/post/work-3</loc>');
    expect(xml).not.toContain('/post/work-5</loc>');
    await setGrants([]);
    expect(
      (await getHttp().get(entries('cv', type)).expect(200)).body[0].data,
    ).toEqual({});
    expect(
      (
        await getHttp()
          .get(hub + 'portfolio/blog/work-1')
          .expect(200)
      ).body.entry.data,
    ).toEqual({});
    await save(portfolio, [], 1, false).expect(200);
    await getHttp()
      .get(hub + 'portfolio/blog/work-1')
      .expect(404);
    await getHttp().get(entries('portfolio', type)).expect(404);
    expect(
      (
        await getHttp()
          .get(hub + 'portfolio')
          .expect(200)
      ).body.blogEntries,
    ).toEqual([]);
    await getHttp()
      .get(hub + 'cv/blog/work-1')
      .expect(200);
    await getHttp()
      .delete(projects + '/' + cv)
      .set('Authorization', owner)
      .expect(200);
    await get(collections + '/' + type + '/entries/' + first).expect(200);
  });

  it('denies invalid or foreign grants and limits selected Blog entries even after content changes', async () => {
    const foreign = (await get(collections, other).expect(200)).body[0];
    await save(portfolio, [{ ...source, collectionId: foreign.id }]).expect(
      404,
    );
    await save(portfolio, [source, source]).expect(400);
    await save(portfolio, [{ ...source, fieldIds: [level] }]).expect(400);
    await save(portfolio, [{ ...source, entryIds: [String(cv)] }]).expect(400);
    await save(portfolio, [{ ...source, scope: 'published' }]).expect(400);
    await save(portfolio, [{ ...source, kind: 'blog' }]).expect(400);
    await save(portfolio, [{ ...source, scope: 'all' }]).expect(400);
    await save(portfolio, [source]).expect(200);
    await getHttp()
      .get(hub + 'portfolio/blog/work-2')
      .expect(404);
    await getHttp()
      .patch(collections + '/' + type + '/entries/' + first)
      .set('Authorization', owner)
      .send({ status: 'draft' })
      .expect(200);
    await getHttp()
      .get(hub + 'portfolio/blog/work-1')
      .expect(404);
    expect(
      (await getHttp().get(entries('portfolio', type)).expect(200)).body,
    ).toEqual([]);
    await save(portfolio, [{ ...source, access: 'private' }], 1, false).expect(
      200,
    );
    await getHttp().get(entries('portfolio', type)).expect(404);
  });

  it('shares disjoint custom Entry sets, projects nested leaves, revokes and never invents public page URLs', async () => {
    const field = (key: string, schema: object) => ({
      key,
      label: key,
      schema,
    });
    const definition = (
      await post(collections, {
        name: 'Team',
        fields: [
          field('skills', {
            type: 'array',
            items: {
              type: 'object',
              fields: [
                field('level', { type: 'number' }),
                field('secret', { type: 'text' }),
              ],
            },
          }),
          field('active', { type: 'boolean' }),
        ],
      }).expect(201)
    ).body;
    const [skills, flag] = definition.fields;
    const collectionId = definition.id,
      path = collections + '/' + collectionId + '/entries';
    const create = async (status: string) =>
      (
        await post(path, {
          status,
          data: { skills: [{ level: 0, secret: 'hidden' }], active: false },
        }).expect(201)
      ).body.id;
    const one = await create('published'),
      two = await create('published'),
      draft = await create('draft');
    const grant = {
      ...source,
      collectionId,
      entryIds: [one, draft],
      fieldIds: [skills.schema.items.fields[0].id],
    };
    await save(portfolio, [{ ...grant, fieldIds: [skills.id] }]).expect(400);
    await save(portfolio, [grant]).expect(200);
    await save(cv, [{ ...grant, entryIds: [two], fieldIds: [flag.id] }]).expect(
      200,
    );
    const a = entries('portfolio', collectionId),
      b = entries('cv', collectionId);
    expect((await getHttp().get(a).expect(200)).body).toEqual([
      { id: one, collectionId, data: { skills: [{ level: 0 }] } },
    ]);
    expect(
      (
        await getHttp()
          .get(b + '/' + two)
          .expect(200)
      ).body.data,
    ).toEqual({ active: false });
    await getHttp()
      .get(a + '/' + draft)
      .expect(404);
    await getHttp()
      .get(a + '/' + two)
      .expect(404);
    await getHttp()
      .get(b + '/' + one)
      .expect(404);
    expect(
      (
        await getHttp()
          .get(api + '/public/sitemap.xml')
          .expect(200)
      ).text,
    ).not.toContain(one);
    await save(portfolio, [], 1, false).expect(200);
    await getHttp().get(a).expect(404);
    await getHttp()
      .get(b + '/' + two)
      .expect(200);
    await getHttp()
      .patch(projects + '/' + cv)
      .set('Authorization', owner)
      .send({ isPublished: false })
      .expect(200);
    await getHttp()
      .get(b + '/' + two)
      .expect(404);
    expect((await get(path).expect(200)).body).toHaveLength(3);
  });

  it('applies a typed public field filter to list and detail, including false and zero', async () => {
    const type = (
      await post(collections, {
        name: 'Products',
        fields: [
          { key: 'active', label: 'Active', schema: { type: 'boolean' } },
          { key: 'level', label: 'Level', schema: { type: 'number' } },
        ],
      }).expect(201)
    ).body;
    const collectionId = type.id;
    const [flag, score] = type.fields;
    const path = collections + '/' + collectionId + '/entries';
    const create = async (active: boolean, level: number) =>
      (
        await post(path, {
          status: 'published',
          data: { active, level },
        }).expect(201)
      ).body.id;
    const one = await create(false, 1),
      two = await create(true, 0);
    const grant = {
      ...source,
      collectionId,
      scope: 'equals',
      filterFieldId: flag.id,
      equals: false,
      entryIds: [],
      fieldIds: [flag.id],
    };
    await save(portfolio, [{ ...grant, fieldIds: [] }]).expect(400);
    await save(portfolio, [{ ...grant, equals: 'false' }]).expect(400);
    await save(portfolio, [{ ...grant, equals: { $ne: true } }]).expect(400);
    await save(portfolio, [grant]).expect(200);
    const route = entries('portfolio', collectionId);
    expect((await getHttp().get(route).expect(200)).body).toEqual([
      { id: one, collectionId, data: { active: false } },
    ]);
    await getHttp()
      .get(route + '/' + two)
      .expect(404);
    await save(
      portfolio,
      [{ ...grant, filterFieldId: score.id, equals: 0, fieldIds: [score.id] }],
      1,
      false,
    ).expect(200);
    await getHttp()
      .get(route + '/' + one)
      .expect(404);
    expect(
      (
        await getHttp()
          .get(route + '/' + two)
          .expect(200)
      ).body.data,
    ).toEqual({ level: 0 });
  });
}
