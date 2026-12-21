import type { PageLayout } from '../../core/types/layout.types';
import { validTree } from '../dynamic/model.ts';

export type LayoutUpdate = (layout: PageLayout) => PageLayout;
type Action =
  | { type: 'load'; layout: PageLayout }
  | { type: 'edit'; apply: LayoutUpdate; time: number; group?: string }
  | { type: 'save'; submitted: PageLayout; saved: PageLayout }
  | { type: 'undo' | 'redo' };

export function createHistory(layout: PageLayout) {
  return {
    past: [] as PageLayout[],
    present: layout,
    future: [] as PageLayout[],
    saved: layout,
    time: 0,
    group: undefined as string | undefined,
    rejected: 0,
  };
}

export function historyReducer(state: ReturnType<typeof createHistory>, action: Action) {
  const { past, present, future } = state;
  switch (action.type) {
    case 'load':
      return createHistory(action.layout);
    case 'edit': {
      const next = action.apply(present);
      if (next === present) return state;
      // Pasting, moving and template insertion must respect the same scope as the data dialog.
      if (!validTree(next)) return { ...state, rejected: state.rejected + 1 };
      const merge = action.group && action.group === state.group && action.time - state.time < 1000;
      return {
        ...state,
        past: merge ? past : [...past, present],
        present: next,
        future: [],
        time: action.time,
        group: action.group,
      };
    }
    case 'undo':
      if (!past.length) return state;
      return {
        ...state,
        past: past.slice(0, -1),
        present: past[past.length - 1],
        future: [present, ...future],
        group: undefined,
      };
    case 'redo':
      if (!future.length) return state;
      return {
        ...state,
        past: [...past, present],
        present: future[0],
        future: future.slice(1),
        group: undefined,
      };
    case 'save': {
      // A response arriving after another edit must not overwrite that edit.
      const savedVersion = (version: PageLayout) => (version === action.submitted ? action.saved : version);
      return {
        ...state,
        saved: action.saved,
        present: savedVersion(present),
        past: past.map(savedVersion),
        future: future.map(savedVersion),
        group: undefined,
      };
    }
  }
}
