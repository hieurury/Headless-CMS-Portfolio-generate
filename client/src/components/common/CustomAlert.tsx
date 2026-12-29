import React from 'react';
import { Button } from '../ui';
import { ConfirmDialog } from '../shared/Feedback';
import { useAlertStore } from '../../store/alertStore';
import { CheckCircle2, Info, XCircle, X } from 'lucide-react';
import { useUIStore } from '../../store/uiStore';
import { t } from '../../i18n';

export const CustomAlert: React.FC = () => {
  const { visible, message, type, hideAlert, confirmState, resolveConfirm } = useAlertStore();
  const { language } = useUIStore();
  const tr = t(language).common;
  const titleStr = language === 'vi' ? 'Xác nhận' : 'Confirm';

  // Icons based on type
  const getIcon = () => {
    switch (type) {
      case 'success':
        return <CheckCircle2 size={18} className="text-emerald-500" />;
      case 'error':
        return <XCircle size={18} className="text-rose-500" />;
      case 'info':
      default:
        return <Info size={18} className="text-blue-500" />;
    }
  };

  return (
    <>
      {/* Toast Alert */}
      {visible && (
        <div className="fixed top-0 left-1/2 -translate-x-1/2 z-[9999] pointer-events-none">
          <div
            role={type === 'error' ? 'alert' : 'status'}
            className="pointer-events-auto flex items-center gap-3 px-4 py-3 bg-[var(--color-surface)] shadow-xl rounded-b-md animate-slide-down border-none max-w-md w-max"
          >
            <div className="shrink-0">{getIcon()}</div>
            <p className="text-sm font-medium text-[var(--color-text)] m-0">{message}</p>
            <Button
              aria-label={language === 'vi' ? 'Đóng' : 'Close'}
              onClick={hideAlert}
              className="shrink-0 ml-2 p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)] rounded transition-colors bg-transparent border-none cursor-pointer flex"
            >
              <X size={14} />
            </Button>
          </div>
        </div>
      )}

      {/* Confirm Modal */}
      {confirmState.visible && (
        <ConfirmDialog
          title={titleStr}
          description={confirmState.message}
          confirmLabel={tr.confirm}
          cancelLabel={tr.cancel}
          onConfirm={() => resolveConfirm(true)}
          onCancel={() => resolveConfirm(false)}
        />
      )}
    </>
  );
};
