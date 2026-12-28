import type { Scalar } from '@cms/layout-core/logic';

export type ValueType = 'string' | 'number' | 'boolean';
export const initialValue = (type: ValueType): Scalar =>
  type === 'number' ? 0 : type === 'boolean' ? false : '';
