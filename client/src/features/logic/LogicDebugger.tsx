import { useId, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Play, RotateCcw } from 'lucide-react';
import { Button, ScrollArea, Select } from '../../components/ui';

type VarValue = string | number | boolean;
type TraceItem = {
  flow: string;
  step: string;
  before: string;
  after: string;
  status: 'ran' | 'skipped' | 'error';
};
type Props = {
  vi: boolean;
  variables: { id: string; name: string; initial: VarValue }[];
  values: Record<string, VarValue>;
  trace: TraceItem[];
  busy: boolean;
  onReset: () => void;
  flows: { id: string; name: string; trigger: string }[];
  onRun: (id: string) => void;
};

const hasOwn = (o: Record<string, VarValue>, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const statusLabel = (s: TraceItem['status'], vi: boolean) =>
  s === 'ran'
    ? vi
      ? 'Đã chạy'
      : 'Ran'
    : s === 'skipped'
      ? vi
        ? 'Bỏ qua'
        : 'Skipped'
      : vi
        ? 'Lỗi'
        : 'Error';

export function LogicDebugger({ vi, variables, values, trace, busy, onReset, flows, onRun }: Props) {
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const panelId = useId();
  const manualFlows = useMemo(() => flows.filter((f) => f.trigger === 'manual'), [flows]);
  const options = useMemo(() => manualFlows.map((f) => ({ value: f.id, label: f.name })), [manualFlows]);
  const activeId = manualFlows.some((f) => f.id === selectedId) ? selectedId : (manualFlows[0]?.id ?? '');
  const entries = trace.slice(-60);

  return (
    <section
      data-editor-chrome=""
      aria-label={vi ? 'Trình gỡ lỗi logic' : 'Logic debugger'}
      className="w-full border-b border-[var(--color-border)] bg-[var(--color-bg)] text-xs text-[var(--color-text)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5">
        <div className="flex items-center gap-2">
          <Button
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 font-medium text-[var(--color-text)]"
          >
            {open ? (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {vi ? 'Gỡ lỗi logic' : 'Logic debugger'}
          </Button>
          <span
            role="status"
            aria-live="polite"
            className="rounded border border-[var(--color-border)] bg-[var(--color-surface-2)] px-1.5 py-0.5 text-[11px] text-[var(--color-text-muted)]"
          >
            {busy ? (vi ? 'Đang chạy' : 'Running') : vi ? 'Sẵn sàng' : 'Idle'} · {entries.length}
          </span>
        </div>
        <Button
          onClick={onReset}
          disabled={busy}
          className="inline-flex items-center gap-1 text-[var(--color-text)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> {vi ? 'Đặt lại' : 'Reset'}
        </Button>
      </div>
      {open && (
        <div
          id={panelId}
          className="space-y-2 border-t border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 py-2"
        >
          {options.length > 0 ? (
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-44 flex-1">
                <Select
                  label={vi ? 'Luồng thủ công' : 'Manual flow'}
                  value={activeId}
                  options={options}
                  onValueChange={setSelectedId}
                />
              </div>
              <Button
                onClick={() => activeId && onRun(activeId)}
                disabled={busy || !activeId}
                className="inline-flex items-center gap-1 text-[var(--color-text)]"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" /> {vi ? 'Chạy' : 'Run'}
              </Button>
            </div>
          ) : (
            <p className="text-[var(--color-text-muted)]">
              {vi ? 'Không có luồng thủ công' : 'No manual flows'}
            </p>
          )}
          <div>
            <div className="mb-1 font-medium text-[var(--color-text-muted)]">
              {vi ? 'Biến hiện tại' : 'Current variables'}
            </div>
            {variables.length === 0 ? (
              <p className="text-[var(--color-text-muted)]">{vi ? 'Chưa có biến' : 'No variables'}</p>
            ) : (
              <dl className="flex flex-wrap gap-1.5">
                {variables.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center gap-1 rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-0.5"
                  >
                    <dt className="text-[var(--color-text-muted)]">{v.name}:</dt>
                    <dd className="font-mono break-all">
                      {String(hasOwn(values, v.id) ? values[v.id] : v.initial)}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          <div>
            <div className="mb-1 font-medium text-[var(--color-text-muted)]">
              {vi ? 'Nhật ký thực thi' : 'Execution trace'} ({entries.length}/60)
            </div>
            {entries.length === 0 ? (
              <p className="text-[var(--color-text-muted)]">{vi ? 'Chưa có nhật ký' : 'No trace entries'}</p>
            ) : (
              <ScrollArea
                viewportClassName="max-h-48"
                className="rounded border border-[var(--color-border)] bg-[var(--color-bg)]"
              >
                <ol className="divide-y divide-[var(--color-border)]">
                  {entries.map((item, i) => (
                    <li
                      key={`${item.flow}-${item.step}-${i}`}
                      className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5"
                    >
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[var(--color-text-muted)]">#{i + 1}</span>
                        <span className="font-medium">{item.flow}</span>
                        <span className="text-[var(--color-text-muted)]">/ {item.step}</span>
                        <span className="font-mono break-all text-[var(--color-text-muted)]">
                          {item.before} → {item.after}
                        </span>
                      </div>
                      <span
                        className={
                          item.status === 'error'
                            ? 'font-medium text-red-500'
                            : item.status === 'ran'
                              ? 'font-medium text-[var(--color-text)]'
                              : 'text-[var(--color-text-muted)]'
                        }
                      >
                        {statusLabel(item.status, vi)}
                      </span>
                    </li>
                  ))}
                </ol>
              </ScrollArea>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
