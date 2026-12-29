import { formsOf } from '@cms/layout-core/forms';
import type { LayoutSection, PageLayout } from '@cms/layout-core/layout';
import { randomUUID } from 'node:crypto';
import type request from 'supertest';
import { an, cv } from './cms-fixture';

const api = '/api/v1';
const projects = api + '/projects';
const site = api + '/public/user/' + an.username + '/m8-site';
const options = [{ label: 'Design', value: 'design' }];
const field = (type: string, name: string, props: object = {}) => ({
  type,
  id: 'field-' + name,
  props: { name, label: name, ...props },
});
const email = field('text-input', 'email', {
  required: true,
  inputType: 'email',
});
const contact: LayoutSection = {
  id: 'contact',
  type: 'form',
  props: {
    name: 'Contact',
    submitLabel: 'Send',
    successMessage: 'Sent',
    errorMessage: 'Try again',
  },
  children: [
    { id: 'identity', type: 'container', props: {}, children: [email] },
    field('text-input', 'phone', { inputType: 'tel', disabled: true }),
    field('text-input', 'link', { inputType: 'url' }),
    field('textarea', 'notes'),
    field('select', 'topic', { options }),
    field('radio-group', 'service', { options }),
    field('date-picker', 'date', { min: '2028-01-01', max: '2028-12-31' }),
    field('slider', 'score', { min: 0, max: 10, step: 2, defaultValue: 4 }),
    field('switch', 'news'),
    field('checkbox', 'consent', { required: true }),
  ],
};
const layout = { sections: [contact] };
const values = {
  email: 'visitor@example.test',
  link: 'https://example.test/',
  notes: 'Private visitor message',
  topic: 'design',
  service: 'design',
  date: '2028-02-29',
  score: 0,
  news: false,
  consent: true,
};
function submission(source: PageLayout = layout) {
  return {
    version: formsOf(source)[0].version,
    requestId: randomUUID(),
    values,
  };
}

export function submissionTests(
  http: () => ReturnType<typeof request>,
  owner: string,
  other: string,
  countSubmissions: () => Promise<number>,
) {
  const post = (url: string, body: object) =>
    http().post(url).set('Authorization', owner).send(body);
  const patch = (url: string, body: object) =>
    http().patch(url).set('Authorization', owner).send(body);
  const get = (url: string, who = owner) =>
    http().get(url).set('Authorization', who);
  const remove = (url: string, who = owner) =>
    http().delete(url).set('Authorization', who);
  const live = async () =>
    (
      await http()
        .get(site + '/contact')
        .expect(200)
    ).body;
  const publish = (url: string) => post(url + '/publish', {}).expect(200);
  const route = (id: string, pageId: string, formId = 'contact') =>
    api +
    '/public/projects/' +
    id +
    '/pages/' +
    pageId +
    '/forms/' +
    formId +
    '/submissions';

  // Each case has its own project, including its own public request budget.
  async function setup(initial: PageLayout = layout) {
    const { id } = (
      await post(projects, {
        title: 'Form tests',
        slug: 'm8-site',
        categories: ['technology'],
        isPublished: true,
      }).expect(201)
    ).body;
    const project = projects + '/' + id;
    const { id: pageId } = (
      await post(project + '/pages', {
        title: 'Contact us',
        slug: '/contact',
        layout: initial,
        isPublished: true,
      }).expect(201)
    ).body;
    const page = project + '/pages/' + pageId;
    const inbox = project + '/submissions';
    const submit = (body: object) => http().post(route(id, pageId)).send(body);
    return { id, project, page, pageId, inbox, submit };
  }

  it('accepts only the live form, rejects stale versions and retains historical labels after unpublishing', async () => {
    const { project, page, inbox, submit } = await setup({ sections: [] });
    await patch(page, { layout }).expect(200);
    await submit(submission()).expect(404);
    await publish(page);
    const original = (await live()).page.layout;
    const revised = {
      sections: [
        {
          ...contact,
          props: { ...contact.props, name: 'Enquiries' },
          children: [
            { ...email, props: { ...email.props, label: 'New email' } },
          ],
        },
      ],
    };
    await patch(page, { layout: revised }).expect(200);
    await submit(submission(revised)).expect(409);
    await submit(submission(original)).expect(201, { ok: true });
    await publish(page);
    await submit(submission(original)).expect(409);
    const current = submission((await live()).page.layout);
    await submit({ ...current, values: { email: values.email } }).expect(201);
    await patch(project, { isPublished: false }).expect(200);
    await submit(submission(revised)).expect(404);
    await patch(project, { isPublished: true }).expect(200);
    await patch(page, { isPublished: false }).expect(200);
    await submit(submission(revised)).expect(404);
    const { items, total } = (await get(inbox).expect(200)).body;
    expect(total).toBe(2);
    expect(items[0]).toMatchObject({
      formName: 'Enquiries',
      fields: [{ label: 'New email' }],
    });
    expect(items[1].formName).toBe('Contact');
    expect(items[1].fields[0].label).toBe('email');
  });

  it('stores concurrent retries once, keeps typed values and exposes no answers on public reads', async () => {
    const { id, project, page, pageId, inbox, submit } = await setup();
    const before = await live();
    const body = { ...submission(before.page.layout), website: '' };
    await Promise.all([
      submit(body).expect(201, { ok: true }),
      submit(body).expect(201, { ok: true }),
    ]);
    const response = await get(inbox)
      .expect('Cache-Control', /no-store/)
      .expect(200);
    expect(response.body).toEqual({
      page: 1,
      pageSize: 20,
      total: 1,
      forms: [
        { id: 'contact', name: 'Contact', pageId, pageTitle: 'Contact us' },
      ],
      items: [
        {
          id: expect.stringMatching(/^[a-f0-9]{24}$/),
          createdAt: expect.any(String),
          formId: 'contact',
          formName: 'Contact',
          pageId,
          pageTitle: 'Contact us',
          fields: Object.entries(values).map(([name, value]) => ({
            name,
            value,
            label: name,
          })),
        },
      ],
    });
    expect(await live()).toEqual(before);
    await http().get(route(id, pageId)).expect(404);
    for (const path of [site, project, page]) {
      const result =
        path === site
          ? await http().get(path).expect(200)
          : await get(path).expect(200);
      expect(result.text).not.toContain(values.notes);
      expect(result.text).not.toContain(values.email);
    }
  });

  it('reports all invalid fields without echoing private input and writes nothing on bad or spam requests', async () => {
    const { inbox, submit } = await setup();
    const invalid = {
      email: 'invalid-private-email',
      link: 'javascript:alert(1)',
      notes: ['not a string'],
      topic: 'unknown',
      service: 'unknown',
      date: '2028-02-30',
      score: 3,
      news: 'false',
      consent: false,
    };
    const response = await submit({ ...submission(), values: invalid }).expect(
      400,
    );
    expect(response.body.fieldErrors).toEqual({
      email: 'email',
      link: 'url',
      notes: 'type',
      topic: 'option',
      service: 'option',
      date: 'date',
      score: 'step',
      news: 'type',
      consent: 'required',
    });
    expect(response.text).not.toContain(invalid.email);
    for (const bad of [
      { requestId: 'bad' },
      { website: 'spam' },
      { ownerId: an._id.toString() },
      { values: [] },
      { values: { ...values, score: 12 } },
      { values: { ...values, date: '2027-12-31' } },
      { values: { ...values, email: '  ' } },
      { values: { ...values, notes: 'x'.repeat(5001) } },
      { values: { ...values, phone: '123' } },
      { values: { ...values, extra: 'unknown' } },
    ])
      await submit({ ...submission(), ...bad }).expect(400);
    expect((await get(inbox).expect(200)).body.total).toBe(0);
  });

  it('rejects invalid form trees on save without touching the published page or creating a draft', async () => {
    const { page } = await setup();
    const before = await live();
    for (const children of [
      [],
      [email, { ...email, id: 'another-email' }],
      [{ ...contact, id: 'nested' }],
      [field('text-input', 'secret', { inputType: 'password' })],
      [field('select', 'choice', { options: [...options, ...options] })],
    ]) {
      await patch(page, {
        layout: { sections: [{ ...contact, children }] },
      }).expect(400);
    }
    expect((await get(page).expect(200)).body).not.toHaveProperty('draft');
    expect(await live()).toEqual(before);
  });

  it('scopes reads and deletes by owner, project, page and form even for repeated block IDs', async () => {
    const { id, project, pageId, inbox, submit } = await setup();
    const newsletter = {
      ...contact,
      id: 'newsletter',
      props: { ...contact.props, name: 'Newsletter' },
      children: [{ ...email, id: 'newsletter-email' }],
    };
    const otherPage = (
      await post(project + '/pages', {
        title: 'Other page',
        slug: '/other',
        layout: { sections: [contact, newsletter] },
        isPublished: true,
      }).expect(201)
    ).body.id;
    const body = submission();
    await http()
      .post(route(String(cv), pageId))
      .send(body)
      .expect(404);
    await http()
      .post(route(id, pageId, 'newsletter'))
      .send(body)
      .expect(404);
    await submit(body).expect(201);
    await http().post(route(id, otherPage)).send(body).expect(201);
    await http()
      .post(route(id, otherPage, 'newsletter'))
      .send({
        ...submission({ sections: [newsletter] }),
        values: { email: values.email },
      })
      .expect(201);

    await http().get(inbox).expect(401);
    await get(inbox, other).expect(404);
    const anotherInbox = projects + '/' + cv + '/submissions';
    expect((await get(anotherInbox).expect(200)).body.total).toBe(0);
    await get(inbox).query({ page: 0 }).expect(400);
    const all = (await get(inbox).expect(200)).body;
    expect(all.total).toBe(3);
    expect(all.forms).toHaveLength(3);
    const filtered = (
      await get(inbox)
        .query({ page: 1, pageId: otherPage, formId: 'contact' })
        .expect(200)
    ).body;
    expect(filtered.total).toBe(1);
    expect(filtered.items).toMatchObject([
      { pageId: otherPage, formId: 'contact' },
    ]);
    const next = (await get(inbox).query({ page: 2 }).expect(200)).body;
    expect(next).toMatchObject({ total: 3, items: [], page: 2 });
    const suffix = '/' + filtered.items[0].id;
    await http()
      .delete(inbox + suffix)
      .expect(401);
    await remove(inbox + suffix, other).expect(404);
    await remove(anotherInbox + suffix).expect(404);
    await remove(inbox + suffix).expect(200, { deleted: true });
    await remove(inbox + suffix).expect(404);
    expect((await get(inbox).expect(200)).body.total).toBe(2);
    expect(await countSubmissions()).toBe(2);
    await remove(project).expect(200);
    expect(await countSubmissions()).toBe(0);
  });

  it('counts rejected requests toward the public limit and signals when to retry', async () => {
    const { inbox, submit } = await setup();
    const spam = { ...submission(), website: 'spam' };
    for (let attempt = 0; attempt < 20; attempt++)
      await submit(spam).expect(400);
    await submit(submission())
      .expect('Retry-After', /^[1-9]\d*$/)
      .expect(429);
    expect((await get(inbox).expect(200)).body.total).toBe(0);
  });
}
