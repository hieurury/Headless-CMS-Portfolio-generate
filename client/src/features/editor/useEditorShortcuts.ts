import { useEffect } from 'react';
import type { BlockAction } from './treeActions';
import { useAlertStore } from '../../store/alertStore';

interface EditorShortcuts {
  disabled: boolean;
  preview: boolean;
  selected: boolean;
  handleSave: () => Promise<void>;
  handleUndo: () => void;
  handleRedo: () => void;
  runBlockAction: (action: BlockAction) => void;
  onEscape: () => void;
  onInsert: () => void;
  onParent: () => void;
}

export function useEditorShortcuts(options: EditorShortcuts) {
  useEffect(() => {
    function handler(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.altKey) return;
      const key = event.key.toLowerCase();
      const mod = event.ctrlKey || event.metaKey;
      const save = mod && key === 's';
      if (save) event.preventDefault();
      if (
        options.disabled ||
        useAlertStore.getState().confirmState.visible ||
        document.querySelector('dialog[open], [aria-modal="true"], .ui-floating[data-state="open"]')
      )
        return;
      if (save) return void options.handleSave();
      const el = event.target;
      if (
        el instanceof Element &&
        el.closest(
          'input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="menu"],[role="listbox"],[role="slider"],[role="combobox"],[role="dialog"],[role="radiogroup"]',
        )
      )
        return;
      if (key === 'escape') return options.onEscape();
      if (options.preview) return;
      if (mod) {
        if (key === 'z' || key === 'y') {
          event.preventDefault();
          return key === 'y' || event.shiftKey ? options.handleRedo() : options.handleUndo();
        }
        if (event.shiftKey || (key !== 'v' && !options.selected)) return;
        const actions: Record<string, BlockAction> = { c: 'copy', x: 'cut', v: 'paste', d: 'duplicate' };
        if (Object.hasOwn(actions, key) && !window.getSelection()?.toString()) {
          event.preventDefault();
          if (!event.repeat) options.runBlockAction(actions[key]);
        }
      } else if (!event.repeat && !event.shiftKey) {
        if (key === 'a') {
          event.preventDefault();
          options.onInsert();
        }
        if (
          key === 'arrowup' &&
          options.selected &&
          el instanceof Element &&
          el.closest('.editor-preview-container')
        ) {
          event.preventDefault();
          options.onParent();
        }
        if (options.selected && (key === 'delete' || key === 'backspace')) {
          event.preventDefault();
          options.runBlockAction('delete');
        }
      }
    }
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [options]);
}
