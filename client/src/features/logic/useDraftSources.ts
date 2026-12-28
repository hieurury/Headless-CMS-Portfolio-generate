import { useEffect, useState } from 'react';
import type { LogicVariable, Step } from '@cms/layout-core/logic';
import type { DynamicSource } from '../dynamic/model';
import { sources } from '../dynamic/service';

export type Action = Extract<Step, { kind: 'createDraft' }>;

// Multiple data steps share one lookup. Pages without writes don't need the source index.
export function useDraftSources(projectId: string, enabled: boolean) {
  const [items, setItems] = useState<DynamicSource[]>();
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const request = new AbortController();
    sources(projectId, request.signal)
      .then((rows) => {
        if (request.signal.aborted) return;
        setItems(
          rows
            .filter((source) => source.kind === 'custom')
            .map((source) => ({
              ...source,
              fields: source.fields.filter((field) => field.id !== '$id' && !field.key.includes('.')),
            })),
        );
      })
      .catch(() => {
        if (!request.signal.aborted) setError(true);
      });
    return () => request.abort();
  }, [projectId, enabled, attempt]);
  function retry() {
    setError(false);
    setAttempt((n) => n + 1);
  }
  return { items, error, retry };
}

export function invalidMapping(action: Action, variables: LogicVariable[], items: DynamicSource[]) {
  const source = items.find((item) => item.collectionId === action.collectionId);
  return (
    !source ||
    action.fields.some((mapping) => {
      const field = source.fields.find((item) => item.id === mapping.fieldId);
      const variable = variables.find((item) => item.id === mapping.variableId);
      return (
        !field || !variable || typeof variable.initial !== (field.type === 'text' ? 'string' : field.type)
      );
    })
  );
}
