import { useCallback, useEffect, useRef, useState } from 'react';
import type { ProjectDesign, DesignState } from '@cms/layout-core/design';
import { formError } from '../collections/collection.service';
import api from '../../services/api';

const initial: ProjectDesign = { components: [], theme: {} };
export function useProjectDesign(projectId: string) {
  const url = '/portfolios/' + projectId + '/design';
  const [record, setRecord] = useState<{ url: string; data: DesignState }>();
  const state = record?.url === url ? record.data : undefined;
  const [changes, setChanges] = useState<ProjectDesign>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [request, refresh] = useState(0);
  const lock = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    setRecord(undefined);
    setError('');
    api
      .get<DesignState>(url, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) {
          setRecord({ url, data });
          setChanges(undefined);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(formError(err).message);
      });
    return () => controller.abort();
  }, [url, request]);
  const dirty = !!changes;
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const design = changes ?? state?.draft ?? state?.published ?? initial;
  const write = useCallback(
    async (publish: boolean, next?: ProjectDesign) => {
      if (!state || lock.current || (publish && (changes || !state.draft))) return false;
      setBusy(true);
      lock.current = true;
      setError('');
      try {
        const { revision } = state;
        const result = publish
          ? await api.post<DesignState>(url + '/publish', { revision })
          : await api.put<DesignState>(url + '/draft', { revision, design: next ?? design });
        setRecord({ url, data: result.data });
        setChanges(undefined);
        return true;
      } catch (err) {
        setError(formError(err).message);
        return false;
      } finally {
        setBusy(false);
        lock.current = false;
      }
    },
    [url, state, changes, design],
  );
  return { design, edit: setChanges, write, state, busy, error, dirty, reload: () => refresh((n) => n + 1) };
}
export type DesignSession = ReturnType<typeof useProjectDesign>;
