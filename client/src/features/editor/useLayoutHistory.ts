import { useCallback, useReducer } from 'react';
import type { PageLayout } from '../../core/types/layout.types';
import { createHistory, historyReducer, type LayoutUpdate } from './history';

export function useLayoutHistory() {
  const [state, dispatch] = useReducer(historyReducer, { sections: [] }, createHistory);
  const load = useCallback((layout: PageLayout) => dispatch({ type: 'load', layout }), []);
  const updateLayout = useCallback((apply: LayoutUpdate, group?: string) => {
    dispatch({ type: 'edit', apply, group, time: Date.now() });
  }, []);
  const handleUndo = useCallback(() => dispatch({ type: 'undo' }), []);
  const handleRedo = useCallback(() => dispatch({ type: 'redo' }), []);
  const markSaved = useCallback(
    (submitted: PageLayout, saved: PageLayout) => dispatch({ type: 'save', submitted, saved }),
    [],
  );
  return {
    draftLayout: state.present,
    history: state.past,
    future: state.future,
    changed: state.saved !== state.present,
    load,
    updateLayout,
    handleUndo,
    handleRedo,
    markSaved,
  };
}
