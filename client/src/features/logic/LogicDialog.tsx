import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Braces, Plus, Trash2, X } from 'lucide-react';
import type { PageLayout } from '@cms/layout-core/layout';
import { logicIssues, logicTargets, type Flow, type PageLogic, type Step } from '@cms/layout-core/logic';
import { Button, Combobox, Dialog, IconButton, Input, ScrollArea, Select } from '../../components/ui';
import { useUIStore } from '../../store/uiStore';
import { invalidMapping, useDraftSources } from './useDraftSources';
import { Field, Reference, ScalarField } from './LogicFields';
import { initialValue, type ValueType } from './variables';
import { StepEditor } from './StepEditor';

interface Props {
  layout: PageLayout;
  projectId: string;
  selectedId: string | null;
  onApply: (logic: PageLogic | undefined) => void;
  onClose: () => void;
  onQuiz: () => void;
}

const empty: PageLogic = { variables: [], flows: [] };
const secondary =
  'inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md px-2.5 font-medium hover:bg-[var(--color-surface-2)] disabled:opacity-40';
const primary =
  'inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md px-3 font-medium bg-[var(--color-text)] text-[var(--color-bg)] disabled:opacity-50';

function nextName(prefix: string, items: { name: string }[]) {
  const used = new Set(items.map((item) => item.name.trim().toLowerCase()));
  let n = 1;
  while (used.has((prefix + ' ' + n).toLowerCase())) n++;
  return prefix + ' ' + n;
}

function move<T>(items: T[], index: number, direction: number) {
  const result = items.slice();
  const [item] = result.splice(index, 1);
  result.splice(index + direction, 0, item);
  return result;
}

function Variables({ logic, onChange }: { logic: PageLogic; onChange: (next: PageLogic) => void }) {
  const vi = useUIStore((s) => s.language === 'vi');
  const { variables } = logic;
  const label = vi ? 'Tên biến' : 'Variable name';
  const type = vi ? 'Kiểu' : 'Type';
  const initial = vi ? 'Giá trị ban đầu' : 'Initial value';
  function add() {
    onChange({
      ...logic,
      variables: [
        ...variables,
        { id: crypto.randomUUID(), name: nextName(vi ? 'Biến' : 'Variable', variables), initial: 0 },
      ],
    });
  }
  return (
    <section className="grid gap-3">
      <header className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-sm">{vi ? 'Biến của trang' : 'Page variables'}</h3>
        <Button disabled={variables.length >= 32} className={secondary} onClick={add}>
          <Plus size={15} />
          {vi ? 'Thêm biến' : 'Add variable'}
        </Button>
      </header>
      <p className="leading-relaxed text-[var(--color-text-muted)]">
        {vi
          ? 'Biến lưu trạng thái khi khách tương tác với trang, ví dụ số điểm trong quiz. Dùng tên riêng cho mỗi biến.'
          : 'Variables hold state during a visit, such as a quiz score. Give every variable a unique name.'}
      </p>
      <ul className="divide-y divide-[var(--color-border)]">
        {variables.map((item, index) => {
          function update(next: typeof item) {
            onChange({ ...logic, variables: variables.map((v) => (v.id === next.id ? next : v)) });
          }
          return (
            <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 py-3">
              <div className="grid gap-2 sm:grid-cols-[1.25fr_1fr_1fr]">
                <Field label={label}>
                  <Input
                    aria-label={label + ' ' + (index + 1)}
                    value={item.name}
                    maxLength={50}
                    onChange={(event) => update({ ...item, name: event.target.value })}
                  />
                </Field>
                <Field label={type}>
                  <Select
                    label={type + ' ' + (index + 1)}
                    value={typeof item.initial}
                    onValueChange={(kind) => {
                      if (typeof item.initial !== kind)
                        update({ ...item, initial: initialValue(kind as ValueType) });
                    }}
                    options={[
                      { value: 'number', label: vi ? 'Số' : 'Number' },
                      { value: 'string', label: vi ? 'Văn bản' : 'Text' },
                      { value: 'boolean', label: vi ? 'Đúng/sai' : 'Boolean' },
                    ]}
                  />
                </Field>
                <ScalarField
                  label={initial}
                  value={item.initial}
                  onChange={(value) => update({ ...item, initial: value })}
                />
              </div>
              <IconButton
                className="mt-5"
                title={(vi ? 'Xóa biến ' : 'Delete variable ') + item.name}
                onClick={() => onChange({ ...logic, variables: variables.filter((v) => v.id !== item.id) })}
              >
                <Trash2 size={15} />
              </IconButton>
            </li>
          );
        })}
      </ul>
      {!!variables.length && (
        <p className="text-[var(--color-text-muted)]">
          {vi
            ? 'Khi đổi tên, hãy sửa cả tên bên trong {{…}} ở bước đổi nội dung chữ.'
            : 'When renaming, also update {{…}} in text actions.'}
        </p>
      )}
    </section>
  );
}

export function LogicDialog({ layout, projectId, selectedId, onApply, onClose, onQuiz }: Props) {
  const vi = useUIStore((s) => s.language === 'vi');
  const [logic, setLogic] = useState(layout.logic ?? empty);
  const { variables, flows } = logic;
  const [active, select] = useState(
    () => flows.find((item) => item.blockId === selectedId)?.id ?? flows[0]?.id ?? '',
  );
  const [confirm, setConfirm] = useState(false);
  const targets = useMemo(() => logicTargets(layout), [layout]);
  const focused = targets.find((item) => item.id === selectedId);
  const index = flows.findIndex((item) => item.id === active);
  const flow = flows[index];
  const steps = flows.flatMap((item) => item.steps);
  const writes = steps.filter((step) => step.kind === 'createDraft');
  const lookup = useDraftSources(projectId, !!writes.length);
  const value = flows.length || variables.length ? logic : undefined;
  const dirty = JSON.stringify(logic) !== JSON.stringify(layout.logic ?? empty);
  const issues = logicIssues({ ...layout, logic: value });
  if (writes.length) {
    const items = lookup.items;
    if (lookup.error)
      issues.push(
        vi ? 'Kiểm tra lại nguồn dữ liệu ở bước tạo bản nháp.' : 'Check the data source in the draft step.',
      );
    else if (!items) issues.push(vi ? 'Đang kiểm tra nguồn dữ liệu…' : 'Checking data sources…');
    else if (writes.some((step) => invalidMapping(step, variables, items)))
      issues.push(
        vi
          ? 'Chọn lại nguồn, trường hoặc biến cùng kiểu ở bước tạo bản nháp.'
          : 'Check collection, fields and variable types in draft steps.',
      );
  }
  const title = vi ? 'Hành vi của trang' : 'Page logic';
  const addLabel = vi ? 'Thêm luồng' : 'Add flow';
  const variableLabel = (vi ? 'Biến' : 'Variables') + ' (' + variables.length + ')';
  const nameLabel = vi ? 'Tên luồng' : 'Flow name';
  const triggerLabel = vi ? 'Sự kiện' : 'Trigger';
  const quizLabel = vi ? 'Chèn quiz' : 'Insert quiz';
  const triggers = {
    click: vi ? 'Nhấn vào khối' : 'Click',
    change: vi ? 'Thay đổi giá trị' : 'Change',
    load: vi ? 'Tải trang' : 'Page load',
    manual: vi ? 'Thủ công' : 'Manual',
  };
  const blocked = steps.length >= 128 || flows.length >= 32;
  function addFlow() {
    const next: Flow = {
      id: crypto.randomUUID(),
      name: nextName(vi ? 'Luồng' : 'Flow', flows),
      ...(focused?.click || focused?.change
        ? { trigger: focused.click ? 'click' : 'change', blockId: focused.id }
        : { trigger: 'click' }),
      steps: [],
    };
    setLogic({ ...logic, flows: [...flows, next] });
    select(next.id);
  }
  function update(next: Flow) {
    setLogic({ ...logic, flows: flows.map((item) => (item.id === next.id ? next : item)) });
  }
  function edit(steps: Step[]) {
    update({ ...flow, steps });
  }
  function changeTrigger(trigger: Flow['trigger']) {
    if (trigger === flow.trigger) return;
    const next = { ...flow, trigger };
    delete next.blockId;
    if ((trigger === 'click' || trigger === 'change') && focused?.[trigger]) next.blockId = focused.id;
    update(next);
  }
  function removeFlow() {
    setLogic({ ...logic, flows: flows.filter((item) => item.id !== flow.id) });
    select(flows[index + 1]?.id ?? flows[index - 1]?.id ?? '');
  }
  function clearAll() {
    setLogic(empty);
    select('');
    setConfirm(false);
  }
  function apply() {
    if (issues.length) return;
    onApply(value);
    onClose();
  }
  return (
    <Dialog
      title={title}
      onClose={onClose}
      className="flex flex-col overflow-hidden w-[min(960px,96vw)] h-[min(760px,92dvh)]"
    >
      <header className="flex flex-wrap items-center gap-2 px-4 py-3 border-b border-[var(--color-border)]">
        <h2 className="mr-auto font-semibold text-base">{title}</h2>
        <Button className={secondary} disabled={dirty} onClick={onQuiz}>
          <Plus size={14} />
          {quizLabel}
        </Button>
        <IconButton title={vi ? 'Đóng' : 'Close'} onClick={onClose}>
          <X size={16} />
        </IconButton>
      </header>
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <div className="flex gap-2 px-4 py-2 border-b border-[var(--color-border)] md:hidden">
          <Combobox
            label={vi ? 'Chọn biến hoặc luồng' : 'Choose variables or a flow'}
            value={active}
            onValueChange={select}
            options={[
              { value: '', label: variableLabel },
              ...flows.map((item) => ({ value: item.id, label: item.name || nameLabel })),
            ]}
          />
          <IconButton className="shrink-0" title={addLabel} onClick={addFlow} disabled={blocked}>
            <Plus size={16} />
          </IconButton>
        </div>
        <aside className="hidden md:flex w-[220px] shrink-0 flex-col border-r border-[var(--color-border)]">
          <ScrollArea
            className="flex-1"
            viewportClassName="p-3"
            aria-label={vi ? 'Biến và luồng' : 'Variables and flows'}
          >
            <Button
              aria-pressed={!flow}
              onClick={() => select('')}
              className={secondary + ' w-full !justify-start aria-pressed:bg-[var(--color-surface-2)]'}
            >
              <Braces size={15} />
              {variableLabel}
            </Button>
            <div className="mt-4 flex items-center justify-between px-2 py-1">
              <h3 className="font-semibold">
                {vi ? 'Luồng' : 'Flows'} ({flows.length}/32)
              </h3>
            </div>
            {flows.map((item) => (
              <Button
                key={item.id}
                onClick={() => select(item.id)}
                aria-pressed={item.id === active}
                className="grid w-full text-left rounded-md gap-0.5 px-2 py-2 hover:bg-[var(--color-surface-2)] aria-pressed:bg-[var(--color-surface-3)]"
              >
                <span className="truncate font-medium">{item.name || nameLabel}</span>
                <span className="text-[var(--color-text-muted)]">
                  {triggers[item.trigger]} · {item.steps.length} {vi ? 'bước' : 'steps'}
                </span>
              </Button>
            ))}
            <Button onClick={addFlow} disabled={blocked} className={secondary + ' w-full !justify-start'}>
              <Plus size={15} />
              {addLabel}
            </Button>
          </ScrollArea>
        </aside>
        <ScrollArea
          key={active}
          className="flex-1"
          viewportClassName="p-4 sm:p-5"
          aria-label={flow?.name || variableLabel}
        >
          {!flow ? (
            <>
              <Variables logic={logic} onChange={setLogic} />
              {!flows.length && (
                <section className="mt-4 grid gap-2 border-t border-[var(--color-border)] pt-5">
                  <h3 className="font-semibold text-sm">
                    {vi ? 'Tạo luồng đầu tiên' : 'Create your first flow'}
                  </h3>
                  <p className="leading-relaxed text-[var(--color-text-muted)]">
                    {vi
                      ? 'Chọn một sự kiện, chẳng hạn nhấn nút, rồi thêm các bước theo thứ tự. Chèn quiz để thử một ví dụ có thể chỉnh sửa.'
                      : 'Choose a trigger, such as a button click, then add steps in order. Insert a quiz to try an editable example.'}
                  </p>
                  <Button onClick={addFlow} className={primary + ' justify-self-start'}>
                    {vi ? 'Tạo luồng' : 'Create flow'}
                  </Button>
                </section>
              )}
            </>
          ) : (
            <>
              <div className="flex gap-2 items-end">
                <div className="flex-1 min-w-0">
                  <Field label={nameLabel}>
                    <Input
                      aria-label={nameLabel}
                      value={flow.name}
                      maxLength={50}
                      onChange={(event) => update({ ...flow, name: event.target.value })}
                    />
                  </Field>
                </div>
                <IconButton
                  title={vi ? 'Chuyển luồng lên' : 'Move flow up'}
                  disabled={!index}
                  className="disabled:opacity-30"
                  onClick={() => setLogic({ ...logic, flows: move(flows, index, -1) })}
                >
                  <ArrowUp size={15} />
                </IconButton>
                <IconButton
                  title={vi ? 'Chuyển luồng xuống' : 'Move flow down'}
                  disabled={index === flows.length - 1}
                  className="disabled:opacity-30"
                  onClick={() => setLogic({ ...logic, flows: move(flows, index, 1) })}
                >
                  <ArrowDown size={15} />
                </IconButton>
                <IconButton title={vi ? 'Xóa luồng' : 'Delete flow'} onClick={removeFlow}>
                  <Trash2 size={15} />
                </IconButton>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <Field label={triggerLabel}>
                  <Select
                    label={triggerLabel}
                    value={flow.trigger}
                    options={Object.entries(triggers).map(([value, label]) => ({ value, label }))}
                    onValueChange={(value) => changeTrigger(value as Flow['trigger'])}
                  />
                </Field>
                {(flow.trigger === 'click' || flow.trigger === 'change') && (
                  <Reference
                    label={vi ? 'Khối kích hoạt' : 'Trigger block'}
                    value={flow.blockId ?? ''}
                    items={targets.filter((item) => (flow.trigger === 'click' ? item.click : item.change))}
                    onChange={(blockId) => update({ ...flow, blockId })}
                    empty={
                      flow.trigger === 'click'
                        ? vi
                          ? 'Thêm nút hoặc liên kết trên trang.'
                          : 'Add a button or link to the page.'
                        : vi
                          ? 'Thêm một trường nhập trên trang.'
                          : 'Add an input to the page.'
                    }
                  />
                )}
                {flow.trigger === 'manual' && (
                  <p className="self-center text-[var(--color-text-muted)]">
                    {vi
                      ? 'Chạy từ luồng khác bằng bước Gọi luồng khác.'
                      : 'Use a Call flow action to run this flow.'}
                  </p>
                )}
              </div>
              <h3 className="mt-6 border-b border-[var(--color-border)] pb-2 font-semibold">
                {vi ? 'Các bước' : 'Steps'} ({flow.steps.length}/32)
              </h3>
              <ol className="divide-y divide-[var(--color-border)]">
                {flow.steps.map((step, i) => (
                  <StepEditor
                    key={step.id}
                    index={i}
                    step={step}
                    flow={flow}
                    logic={logic}
                    targets={targets}
                    lookup={lookup}
                    onMove={(direction) => edit(move(flow.steps, i, direction))}
                    onRemove={() => edit(flow.steps.filter((item) => item.id !== step.id))}
                    onChange={(next) => edit(flow.steps.map((item) => (item.id === next.id ? next : item)))}
                  />
                ))}
              </ol>
              <Button
                className={secondary + ' mt-2 border border-[var(--color-border)]'}
                disabled={flow.steps.length >= 32 || steps.length >= 128}
                onClick={() =>
                  edit([
                    ...flow.steps,
                    {
                      id: crypto.randomUUID(),
                      kind: 'set',
                      variableId: variables[0]?.id ?? '',
                      value: variables[0]?.initial ?? '',
                    },
                  ])
                }
              >
                <Plus size={15} />
                {vi ? 'Thêm bước' : 'Add step'}
              </Button>
            </>
          )}
        </ScrollArea>
      </div>
      <footer className="grid gap-2 border-t border-[var(--color-border)] p-3 sm:px-4">
        {issues.length > 0 && (
          <ScrollArea viewportClassName="max-h-[12dvh]">
            <ul role="alert" className="text-[var(--color-error)] break-words">
              {issues.map((issue, i) => (
                <li key={i}>{issue}</li>
              ))}
            </ul>
          </ScrollArea>
        )}
        {dirty && (
          <p className="text-[var(--color-text-muted)]">
            {vi
              ? 'Áp dụng và lưu nháp để giữ thay đổi. Áp dụng trước khi chèn quiz.'
              : 'Apply and save the draft to keep changes. Apply before inserting a quiz.'}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-1.5">
          {confirm ? (
            <div className="flex flex-wrap items-center gap-2">
              <span>{vi ? 'Gỡ toàn bộ biến và luồng?' : 'Remove all variables and flows?'}</span>
              <Button className={secondary} onClick={() => setConfirm(false)}>
                {vi ? 'Giữ lại' : 'Keep'}
              </Button>
              <Button className={secondary + ' text-[var(--color-error)]'} onClick={clearAll}>
                {vi ? 'Gỡ hết' : 'Remove all'}
              </Button>
            </div>
          ) : (
            value && (
              <Button className={secondary} onClick={() => setConfirm(true)}>
                {vi ? 'Gỡ tất cả' : 'Remove all'}
              </Button>
            )
          )}
          <Button className={secondary + ' ml-auto'} onClick={onClose}>
            {vi ? 'Hủy' : 'Cancel'}
          </Button>
          <Button className={primary} disabled={!!issues.length || confirm} onClick={apply}>
            {vi ? 'Áp dụng' : 'Apply'}
          </Button>
        </div>
      </footer>
    </Dialog>
  );
}
