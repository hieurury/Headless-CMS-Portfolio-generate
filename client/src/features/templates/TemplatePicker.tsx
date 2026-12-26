import { useEffect, useState } from 'react';
import { File, FileText, Loader2 } from 'lucide-react';
import { Button, Combobox } from '../../components/ui';
import { useUIStore } from '../../store/uiStore';
import { listTemplates, type TemplateSummary } from './service';

interface Props {
  target: 'project' | 'page';
  value: string;
  onChange: (id: string) => void;
  disabled: boolean;
}

export function TemplatePicker({ target, value, onChange, disabled }: Props) {
  const vi = useUIStore((state) => state.language === 'vi');
  const [pages, setPages] = useState<TemplateSummary[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const request = new AbortController();
    listTemplates(request.signal)
      .then((items) => {
        if (!request.signal.aborted) setPages(items.filter((item) => item.kind === 'page'));
      })
      .catch(() => {
        if (!request.signal.aborted) setFailed(true);
      });
    return () => request.abort();
  }, [attempt]);

  const project = target === 'project';
  const label = project ? (vi ? 'Mẫu trang chủ' : 'Homepage template') : vi ? 'Mẫu trang' : 'Page template';
  const blank = project ? (vi ? 'Dự án trống' : 'Blank project') : vi ? 'Trang trống' : 'Blank page';
  const selected = pages?.find((item) => item.id === value);

  return (
    <div className="grid min-w-0 grid-cols-1 gap-1.5 text-xs">
      <span className="font-medium">{label}</span>
      <Combobox
        label={label}
        value={value}
        onValueChange={onChange}
        disabled={disabled || !pages?.length}
        className="min-h-10"
        options={[
          { value: '', label: blank, icon: <File size={15} aria-hidden /> },
          ...(pages ?? []).map((item) => ({
            value: item.id,
            label: item.name,
            icon: <FileText size={15} aria-hidden />,
          })),
        ]}
      />
      <div role="status" className="leading-relaxed text-[var(--color-text-muted)]">
        {failed ? (
          <div className="flex flex-wrap items-center gap-x-2">
            {vi ? 'Không tải được mẫu trang.' : 'Could not load page templates.'}
            <Button
              disabled={disabled}
              className="min-h-8 underline underline-offset-2 text-[var(--color-text)]"
              onClick={() => {
                setFailed(false);
                setAttempt((count) => count + 1);
              }}
            >
              {vi ? 'Thử lại' : 'Retry'}
            </Button>
          </div>
        ) : !pages ? (
          <span className="flex items-center gap-2">
            <Loader2 className="motion-safe:animate-spin" size={14} aria-hidden />
            {vi ? 'Đang tải mẫu…' : 'Loading templates…'}
          </span>
        ) : !pages.length ? (
          <p>
            {vi
              ? 'Chưa có mẫu trang. Bạn có thể lưu một trang làm mẫu trong trình chỉnh sửa.'
              : 'No page templates yet. Save a page as a template in the editor.'}
          </p>
        ) : selected ? (
          <>
            <p className="font-medium text-[var(--color-text)]">
              {selected.blockCount} {vi ? 'khối' : selected.blockCount === 1 ? 'block' : 'blocks'}
              {' · '}
              {vi ? 'Đã lưu' : 'Saved'}{' '}
              <time dateTime={selected.createdAt}>
                {new Date(selected.createdAt).toLocaleDateString(vi ? 'vi-VN' : 'en-US', {
                  dateStyle: 'medium',
                })}
              </time>
            </p>
            <p>
              {vi
                ? 'Trang mới là bản nháp độc lập. Thành phần dùng chung được tách thành khối riêng. Quyền truy cập dữ liệu không được sao chép.'
                : 'The new page is an independent draft. Shared components become local blocks. Data access is not copied.'}
            </p>
            {selected.disconnected > 0 && (
              <p>
                {vi
                  ? `Có ${selected.disconnected} khối cần kết nối lại với nguồn dữ liệu. Các trường sẽ trống cho đến khi bạn kết nối lại.`
                  : `Reconnect ${selected.disconnected} dynamic ${selected.disconnected === 1 ? 'block' : 'blocks'} to a data source. Bound fields start empty.`}
              </p>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
