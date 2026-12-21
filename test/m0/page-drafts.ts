import type request from 'supertest';
import { an, cv, home, layout, portfolio } from './legacy-fixture';

export function pageDraftTests(
  http: () => ReturnType<typeof request>,
  owner: string,
  other: string,
) {
  const api = '/api/v1';
  const site = '/' + an.username + '/portfolio';
  const hub = api + '/public/user' + site;
  const pages = api + '/portfolios/' + portfolio + '/pages';
  const page = pages + '/' + home;
  const projectPage = api + '/projects/' + portfolio + '/pages/' + home;
  const read = (path: string, who = owner) =>
    http().get(path).set('Authorization', who);
  const save = (body: object, path = page, who = owner) =>
    http().patch(path).set('Authorization', who).send(body);
  const publish = (path = page, who = owner) =>
    http()
      .post(path + '/publish')
      .set('Authorization', who);
  const discard = (path = page, who = owner) =>
    http()
      .delete(path + '/draft')
      .set('Authorization', who);
  const metadata = (slug: string) =>
    http()
      .get(api + '/public/meta')
      .query({ path: site + '/' + slug });
  const sitemap = async () =>
    (
      await http()
        .get(api + '/public/sitemap.xml')
        .expect(200)
    ).text;

  const next = {
    title: 'Studio M5',
    slug: '/studio-m5',
    order: 10,
    layout: {
      sections: [
        {
          id: 'h5',
          type: 'heading',
          props: { text: 'M5 overview' },
          children: [],
        },
      ],
    },
    meta: {
      icon: 'camera',
      seo: {
        title: 'Studio SEO',
        description: 'Studio description',
        ogImage: 'https://example.test/studio.jpg',
        keywords: ['art', 'photo'],
      },
      aio: {
        authorName: 'An',
        jobTitle: 'Designer',
        bio: 'Studio bio',
        socialLinks: ['https://example.test/an'],
      },
      fonts: { main: 'Roboto' },
      colors: {
        light: {
          primary: '#000011',
          secondary: '#000022',
          accents: ['#000033'],
        },
        dark: { primary: '#aaaaaa', secondary: '#bbbbbb', accents: [] },
      },
      pageLayout: {
        type: 'custom',
        padding: { top: '12', bottom: '24', left: '0', right: '0' },
      },
    },
  };

  it('keeps the entire live page, navigation, metadata and sitemap unchanged while editing and discarding', async () => {
    const current = (await read(page).expect(200)).body;
    const before = (
      await http()
        .get(hub + '/home')
        .expect(200)
    ).body;
    const originalHub = (await http().get(hub).expect(200)).body;
    const oldMeta = (await metadata('home').expect(200)).body;
    const oldMap = await sitemap();

    const response = (await save(next).expect(200)).body;
    expect(response).toMatchObject({
      title: '/',
      slug: '/',
      order: 0,
      isPublished: true,
      layout,
      updatedAt: current.updatedAt,
      draft: next,
    });
    expect((await read(page).expect(200)).body.draft).toMatchObject(next);
    expect(
      (
        await http()
          .get(hub + '/home')
          .expect(200)
      ).body,
    ).toEqual(before);
    expect((await http().get(hub).expect(200)).body).toEqual(originalHub);
    expect((await metadata('home').expect(200)).body).toEqual(oldMeta);
    expect(await sitemap()).toBe(oldMap);
    await http()
      .get(hub + next.slug)
      .expect(404);
    await metadata('studio-m5').expect(404);

    const restored = (await discard().expect(200)).body;
    expect(restored).not.toHaveProperty('draft');
    expect(restored).toMatchObject({
      title: '/',
      slug: '/',
      layout,
      isPublished: true,
      updatedAt: current.updatedAt,
    });
    expect((await read(page).expect(200)).body).not.toHaveProperty('draft');
    expect(
      (
        await http()
          .get(hub + '/home')
          .expect(200)
      ).body,
    ).toEqual(before);
    expect(await sitemap()).toBe(oldMap);
  });

  it('merges independent editor saves and publishes layout, SEO, design, slug and navigation together', async () => {
    const { meta, ...content } = next;
    await save({ ...content, slug: 'studio-m5' }).expect(200);
    await save({ meta: { seo: meta.seo, aio: meta.aio } }).expect(200);
    await save({
      meta: {
        icon: meta.icon,
        colors: meta.colors,
        pageLayout: meta.pageLayout,
        fonts: meta.fonts,
      },
    }).expect(200);
    await save({
      meta: {
        seo: { description: 'Edited' },
        colors: { light: { primary: '#000099' } },
      },
    }).expect(200);
    const merged = {
      ...next,
      meta: {
        ...meta,
        seo: { ...meta.seo, description: 'Edited' },
        colors: {
          ...meta.colors,
          light: { ...meta.colors.light, primary: '#000099' },
        },
      },
    };
    expect((await read(page).expect(200)).body.draft).toMatchObject(merged);
    const published = (await publish().expect(200)).body;
    expect(published).toMatchObject({ ...merged, isPublished: true });
    expect(published).not.toHaveProperty('draft');
    await http()
      .get(hub + '/home')
      .expect(404);
    await metadata('home').expect(404);
    const live = (
      await http()
        .get(hub + next.slug)
        .expect(200)
    ).body;
    expect(live.page).toMatchObject({
      title: next.title,
      slug: next.slug,
      layout: next.layout,
      meta: merged.meta,
    });
    expect(live.page).not.toHaveProperty('draft');
    expect(live.allPages.map((p: { urlSlug: string }) => p.urlSlug)).toEqual([
      'work',
      'about',
      'studio-m5',
    ]);
    expect((await metadata('studio-m5').expect(200)).body).toMatchObject({
      title: meta.seo.title,
      description: 'Edited',
      image: meta.seo.ogImage,
    });
    const xml = await sitemap();
    expect(xml).toContain(site + next.slug + '</loc>');
    expect(xml).not.toContain(site + '/home</loc>');
    await save({
      title: 'Second draft',
      meta: { seo: { title: 'Unreleased' } },
    }).expect(200);
    await discard(projectPage).expect(200);
    expect((await read(page).expect(200)).body).toMatchObject(merged);
    expect(
      (
        await http()
          .get(hub + next.slug)
          .expect(200)
      ).body,
    ).toEqual(live);
  });

  it('hides the page without losing the draft, allows private edits and publishes through the dashboard switch', async () => {
    await save(next).expect(200);
    const hidden = (await save({ isPublished: false }).expect(200)).body;
    expect(hidden).toMatchObject({
      isPublished: false,
      slug: '/',
      draft: next,
    });
    await save({ title: 'Private edit' }).expect(200);
    await http()
      .get(hub + '/home')
      .expect(404);
    await http()
      .get(hub + next.slug)
      .expect(404);
    await metadata('home').expect(404);
    const xml = await sitemap();
    expect(xml).not.toContain(site + '/home</loc>');
    expect(xml).not.toContain(site + next.slug + '</loc>');
    const shown = (await save({ isPublished: true }).expect(200)).body;
    expect(shown).toMatchObject({
      ...next,
      title: 'Private edit',
      isPublished: true,
    });
    expect(shown).not.toHaveProperty('draft');
    expect(
      (
        await http()
          .get(hub + next.slug)
          .expect(200)
      ).body.page.title,
    ).toBe('Private edit');
  });

  it('enforces ownership and parent website across both route families', async () => {
    await save(next).expect(200);
    for (const path of [page, projectPage]) {
      await read(path, other).expect(404);
      await save({ title: 'Foreign draft' }, path, other).expect(404);
      await publish(path, other).expect(404);
      await discard(path, other).expect(404);
      const wrong = path.replace(String(portfolio), String(cv));
      await publish(wrong).expect(404);
      await discard(wrong).expect(404);
    }
    await http()
      .post(page + '/publish')
      .expect(401);
    await http()
      .delete(page + '/draft')
      .expect(401);
    await save({ title: 'Bypass', isPublished: true }).expect(400);
    await save({ draft: next }).expect(400);
    expect((await read(page).expect(200)).body).toMatchObject({
      title: '/',
      draft: next,
    });
  });

  it('checks normalized slug collisions on edit and rechecks before publishing without destroying a losing draft', async () => {
    const otherPage = (
      await http()
        .post(pages)
        .set('Authorization', owner)
        .send({ title: 'Second', slug: '/second', isPublished: true })
        .expect(201)
    ).body;
    const second = pages + '/' + otherPage._id;
    await save({ slug: 'home' }, second).expect(409);
    await save({ slug: 'about' }).expect(409);
    await save(next).expect(200);
    await save({ slug: next.slug }, second).expect(200);
    await publish(second).expect(200);
    await publish().expect(409);
    expect((await read(page).expect(200)).body).toMatchObject({
      title: '/',
      slug: '/',
      layout,
      draft: next,
    });
    expect(
      (
        await http()
          .get(hub + '/home')
          .expect(200)
      ).body.page.layout,
    ).toEqual(layout);
    expect(
      (
        await http()
          .get(hub + next.slug)
          .expect(200)
      ).body.page.title,
    ).toBe('Second');
  });
}
