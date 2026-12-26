import { blockCatalog, blockTypes, type BlockType, type BlockDefinition } from './catalog';
export type { BlockType } from './catalog';
export { editorGridSize, generatedGridSize } from './limits';

export const childRules = Object.fromEntries(
  blockTypes.map((type) => [type, blockCatalog[type].childRule]),
) as Record<BlockType, BlockDefinition['childRule']>;

export function childRuleFor(type: string): BlockDefinition['childRule'] | undefined {
  if (Object.hasOwn(childRules, type)) return childRules[type as BlockType];
}
