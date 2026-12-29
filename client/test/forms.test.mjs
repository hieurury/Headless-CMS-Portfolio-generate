import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formsOf, validateSubmission } from '@cms/layout-core/forms';

const field = (type, props) => ({ id: props.name, type, props });
const input = field('text-input', {
  name: 'email',
  inputType: 'email',
  required: true,
});
const form = (...children) => ({
  id: 'contact',
  type: 'form',
  props: {},
  children,
});
const parse = (...children) => formsOf({ sections: [form(...children)] })[0];

test('only named, enabled form fields participate, including nested controls', () => {
  const result = formsOf({
    sections: [
      input,
      form(
        { type: 'container', id: 'c', props: {}, children: [input] },
        field('checkbox', { name: 'hidden', disabled: true }),
        field('label', { name: 'legend' }),
      ),
    ],
  });
  assert.deepEqual(
    result[0].fields.map((f) => f.name),
    ['email'],
  );
  assert.equal(parse(input).version, result[0].version);
  assert.notEqual(
    parse(input).version,
    parse(field('text-input', { ...input.props, required: false })).version,
  );
});

test('form settings reject ambiguous or unsafe keys, repeated lists and nested forms', () => {
  for (const name of ['constructor', 'prototype', '__proto__', 'user.email', '$set', '', 'a'.repeat(65)])
    assert.throws(() => parse(field('textarea', { name })));
  assert.throws(() => parse(input, input));
  assert.throws(() => parse(form(input)));
  assert.throws(() => parse({ ...input, query: {} }));
  assert.throws(() => formsOf({ sections: [{ ...form(input), query: {} }] }));
  assert.throws(() => parse(field('select', { name: 'choice', options: [] })));
  assert.throws(() =>
    parse(
      field('date-picker', {
        name: 'date',
        min: '2028-05-01',
        max: '2028-01-01',
      }),
    ),
  );
});

test('shared validation preserves false and zero, normalizes text and checks dates and steps', () => {
  const { fields } = parse(
    input,
    field('checkbox', { name: 'optIn' }),
    field('slider', {
      name: 'score',
      min: 0,
      max: 1,
      step: 0.1,
      defaultValue: 0,
    }),
    field('date-picker', { name: 'visit' }),
  );
  const data = { email: ' a@example.test ', score: 0, visit: '2028-02-29' };
  const validate = (values) => validateSubmission(fields, values);
  assert.deepEqual({ ...validate(data).values }, { ...data, email: 'a@example.test', optIn: false });
  assert.deepEqual(Object.keys(validate({ ...data, score: 0.3 }).errors), []);
  assert.deepEqual(
    {
      ...validate({
        email: 'a@b.',
        score: 0.35,
        visit: '2027-02-29',
        optIn: 'false',
      }).errors,
    },
    { email: 'email', score: 'step', visit: 'date', optIn: 'type' },
  );
  assert.equal(validate({ ...data, extra: true }).errors._form, 'unknown');
  assert.equal(validate(JSON.parse('{"__proto__":true}')).errors._form, 'unknown');
  assert.equal(validate(null).errors._form, 'unknown');
});
