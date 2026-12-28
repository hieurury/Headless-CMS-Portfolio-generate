import type { LayoutSection, PageLayout } from './layout';

export type Scalar = string | number | boolean;
export type LogicVariable = { id: string; name: string; initial: Scalar };
export type Condition = {
  variableId: string;
  op: 'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte';
  value: Scalar;
};
export type Step = { id: string; when?: Condition } & (
  | { kind: 'set'; variableId: string; value: Scalar }
  | { kind: 'add'; variableId: string; value: number }
  | { kind: 'toggle' | 'capture'; variableId: string }
  | { kind: 'show' | 'hide' | 'refresh'; blockId: string }
  | { kind: 'text'; blockId: string; value: string }
  | { kind: 'navigate'; path: string }
  | { kind: 'call'; flowId: string }
  | { kind: 'reset' }
  | {
      kind: 'createDraft';
      collectionId: string;
      fields: { fieldId: string; variableId: string }[];
    }
);
export type Flow = {
  id: string;
  name: string;
  trigger: 'click' | 'change' | 'load' | 'manual';
  blockId?: string;
  steps: Step[];
};
export type PageLogic = { variables: LogicVariable[]; flows: Flow[] };
export type LogicTarget = {
  id: string;
  label: string;
  anchor?: string;
  click: boolean;
  change?: 'string' | 'number' | 'boolean';
  text: boolean;
  refresh: boolean;
  visibility: boolean;
};

export function logicTargets(layout: PageLayout) {
  const targets: LogicTarget[] = [];
  function walk(nodes: LayoutSection[]) {
    for (const node of nodes) {
      if (
        !node ||
        typeof node.type !== 'string' ||
        typeof node.id !== 'string' ||
        node.type.startsWith('_') ||
        node.type === 'list-control'
      )
        continue;
      const { id, type, props, query } = node;
      const click = type === 'button' || type === 'link';
      const change = ['checkbox', 'switch'].includes(type)
        ? 'boolean'
        : type === 'slider'
          ? 'number'
          : [
                'text-input',
                'textarea',
                'select',
                'radio-group',
                'date-picker',
              ].includes(type) && props?.inputType !== 'password'
            ? 'string'
            : undefined;
      const name =
        node.name || String(props?.label || props?.text || '').slice(0, 42);
      targets.push({
        id,
        anchor: node.name,
        label: [name, type, id.slice(-6)].filter(Boolean).join(' · '),
        click: !query && click,
        change: query ? undefined : change,
        text:
          !query &&
          ['heading', 'description', 'button', 'link', 'badge'].includes(type),
        refresh: query?.mode === 'list' && !!query.controls,
        visibility: !query,
      });
      if (!query && node.children) walk(node.children);
    }
  }
  walk(layout.sections);
  return targets;
}

export function draftSignature(step: Extract<Step, { kind: 'createDraft' }>) {
  return JSON.stringify([
    step.collectionId,
    step.fields.map(({ fieldId, variableId }) => [fieldId, variableId]),
  ]);
}

function shape(x: unknown, keys: string[]) {
  return (
    !!x &&
    typeof x === 'object' &&
    !Array.isArray(x) &&
    Object.keys(x).every((k) => keys.includes(k))
  );
}
function validId(x: unknown): x is string {
  return (
    typeof x === 'string' &&
    /^[\w-]{1,128}$/.test(x) &&
    !Object.hasOwn(Object.prototype, x) &&
    x !== 'prototype'
  );
}
function scalar(x: unknown) {
  return (
    typeof x === 'boolean' ||
    Number.isFinite(x) ||
    (typeof x === 'string' && x.length <= 500)
  );
}
function named(
  x: { id: string; name: string },
  ids: Set<string>,
  names: Set<string>,
) {
  if (
    !validId(x.id) ||
    ids.has(x.id) ||
    typeof x.name !== 'string' ||
    !x.name.trim() ||
    x.name.length > 50 ||
    /[{}]/.test(x.name)
  )
    return false;
  const name = x.name.trim().toLowerCase();
  if (names.has(name)) return false;
  ids.add(x.id);
  names.add(name);
  return true;
}

export function validPath(path: unknown): path is string {
  return (
    typeof path === 'string' &&
    path.length <= 200 &&
    (/^#[\p{L}\p{N}_.-]+$/u.test(path) ||
      (/^\/(?!\/)[\p{L}\p{N}\p{M}_./-]*$/u.test(path) &&
        !path.split('/').some((x) => x === '.' || x === '..')))
  );
}

export function logicIssues(layout: PageLayout): string[] {
  const l = layout.logic;
  if (l === undefined) return [];
  if (
    !shape(l, ['variables', 'flows']) ||
    !Array.isArray(l.variables) ||
    !Array.isArray(l.flows) ||
    l.variables.length > 32 ||
    l.flows.length > 32
  )
    return ['Expected up to 32 variables and 32 workflows'];
  const vars = new Map<string, LogicVariable>();
  const ids = new Set<string>(),
    names = new Set<string>();
  for (const [i, v] of l.variables.entries()) {
    if (
      !shape(v, ['id', 'name', 'initial']) ||
      !named(v, ids, names) ||
      !scalar(v.initial)
    )
      return [
        'Variable ' + (i + 1) + ': check unique name, ID or initial value',
      ];
    vars.set(v.id, v);
  }
  const targets = logicTargets(layout);
  const blocks = new Map(targets.map((t) => [t.id, t]));
  if (blocks.size !== targets.length)
    return ['Duplicate block IDs in workflow layout'];
  const flows = new Map<string, Flow>();
  names.clear();
  ids.clear();
  let total = 0;
  for (const [i, f] of l.flows.entries()) {
    if (
      !shape(f, ['id', 'name', 'trigger', 'blockId', 'steps']) ||
      !named(f, ids, names) ||
      !Array.isArray(f.steps) ||
      !f.steps.length ||
      f.steps.length > 32
    )
      return ['Workflow ' + (i + 1) + ': use a unique name and 1–32 steps'];
    if ((total += f.steps.length) > 128)
      return ['Limit of 128 workflow steps per page'];
    flows.set(f.id, f);
  }
  const issues: string[] = [];
  const match = (id: string, value: Scalar) =>
    vars.has(id) &&
    scalar(value) &&
    typeof vars.get(id)!.initial === typeof value;
  for (const f of l.flows) {
    const triggerBlock = f.blockId && blocks.get(f.blockId);
    if (f.trigger === 'click' || f.trigger === 'change') {
      if (!triggerBlock || !triggerBlock[f.trigger])
        issues.push(f.name + ': select a valid ' + f.trigger + ' target');
    } else if (
      !['manual', 'load'].includes(f.trigger) ||
      f.blockId !== undefined
    )
      issues.push(f.name + ': invalid event');
    const steps = new Set<string>();
    for (const [i, a] of f.steps.entries()) {
      const reason = (msg: string) =>
        issues.push(f.name + ' / ' + (i + 1) + ': ' + msg);
      if (!a || !validId(a.id) || steps.has(a.id))
        return ['Missing or duplicate step ID'];
      steps.add(a.id);
      const w = a.when;
      if (
        w !== undefined &&
        (!shape(w, ['variableId', 'op', 'value']) ||
          !match(w.variableId, w.value) ||
          !(
            ['eq', 'ne'].includes(w.op) ||
            (typeof w.value === 'number' &&
              ['gt', 'gte', 'lt', 'lte'].includes(w.op))
          ))
      )
        reason('invalid condition or variable type');
      const exact = (...keys: string[]) =>
        shape(a, ['id', 'kind', 'when', ...keys]);
      let ok = false;
      switch (a.kind) {
        case 'set':
        case 'add':
          ok =
            exact('variableId', 'value') &&
            match(a.variableId, a.value) &&
            (a.kind === 'set' || typeof a.value === 'number');
          break;
        case 'toggle':
          ok = exact('variableId') && match(a.variableId, true);
          break;
        case 'capture':
          ok =
            exact('variableId') &&
            f.trigger === 'change' &&
            !!triggerBlock &&
            triggerBlock.change === typeof vars.get(a.variableId)?.initial;
          break;
        case 'show':
        case 'hide':
        case 'refresh':
          ok =
            exact('blockId') &&
            !!blocks.get(a.blockId)?.[
              a.kind === 'refresh' ? 'refresh' : 'visibility'
            ];
          break;
        case 'text': {
          ok =
            exact('blockId', 'value') &&
            !!blocks.get(a.blockId)?.text &&
            typeof a.value === 'string' &&
            a.value.length <= 1000;
          if (ok) {
            const remainder = a.value.replace(
              /\{\{([^{}]+)\}\}/g,
              (_, name: string) => {
                if (!l.variables.some((v) => v.name.trim() === name.trim()))
                  reason('unknown variable ' + name);
                return '';
              },
            );
            if (/\{\{|\}\}/.test(remainder)) ok = false;
          }
          break;
        }
        case 'navigate':
          ok =
            exact('path') &&
            validPath(a.path) &&
            (!a.path.startsWith('#') ||
              targets.some(
                (t) => t.id === a.path.slice(1) || t.anchor === a.path.slice(1),
              ));
          break;
        case 'reset':
          ok = exact();
          break;
        case 'call':
          ok = exact('flowId') && flows.get(a.flowId)?.trigger === 'manual';
          break;
        case 'createDraft':
          ok =
            exact('collectionId', 'fields') &&
            ['click', 'manual'].includes(f.trigger) &&
            typeof a.collectionId === 'string' &&
            /^[a-f\d]{24}$/i.test(a.collectionId) &&
            Array.isArray(a.fields) &&
            a.fields.length > 0 &&
            a.fields.length <= 20 &&
            a.fields.every(
              (p) =>
                shape(p, ['fieldId', 'variableId']) &&
                typeof p.fieldId === 'string' &&
                p.fieldId.length > 0 &&
                p.fieldId.length <= 128 &&
                vars.has(p.variableId),
            ) &&
            new Set(a.fields.map((p) => p.fieldId)).size === a.fields.length;
          break;
      }
      if (!ok)
        reason('invalid action, target or value (' + String(a.kind) + ')');
    }
  }
  if (issues.length) return issues;
  const visiting = new Set<string>();
  const writes = new Map<string, boolean>();
  function checkCalls(f: Flow): boolean {
    if (visiting.has(f.id)) {
      issues.push(f.name + ': circular workflow call');
      return false;
    }
    if (writes.has(f.id)) return writes.get(f.id)!;
    visiting.add(f.id);
    let write = false;
    for (const a of f.steps) {
      if (a.kind === 'createDraft') write = true;
      if (a.kind === 'call' && checkCalls(flows.get(a.flowId)!)) write = true;
    }
    visiting.delete(f.id);
    writes.set(f.id, write);
    return write;
  }
  for (const f of flows.values())
    if (checkCalls(f) && ['load', 'change'].includes(f.trigger))
      issues.push(f.name + ': writes require a click or manual trigger');
  return issues;
}
