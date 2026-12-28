import { createContext, useContext } from 'react';
import type { ListResult, ListState } from '@cms/layout-core/query';
import type { LayoutSection } from '../../core/types/layout.types';
export type ListData = {
  result: ListResult;
  rows: LayoutSection[];
  state: ListState;
  busy?: boolean;
  failed?: boolean;
  placed: Set<string>;
};

export type Lists = Map<string, ListData>;
export const Scope = createContext<{
  lists: Lists;
  update: (id: string, state: ListState, append?: boolean) => Promise<boolean>;
} | null>(null);

export function useList(id: string) {
  const scope = useContext(Scope);
  const data = scope?.lists.get(id);
  if (!scope || !data) return;
  return {
    ...data,
    change: (state: ListState, append?: boolean) => {
      void scope.update(id, state, append);
    },
  };
}
