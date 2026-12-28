import type request from 'supertest';
import { an, cv, home, layout as original, portfolio } from './legacy-fixture';

const api = '/api/v1';
const collections = api + '/collections';
const project = api + '/projects/' + portfolio;
const page = project + '/pages/' + home;
const route = page + '/logic/draft';
const site = api + '/public/user/' + an.username + '/portfolio';
const sections = [{ id: 'submit', type: 'button', props: {} }];
const variables = [
  { id: 'answer', name: 'Answer', initial: '' },
  { id: 'points', name: 'Points', initial: 0 },
  { id: 'passed', name: 'Passed', initial: false },
];
const values = { answer: 'First', points: 0, passed: false };
type Pair = { fieldId: string; variableId: string };
function snapshot(step: object) {
  const flow = {
    id: 'quiz',
    name: 'Save result',
    trigger: 'click',
    blockId: 'submit',
    steps: [step],
  };
  return { sections, logic: { variables, flows: [flow] } };
}
function input(collectionId: string, fields: Pair[]) {
  return {
    flowId: 'quiz',
    stepId: 'record',
    expected: JSON.stringify([
      collectionId,
      fields.map(({ fieldId, variableId }) => [fieldId, variableId]),
    ]),
    values,
  };
}

export function logicTests(
  http: () => ReturnType<typeof request>,
  owner: string,
  other: string,
) {
  const post = (url: string, body: object, who = owner) =>
    http().post(url).set('Authorization', who).send(body);
  const get = (url: string) => http().get(url).set('Authorization', owner);
  const save = (layout: object) =>
    http().patch(page).set('Authorization', owner).send({ layout });
  const grant = (revision: number, sources: object[]) =>
    http()
      .put(project + '/sources')
      .set('Authorization', owner)
      .send({ revision, confirmLegacy: true, sources })
      .expect(200);
  async function setup() {
    const result = await post(collections, {
      name: 'Results',
      fields: [
        {
          key: 'title',
          label: 'Title',
          required: true,
          schema: { type: 'text', maxLength: 20 },
        },
        { key: 'score', label: 'Score', schema: { type: 'number', min: 0 } },
        { key: 'success', label: 'Success', schema: { type: 'boolean' } },
        { key: 'notes', label: 'Notes', schema: { type: 'json' } },
        {
          key: 'nested',
          label: 'Nested',
          schema: {
            type: 'object',
            fields: [
              { key: 'child', label: 'Child', schema: { type: 'text' } },
            ],
          },
        },
      ],
    }).expect(201);
    const { id: collectionId, fields } = result.body;
    const fieldIds: string[] = [
      fields[0].id,
      fields[1].id,
      fields[2].id,
      fields[3].id,
      fields[4].schema.fields[0].id,
    ];
    const source = {
      collectionId,
      access: 'public',
      scope: 'published',
      entryIds: [],
      fieldIds,
    };
    await grant(0, [source]);
    const step = {
      id: 'record',
      kind: 'createDraft',
      collectionId,
      fields: variables.map(({ id }, i) => ({
        fieldId: fieldIds[i],
        variableId: id,
      })),
    };
    const body = input(collectionId, step.fields);
    const entries = collections + '/' + collectionId + '/entries';
    return { source, step, body, entries };
  }

  it('takes the action only from the saved owner snapshot and never publishes the resulting Entry', async () => {
    const { source, step, body, entries } = await setup();
    await http().post(route).send(body).expect(401);
    await post(route, body).expect(404);
    await save(snapshot(step)).expect(200);
    await post(route, body, other).expect(404);
    await post(
      api + '/projects/' + cv + '/pages/' + home + '/logic/draft',
      body,
    ).expect(404);
    await post(route, { ...body, stepId: 'absent' }).expect(404);
    await post(route, { ...body, flowId: 'absent' }).expect(404);
    const publicPage = async () =>
      (
        await http()
          .get(site + '/home')
          .expect(200)
      ).body.page.layout;
    expect(await publicPage()).toEqual(original);
    const { entryId } = (await post(route, body).expect(201)).body;
    expect(entryId).toMatch(/^[a-f0-9]{24}$/);
    expect((await get(entries + '/' + entryId).expect(200)).body).toMatchObject(
      {
        status: 'draft',
        collectionId: source.collectionId,
        data: { title: 'First', score: 0, success: false },
      },
    );
    const feed = site + '/sources/' + source.collectionId + '/entries';
    expect((await http().get(feed).expect(200)).body).toEqual([]);
    await http()
      .get(feed + '/' + entryId)
      .expect(404);

    await post(page + '/publish', {}).expect(200);
    const live = await publicPage();
    expect(live.sections).toEqual(sections);
    expect(JSON.stringify(live)).not.toContain(source.collectionId);
    for (const id of source.fieldIds)
      expect(JSON.stringify(live)).not.toContain(id);
    await post(route, body).expect(201);
    await save(original).expect(200);
    await post(route, body).expect(404);
    expect(await publicPage()).toEqual(live);
    expect((await get(entries).expect(200)).body).toHaveLength(2);
    expect((await http().get(feed).expect(200)).body).toEqual([]);
  });

  it('rejects stale mappings, arbitrary targets and malformed values before inserting any rows', async () => {
    const { step, body, entries } = await setup();
    await save(snapshot(step)).expect(200);
    for (const invalid of [
      { flowId: 1 },
      { stepId: ['record'] },
      { expected: undefined },
      { collectionId: step.collectionId },
      { status: 'published' },
      { fields: step.fields },
      { values: [] },
      { values: { answer: 'Missing' } },
      { values: { ...values, extra: true } },
      { values: { ...values, passed: 'false' } },
      { values: { ...values, points: -1 } },
      { values: { ...values, answer: '' } },
      { values: { ...values, answer: { $ne: null } } },
      { values: { ...values, answer: 'x'.repeat(21) } },
    ])
      await post(route, { ...body, ...invalid }).expect(400);
    const fewer = { ...step, fields: step.fields.slice(1) };
    await save(snapshot(fewer)).expect(200);
    await post(route, body).expect(409);
    // The current mapping is valid but omits a required Collection field.
    await post(route, {
      ...input(step.collectionId, fewer.fields),
      values: { points: 0, passed: false },
    }).expect(400);
    expect((await get(entries).expect(200)).body).toEqual([]);
  });

  it('rechecks source and field grants even when the saved step has not changed', async () => {
    const { step, source, body, entries } = await setup();
    await save(snapshot(step)).expect(200);
    await grant(1, [{ ...source, fieldIds: source.fieldIds.slice(1) }]);
    await post(route, body).expect(403);
    await grant(2, [{ ...source, access: 'private' }]);
    await post(route, body).expect(403);
    await grant(3, []);
    await post(route, body).expect(403);
    expect((await get(entries).expect(200)).body).toEqual([]);
  });

  it('only writes compatible, top-level scalar fields', async () => {
    const { step, source, entries } = await setup();
    for (const [index, status] of [
      [1, 400],
      [3, 400],
      [4, 403],
    ]) {
      const fields = [
        { fieldId: source.fieldIds[index], variableId: 'answer' },
      ];
      await save(snapshot({ ...step, fields })).expect(200);
      await post(route, {
        ...input(source.collectionId, fields),
        values: { answer: 'Sample' },
      }).expect(status);
    }
    expect((await get(entries).expect(200)).body).toEqual([]);
  });

  it('rejects malformed logic at save time without replacing the working draft', async () => {
    const { step } = await setup();
    const valid = snapshot(step);
    await save(valid).expect(200);
    const [flow] = valid.logic.flows;
    for (const patch of [
      { variables: [...variables, variables[0]] },
      { flows: [flow, flow] },
      { flows: [{ ...flow, steps: [] }] },
      { flows: [{ ...flow, blockId: 'missing' }] },
      { flows: [{ ...flow, steps: [step, step] }] },
      { flows: [{ ...flow, steps: [{ ...step, kind: 'unknown' }] }] },
      { flows: [{ ...flow, trigger: 'load', blockId: undefined }] },
      {
        flows: [
          {
            ...flow,
            steps: [
              {
                ...step,
                fields: [{ ...step.fields[0], variableId: 'missing' }],
              },
            ],
          },
        ],
      },
    ])
      await save({ sections, logic: { ...valid.logic, ...patch } }).expect(400);
    expect((await get(page).expect(200)).body.draft.layout).toEqual(valid);
  });
}
