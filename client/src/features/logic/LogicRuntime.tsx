import { Fragment, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { draftSignature, type PageLogic } from '@cms/layout-core/logic';
import api from '../../services/api';
import { useAlertStore } from '../../store/alertStore';
import { useUIStore } from '../../store/uiStore';
import { useBlockLink } from '../../components/blocks/useBlockLink';
import { formError } from '../collections/collection.service';
import { Scope } from '../dynamic/useList';
import { execute, initialState, type Trace, type LogicEvent } from './engine';
import { LogicDebugger } from './LogicDebugger';
import { LogicContext } from './runtime';

export function LogicRuntime({
  logic,
  debug,
  children,
}: {
  logic: PageLogic;
  debug: boolean;
  children: ReactNode;
}) {
  const lists = useContext(Scope);
  const { portfolioId, pageId } = useParams();
  const navigate = useNavigate();
  const resolveLink = useBlockLink();
  const vi = useUIStore((s) => s.language === 'vi');
  const [view, setView] = useState(() => initialState(logic));
  const state = useRef(view);
  const [trace, setTrace] = useState<Trace[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const live = useRef(false);
  const pending = useRef<LogicEvent | undefined>(undefined);
  const events = useMemo(() => {
    const ids = new Map<string, 'click' | 'change'>();
    for (const flow of logic.flows)
      if (flow.blockId && (flow.trigger === 'click' || flow.trigger === 'change'))
        ids.set(flow.blockId, flow.trigger);
    return ids;
  }, [logic]);
  function reset() {
    if (running.current) return;
    state.current = initialState(logic, state.current.generation + 1);
    setView(state.current);
    setTrace([]);
    setError('');
    void dispatch({ trigger: 'load' });
  }
  async function dispatch(event: LogicEvent) {
    if (!live.current) return;
    if (running.current) {
      if (event.trigger === 'change') pending.current = event;
      return;
    }
    running.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await execute(logic, state.current, event, {
        active: () => live.current,
        async refresh(id) {
          const list = lists?.lists.get(id);
          if (!list || !lists || !(await lists.update(id, { ...list.state, page: undefined })))
            throw Error(vi ? 'Không tải lại được danh sách.' : 'Could not refresh list.');
        },
        navigate(path) {
          if (path.startsWith('#')) {
            const element = document.getElementById(path.slice(1));
            if (!element) throw Error(vi ? 'Không tìm thấy điểm neo.' : 'Anchor unavailable.');
            element.scrollIntoView({ block: 'start' });
            return;
          }
          const { href } = resolveLink(path);
          if (!href) throw Error('Page URL unavailable');
          if (debug) {
            window.open(href, '_blank', 'noopener,noreferrer');
          } else navigate(href);
        },
        async draft(flow, step, values) {
          if (!debug || !portfolioId || !pageId || !step.collectionId)
            throw Error(
              vi
                ? 'Chỉ chủ dự án có thể tạo bản nháp trong Xem trước.'
                : 'Only the owner can create drafts in Preview.',
            );
          const alerts = useAlertStore.getState();
          const confirmed = await alerts.showConfirm(
            vi
              ? 'Tạo một Entry nháp thật từ các biến đã chọn trong luồng “' + flow.name + '”?'
              : 'Create a real draft Entry from the mapped values in “' + flow.name + '”?',
          );
          if (!confirmed || !live.current)
            throw Error(vi ? 'Đã hủy tạo bản nháp.' : 'Draft creation cancelled.');
          try {
            const { data } = await api.post<{ entryId: string }>(
              '/projects/' + portfolioId + '/pages/' + pageId + '/logic/draft',
              {
                flowId: flow.id,
                stepId: step.id,
                expected: draftSignature(step),
                values,
              },
            );
            alerts.showAlert(vi ? 'Đã tạo Entry nháp.' : 'Draft Entry created.', 'success');
            return data.entryId;
          } catch (e) {
            throw Error(formError(e).message, { cause: e });
          }
        },
      });
      if (!live.current) return;
      state.current = result.state;
      setView(result.state);
      if (debug) setTrace((prev) => [...prev, ...result.trace].slice(-60));
      if (result.failure) setError(result.failure);
    } finally {
      running.current = false;
      if (live.current) {
        setBusy(false);
        const next = pending.current;
        pending.current = undefined;
        if (next) void dispatch(next);
      }
    }
  }
  const start = useRef(dispatch);
  useEffect(() => {
    live.current = true;
    const timer = window.setTimeout(() => {
      void start.current({ trigger: 'load' });
    }, 0);
    return () => {
      live.current = false;
      window.clearTimeout(timer);
    };
  }, []);
  return (
    <LogicContext.Provider value={{ state: view, events, dispatch }}>
      {debug && (
        <LogicDebugger
          vi={vi}
          variables={logic.variables}
          values={view.values}
          trace={trace}
          busy={busy}
          onReset={reset}
          flows={logic.flows}
          onRun={(flowId) => void dispatch({ trigger: 'manual', flowId })}
        />
      )}
      {error && (
        <p role="alert" className="px-3 py-2 text-sm">
          {error}
        </p>
      )}
      <Fragment key={view.generation}>{children}</Fragment>
    </LogicContext.Provider>
  );
}
