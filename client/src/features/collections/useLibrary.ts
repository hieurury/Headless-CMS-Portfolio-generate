import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../../services/api';
import { useUIStore } from '../../store/uiStore';
import { collections, formError } from './collection.service';
import type { CollectionDefinition } from './types';
import type { Project } from './projectSources';
import type { Translate } from './formValues';

export function useLibrary(withSummary = false) {
  const vi = useUIStore((s) => s.language === 'vi');
  const t: Translate = (a, b) => (vi ? a : b);
  const { username } = useParams();
  const root = '/' + username + '/dashboard/collections';
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    withSummary: boolean;
    types?: CollectionDefinition[];
    error?: string;
  }>();
  const latest = result?.withSummary === withSummary ? result : undefined;
  const setTypes = (types: CollectionDefinition[]) => setResult({ withSummary, types });
  const [projects, setProjects] = useState<Project[]>();
  const [projectError, setProjectError] = useState('');
  function retry() {
    setResult(undefined);
    setProjects(undefined);
    setProjectError('');
    setAttempt((n) => n + 1);
  }

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    // Re-read the summary after returning from create or edit via the same route.
    collections
      .list(withSummary, signal)
      .then((types) => {
        if (!signal.aborted) setResult({ withSummary, types });
      })
      .catch((e) => {
        if (!signal.aborted) setResult({ withSummary, error: formError(e).message });
      });
    return () => controller.abort();
  }, [attempt, withSummary]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    api
      .get<Project[]>('/projects', { signal })
      .then((res) => {
        if (!signal.aborted) setProjects(res.data);
      })
      .catch((e) => {
        if (!signal.aborted) setProjectError(formError(e).message);
      });
    return () => controller.abort();
  }, [attempt]);

  return {
    root,
    t,
    types: latest?.types,
    setTypes,
    projects,
    setProjects,
    typeError: latest?.error,
    projectError,
    retry,
  };
}

export function collectionUrl(root: string, type: CollectionDefinition) {
  return root + (type.kind === 'blog' ? '/blog' : '') + '?collectionId=' + encodeURIComponent(type.id);
}
