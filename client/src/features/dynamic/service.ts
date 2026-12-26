import type { ListState } from '@cms/layout-core/query';
import type { PageLayout } from '../../core/types/layout.types';
import api from '../../services/api';
import type { Project } from '../collections/projectSources';
import type { DynamicSource, Suggestion } from './model';

export async function sources(projectId: string, signal: AbortSignal) {
  return (await api.get<DynamicSource[]>('/projects/' + projectId + '/dynamic-sources', { signal })).data;
}
export async function projectInfo(projectId: string, signal: AbortSignal) {
  return (await api.get<Project>('/projects/' + projectId, { signal })).data;
}
export async function preview(
  projectId: string,
  layout: PageLayout,
  signal: AbortSignal,
  entryId?: string,
  lists?: Record<string, ListState>,
) {
  return (
    await api.post<{ layout: PageLayout }>(
      '/projects/' + projectId + '/preview-layout',
      { layout, entryId, lists },
      { signal },
    )
  ).data.layout;
}
type CreatedSource = {
  collectionId: string;
  entryId: string;
  fields: { id: string; key: string }[];
  revision: number;
};
export async function createFromCard(
  projectId: string,
  info: Project,
  name: string,
  selected: Suggestion[],
  confirmLegacy: boolean,
) {
  const fields = selected.map(({ key, label, value }) => ({ key, label, value }));
  const body = {
    name,
    fields,
    confirmPublic: true,
    revision: info.revision,
    ...(info.mode === 'legacy' && { confirmLegacy }),
  };
  const { data } = await api.post<CreatedSource>('/projects/' + projectId + '/from-card', body);
  const assignments = selected.map(({ nodeId, prop, key }) => {
    const field = data.fields.find((item) => item.key === key);
    if (!field) throw new Error('Missing field ID: ' + key);
    return { nodeId, prop, fieldId: field.id };
  });
  return { collectionId: data.collectionId, assignments };
}
