import { useEffect } from 'react';
import type { LayoutUpdate } from './history';
import { editGrid, type GridAction } from './commands';

const events: Record<string, GridAction> = {
  'cms:addColCell': 'grow',
  'cms:addRowCell': 'grow',
  'cms:removeLastCol': 'shrink',
  'cms:removeLastRow': 'shrink',
  'cms:mergeColCells': 'merge',
  'cms:mergeRowCells': 'merge',
  'cms:splitColCell': 'split',
  'cms:splitRowCell': 'split',
};

// Keep existing toolbar event names at the edge. Read spans from the current layout.
export function useGridCommands(update: (apply: LayoutUpdate) => void) {
  useEffect(() => {
    function handle(event: Event) {
      const data = (event as CustomEvent).detail;
      const id = data.columnsId ?? data.rowsId ?? data.rowId;
      const index = data.cellIndex ?? data.aboveIndex ?? data.leftIndex;
      update((layout) => editGrid(layout, id, events[event.type], index));
    }
    const names = Object.keys(events);
    for (const name of names) window.addEventListener(name, handle);
    return () => {
      for (const name of names) window.removeEventListener(name, handle);
    };
  }, [update]);
}
