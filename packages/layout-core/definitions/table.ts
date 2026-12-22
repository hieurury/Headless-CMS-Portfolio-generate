import { childRules } from '../rules';
import type { BlockDefinition } from '../types';

export const table = {
  childRule: childRules['table'],
  generate: false,
  displayName: 'Table',
  description: 'A data table with rows and columns',
  defaultProps: {
    tableData: {
      headers: ['Column 1', 'Column 2', 'Column 3'],
      rows: [
        ['Row 1, Cell 1', 'Row 1, Cell 2', 'Row 1, Cell 3'],
        ['Row 2, Cell 1', 'Row 2, Cell 2', 'Row 2, Cell 3'],
      ],
    },
    alignX: 'left',
    alignY: 'middle',
    striped: true,
    bordered: true,
    textColor: '',
    backgroundColor: '',
  },
  schema: {
    textColor: { type: 'color', label: 'Text Color' },
    backgroundColor: { type: 'color', label: 'Background Color' },
    headerBackgroundColor: {
      type: 'color',
      label: 'Header Background Color',
    },
    borderColor: { type: 'color', label: 'Border Color' },
    striped: { type: 'boolean', label: 'Striped Rows' },
    bordered: { type: 'boolean', label: 'Bordered' },
    tableData: { type: 'table', label: 'Table Data' },
    alignX: {
      type: 'select',
      label: 'Horizontal (X)',
      options: ['left', 'center', 'right'],
    },
    alignY: {
      type: 'select',
      label: 'Vertical (Y)',
      options: ['top', 'middle', 'bottom'],
    },
  },
} satisfies BlockDefinition;
