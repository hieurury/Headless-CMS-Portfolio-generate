import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, TriangleAlert } from 'lucide-react';
import type { DesignState } from '@cms/layout-core/design';
import { Button, Dialog, ScrollArea } from '../../components/ui';
import { ErrorState, LoadingState } from '../../components/shared/Feedback';
import api from '../../services/api';
import { useUIStore } from '../../store/uiStore';
import { pageService } from '../pages/page.service';
import { collections } from '../collections/collection.service';
import { projectInfo, sources } from '../dynamic/service';
import { reviewPublication, type Panel } from './review';

async function loadReview(id: string, signal: AbortSignal) {
  const [project, pages, design] = await Promise.all([
    projectInfo(id, signal),
    pageService.getAll(id, signal),
    api.get<DesignState>('/portfolios/' + id + '/design', { signal }),
  ]);
  signal.throwIfAborted();
  const [readable, definitions] = await Promise.all([
    project.sources.some((s) => s.access === 'public') ? sources(id, signal) : [],
    collections.list(true, signal),
  ]);
  return {
    project,
    pages,
    design: design.data,
    sources: readable,
    definitions,
  };
}

type Props = {
  projectId: string;
  pageId?: string;
  onClose: () => void;
  onConfirm?: () => void;
  onPanel?: (panel: Panel) => void;
};

export function PublishReview({ projectId, pageId, onClose, onConfirm, onPanel }: Props) {
  const { username } = useParams();
  const vi = useUIStore((state) => state.language === 'vi');
  const [attempt, retry] = useState(0);
  const [rows, setRows] = useState<ReturnType<typeof reviewPublication>>();
  const [failed, setFailed] = useState(false);
  const title = !onConfirm
    ? vi
      ? 'Kiểm tra hiển thị'
      : 'Check visibility'
    : pageId
      ? vi
        ? 'Kiểm tra trước khi xuất bản'
        : 'Review before publishing'
      : vi
        ? 'Kiểm tra trước khi công khai'
        : 'Review before going public';

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    loadReview(projectId, signal)
      .then((input) => {
        if (signal.aborted) return;
        setRows(reviewPublication(input, pageId, '/' + username + '/dashboard', (a, b) => (vi ? a : b)));
      })
      .catch(() => {
        if (!signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [attempt, pageId, projectId, username, vi]);

  return (
    <Dialog title={title} onClose={onClose} className="flex w-[38rem] flex-col gap-4 p-4 sm:p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      <ScrollArea aria-label={title} viewportClassName="max-h-[50dvh]">
        {failed ? (
          <div className="grid justify-items-start gap-3">
            <ErrorState
              message={vi ? 'Không tải được thông tin xuất bản.' : 'Could not load publishing details.'}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setFailed(false);
                retry((n) => n + 1);
              }}
            >
              {vi ? 'Thử lại' : 'Try again'}
            </Button>
          </div>
        ) : !rows ? (
          <LoadingState label={vi ? 'Đang kiểm tra…' : 'Checking…'} />
        ) : (
          <ul className="divide-y divide-[var(--color-border)]">
            {rows.map(({ warning, message, action }, index) => (
              <li key={index} className="flex items-center gap-2 py-3 pr-2 text-sm">
                {warning ? (
                  <TriangleAlert size={16} className="shrink-0 text-amber-500" aria-hidden />
                ) : (
                  <CheckCircle2 size={16} className="shrink-0 text-emerald-500" aria-hidden />
                )}
                <span className="min-w-0 flex-1 wrap-anywhere">
                  <span className="sr-only">{warning ? (vi ? 'Lưu ý. ' : 'Notice. ') : ''}</span>
                  {message}
                </span>
                {action &&
                  (onPanel && action.panel && action.pageId === pageId ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        onClose();
                        onPanel(action.panel!);
                      }}
                    >
                      {action.label}
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" asChild>
                      <Link to={action.to} onClick={onClose}>
                        {action.label}
                      </Link>
                    </Button>
                  ))}
              </li>
            ))}
          </ul>
        )}
      </ScrollArea>
      {onConfirm && (
        <p className="text-[var(--color-text-muted)]">
          {pageId
            ? vi
              ? 'Xuất bản bản đã lưu gồm đường dẫn, SEO và giao diện. Quyền chia sẻ giữ nguyên.'
              : 'Publish the saved URL, SEO and appearance. Sharing permissions stay unchanged.'
            : vi
              ? 'Khách có thể xem các trang đã xuất bản và nguồn công khai. Các bản nháp và quyền chia sẻ giữ nguyên.'
              : 'Visitors can see published pages and public sources. Drafts and sharing permissions stay unchanged.'}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          {onConfirm ? (vi ? 'Hủy' : 'Cancel') : vi ? 'Đóng' : 'Close'}
        </Button>
        {onConfirm && (
          <Button variant="default" disabled={!rows || failed} onClick={onConfirm}>
            {pageId
              ? vi
                ? 'Xuất bản trang'
                : 'Publish page'
              : vi
                ? 'Công khai dự án'
                : 'Make project public'}
          </Button>
        )}
      </div>
    </Dialog>
  );
}
