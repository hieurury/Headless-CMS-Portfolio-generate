import { childRuleFor } from '@cms/layout-core/rules';
import { styleField } from '@cms/layout-core/responsive';
import { bindableProps } from '@cms/layout-core/query';
import { layoutSystemPrompt } from '../ai/agents/laygent/system-prompt';
import { blockCatalog, blockTypes, type BlockDefinition } from '@cms/layout-core/catalog';
import { BUILT_IN_COMPONENTS, REMOVED_COMPONENT_TYPES } from '../components/registry/component-registry';
import { BLOCK_DEFS, VALID_BLOCK_TYPES } from '../ai/blocks/block-defs';
import { normalizeNode } from '../ai/normalize-node';

describe('Shared block contracts', () => {
  it('seeds every renderable type, never purges an active type, and keeps table out of generation', () => {
    expect(blockTypes).toHaveLength(45);
    expect(BUILT_IN_COMPONENTS.map((b) => b.type)).toEqual(blockTypes);
    expect(blockTypes.filter((type) => REMOVED_COMPONENT_TYPES.includes(type))).toEqual([]);
    expect(VALID_BLOCK_TYPES).toEqual(blockTypes.filter((type) => blockCatalog[type].generate));
    expect(() => normalizeNode({ type: 'table' })).toThrow();
    expect(() => normalizeNode({ type: '_empty' })).toThrow();
  });

  it('keeps the prompt and its worked example consistent with the generation contract', () => {
    for (const type of VALID_BLOCK_TYPES) expect(layoutSystemPrompt).toContain('[' + type + '] children=');
    expect(layoutSystemPrompt).not.toContain('[table]');
    const example = layoutSystemPrompt.slice(
      layoutSystemPrompt.indexOf('\n{\n', layoutSystemPrompt.indexOf('WORKED EXAMPLE')),
    );
    expect(normalizeNode(JSON.parse(example)).type).toBe('container');
  });

  it.each(blockTypes)('shares schema, defaults and nesting for %s', (type) => {
    const block: BlockDefinition = blockCatalog[type];
    const stored = BUILT_IN_COMPONENTS.find((b) => b.type === type)!;
    expect(stored.defaultProps).toEqual(block.defaultProps);
    expect(Object.keys(stored.schema.properties)).toEqual(Object.keys(block.schema));
    expect(childRuleFor(type)).toBe(block.childRule);
    for (const [key, field] of Object.entries(block.schema)) {
      expect(!!styleField(type, key)).toBe(!!field.responsive);
      expect(bindableProps[type]?.includes(key) ?? false).toBe(!!field.bindable);
      if (field.type === 'array') {
        expect(stored.schema.properties[key].type).toBe('array');
        expect(field.itemSchema).toBeDefined();
      }
    }
    if (!block.generate) return;
    const ai = BLOCK_DEFS[type];
    expect(ai.childRule).toBe(block.generationRule ?? block.childRule);
    expect(Object.keys(ai.props)).toEqual(Object.keys(block.schema));
    const child = { type: 'heading', props: { text: 'Child' } };
    const children =
      block.childRule === 'none' ? [] : ['rows', 'columns'].includes(type) ? [child, child] : [child];
    const result = normalizeNode({ type, props: block.defaultProps, children });
    expect(result.props).toEqual(block.defaultProps);
    if (ai.isAtom) expect(() => normalizeNode({ type, children: [child] })).toThrow();
  });
});
