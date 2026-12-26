import type request from 'supertest';
import type { PageLayout } from '@cms/layout-core/layout';
import { an, layout, portfolio, works } from './legacy-fixture';

const templates = '/api/v1/templates';
const projects = '/api/v1/projects';
const projectId = String(portfolio);
const design = '/api/v1/portfolios/' + projectId + '/design';
const sample = { projectId, name: 'Studio', kind: 'page', layout };
const project = {
  title: 'New studio',
  slug: 'new-studio',
  categories: ['technology'],
};
const page = { projectId, title: 'Contact', slug: '/contact', order: 7 };

export function templateTests(
  http: () => ReturnType<typeof request>,
  owner: string,
  other: string,
) {
  const get = (url: string, who = owner) =>
    http().get(url).set('Authorization', who);
  const post = (url: string, body: object, who = owner) =>
    http().post(url).set('Authorization', who).send(body);
  const rename = (url: string, name: string, who = owner) =>
    http().patch(url).set('Authorization', who).send({ name });
  const remove = (url: string, who = owner) =>
    http().delete(url).set('Authorization', who);
  const save = async (input: object = sample) => {
    const saved = (await post(templates, input).expect(201)).body;
    expect(saved.id).toMatch(/^[a-f0-9]{24}$/);
    return templates + '/' + saved.id;
  };

  it('limits summaries, edits, source reads and both copy operations to the owner', async () => {
    await http().get(templates).expect(401);
    await http().post(templates).send(sample).expect(401);
    const url = await save();
    const summaries = (await get(templates).expect(200)).body;
    expect(summaries).toEqual([
      expect.objectContaining({
        name: sample.name,
        kind: 'page',
        blockCount: 2,
        createdAt: expect.any(String),
        disconnected: 0,
      }),
    ]);
    for (const key of ['layout', 'theme', 'owner', 'nameKey'])
      expect(summaries[0]).not.toHaveProperty(key);
    expect((await get(templates, other).expect(200)).body).toEqual([]);
    await get(url, other).expect(404);
    await rename(url, 'Hijacked', other).expect(404);
    await remove(url, other).expect(404);
    await post(url + '/projects', project, other).expect(404);

    const foreign = (await post(projects, project, other).expect(201)).body.id;
    const target = { ...page, projectId: foreign };
    await post(url + '/pages', target, other).expect(404);
    await post(url + '/pages', target).expect(404);
    await post(templates, {
      ...sample,
      projectId: foreign,
      name: 'Copy',
    }).expect(404);
    expect(
      (await get(projects + '/' + foreign + '/pages', other).expect(200)).body,
    ).toEqual([]);

    // The unique name belongs to one account, not the entire installation.
    await post(templates, { ...sample, projectId: foreign }, other).expect(201);
    await post(templates, { ...sample, name: 'STUDIO' }).expect(409);
    const second = await save({ ...sample, kind: 'blocks', name: 'Banner' });
    await rename(second, 'studio').expect(409);
    await rename(url, 'Renamed').expect(200);
    expect((await get(url).expect(200)).body.name).toBe('Renamed');
    await remove(url).expect(200);
    await get(url).expect(404);
    expect((await get(templates, other).expect(200)).body[0].name).toBe(
      'Studio',
    );
  });

  it('rejects empty or malformed snapshots and never applies a group as a full page', async () => {
    const root = layout.sections[0];
    for (const malformed of [
      { name: '   ' },
      { kind: 'website' },
      { layout: { sections: [] } },
      { layout: { sections: [root, root] } },
      { layout: { sections: [{ ...root, children: 'invalid' }] } },
      { layout: { sections: [{ ...root, type: 'unsupported-block' }] } },
    ])
      await post(templates, { ...sample, ...malformed }).expect(400);
    expect((await get(templates).expect(200)).body).toEqual([]);
    const url = await save({ ...sample, kind: 'blocks' });
    expect((await get(url).expect(200)).body.layout.sections).toHaveLength(1);
    await post(url + '/pages', page).expect(400);
    await post(url + '/projects', project).expect(400);
  });

  it('regenerates block IDs, anchors and label targets on every insertion into a project', async () => {
    const form = {
      sections: [
        {
          id: 'form',
          type: 'container',
          props: {},
          children: [
            { id: 'field', type: 'text-input', props: { label: 'Name' } },
            {
              id: 'caption',
              type: 'label',
              props: { label: 'Name', target: 'field' },
            },
            {
              id: 'jump',
              type: 'button',
              props: { href: '#field', label: 'Start' },
            },
          ],
        },
      ],
    };
    const meta = { fonts: { main: 'Inter' }, pageLayout: { type: 'fluid' } };
    const url = await save({ ...sample, layout: form, meta });
    const pages = projects + '/' + projectId + '/pages/';
    const insert = async (slug: string) => {
      const { pageId } = (
        await post(url + '/pages', { ...page, slug }).expect(201)
      ).body;
      const copy = (await get(pages + pageId).expect(200)).body;
      expect(copy).toMatchObject({ ...page, slug, isPublished: false, meta });
      return copy.layout as PageLayout;
    };
    const first = await insert(page.slug);
    await post(url + '/pages', page).expect(409);
    const second = await insert('/another');
    const ids = new Set(['form', 'field', 'caption', 'jump']);
    for (const copy of [first, second]) {
      const [root] = copy.sections;
      const [input, label, button] = root.children!;
      for (const node of [root, input, label, button]) {
        expect(ids.has(node.id)).toBe(false);
        ids.add(node.id);
      }
      const target = input.name || input.id;
      expect(label.props.target).toBe(target);
      expect(button.props.href).toBe('#' + target);
    }
  });

  it('strips queries, bound preview values and detached controls without granting access to the source', async () => {
    await http()
      .put(projects + '/' + projectId + '/sources')
      .set('Authorization', owner)
      .send({
        revision: 0,
        confirmLegacy: true,
        sources: [
          {
            collectionId: String(works),
            access: 'public',
            scope: 'published',
            entryIds: [],
            fieldIds: [],
          },
        ],
      })
      .expect(200);
    const sections = [
      {
        id: 'search',
        type: 'list-control',
        props: { listId: 'work', slot: 'search' },
      },
      {
        id: 'work',
        type: 'heading',
        props: { text: 'Bound preview value' },
        bindings: { text: 'blog:title' },
        query: {
          collectionId: String(works),
          mode: 'list',
          controls: { search: ['blog:title'] },
        },
      },
    ];
    const url = await save({ ...sample, layout: { sections } });
    const snapshot = (await get(url).expect(200)).body;
    expect(snapshot.disconnected).toBeGreaterThan(0);
    expect(snapshot.layout.sections).toMatchObject([
      { type: 'heading', props: { text: '' } },
    ]);
    expect(JSON.stringify(snapshot)).not.toMatch(
      /Bound preview value|blog:title|list-control|bindings|collectionId|query/,
    );
    await post(url + '/projects', { ...project, slug: 'portfolio' }).expect(
      409,
    );
    const created = (await post(url + '/projects', project).expect(201)).body;
    const path = projects + '/' + created.projectId;
    expect((await get(path).expect(200)).body).toMatchObject({
      mode: 'scoped',
      sources: [],
      isPublished: false,
    });
    expect((await get(path + '/dynamic-sources').expect(200)).body).toEqual([]);
    const pages = (await get(path + '/pages').expect(200)).body;
    expect(pages).toMatchObject([
      {
        id: created.pageId,
        slug: '/',
        isPublished: false,
        layout: { sections: [{ type: 'heading', props: { text: '' } }] },
      },
    ]);
    await http()
      .get('/api/v1/public/user/' + an.username + '/' + project.slug + '/home')
      .expect(404);
    await post(url + '/projects', project).expect(409);
  });

  it('freezes the design, keeps automatic headers out of block groups and survives template deletion', async () => {
    const change = (revision: number, text: string, primary: string) =>
      http()
        .put(design + '/draft')
        .set('Authorization', owner)
        .send({
          revision,
          design: {
            headerId: 'header',
            theme: { primary },
            components: [
              {
                id: 'header',
                name: 'Header',
                root: { id: 'logo', type: 'heading', props: { text } },
              },
            ],
          },
        })
        .expect(200);
    await change(0, 'Original header', '#4466aa');
    const url = await save();
    const blocks = await save({
      ...sample,
      kind: 'blocks',
      name: 'Only blocks',
    });
    expect((await get(blocks).expect(200)).body.layout.sections).toMatchObject([
      { type: 'container' },
    ]);
    await change(1, 'Changed header', '#337744');
    const stored = (await get(url).expect(200)).body;
    expect(stored.theme.primary).toBe('#4466aa');
    expect(stored.layout.sections).toMatchObject([
      { type: 'heading', props: { text: 'Original header' } },
      { type: 'container' },
    ]);
    const created = (await post(url + '/projects', project).expect(201)).body;
    await remove(url).expect(200);
    const target = '/api/v1/portfolios/' + created.projectId;
    const page = (await get(target + '/pages/' + created.pageId).expect(200))
      .body;
    expect(page.layout.sections[0].props.text).toBe('Original header');
    expect(JSON.stringify(page.layout)).not.toContain('global-component');
    expect(
      (await get(target + '/design').expect(200)).body.draft.theme.primary,
    ).toBe('#4466aa');
  });
}
