import { test } from 'node:test';
import assert from 'node:assert/strict';
import { logicIssues, validPath } from '@cms/layout-core/logic';
import { execute, initialState } from '../src/features/logic/engine.ts';
import { appendQuiz } from '../src/features/logic/quiz.ts';

const run = (logic, state, event) => execute(logic, state, event, { active: () => true });

test('quiz can be inserted twice, scores independently, and restarts without touching other variables', async () => {
  const first = appendQuiz({ sections: [] }, true);
  const layout = appendQuiz(first, false);
  assert.deepEqual(logicIssues(layout), []);
  const { logic } = layout;
  const [one, two, end] = layout.sections[0].children;
  const [score, other] = logic.variables;
  let { state } = await run(logic, initialState(logic), { trigger: 'load' });
  assert.ok(state.hidden.has(two.id) && state.hidden.has(end.id));
  async function click(block) {
    const result = await run(logic, state, { trigger: 'click', blockId: block.id });
    assert.equal(result.failure, undefined);
    state = result.state;
    return result.trace;
  }
  await click(layout.sections[1].children[0].children[2].children[0]);
  await click(one.children[2].children[0]);
  assert.ok(state.hidden.has(one.id) && !state.hidden.has(two.id));
  await click(two.children[2].children[1]);
  assert.equal(state.text.get(end.children[0].id), 'Chính xác! 2/2');
  await click(end.children[1]);
  assert.equal(state.values[score.id], 0);
  assert.equal(state.values[other.id], 1);
  await click(one.children[2].children[1]);
  const trace = await click(two.children[2].children[0]);
  assert.equal(state.text.get(end.children[0].id), 'Bạn đạt 0/2');
  assert.ok(trace.some((t) => t.status === 'skipped'));
});

test('broken references, invalid paths, cycles and indirect writes on load are rejected', async () => {
  const layout = appendQuiz({ sections: [] }, true);
  assert.ok(logicIssues({ ...layout, sections: [] }).length);
  for (const path of ['javascript:alert(1)', '//example.org', '/../x', '/a\\b', '/x#y'])
    assert.equal(validPath(path), false);
  const { logic } = layout;
  const nested = logic.flows[1];
  nested.steps = [{ id: 'a', kind: 'call', flowId: nested.id }];
  assert.match(logicIssues(layout).join(), /circular/);
  assert.match(
    (await run(logic, initialState(logic), { trigger: 'manual', flowId: nested.id })).failure,
    /Circular/,
  );
  nested.steps = [
    {
      id: 'a',
      kind: 'createDraft',
      collectionId: 'a'.repeat(24),
      fields: [{ fieldId: 'score', variableId: logic.variables[0].id }],
    },
  ];
  logic.flows[0].steps = [{ id: 'a', kind: 'call', flowId: nested.id }];
  assert.match(logicIssues(layout).join(), /writes require/);
});

test('all matching flows share one step limit including nested calls', async () => {
  const logic = {
    variables: [{ id: 'v', name: 'Value', initial: 0 }],
    flows: [
      {
        id: 'a',
        name: 'First',
        trigger: 'load',
        steps: Array.from({ length: 3 }, (_, i) => ({ id: String(i), kind: 'call', flowId: 'b' })),
      },
      {
        id: 'b',
        name: 'Next',
        trigger: 'manual',
        steps: Array.from({ length: 32 }, (_, i) => ({
          id: String(i),
          kind: 'add',
          variableId: 'v',
          value: 1,
        })),
      },
    ],
  };
  assert.deepEqual(logicIssues({ sections: [], logic }), []);
  const result = await run(logic, initialState(logic), { trigger: 'load' });
  assert.match(result.failure, /64 steps/);
  assert.equal(result.state.values.v, 62);
});

test('change captures typed input, reset clears state and private inputs are not targets', async () => {
  const logic = {
    variables: [{ id: 'v', name: 'Name', initial: '' }],
    flows: [
      {
        id: 'a',
        name: 'Read',
        trigger: 'change',
        blockId: 'field',
        steps: [{ id: 's', kind: 'capture', variableId: 'v' }],
      },
      { id: 'b', name: 'Clear', trigger: 'manual', steps: [{ id: 's', kind: 'reset' }] },
    ],
  };
  const field = { type: 'text-input', id: 'field', props: {} };
  assert.deepEqual(logicIssues({ sections: [field], logic }), []);
  const event = { trigger: 'change', blockId: 'field', value: 'An' };
  const { state } = await run(logic, initialState(logic), event);
  assert.equal(state.values.v, 'An');
  assert.ok((await run(logic, state, { ...event, value: 42 })).failure);
  const reset = await run(logic, state, { trigger: 'manual', flowId: 'b' });
  assert.equal(reset.state.values.v, '');
  assert.equal(reset.state.generation, 1);
  field.props.inputType = 'password';
  assert.ok(logicIssues({ sections: [field], logic }).length);
});
