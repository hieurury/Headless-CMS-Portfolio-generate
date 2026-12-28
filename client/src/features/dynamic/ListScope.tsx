import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { ListResult, ListState } from '@cms/layout-core/query';
import type { PageLayout } from '../../core/types/layout.types';
import { Scope, type ListData, type Lists } from './useList';
import { nodesOf } from './model';

export type LoadList = (lists: Record<string, ListState>, signal: AbortSignal) => Promise<PageLayout>;

function readLists(layout: PageLayout) {
  const nodes = nodesOf(layout.sections);
  const lists: Lists = new Map();
  for (const { node } of nodes) {
    if (node.type !== '_list') continue;
    lists.set(node.id, {
      result: node.props as unknown as ListResult,
      rows: node.children ?? [],
      state: {},
      placed: new Set(),
    });
  }
  for (const { node } of nodes) {
    if (node.type === 'list-control')
      lists.get(String(node.props.listId))?.placed.add(String(node.props.slot));
  }
  return lists;
}

export function ListScope({
  layout,
  load,
  children,
}: {
  layout: PageLayout;
  load: LoadList;
  children: ReactNode;
}) {
  const [lists, setLists] = useState(() => readLists(layout));
  const requests = useRef(new Map<string, AbortController>());
  useEffect(() => {
    const pending = requests.current;
    return () => {
      for (const req of pending.values()) req.abort();
    };
  }, []);
  async function update(id: string, state: ListState, append = false) {
    const request = new AbortController();
    requests.current.get(id)?.abort();
    requests.current.set(id, request);
    const patch = (change: Partial<ListData>) =>
      setLists((prev) => {
        const data = prev.get(id);
        if (!data) return prev;
        return new Map(prev).set(id, { ...data, ...change });
      });
    const current = lists.get(id)!;
    patch({ busy: true, failed: false, state });
    return load({ [id]: state }, request.signal)
      .then((layout) => {
        if (request.signal.aborted) return false;
        const next = readLists(layout).get(id);
        if (!next) {
          setLists((prev) => {
            const copy = new Map(prev);
            copy.delete(id);
            return copy;
          });
          return false;
        }
        const rows = append
          ? [...new Map([...current.rows, ...next.rows].map((row) => [row.id, row])).values()]
          : next.rows;
        patch({ rows, result: next.result, busy: false });
        return true;
      })
      .catch(() => {
        if (!request.signal.aborted) patch({ busy: false, failed: true, rows: [] });
        return false;
      });
  }
  return <Scope.Provider value={{ lists, update }}>{children}</Scope.Provider>;
}
