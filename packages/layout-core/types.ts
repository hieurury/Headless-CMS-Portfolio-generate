// Pure metadata shared by React, the MongoDB registry and the AI validator.
export type BlockCategory = 'layout' | 'navigation' | 'content' | 'media' | 'forms';
export type FieldGroup = 'content' | 'layout' | 'spacing' | 'size' | 'type' | 'style' | 'colors' | 'other';

export interface FieldSchema {
  type:
    | 'string'
    | 'number'
    | 'boolean'
    | 'select'
    | 'color'
    | 'image'
    | 'link'
    | 'textarea'
    | 'array'
    | 'table'
    | 'icon'
    | 'spacing'; // free-form CSS shorthand, e.g. "8px 16px" or "4px 8px 12px 0"
  label: string;
  group?: FieldGroup;
  responsive?: boolean;
  bindable?: boolean;
  description?: string;
  placeholder?: string;
  options?: string[]; // for 'select'
  itemSchema?: Record<string, FieldSchema>; // for 'array' — shape of each item
  itemLabel?: string; // for 'array' — label for each item (e.g. "Link", "Skill")
  step?: number;
  min?: number; // for 'number'
  max?: number; // for 'number'
  rows?: number; // for 'textarea'
  hasPosition?: boolean; // for 'icon' - whether to show position dropdown next to it
}

export interface BlockDefinition {
  category: BlockCategory;
  keywords?: string[];
  displayName: string;
  description: string;
  childRule: 'single' | 'none' | 'rows' | 'columns' | 'any';
  generate: boolean;
  // Existing pages support free composition, generated wrappers use one child.
  generationRule?: 'single';
  defaultProps: Record<string, unknown>;
  schema: Record<string, FieldSchema>;
}
