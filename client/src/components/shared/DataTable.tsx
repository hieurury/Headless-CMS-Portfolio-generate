import type { ReactNode } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui';

interface Column<T> {
  key: string;
  header: ReactNode;
  className?: string;
  cell: (row: T) => ReactNode;
}
export function DataTable<T>({
  label,
  rows,
  columns,
  rowKey,
}: {
  label: string;
  rows: readonly T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
}) {
  return (
    <Table aria-label={label} className="table-fixed">
      <TableHeader>
        <TableRow className="border-[var(--color-border-hover)] hover:bg-transparent">
          {columns.map((c) => (
            <TableHead
              key={c.key}
              scope="col"
              className={'text-xs text-[var(--color-text-muted)] ' + (c.className ?? '')}
            >
              {c.header}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={rowKey(row)} className="relative focus-within:bg-[var(--color-surface)]">
            {columns.map((c) => (
              <TableCell key={c.key} className={c.className}>
                {c.cell(row)}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
