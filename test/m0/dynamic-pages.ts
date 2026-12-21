import type request from 'supertest';
import type { Connection } from 'mongoose';
import {
  an,
  portfolio,
  home,
  works,
  fields,
  firstPost,
  layout as legacy,
} from './legacy-fixture';

const api = '/api/v1';
const project = api + '/projects/' + portfolio;
const pages = project + '/pages';
const sourcePath = project + '/dynamic-sources';
const collections = api + '/collections';
const site = '/' + an.username + '/portfolio';
const hub = api + '/public/user' + site;
const blog = String(works);
const grant = {
  access: 'public',
  scope: 'published',
  entryIds: [],
  fieldIds: [],
  collectionId: blog,
};

function heading(fieldId: string) {
  return {
    id: 'caption',
    type: 'heading',
    props: { text: 'Static headline' },
    bindings: { text: fieldId },
    children: [],
  };
}
function list(query: object, fieldId: string) {
  return {
    sections: [{ ...heading(fieldId), query: { mode: 'list', ...query } }],
  };
}

export function dynamicPageTests(
  http: () => ReturnType<typeof request>,
  owner: string,
  other: string,
  db: () => Connection,
) {
  const get = (path: string, who = owner) =>
    http().get(path).set('Authorization', who);
  const post = (path: string, body: object, who = owner) =>
    http().post(path).set('Authorization', who).send(body);
  const patch = (path: string, body: object) =>
    http().patch(path).set('Authorization', owner).send(body);
  const preview = (layout: object, entryId?: string, who = owner) =>
    post(project + '/preview-layout', { layout, entryId }, who);
  const grantSources = (sources: object[], revision = 0) =>
    http()
      .put(project + '/sources')
      .set('Authorization', owner)
      .send({ revision, confirmLegacy: true, sources })
      .expect(200);
  const live = (slug: string) => http().get(hub + '/' + slug);
  const meta = (slug: string) =>
    http()
      .get(api + '/public/meta')
      .query({ path: site + '/' + slug });
  const urls = async () =>
    (
      await http()
        .get(api + '/public/sitemap.xml')
        .expect(200)
    ).text;

  it('uses only projected Blog fields and published rows in the editor and in ordered lists', async () => {
    await grantSources([grant]);
    await http().get(sourcePath).expect(401);
    await get(sourcePath, other).expect(404);
    const sources = (await get(sourcePath).expect(200)).body;
    expect(sources).toHaveLength(1);
    expect(sources[0]).toMatchObject({
      collectionId: blog,
      kind: 'blog',
      fields: expect.arrayContaining([
        expect.objectContaining({ id: 'blog:title' }),
        expect.objectContaining({ id: '$id' }),
      ]),
    });
    expect(sources[0].entries).toHaveLength(4);
    expect(sources[0].entries).toContainEqual(
      expect.objectContaining({ id: String(firstPost) }),
    );
    expect(JSON.stringify(sources)).not.toMatch(
      /internalNote|fixture-only|Work [56]/,
    );

    const query = { collectionId: blog, limit: 2, sort: 'oldest' };
    const cards = list(query, 'blog:title');
    await preview(cards, undefined, other).expect(404);
    const { layout } = (await preview(cards).expect(200)).body;
    expect(layout.sections.map((node) => node.props.text)).toEqual([
      'Work 1',
      'Work 2',
    ]);
    expect(new Set(layout.sections.map((node) => node.id)).size).toBe(2);
    const newest = (
      await preview(list({ ...query, sort: 'newest' }, 'blog:title')).expect(
        200,
      )
    ).body.layout;
    expect(newest.sections.map((node) => node.props.text)).toEqual([
      'Work 4',
      'Work 3',
    ]);
    await patch(pages + '/' + home, { layout: cards }).expect(200);
    expect((await live('home').expect(200)).body.page.layout).toEqual(legacy);
    await post(pages + '/' + home + '/publish', {}).expect(200);
    const published = (await live('home').expect(200)).body.page.layout;
    expect(published.sections.map((node) => node.props.text)).toEqual([
      'Work 1',
      'Work 2',
    ]);
    expect(JSON.stringify(published)).not.toMatch(
      /Static headline|fixture-only|internalNote/,
    );
    expect((await get(pages + '/' + home).expect(200)).body.layout).toEqual(
      cards,
    );
  });

  it('rejects missing grants, unapproved bindings, nested queries and invalid list limits before preview', async () => {
    const query = { collectionId: blog, mode: 'list' };
    const valid = list(query, 'blog:title');
    await preview(valid).expect(400);
    await grantSources([{ ...grant, access: 'private' }]);
    expect((await get(sourcePath).expect(200)).body).toEqual([]);
    await preview(valid).expect(400);
    await grantSources([grant], 1);
    for (const limit of [0, 51])
      await preview(list({ ...query, limit }, 'blog:title')).expect(400);
    const forbidden = String(fields[2]._id);
    await preview(list(query, forbidden)).expect(400);
    await preview(
      list(
        { ...query, filter: { fieldId: forbidden, equals: 'fixture-only' } },
        'blog:title',
      ),
    ).expect(400);
    await preview({
      sections: [
        {
          id: 'outer',
          type: 'container',
          props: {},
          query,
          children: valid.sections,
        },
      ],
    }).expect(400);
  });

  it('uses Entry IDs for a selected Blog detail route and drops the URL when the post becomes a draft', async () => {
    const id = String(firstPost);
    await grantSources([{ ...grant, scope: 'selected', entryIds: [id] }]);
    const detail = {
      sections: [
        {
          ...heading('blog:title'),
          query: { collectionId: blog, mode: 'detail', slugFieldId: '$id' },
        },
      ],
    };
    await post(pages, {
      title: 'Selected work',
      slug: '/selected',
      isPublished: true,
      layout: detail,
    }).expect(201);
    const url = 'selected/' + id;
    const row = (await live(url).expect(200)).body;
    expect(row.page.layout.sections[0].props.text).toBe('Work 1');
    expect(await urls()).toContain(site + '/' + url + '</loc>');
    await patch(api + '/posts/' + id, { status: 'draft' }).expect(200);
    await live(url).expect(404);
    await meta(url).expect(404);
    expect(await urls()).not.toContain(site + '/' + url + '</loc>');
  });

  it('resolves a filtered card and its detail URL, then removes both on field or source revocation', async () => {
    const text = (key: string) => ({
      key,
      label: key,
      schema: { type: 'text' },
    });
    const definition = (
      await post(collections, {
        name: 'Catalog',
        fields: [
          text('name'),
          text('path'),
          { key: 'hidden', label: 'Hidden', schema: { type: 'boolean' } },
          text('secret'),
        ],
      }).expect(201)
    ).body;
    const collectionId = definition.id;
    const [name, path, hidden] = definition.fields;
    const entries = collections + '/' + collectionId + '/entries';
    async function add(key: string, hidden: boolean, status = 'published') {
      return (
        await post(entries, {
          status,
          data: {
            name: 'Item ' + key,
            path: 'item-' + key,
            hidden,
            secret: 'never-public',
          },
        }).expect(201)
      ).body.id;
    }
    const alternate = await add('a', true);
    const id = await add('b', false);
    await add('c', false, 'draft');
    const source = {
      ...grant,
      collectionId,
      fieldIds: [name.id, path.id, hidden.id],
    };
    await grantSources([source]);
    const filter = { fieldId: hidden.id, equals: false };
    const detail = {
      sections: [
        {
          ...heading(name.id),
          query: { collectionId, mode: 'detail', slugFieldId: path.id },
        },
      ],
    };
    const detailPage = (
      await post(pages, {
        title: 'Catalog',
        slug: '/catalog',
        layout: detail,
      }).expect(201)
    ).body.id;
    const previewed = (await preview(detail, id).expect(200)).body;
    expect(previewed.layout.sections[0].props.text).toBe('Item b');
    await live('catalog/item-b').expect(404);
    await post(pages + '/' + detailPage + '/publish', {}).expect(200);
    const cards = {
      sections: [
        {
          id: 'card',
          type: 'container',
          props: {},
          query: {
            collectionId,
            mode: 'list',
            filter,
            detailPageId: detailPage,
          },
          children: [
            heading(name.id),
            {
              id: 'open',
              type: 'button',
              props: { label: 'Open', href: '/old' },
              bindings: { href: '$detail' },
              children: [],
            },
          ],
        },
      ],
    };
    await patch(pages + '/' + home, { layout: cards }).expect(200);
    await post(pages + '/' + home + '/publish', {}).expect(200);
    const listing = (await live('home').expect(200)).body.page.layout;
    expect(listing.sections).toHaveLength(1);
    const [caption, button] = listing.sections[0].children;
    expect(caption.props.text).toBe('Item b');
    expect(button.props.href).toMatch(/\/catalog\/item-b$/);
    expect(JSON.stringify(listing)).not.toMatch(/never-public|Static headline/);
    await live('catalog').expect(404);
    // A list filter limits presentation, not the Project's detail permissions.
    await live('catalog/item-a').expect(200);
    await live('catalog/item-c').expect(404);
    const row = (await live('catalog/item-b').expect(200)).body;
    expect(row.page.layout.sections[0].props.text).toBe('Item b');
    expect(JSON.stringify(row)).not.toContain('never-public');
    expect((await meta('catalog/item-b').expect(200)).body.title).toContain(
      'Item b',
    );
    const xml = await urls();
    expect(xml).toContain(site + '/catalog/item-a</loc>');
    expect(xml).toContain(site + '/catalog/item-b</loc>');
    for (const suffix of ['', '/item-c'])
      expect(xml).not.toContain(site + '/catalog' + suffix + '</loc>');

    // Ambiguous slugs must never select whichever row happened to sort first.
    await patch(entries + '/' + alternate, { data: { path: 'item-b' } }).expect(
      200,
    );
    await live('catalog/item-b').expect(404);
    expect(await urls()).not.toContain(site + '/catalog/item-b</loc>');
    await patch(entries + '/' + alternate, { data: { path: 'item-a' } }).expect(
      200,
    );

    await patch(entries + '/' + id, { data: { name: 'Renamed' } }).expect(200);
    expect(
      (await live('catalog/item-b').expect(200)).body.page.layout.sections[0]
        .props.text,
    ).toBe('Renamed');
    await grantSources([{ ...source, fieldIds: [path.id, hidden.id] }], 1);
    await preview(cards).expect(400);
    expect((await live('home').expect(200)).body.page.layout.sections).toEqual(
      [],
    );
    await live('catalog/item-b').expect(404);
    await meta('catalog/item-b').expect(404);
    expect(await urls()).not.toContain(site + '/catalog/item-b</loc>');
    await grantSources([source], 2);
    await live('catalog/item-b').expect(200);
    await grantSources([], 3);
    expect((await live('home').expect(200)).body.page.layout.sections).toEqual(
      [],
    );
    await live('catalog/item-b').expect(404);
    expect((await get(pages + '/' + home).expect(200)).body.layout).toEqual(
      cards,
    );
    expect((await get(entries).expect(200)).body).toHaveLength(3);
  });

  it('creates the first Entry from a static card once with explicit owner approval and no orphan on conflict', async () => {
    const route = project + '/from-card';
    const card = {
      name: 'Case studies',
      fields: [
        { key: 'name', label: 'Name', value: 'Dự án đầu tiên' },
        { key: 'tagline', label: 'Tagline', value: '2026' },
      ],
      confirmLegacy: true,
      confirmPublic: true,
      revision: 0,
    };
    const before = (await get(collections).expect(200)).body.length;
    await post(route, card, other).expect(404);
    await post(route, { ...card, confirmPublic: false }).expect(409);
    await post(route, { ...card, confirmLegacy: false }).expect(409);
    await post(route, {
      ...card,
      fields: [{ ...card.fields[0], value: 123 }],
    }).expect(400);
    const attempts = await Promise.all([post(route, card), post(route, card)]);
    expect(attempts.map((r) => r.status).sort()).toEqual([201, 409]);
    const result = attempts.find((r) => r.status === 201)!.body;
    expect(result.revision).toBe(1);
    const { collectionId, entryId } = result;
    const entry = (
      await get(
        collections + '/' + collectionId + '/entries/' + entryId,
      ).expect(200)
    ).body;
    expect(entry).toMatchObject({
      status: 'published',
      data: { name: 'Dự án đầu tiên', tagline: '2026' },
    });
    const field = result.fields.find((item) => item.key === 'name');
    const cards = list({ collectionId }, field.id);
    expect(
      (await preview(cards).expect(200)).body.layout.sections[0].props.text,
    ).toBe('Dự án đầu tiên');
    await post(route, card).expect(409);
    expect((await get(collections).expect(200)).body).toHaveLength(before + 1);
    expect(await db().collection('entries').countDocuments()).toBe(1);
  });
}
