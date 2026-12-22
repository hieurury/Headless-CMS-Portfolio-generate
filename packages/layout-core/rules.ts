import type { BlockDefinition } from './types';

// Tree operations need only these constraints, never the React registry.
export const childRules = {
  'nav-bar-wrapper': 'any',
  columns: 'columns',
  rows: 'rows',
  flex: 'any',
  container: 'any',
  heading: 'none',
  link: 'none',
  button: 'none',
  icon: 'none',
  image: 'none',
  description: 'none',
  badge: 'none',
  table: 'none',
} as const satisfies Record<string, BlockDefinition['childRule']>;

export type BlockType = keyof typeof childRules;

export function childRuleFor(
  type: string,
): BlockDefinition['childRule'] | undefined {
  if (Object.hasOwn(childRules, type)) return childRules[type as BlockType];
}

export const editorGridSize = { min: 1, max: 12 } as const;
export const generatedGridSize = { min: 2, max: 4 } as const;
