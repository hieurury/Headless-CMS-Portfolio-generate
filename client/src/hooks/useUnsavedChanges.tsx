import { useCallback, useEffect, useRef, useState } from 'react';
import { useBeforeUnload, useBlocker } from 'react-router-dom';
import { ConfirmDialog } from '../components/shared/Feedback';
import { useUIStore } from '../store/uiStore';
import { formChanged, leavesForm } from './formChanges';

// Use for forms that unmount after saving and remount for each record.
export function useFormDirty(value: unknown) {
  const [initial] = useState(() => value);
  return formChanged(initial, value);
}

type Options = {
  dirty: boolean;
  busy: boolean;
  onClose?: () => void;
  keepOnSearch?: boolean;
};

export function useUnsavedChanges({ dirty, busy, onClose, keepOnSearch = false }: Options) {
  const vi = useUIStore((state) => state.language === 'vi');
  const [closing, setClosing] = useState(false);
  const redirecting = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      !redirecting.current && (dirty || busy) && leavesForm(currentLocation, nextLocation, keepOnSearch),
  );
  useBeforeUnload(
    useCallback(
      (event) => {
        if (dirty || busy) {
          event.preventDefault();
          event.returnValue = true;
        }
      },
      [dirty, busy],
    ),
  );
  useEffect(() => {
    if (!busy && !dirty && blocker.state === 'blocked') blocker.proceed();
  }, [busy, dirty, blocker]);

  // React Router checks navigate() before React commits the saved state.
  // Only bypass that synchronous redirect, never the request or a failed save.
  function afterSave(redirect: () => void) {
    redirecting.current = true;
    try {
      redirect();
    } finally {
      redirecting.current = false;
    }
  }

  function requestClose() {
    if (busy) return;
    if (dirty) setClosing(true);
    else onClose?.();
  }

  const dialog = !busy && dirty && (closing || blocker.state === 'blocked') && (
    <ConfirmDialog
      title={vi ? 'Thay đổi chưa lưu' : 'Unsaved changes'}
      description={vi ? 'Rời đi và bỏ các thay đổi chưa lưu?' : 'Leave and discard your unsaved changes?'}
      cancelLabel={vi ? 'Ở lại' : 'Stay'}
      confirmLabel={vi ? 'Bỏ thay đổi' : 'Discard changes'}
      destructive
      onCancel={() => {
        setClosing(false);
        blocker.reset?.();
      }}
      onConfirm={() => {
        setClosing(false);
        if (blocker.state === 'blocked') blocker.proceed();
        else onClose?.();
      }}
    />
  );
  return { dialog, requestClose, afterSave };
}
