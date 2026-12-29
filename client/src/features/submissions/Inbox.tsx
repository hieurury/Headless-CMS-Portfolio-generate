import { useEffect, useRef, useState } from 'react';
import { isAxiosError } from 'axios';
import { useParams } from 'react-router-dom';
import { ChevronDown, ChevronLeft, ChevronRight, RefreshCw, Trash2 } from 'lucide-react';
import { Button, Combobox, Select } from '../../components/ui';
import { usePortfolioStore } from '../portfolios/portfolioStore';
import { useUIStore } from '../../store/uiStore';
import {
  listSubmissions,
  removeSubmission,
  type Submission,
  type SubmissionPage,
  type SubmissionQuery,
} from './service';

import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { PageHeader } from '../../components/layout/PageHeader';
import { LoadingState, ErrorState, EmptyState, ConfirmDialog } from '../../components/shared/Feedback';

const muted = 'text-[var(--color-text-muted)]';

function display(value: string | number | boolean, vi: boolean) {
  if (typeof value !== 'boolean') return String(value);
  return value ? (vi ? 'Có' : 'Yes') : vi ? 'Không' : 'No';
}

function FormFilter({
  forms,
  selected,
  onChange,
}: {
  forms: SubmissionPage['forms'];
  selected: SubmissionQuery['form'];
  onChange: (form: SubmissionQuery['form']) => void;
}) {
  const vi = useUIStore((s) => s.language === 'vi');
  const Choice = forms.length > 6 ? Combobox : Select;
  // A page copied from a template can have the same block IDs as another page.
  const labels = new Map<string, number>();
  const options = forms.map(({ id, name, pageId, pageTitle }) => {
    const label = `${name} · ${pageTitle}`;
    const order = (labels.get(label) ?? 0) + 1;
    labels.set(label, order);
    return { value: `${pageId}/${id}`, label: order === 1 ? label : `${label} (${order})` };
  });
  return (
    <div className="w-full sm:w-80">
      <Choice
        label={vi ? 'Lọc theo biểu mẫu' : 'Filter by form'}
        className="min-h-11 text-sm"
        value={selected ? `${selected.pageId}/${selected.formId}` : ''}
        options={[{ value: '', label: vi ? 'Tất cả biểu mẫu' : 'All forms' }, ...options]}
        onValueChange={(value) => {
          const form = forms.find(({ id, pageId }) => `${pageId}/${id}` === value);
          onChange(form && { formId: form.id, pageId: form.pageId });
        }}
      />
    </div>
  );
}

export default function Inbox() {
  const { portfolioId } = useParams<{ portfolioId: string }>();
  return portfolioId && <ProjectInbox key={portfolioId} projectId={portfolioId} />;
}

function ProjectInbox({ projectId }: { projectId: string }) {
  const vi = useUIStore((s) => s.language === 'vi');
  const t = (vn: string, en: string) => (vi ? vn : en);
  const time = new Intl.DateTimeFormat(vi ? 'vi-VN' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' });
  const [query, setQuery] = useState<SubmissionQuery>({ page: 1 });
  const [data, setData] = useState<SubmissionPage>();
  const [error, setError] = useState<'unavailable' | 'failed'>();
  const [expanded, setExpanded] = useState<string>();
  const [target, setTarget] = useState<Submission>();
  const [deleting, setDeleting] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    listSubmissions(projectId, query, signal)
      .then((result) => {
        if (signal.aborted) return;
        const lastPage = Math.max(1, Math.ceil(result.total / result.pageSize));
        if (query.page > lastPage) {
          setQuery({ ...query, page: lastPage });
          return;
        }
        setData(result);
      })
      .catch((reason) => {
        if (signal.aborted) return;
        const code = isAxiosError(reason) && reason.response?.status;
        setError(code === 404 || code === 403 ? 'unavailable' : 'failed');
      });
    return () => controller.abort();
  }, [projectId, query]);

  function load(next: SubmissionQuery) {
    setError(undefined);
    setExpanded(undefined);
    setData(undefined);
    setQuery(next);
    requestAnimationFrame(() => heading.current?.focus());
  }

  function cancelDelete() {
    setTarget(undefined);
    requestAnimationFrame(() => trigger.current?.focus());
  }

  async function confirmDelete() {
    if (!target || deleting) return;
    setDeleting(true);
    setDeleteFailed(false);
    try {
      await removeSubmission(projectId, target.id);
      setTarget(undefined);
      load(query.form && data?.total === 1 ? { page: 1 } : { ...query });
    } catch {
      setDeleteFailed(true);
    } finally {
      setDeleting(false);
    }
  }

  const { username } = useParams();
  const title = t('Phản hồi biểu mẫu', 'Form submissions');
  const projectTitle = usePortfolioStore((s) => s.portfolios.find((p) => p._id === projectId)?.title);
  const pages = data ? Math.ceil(data.total / data.pageSize) : 0;
  return (
    <DashboardLayout
      breadcrumbs={[
        {
          label: projectTitle ?? t('Dự án', 'Project'),
          to: '/' + username + '/dashboard/portfolios/' + projectId,
        },
        { label: title },
      ]}
    >
      <PageHeader title={title} headingRef={heading}>
        <Button variant="outline" disabled={!data && !error} onClick={() => load({ ...query, page: 1 })}>
          <RefreshCw size={15} aria-hidden /> {t('Làm mới', 'Refresh')}
        </Button>
      </PageHeader>
      {error ? (
        <ErrorState
          message={
            error === 'unavailable'
              ? t(
                  'Dự án không tồn tại hoặc bạn không có quyền xem phản hồi.',
                  'Project unavailable or access denied.',
                )
              : t(
                  'Không tải được phản hồi. Hãy kiểm tra kết nối và làm mới.',
                  'Could not load submissions. Check your connection and refresh.',
                )
          }
        />
      ) : !data ? (
        <LoadingState label={t('Đang tải phản hồi…', 'Loading submissions…')} />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] pb-4">
            <FormFilter
              forms={data.forms}
              selected={query.form}
              onChange={(form) => load({ page: 1, form })}
            />
            <span role="status" className={`${muted} tabular-nums`}>
              {data.total} {t('phản hồi', data.total === 1 ? 'submission' : 'submissions')}
            </span>
          </div>
          {!data.items.length && (
            <div className="mt-6">
              <EmptyState
                title={t('Chưa có phản hồi', 'No submissions yet')}
                description={
                  !query.form
                    ? t(
                        'Thêm biểu mẫu vào trang rồi xuất bản. Khi khách gửi biểu mẫu, bạn sẽ thấy phản hồi ở đây.',
                        'Publish a page with a form. When a visitor submits it, their response will appear here.',
                      )
                    : undefined
                }
                action={
                  query.form && (
                    <Button variant="outline" onClick={() => load({ page: 1 })}>
                      {t('Xem tất cả', 'Show all forms')}
                    </Button>
                  )
                }
              />
            </div>
          )}
          <ul className="divide-y divide-[var(--color-border)]">
            {data.items.map((item) => {
              const open = expanded === item.id;
              const preview = item.fields
                .slice(0, 2)
                .map(({ value }) => display(value, vi).slice(0, 120))
                .join(' · ');
              return (
                <li key={item.id}>
                  <Button
                    className="grid w-full grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 px-2 py-4 text-left transition-colors hover:bg-[var(--color-surface)] sm:grid-cols-[1fr_auto_auto]"
                    aria-expanded={open}
                    aria-controls={open ? item.id : undefined}
                    onClick={() => setExpanded(open ? undefined : item.id)}
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">
                        {item.formName} <span className={`font-normal ${muted}`}>· {item.pageTitle}</span>
                      </span>
                      <span className="mt-1 block truncate">{preview}</span>
                    </span>
                    <time
                      dateTime={item.createdAt}
                      className={`col-start-1 text-xs tabular-nums sm:col-start-2 ${muted}`}
                    >
                      {time.format(new Date(item.createdAt))}
                    </time>
                    <ChevronDown
                      size={16}
                      aria-hidden
                      className={`col-start-2 row-span-2 row-start-1 sm:col-start-3 sm:row-span-1 ${open ? 'rotate-180' : ''}`}
                    />
                  </Button>
                  {open && (
                    <div
                      id={item.id}
                      className="bg-[var(--color-surface)] p-4 [overflow-wrap:anywhere] sm:px-6"
                    >
                      <dl className="grid gap-4">
                        {item.fields.map(({ name, label, value }) => (
                          <div
                            key={name}
                            className="grid gap-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] sm:gap-4"
                          >
                            <dt className={muted}>{label}</dt>
                            <dd className="whitespace-pre-wrap">{display(value, vi)}</dd>
                          </div>
                        ))}
                      </dl>
                      {!item.fields.length && (
                        <p className={muted}>
                          {t('Khách để trống mọi trường.', 'The visitor left all fields blank.')}
                        </p>
                      )}
                      <Button
                        variant="destructive"
                        className="mt-4"
                        onClick={(event) => {
                          trigger.current = event.currentTarget;
                          setDeleteFailed(false);
                          setTarget(item);
                        }}
                      >
                        <Trash2 size={15} aria-hidden /> {t('Xóa phản hồi', 'Delete submission')}
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {pages > 1 && (
            <nav
              aria-label={t('Phân trang', 'Pagination')}
              className="mt-5 flex items-center justify-between border-t border-[var(--color-border)] pt-3"
            >
              <Button
                variant="outline"
                disabled={data.page <= 1}
                onClick={() => load({ ...query, page: data.page - 1 })}
              >
                <ChevronLeft size={16} aria-hidden /> {t('Trước', 'Previous')}
              </Button>
              <span className="tabular-nums">
                {data.page} / {pages}
              </span>
              <Button
                variant="outline"
                disabled={data.page >= pages}
                onClick={() => load({ ...query, page: data.page + 1 })}
              >
                {t('Sau', 'Next')} <ChevronRight size={16} aria-hidden />
              </Button>
            </nav>
          )}
        </>
      )}
      {target && (
        <ConfirmDialog
          title={t('Xóa phản hồi?', 'Delete submission?')}
          destructive
          busy={deleting}
          onCancel={cancelDelete}
          onConfirm={confirmDelete}
          description={
            <>
              {target.formName} · {time.format(new Date(target.createdAt))}.{' '}
              {t('Bạn không thể hoàn tác thao tác này.', 'This cannot be undone.')}
            </>
          }
          error={
            deleteFailed
              ? t(
                  'Xóa thất bại. Hãy làm mới danh sách rồi thử lại.',
                  'Delete failed. Refresh the list and try again.',
                )
              : undefined
          }
          cancelLabel={t('Hủy', 'Cancel')}
          confirmLabel={deleting ? t('Đang xóa…', 'Deleting…') : t('Xóa vĩnh viễn', 'Delete permanently')}
        />
      )}
    </DashboardLayout>
  );
}
