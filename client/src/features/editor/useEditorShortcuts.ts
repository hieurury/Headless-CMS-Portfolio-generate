import { useEffect } from 'react';

interface EditorShortcuts {
  handleSave: () => Promise<void>;
  handleUndo: () => void;
  handleRedo: () => void;
}

export function useEditorShortcuts({ handleSave, handleUndo, handleRedo }: EditorShortcuts) {
  useEffect(() => {
    function handler(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      if (key !== 's' && key !== 'z' && key !== 'y') return;
      event.preventDefault();
      if (key === 's') void handleSave();
      else if (key === 'y' || event.shiftKey) handleRedo();
      else handleUndo();
    }
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handleSave, handleUndo, handleRedo]);
}
