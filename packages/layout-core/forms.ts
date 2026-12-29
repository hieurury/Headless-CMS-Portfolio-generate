import type { LayoutSection, PageLayout } from './layout';
import { formDefinitions } from './definitions/forms';
import { validateSubmission, type FormField } from './validate-submission';

export * from './validate-submission';

export interface FormDefinition {
  id: string;
  name: string;
  submitLabel: string;
  successMessage: string;
  errorMessage: string;
  fields: FormField[];
  version: string;
}

function check(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}

function caption(value: unknown, key: string, max = 100) {
  check(typeof value === 'string' && value.trim() && value.length <= max, 'Invalid ' + key);
  return value.trim();
}

// A cache/version tag only. The server always validates values against the live definition.
function versionOf(definition: object) {
  const text = JSON.stringify(definition);
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return 'v1-' + (hash >>> 0).toString(36);
}

function fieldOf(node: LayoutSection, fields: FormField[]) {
  const type = node.type;
  if (type === 'label' || !Object.hasOwn(formDefinitions, type)) return;
  const defaults = formDefinitions[type as keyof typeof formDefinitions].defaultProps;
  const p: Record<string, unknown> = { ...defaults, ...node.props };
  check(typeof p.disabled === 'boolean', 'Invalid disabled state');
  if (p.disabled) return;
  const label = caption(p.label, 'field label', 200);
  const name = p.name;
  check(
    typeof name === 'string' &&
      /^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(name) &&
      !Object.hasOwn(Object.prototype, name) &&
      name !== 'prototype',
    'Invalid field name · ' + label,
  );
  check(!fields.some((f) => f.name === name), 'Duplicate field name · ' + name);
  check(type === 'slider' || typeof p.required === 'boolean', 'Invalid required state');
  const field: FormField = {
    name,
    label,
    type,
    required: type === 'slider' || p.required === true,
  };
  if (type === 'text-input') {
    check(
      typeof p.inputType === 'string' &&
        formDefinitions['text-input'].schema.inputType.options.includes(p.inputType),
      'Invalid input type',
    );
    field.inputType = p.inputType;
  }
  if (type === 'select' || type === 'radio-group') {
    check(Array.isArray(p.options) && p.options.length && p.options.length <= 100, 'Add options · ' + label);
    const options = p.options.map((option) => {
      caption(option?.label, 'option label', 200);
      const value = caption(option.value, 'option value', 200);
      check(value === option.value, 'Remove spaces around option values');
      return value;
    });
    check(new Set(options).size === options.length, 'Duplicate options · ' + label);
    field.options = options;
  }
  if (type === 'slider') {
    const { min, max, step } = p;
    check(
      typeof min === 'number' &&
        typeof max === 'number' &&
        typeof step === 'number' &&
        [min, max, step, max - min].every(Number.isFinite) &&
        min < max &&
        step > 0 &&
        step <= max - min,
      'Invalid slider range · ' + label,
    );
    Object.assign(field, { min, max, step });
  }
  if (type === 'date-picker') {
    for (const key of ['min', 'max'] as const) {
      const date = p[key];
      if (date === '') continue;
      check(
        typeof date === 'string' &&
          date.trim() === date &&
          !validateSubmission([{ ...field, required: true }], { [name]: date }).errors[name],
        'Invalid date limits · ' + label,
      );
      field[key] = date;
    }
  }
  const initial = type === 'checkbox' || type === 'switch' ? p.checked : p.defaultValue;
  if (type === 'date-picker' && typeof initial === 'string')
    check(initial.trim() === initial, 'Invalid default date · ' + label);
  check(
    typeof initial ===
      (type === 'slider' ? 'number' : type === 'checkbox' || type === 'switch' ? 'boolean' : 'string') &&
      !validateSubmission([{ ...field, required: false }], { [name]: initial }).errors[name],
    'Invalid default value · ' + label,
  );
  fields.push(field);
}

export function definitionOf(node: LayoutSection): FormDefinition {
  const { id } = node;
  check(typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id), 'Invalid form ID');
  const props = { ...formDefinitions.form.defaultProps, ...node.props };
  const fields: FormField[] = [];
  function collect(child: LayoutSection) {
    check(child.type !== 'form', 'Forms cannot be nested');
    check(
      !child.query && !['global-component', '_list', 'list-control'].includes(child.type),
      'Use static blocks inside a form',
    );
    fieldOf(child, fields);
    child.children?.forEach((item) => item && collect(item));
  }
  node.children?.forEach((child) => child && collect(child));
  check(fields.length && fields.length <= 30, 'Use 1–30 enabled fields per form');
  const definition = {
    id,
    name: caption(props.name, 'form name'),
    submitLabel: caption(props.submitLabel, 'submit label'),
    successMessage: caption(props.successMessage, 'success message', 500),
    errorMessage: caption(props.errorMessage, 'error message', 500),
    fields,
  };
  return { ...definition, version: versionOf(definition) };
}

export function formsOf(layout: PageLayout): FormDefinition[] {
  const forms: FormDefinition[] = [];
  function visit(node: LayoutSection, dynamic: boolean) {
    if (!node) return;
    if (node.type === 'form') {
      check(!dynamic && !node.query, 'Place forms outside dynamic content');
      check(
        forms.length < 10 && !forms.some((form) => form.id === node.id),
        'Use up to 10 unique forms per page',
      );
      forms.push(definitionOf(node));
      return;
    }
    for (const child of node.children ?? []) visit(child, dynamic || !!node.query || node.type === '_list');
  }
  for (const section of layout.sections) visit(section, false);
  return forms;
}
