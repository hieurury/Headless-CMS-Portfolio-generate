import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../../services/api';
import { useUIStore } from '../../store/uiStore';
import { collections, formError } from './collection.service';
import type { CollectionDefinition } from './types';
import type { Project } from './projectSources';
import type { Translate } from './formValues';

export function useLibrary() {
  const vi = useUIStore((s) => s.language === 'vi');
  const t: Translate = (a, b) => (vi ? a : b);
  const { username } = useParams();
  const root = '/' + username + '/dashboard/collections';
  const [types, setTypes] = useState<CollectionDefinition[]>();
  const [projects, setProjects] = useState<Project[]>();
  const [typeError, setTypeError] = useState('');
  const [projectError, setProjectError] = useState('');
  useEffect(() => {
    let active = true;
    collections
      .list()
      .then((rows) => {
        if (active) setTypes(rows);
      })
      .catch((e) => {
        if (active) setTypeError(formError(e).message);
      });
    api
      .get<Project[]>('/projects')
      .then((res) => {
        if (active) setProjects(res.data);
      })
      .catch((e) => {
        if (active) setProjectError(formError(e).message);
      });
    return () => {
      active = false;
    };
  }, []);
  return { root, t, types, setTypes, projects, setProjects, typeError, projectError };
}

export function collectionUrl(root: string, type: CollectionDefinition) {
  return root + (type.kind === 'blog' ? '/blog' : '') + '?collectionId=' + encodeURIComponent(type.id);
}
