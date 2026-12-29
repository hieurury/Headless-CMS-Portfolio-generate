import type { BlockDefinition, FieldSchema } from '../types';

const form = { childRule: 'none', generate: false, category: 'forms' } as const;
const label: FieldSchema = { type: 'string', label: 'Label', group: 'content', bindable: true };
const size: FieldSchema = {
  type: 'select',
  label: 'Size',
  group: 'size',
  options: ['small', 'medium', 'large'],
  responsive: true,
};
const control = {
  label,
  name: { type: 'string', label: 'Field name', group: 'content' },
  disabled: { type: 'boolean', label: 'Disabled' },
  size,
} satisfies Record<string, FieldSchema>;
const field = {
  ...control,
  required: { type: 'boolean', label: 'Required' },
} satisfies Record<string, FieldSchema>;
const controlDefaults = { name: '', disabled: false, size: 'medium' };
const defaults = { ...controlDefaults, required: false };
const placeholder: FieldSchema = { type: 'string', label: 'Placeholder', group: 'content', bindable: true };
const initial: FieldSchema = { type: 'string', label: 'Default value', group: 'content' };
const toggle = {
  ...field,
  checked: { type: 'boolean', label: 'Initially checked' },
} satisfies Record<string, FieldSchema>;
const choices = {
  ...field,
  options: {
    type: 'array',
    label: 'Options',
    group: 'content',
    itemLabel: 'Option',
    itemSchema: {
      label: { type: 'string', label: 'Label' },
      value: { type: 'string', label: 'Unique value' },
    },
  },
  defaultValue: initial,
} satisfies Record<string, FieldSchema>;

export const formDefinitions = {
  form: {
    ...form,
    childRule: 'any',
    displayName: 'Contact form',
    description: 'Collect responses in this project. Add fields inside the form and give each a unique name.',
    keywords: ['contact', 'feedback', 'submit', 'liên hệ', 'phản hồi', 'biểu mẫu'],
    defaultProps: {
      name: 'Contact',
      submitLabel: 'Send message',
      successMessage: 'Thank you. Your message has been sent.',
      errorMessage: 'We couldn’t send your message. Please try again.',
    },
    schema: {
      name: { type: 'string', label: 'Form name', group: 'content' },
      submitLabel: { type: 'string', label: 'Submit button', group: 'content' },
      successMessage: { type: 'textarea', label: 'Success message', group: 'content' },
      errorMessage: { type: 'textarea', label: 'Error message', group: 'content' },
    },
  },
  'text-input': {
    ...form,
    displayName: 'Text input',
    description: 'Single line field with a keyboard and validation for the selected input type.',
    keywords: ['email', 'phone', 'url', 'ô nhập', 'điện thoại'],
    defaultProps: { ...defaults, label: 'Text', inputType: 'text', placeholder: '', defaultValue: '' },
    schema: {
      ...field,
      inputType: {
        type: 'select',
        label: 'Input type',
        options: ['text', 'email', 'tel', 'url', 'search'],
      },
      placeholder,
      defaultValue: initial,
    },
  },
  textarea: {
    ...form,
    displayName: 'Text area',
    description: 'Multiline text field with adjustable visible rows.',
    keywords: ['message', 'multiline', 'nhiều dòng', 'tin nhắn'],
    defaultProps: { ...defaults, label: 'Message', rows: 4, placeholder: '', defaultValue: '' },
    schema: {
      ...field,
      placeholder,
      defaultValue: { type: 'textarea', label: 'Default value', group: 'content' },
      rows: { type: 'number', label: 'Rows', min: 1, max: 30 },
    },
  },
  select: {
    ...form,
    displayName: 'Select',
    description: 'Dropdown with one selectable value.',
    keywords: ['dropdown', 'options', 'danh sách', 'chọn'],
    defaultProps: { ...defaults, label: 'Select', placeholder: '', options: [], defaultValue: '' },
    schema: { ...choices, placeholder },
  },
  checkbox: {
    ...form,
    displayName: 'Checkbox',
    description: 'Independent checked or unchecked field.',
    keywords: ['boolean', 'consent', 'ô đánh dấu', 'đồng ý'],
    defaultProps: { ...defaults, label: 'Checkbox', checked: false },
    schema: toggle,
  },
  'radio-group': {
    ...form,
    displayName: 'Radio group',
    description: 'Choose one value from a visible set of options.',
    keywords: ['single choice', 'chọn một', 'tùy chọn'],
    defaultProps: { ...defaults, label: 'Choice', options: [], defaultValue: '', direction: 'column' },
    schema: {
      ...choices,
      direction: {
        type: 'select',
        label: 'Direction',
        options: ['row', 'column'],
        group: 'layout',
        responsive: true,
      },
    },
  },
  switch: {
    ...form,
    displayName: 'Switch',
    description: 'Toggle a setting on or off.',
    keywords: ['toggle', 'boolean', 'công tắc', 'bật tắt'],
    defaultProps: { ...defaults, label: 'Switch', checked: false },
    schema: toggle,
  },
  slider: {
    ...form,
    displayName: 'Slider',
    description: 'Numeric range with a step and visible current value.',
    keywords: ['range', 'number', 'thanh trượt', 'khoảng'],
    defaultProps: { ...controlDefaults, label: 'Value', min: 0, max: 100, step: 1, defaultValue: 50 },
    schema: {
      ...control,
      min: { type: 'number', label: 'Minimum' },
      max: { type: 'number', label: 'Maximum' },
      step: { type: 'number', label: 'Step', min: 1 },
      defaultValue: { type: 'number', label: 'Default value', group: 'content' },
    },
  },
  'date-picker': {
    ...form,
    displayName: 'Date picker',
    description: 'Date field with optional date limits.',
    keywords: ['calendar', 'ngày', 'lịch'],
    defaultProps: { ...defaults, label: 'Date', min: '', max: '', defaultValue: '' },
    schema: {
      ...field,
      min: { type: 'string', label: 'Earliest date', placeholder: 'YYYY-MM-DD' },
      max: { type: 'string', label: 'Latest date', placeholder: 'YYYY-MM-DD' },
      defaultValue: { ...initial, placeholder: 'YYYY-MM-DD' },
    },
  },
  label: {
    ...form,
    displayName: 'Label',
    description: 'Label for a control identified by its layer name.',
    keywords: ['caption', 'field', 'nhãn', 'tên trường'],
    defaultProps: { label: 'Label', target: '', size: 'medium' },
    schema: {
      label,
      target: { type: 'string', label: 'Control layer name', group: 'content' },
      size,
    },
  },
} satisfies Record<string, BlockDefinition>;
