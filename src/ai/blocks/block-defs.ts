import {
  blockCatalog,
  blockTypes,
  type BlockDefinition,
  type FieldSchema,
} from '@cms/layout-core/catalog';

export type PropKind = 'string' | 'text' | 'boolean' | 'color' | 'number';

export interface PropDef {
  kind: PropKind;
  /** Allowed values khi prop là enum. Omit cho free text/number/boolean/color. */
  options?: string[];
  default?: unknown;
}

export interface BlockDef {
  /** Terminal node — không bao giờ có children. */
  isAtom: boolean;
  /**
   * Children rule:
   *  - 'none'    → atomic block, không cho phép children
   *  - 'single'  → tối đa 1 child
   *  - 'columns' → số children PHẢI bằng props.columns
   *  - 'rows'    → số children PHẢI bằng props.rows
   *  - 'any'     → bất kỳ số children (flex groups)
   */
  childRule: 'none' | 'single' | 'columns' | 'rows' | 'any';
  props: Record<string, PropDef>;
}

function propKind(field: FieldSchema): PropKind {
  switch (field.type) {
    case 'boolean':
    case 'color':
    case 'number':
      return field.type;
    case 'textarea':
      return 'text';
    default:
      return 'string';
  }
}

const generatable = blockTypes.filter((type) => blockCatalog[type].generate);
export const VALID_BLOCK_TYPES: string[] = generatable;
export const BLOCK_DEFS: Record<string, BlockDef> = Object.fromEntries(
  generatable.map((type) => {
    const block: BlockDefinition = blockCatalog[type];
    const props: Record<string, PropDef> = {};
    for (const [name, field] of Object.entries(block.schema)) {
      props[name] = {
        kind: propKind(field),
        options: field.options,
        default: block.defaultProps[name],
      };
    }
    return [
      type,
      {
        isAtom: block.childRule === 'none',
        childRule: block.generationRule ?? block.childRule,
        props,
      },
    ];
  }),
);
