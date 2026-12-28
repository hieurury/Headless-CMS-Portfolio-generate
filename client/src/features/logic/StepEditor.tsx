import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import type { Condition, Flow, LogicVariable, PageLogic, Step, logicTargets } from '@cms/layout-core/logic';
import { IconButton, Input, Select, Switch, Textarea } from '../../components/ui';
import { useUIStore } from '../../store/uiStore';
import { initialValue } from './variables';
import type { useDraftSources } from './useDraftSources';
import { DraftSettings } from './DraftSettings';
import { Field, Reference, ScalarField, VariableRef } from './LogicFields';

const actions: Record<Step['kind'], [string, string]> = {
  set: ['Gán giá trị', 'Set variable'],
  add: ['Cộng vào biến số', 'Add to number'],
  toggle: ['Đảo giá trị đúng/sai', 'Toggle boolean'],
  capture: ['Lấy giá trị vừa nhập', 'Capture input'],
  show: ['Hiện khối', 'Show block'],
  hide: ['Ẩn khối', 'Hide block'],
  text: ['Đổi nội dung chữ', 'Change text'],
  refresh: ['Tải lại danh sách', 'Refresh list'],
  navigate: ['Đi đến liên kết', 'Navigate'],
  call: ['Gọi luồng khác', 'Call flow'],
  reset: ['Đặt lại', 'Reset'],
  createDraft: ['Tạo bản nháp Entry', 'Create Entry draft'],
};

function replaceAction({ id, when }: Step, kind: Step['kind']): Step {
  const base = { id, ...(when && { when }) };
  switch (kind) {
    case 'set':
      return { ...base, kind, variableId: '', value: '' };
    case 'add':
      return { ...base, kind, variableId: '', value: 1 };
    case 'capture':
    case 'toggle':
      return { ...base, kind, variableId: '' };
    case 'hide':
    case 'show':
    case 'refresh':
      return { ...base, kind, blockId: '' };
    case 'text':
      return { ...base, kind, blockId: '', value: '' };
    case 'navigate':
      return { ...base, kind, path: '' };
    case 'call':
      return { ...base, kind, flowId: '' };
    case 'createDraft':
      return { ...base, kind, collectionId: '', fields: [] };
    case 'reset':
      return { ...base, kind };
  }
}

function ConditionEditor({
  variables,
  condition,
  onChange,
}: {
  variables: LogicVariable[];
  condition?: Condition;
  onChange: (next?: Condition) => void;
}) {
  const vi = useUIStore((s) => s.language === 'vi');
  const label = vi ? 'Chỉ chạy khi' : 'Only run when';
  const operator = vi ? 'So sánh' : 'Compare';
  const choose = (v?: LogicVariable) =>
    onChange({ variableId: v?.id ?? '', op: 'eq', value: v?.initial ?? '' });
  const variable = variables.find((item) => item.id === condition?.variableId);
  const mismatch = condition && variable && typeof condition.value !== typeof variable.initial;
  return (
    <div className="grid gap-2">
      <label className="inline-flex items-center gap-2 min-h-7 justify-self-start cursor-pointer">
        <Switch
          label={label}
          checked={!!condition}
          onCheckedChange={(checked) => (checked ? choose(variables[0]) : onChange())}
        />
        {label}
      </label>
      {condition && (
        <>
          <div className="grid gap-2 sm:grid-cols-3">
            <VariableRef variables={variables} value={condition.variableId} onChange={choose} />
            <Field label={operator}>
              <Select
                label={operator}
                value={condition.op}
                options={[
                  { value: 'eq', label: vi ? 'Bằng' : 'Equals' },
                  { value: 'ne', label: vi ? 'Khác' : 'Not equal' },
                  ...(typeof variable?.initial === 'number'
                    ? [
                        { value: 'gt', label: vi ? 'Lớn hơn' : 'Greater than' },
                        { value: 'gte', label: vi ? 'Lớn hơn hoặc bằng' : 'At least' },
                        { value: 'lt', label: vi ? 'Nhỏ hơn' : 'Less than' },
                        { value: 'lte', label: vi ? 'Nhỏ hơn hoặc bằng' : 'At most' },
                      ]
                    : []),
                ]}
                onValueChange={(op) => onChange({ ...condition, op: op as Condition['op'] })}
              />
            </Field>
            <ScalarField
              label={vi ? 'Giá trị so sánh' : 'Compare with'}
              value={condition.value}
              onChange={(value) => onChange({ ...condition, value })}
            />
          </div>
          {mismatch && (
            <p className="text-[var(--color-error)]">
              {vi ? 'Kiểu dữ liệu đã đổi. Hãy chọn lại biến.' : 'Type changed. Select the variable again.'}
            </p>
          )}
        </>
      )}
    </div>
  );
}

interface Props {
  logic: PageLogic;
  flow: Flow;
  targets: ReturnType<typeof logicTargets>;
  lookup: ReturnType<typeof useDraftSources>;
  step: Step;
  index: number;
  onMove: (direction: number) => void;
  onRemove: () => void;
  onChange: (step: Step) => void;
}

function StepFields({ logic, flow, targets, lookup, step, onChange }: Props) {
  const vi = useUIStore((s) => s.language === 'vi');
  const { variables, flows } = logic;
  switch (step.kind) {
    case 'set':
    case 'add':
    case 'capture':
    case 'toggle': {
      if (step.kind === 'capture' && flow.trigger !== 'change')
        return <p>{vi ? 'Hãy chọn sự kiện thay đổi giá trị.' : 'Choose the change event.'}</p>;
      const type =
        step.kind === 'capture'
          ? targets.find((item) => item.id === flow.blockId)?.change
          : step.kind === 'toggle'
            ? 'boolean'
            : step.kind === 'add'
              ? 'number'
              : undefined;
      const selected = variables.find((item) => item.id === step.variableId);
      return (
        <div className="grid gap-2 sm:grid-cols-2">
          <VariableRef
            variables={variables}
            type={type}
            value={step.variableId}
            onChange={(v) => {
              if (step.kind === 'set') {
                const value =
                  typeof v.initial === typeof step.value
                    ? step.value
                    : initialValue(typeof v.initial as 'string' | 'number' | 'boolean');
                onChange({ ...step, variableId: v.id, value });
              } else onChange({ ...step, variableId: v.id });
            }}
          />
          {step.kind === 'set' && (
            <>
              <ScalarField
                label={vi ? 'Giá trị mới' : 'New value'}
                value={step.value}
                onChange={(value) => onChange({ ...step, value })}
              />
              {selected && typeof selected.initial !== typeof step.value && (
                <p className="text-[var(--color-error)]">
                  {vi
                    ? 'Kiểu dữ liệu đã đổi. Hãy chọn lại biến.'
                    : 'Type changed. Select the variable again.'}
                </p>
              )}
            </>
          )}
          {step.kind === 'add' && (
            <ScalarField
              label={vi ? 'Số cộng thêm' : 'Amount'}
              value={step.value}
              onChange={(value) => {
                if (typeof value === 'number') onChange({ ...step, value });
              }}
            />
          )}
        </div>
      );
    }
    case 'show':
    case 'hide':
    case 'refresh':
    case 'text': {
      const capability = step.kind === 'text' ? 'text' : step.kind === 'refresh' ? 'refresh' : 'visibility';
      const label = vi ? 'Nội dung mới' : 'New text';
      return (
        <>
          <Reference
            label={vi ? 'Khối đích' : 'Target block'}
            value={step.blockId}
            items={targets.filter((item) => item[capability])}
            empty={
              step.kind === 'refresh'
                ? vi
                  ? 'Bật điều khiển cho khách trên một danh sách động.'
                  : 'Enable visitor controls on a dynamic list.'
                : undefined
            }
            onChange={(blockId) => onChange({ ...step, blockId })}
          />
          {step.kind === 'text' && (
            <Field label={label}>
              <Textarea
                aria-label={label}
                rows={2}
                maxLength={1000}
                value={step.value}
                onChange={(event) => onChange({ ...step, value: event.target.value })}
              />
              <span className="text-[var(--color-text-muted)] break-words">
                {vi ? 'Chèn giá trị biến bằng ' : 'Insert a variable with '}
                <code>{'{{' + (variables[0]?.name || (vi ? 'tên biến' : 'name')) + '}}'}</code>
              </span>
            </Field>
          )}
        </>
      );
    }
    case 'navigate': {
      const label = vi ? 'Đường dẫn nội bộ' : 'Site path';
      return (
        <Field label={label}>
          <Input
            aria-label={label}
            placeholder={vi ? '/gioi-thieu hoặc #lien-he' : '/about or #contact'}
            maxLength={200}
            value={step.path}
            onChange={(event) => onChange({ ...step, path: event.target.value })}
          />
        </Field>
      );
    }
    case 'call':
      return (
        <Reference
          label={vi ? 'Luồng thủ công' : 'Manual flow'}
          value={step.flowId}
          items={flows
            .filter((item) => item.trigger === 'manual' && item.id !== flow.id)
            .map((item) => ({ id: item.id, label: item.name }))}
          empty={
            vi ? 'Thêm một luồng khác với sự kiện Thủ công.' : 'Add another flow with the Manual trigger.'
          }
          onChange={(flowId) => onChange({ ...step, flowId })}
        />
      );
    case 'createDraft':
      return <DraftSettings action={step} variables={variables} lookup={lookup} onChange={onChange} />;
    case 'reset':
      return (
        <p className="text-[var(--color-text-muted)]">
          {vi ? 'Khôi phục các biến về giá trị ban đầu.' : 'Restore variables to their initial values.'}
        </p>
      );
  }
}

export function StepEditor(props: Props) {
  const vi = useUIStore((s) => s.language === 'vi');
  const { flow, step, index, onMove, onRemove, onChange } = props;
  const action = (vi ? 'Hành động ' : 'Action ') + (index + 1);
  const order = (label: string) => label + ' ' + (index + 1);
  return (
    <li className="grid min-w-0 gap-3 py-4">
      <div className="flex items-center gap-1.5">
        <span className="text-[var(--color-text-muted)] tabular-nums pr-1">{index + 1}.</span>
        <Select
          label={action}
          value={step.kind}
          options={Object.entries(actions).map(([value, text]) => ({
            value,
            label: text[vi ? 0 : 1],
            disabled:
              (value === 'capture' && flow.trigger !== 'change') ||
              (value === 'createDraft' && flow.trigger !== 'click' && flow.trigger !== 'manual'),
          }))}
          onValueChange={(kind) => {
            if (kind !== step.kind) onChange(replaceAction(step, kind as Step['kind']));
          }}
        />
        <IconButton
          title={order(vi ? 'Di chuyển lên bước' : 'Move up step')}
          disabled={!index}
          onClick={() => onMove(-1)}
          className="shrink-0 disabled:opacity-30"
        >
          <ArrowUp size={15} />
        </IconButton>
        <IconButton
          title={order(vi ? 'Di chuyển xuống bước' : 'Move down step')}
          disabled={index === flow.steps.length - 1}
          onClick={() => onMove(1)}
          className="shrink-0 disabled:opacity-30"
        >
          <ArrowDown size={15} />
        </IconButton>
        <IconButton title={order(vi ? 'Xóa bước' : 'Delete step')} onClick={onRemove} className="shrink-0">
          <Trash2 size={15} />
        </IconButton>
      </div>
      <StepFields {...props} />
      <ConditionEditor
        variables={props.logic.variables}
        condition={step.when}
        onChange={(when) => {
          const next = { ...step };
          if (when) next.when = when;
          else delete next.when;
          onChange(next);
        }}
      />
    </li>
  );
}
