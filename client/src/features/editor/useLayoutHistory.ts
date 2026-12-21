import { useCallback, useEffect, useReducer } from 'react';
import { useAlertStore } from '../../store/alertStore';
import { useUIStore } from '../../store/uiStore';
import type { PageLayout } from '../../core/types/layout.types';
import { createHistory, historyReducer, type LayoutUpdate } from './history';

export function useLayoutHistory() {
  const [state, dispatch] = useReducer(historyReducer, { sections: [] }, createHistory);
  useEffect(() => {
    if (!state.rejected) return;
    const vi = useUIStore.getState().language === 'vi';
    useAlertStore
      .getState()
      .showAlert(
        vi
          ? 'Không thể lồng truy vấn hoặc tách trường khỏi thẻ mẫu. Mỗi trang có tối đa 20 truy vấn và một mẫu chi tiết.'
          : 'Queries cannot nest and bindings must stay in a template. Each page supports 20 queries and one detail template.',
        'error',
      );
  }, [state.rejected]);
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
