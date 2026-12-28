import {
  validPath,
  type Flow,
  type PageLogic,
  type Step,
  type Condition,
  type Scalar,
} from '@cms/layout-core/logic';

export interface RuntimeState {
  values: Record<string, Scalar>;
  hidden: Set<string>;
  text: Map<string, string>;
  generation: number;
}
export interface Trace {
  flow: string;
  step: string;
  before: string;
  after: string;
  status: 'ran' | 'skipped' | 'error';
}
export type LogicEvent = { trigger: Flow['trigger']; blockId?: string; flowId?: string; value?: Scalar };
export type Effects = {
  navigate: (path: string) => void;
  refresh: (blockId: string) => Promise<void>;
  draft: (
    flow: Flow,
    step: Extract<Step, { kind: 'createDraft' }>,
    values: Record<string, Scalar>,
  ) => Promise<string>;
  active: () => boolean;
};

export const stepLimit = 64;

export function initialState(logic: PageLogic, generation = 0): RuntimeState {
  return {
    values: Object.fromEntries(logic.variables.map((v) => [v.id, v.initial])),
    hidden: new Set(),
    text: new Map(),
    generation,
  };
}
function matches(values: RuntimeState['values'], when?: Condition) {
  if (!when) return true;
  const current = values[when.variableId];
  const { op, value } = when;
  if (op === 'eq') return current === value;
  if (op === 'ne') return current !== value;
  if (typeof current !== 'number' || typeof value !== 'number') throw Error('Expected numeric comparison');
  switch (op) {
    case 'gt':
      return current > value;
    case 'gte':
      return current >= value;
    case 'lt':
      return current < value;
    case 'lte':
      return current <= value;
    default:
      throw Error('Unknown comparison');
  }
}
function printable(value: Scalar) {
  const label = String(value);
  return label.length > 120 ? label.slice(0, 119) + '…' : label || '""';
}

// One shared budget per event, including skipped actions and calls into other flows.
export async function execute(logic: PageLogic, current: RuntimeState, event: LogicEvent, effects: Effects) {
  let state: RuntimeState = {
    values: { ...current.values },
    hidden: new Set(current.hidden),
    text: new Map(current.text),
    generation: current.generation,
  };
  const trace: Trace[] = [];
  let failure: string | undefined;
  const calls = new Set<string>();
  const flows = logic.flows.filter(
    (f) =>
      f.trigger === event.trigger &&
      (event.trigger === 'manual' ? event.flowId === f.id : f.blockId === event.blockId),
  );
  let remaining = stepLimit;
  const describe = () =>
    logic.variables.map((v) => v.name + ' = ' + printable(state.values[v.id])).join(', ');
  async function invoke(flow: Flow) {
    if (calls.has(flow.id)) throw Error('Circular workflow call');
    calls.add(flow.id);
    for (const [i, step] of flow.steps.entries()) {
      if (!effects.active()) return;
      const line: Trace = {
        flow: flow.name,
        step: i + 1 + ' · ' + step.kind,
        before: describe(),
        after: '',
        status: 'ran',
      };
      trace.push(line);
      if (--remaining < 0) throw Error('Workflow stopped at ' + stepLimit + ' steps');
      if (!matches(state.values, step.when)) {
        line.status = 'skipped';
        line.after = line.before;
        continue;
      }
      const values = state.values;
      let result = '';
      switch (step.kind) {
        case 'set':
        case 'toggle':
        case 'add':
        case 'capture': {
          const old = values[step.variableId];
          const next =
            step.kind === 'set'
              ? step.value
              : step.kind === 'toggle'
                ? !old
                : step.kind === 'add'
                  ? Number(old) + step.value
                  : event.value;
          if (
            next === undefined ||
            typeof next !== typeof old ||
            (typeof next === 'number' && !Number.isFinite(next)) ||
            (typeof next === 'string' && next.length > 500)
          )
            throw Error('Invalid variable value');
          values[step.variableId] = next;
          break;
        }
        case 'reset':
          state = initialState(logic, state.generation + 1);
          break;
        case 'hide':
        case 'show': {
          const off = step.kind === 'hide';
          line.before = state.hidden.has(step.blockId) ? 'hidden' : 'visible';
          if (off) state.hidden.add(step.blockId);
          else state.hidden.delete(step.blockId);
          result = off ? 'hidden' : 'visible';
          break;
        }
        case 'text': {
          const message = step.value.replace(/\{\{([^{}]+)\}\}/g, (_, name: string) => {
            const v = logic.variables.find((item) => item.name.trim() === name.trim());
            if (!v) throw Error('Unknown variable ' + name);
            return String(values[v.id]);
          });
          if (message.length > 10000) throw Error('Text too long');
          line.before = state.text.get(step.blockId) ?? '—';
          state.text.set(step.blockId, message);
          result = message;
          break;
        }
        case 'call': {
          const nested = logic.flows.find((f) => f.id === step.flowId && f.trigger === 'manual');
          if (!nested) throw Error('Workflow unavailable');
          await invoke(nested);
          break;
        }
        case 'navigate':
          if (!validPath(step.path)) throw Error('Invalid site path');
          effects.navigate(step.path);
          result = step.path;
          break;
        case 'refresh':
          await effects.refresh(step.blockId);
          result = step.blockId;
          break;
        case 'createDraft':
          result = await effects.draft(
            flow,
            step,
            Object.fromEntries(step.fields.map((p) => [p.variableId, values[p.variableId]])),
          );
          break;
        default:
          throw Error('Unknown action');
      }
      line.after = result || describe();
    }
    calls.delete(flow.id);
  }
  try {
    for (const f of flows) await invoke(f);
  } catch (err) {
    failure = err instanceof Error ? err.message : 'Workflow failed';
    const line = trace.at(-1);
    if (line) {
      line.status = 'error';
      line.after = failure;
    }
  }
  return { state, trace, failure };
}
