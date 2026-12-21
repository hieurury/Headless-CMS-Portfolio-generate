import type request from 'supertest';
import { works, firstPost } from './legacy-fixture';

export function collectionSchemaTests(
  getHttp: () => ReturnType<typeof request>,
  owner: string,
  other: string,
) {
  const root = '/api/v1/collections';
  const post = (path: string, payload: unknown, token = owner) =>
    getHttp()
      .post(path)
      .set('Authorization', token)
      .send(payload as object);
  const create = (fields: unknown[], token = owner) =>
    post(root, { name: 'Profiles', fields }, token);
  const field = (key: string, schema: unknown, required = true) => ({
    key,
    label: key,
    schema,
    required,
  });
  const skills = (fields: unknown[]) =>
    field('profile', {
      type: 'object',
      fields: [
        field('skills', { type: 'array', items: { type: 'object', fields } }),
      ],
    });
  const level = field('level', { type: 'number', min: 0, max: 5 });
  const profile = skills([
    field('name', { type: 'text', maxLength: 8 }),
    level,
    field('active', { type: 'boolean' }),
  ]);
  const skill = { name: 'CMS', level: 0, active: false };
  const data = { profile: { skills: [skill, { ...skill, level: 5 }] } };
  const patch = (path: string, body: object) =>
    getHttp().patch(path).set('Authorization', owner).send(body);
  const read = (path: string) =>
    getHttp().get(path).set('Authorization', owner).expect(200);

  it('round-trips object arrays with stable nested IDs, zero, false, empty text and JSON', async () => {
    const { body: type } = await create([
      profile,
      field('note', { type: 'text' }, false),
      field('extra', { type: 'json' }, false),
    ]).expect(201);
    const path = root + '/' + type.id;
    const stored = (await read(path)).body.fields;
    expect(stored).toEqual(type.fields);
    const nested = stored[0].schema.fields[0].schema.items.fields;
    expect(nested[1].id).toMatch(/^[a-f0-9]{24}$/);
    expect(new Set(nested.map((f) => f.id)).size).toBe(3);
    const original = {
      ...data,
      note: '',
      extra: { tags: [null, 0, false, {}] },
    };
    const row = await post(path + '/entries', { data: original }).expect(201);
    const item = path + '/entries/' + row.body.id;
    expect((await read(item)).body.data).toEqual(original);
    await patch(item, { data: { note: 'updated' }, unset: ['extra'] }).expect(
      200,
    );
    expect((await read(item)).body.data).toEqual({ ...data, note: 'updated' });
    await patch(item, { unset: ['profile'] }).expect(400);
    await patch(item, { unset: ['note'], data: { note: 'keep' } }).expect(400);
    await patch(item, { data: { profile: {} } }).expect(400);
    expect((await read(item)).body.data).toEqual({ ...data, note: 'updated' });
  });

  it('returns the first failing path on create and patch without altering a saved entry', async () => {
    const type = await create([profile]).expect(201);
    const path = root + '/' + type.body.id + '/entries';
    const saved = await post(path, { data }).expect(201);
    const item = path + '/' + saved.body.id;
    for (const [input, expected] of [
      [{ ...skill, level: 6 }, 'level'],
      [{ ...skill, level: -1 }, 'level'],
      [{ ...skill, level: '0' }, 'level'],
      [{ ...skill, active: 'false' }, 'active'],
      [{ ...skill, other: 1 }, 'other'],
      [{ ...skill, name: '123456789' }, 'name'],
      [{ level: 0, active: false }, 'name'],
    ] as const) {
      const payload = { data: { profile: { skills: [skill, input] } } };
      for (const response of [
        await post(path, payload).expect(400),
        await patch(item, payload).expect(400),
      ])
        expect(response.body.fieldPath).toBe('profile.skills[1].' + expected);
    }
    expect((await read(item)).body.data).toEqual(data);
    expect((await read(path)).body).toHaveLength(1);
    const empty = await post(path, {
      data: { profile: { skills: [] } },
    }).expect(400);
    expect(empty.body.fieldPath).toBe('profile.skills');
  });

  it('validates nested definitions before saving and bounds recursion and arrays', async () => {
    const duplicate = await create([skills([level, level])]).expect(400);
    expect(duplicate.body.fieldPath).toBe(
      'fields[0].schema.fields[0].schema.items.fields[1].key',
    );
    let deep: unknown = { type: 'text' };
    for (let i = 0; i < 8; i++) deep = { type: 'array', items: deep };
    for (const schema of [
      deep,
      { type: 'number', min: 2, max: 1 },
      { type: 'array' },
      { type: 'boolean', items: {} },
      { type: 'object', fields: [field('constructor', { type: 'text' })] },
      { type: 'object', fields: 'x' },
    ])
      await create([field('bad', schema)]).expect(400);
    const type = await create([
      field('numbers', { type: 'array', items: { type: 'number' } }),
    ]).expect(201);
    const path = root + '/' + type.body.id + '/entries';
    await post(path, { data: { numbers: [0, 1] } }).expect(201);
    await post(path, { data: { numbers: Array(201).fill(1) } }).expect(400);
    expect((await read(root)).body).toHaveLength(2);
  });

  it('checks both ownership and target membership for single and multiple relations, including Blog', async () => {
    const target = (await create([]).expect(201)).body.id;
    const foreign = (await create([], other).expect(201)).body.id;
    const rel = (id: string, multiple: boolean) => ({
      type: 'relation',
      targetCollectionId: id,
      multiple,
    });
    await create([field('denied', rel(foreign, false))]).expect(400);
    const entry = async (id: string, token: string) =>
      (
        await post(root + '/' + id + '/entries', { data: {} }, token).expect(
          201,
        )
      ).body.id;
    const ownId = await entry(target, owner);
    const foreignId = await entry(foreign, other);
    const type = await create([
      field('blog', rel(String(works), false)),
      field('refs', rel(target, true)),
    ]).expect(201);
    const path = root + '/' + type.body.id + '/entries';
    const input = { blog: String(firstPost), refs: [ownId] };
    const result = await post(path, { data: input }).expect(201);
    expect(result.body.data).toEqual(input);
    for (const wrong of [ownId, foreignId, String(firstPost), result.body.id]) {
      const response = await patch(path + '/' + result.body.id, {
        data: { refs: [ownId, wrong] },
      }).expect(400);
      expect(response.body.fieldPath).toBe('refs[1]');
    }
    await post(path, { data: { ...input, blog: ownId } }).expect(400);
  });
}
