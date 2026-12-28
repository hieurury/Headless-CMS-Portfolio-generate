import { blockCatalog } from '@cms/layout-core/catalog';
import type { LayoutSection, PageLayout } from '@cms/layout-core/layout';
import type { Flow, Step } from '@cms/layout-core/logic';

function block(
  type: 'flex' | 'button' | 'heading' | 'description',
  props: Record<string, unknown>,
  children: LayoutSection[] = [],
): LayoutSection {
  return {
    id: crypto.randomUUID(),
    type,
    name: '',
    props: { ...blockCatalog[type].defaultProps, ...props },
    children,
  };
}

// A quiz is an ordinary group of blocks and editable flows. No special runtime.
export function appendQuiz(layout: PageLayout, vi: boolean): PageLayout {
  const variables = [...(layout.logic?.variables ?? [])];
  const flows = [...(layout.logic?.flows ?? [])];
  let n = 1;
  while (
    variables.some((v) => v.name.trim().toLowerCase() === 'score' + n) ||
    flows.some((f) => f.name.toLowerCase().startsWith('quiz ' + n + ' · '))
  )
    n++;
  const score = { id: crypto.randomUUID(), name: 'score' + n, initial: 0 };
  variables.push(score);
  function flow(name: string, trigger: Flow['trigger'], steps: Step[], source?: LayoutSection) {
    const id = crypto.randomUUID();
    flows.push({
      id,
      name: 'Quiz ' + n + ' · ' + name,
      trigger,
      steps,
      ...(source && { blockId: source.id }),
    });
    return id;
  }
  const choice = (label: string) => block('button', { label, variant: 'outline' });
  const choices = [choice('5'), choice('6'), choice('9'), choice('12')];
  const stack = { direction: 'column', align: 'center', wrap: 'nowrap', gap: 'md' };
  function question(index: number, text: string, answers: LayoutSection[]) {
    return block('flex', stack, [
      block('description', { text: (vi ? 'Câu ' : 'Question ') + index + ' / 2' }),
      block('heading', { text, size: '3xl' }),
      block('flex', { justify: 'center' }, answers),
    ]);
  }
  const first = question(1, '2 + 3 = ?', choices.slice(0, 2));
  const second = question(2, '3 × 4 = ?', choices.slice(2));
  const result = block('heading', { text: vi ? 'Kết quả' : 'Results' });
  const again = block('button', { label: vi ? 'Làm lại' : 'Try again' });
  const end = block('flex', stack, [result, again]);
  const phases = [first, second, end];
  function display(target: LayoutSection): Step[] {
    return phases.map(({ id }) => ({
      id: crypto.randomUUID(),
      kind: id === target.id ? 'show' : 'hide',
      blockId: id,
    }));
  }
  flow(vi ? 'Bắt đầu' : 'Start', 'load', display(first));
  const next = flow(vi ? 'Câu tiếp theo' : 'Next question', 'manual', display(second));
  const points = '{{' + score.name + '}}/2';
  const finish = flow(vi ? 'Kết quả' : 'Results', 'manual', [
    ...display(end),
    {
      id: crypto.randomUUID(),
      kind: 'text',
      blockId: result.id,
      value: (vi ? 'Bạn đạt ' : 'Your score is ') + points,
    },
    {
      id: crypto.randomUUID(),
      kind: 'text',
      blockId: result.id,
      value: (vi ? 'Chính xác! ' : 'Perfect! ') + points,
      when: { variableId: score.id, op: 'eq', value: 2 },
    },
  ]);
  for (const [i, answer] of choices.entries()) {
    const steps: Step[] = [];
    if (i === 0 || i === 3)
      steps.push({ id: crypto.randomUUID(), kind: 'add', variableId: score.id, value: 1 });
    steps.push({ id: crypto.randomUUID(), kind: 'call', flowId: i < 2 ? next : finish });
    flow((vi ? 'Chọn ' : 'Choose ') + answer.props.label, 'click', steps, answer);
  }
  flow(
    vi ? 'Làm lại' : 'Restart',
    'click',
    [{ id: crypto.randomUUID(), kind: 'set', variableId: score.id, value: 0 }, ...display(first)],
    again,
  );
  const group = block('flex', { ...stack, padding: '32px 16px' }, phases);
  return { ...layout, sections: [...layout.sections, group], logic: { variables, flows } };
}
