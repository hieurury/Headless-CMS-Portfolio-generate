import { useEffect } from 'react';

interface EditorShortcuts {
  disabled: boolean;
  handleSave: () => Promise<void>;
  handleUndo: () => void;
  handleRedo: () => void;
}

export function useEditorShortcuts({ disabled, handleSave, handleUndo, handleRedo }: EditorShortcuts) {
  useEffect(() => {
    function handler(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      if (key !== 's' && key !== 'z' && key !== 'y') return;
      event.preventDefault();
      if (disabled) return;
      if (key === 's') void handleSave();
      else if (key === 'y' || event.shiftKey) handleRedo();
      else handleUndo();
    }
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [disabled, handleSave, handleUndo, handleRedo]);
}
