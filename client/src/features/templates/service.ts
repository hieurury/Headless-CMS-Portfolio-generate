import type { ProjectTheme } from '@cms/layout-core/design';
import type { PageLayout, PageMeta, Portfolio } from '../../core/types/layout.types';
import api from '../../services/api';

export type TemplateKind = 'page' | 'blocks';
export interface TemplateSummary {
  id: string;
  name: string;
  kind: TemplateKind;
  blockCount: number;
  createdAt: string;
  disconnected: number;
}
export interface SavedTemplate extends TemplateSummary {
  layout: PageLayout;
  theme: ProjectTheme;
  meta?: PageMeta;
}
const url = (id: string) => '/templates/' + encodeURIComponent(id);

export async function listTemplates(signal?: AbortSignal) {
  return (await api.get<TemplateSummary[]>('/templates', { signal })).data;
}
export async function readTemplate(id: string, signal?: AbortSignal) {
  return (await api.get<SavedTemplate>(url(id), { signal })).data;
}
export async function saveTemplate(input: {
  projectId: string;
  name: string;
  kind: TemplateKind;
  layout: PageLayout;
  meta?: PageMeta;
}) {
  return (await api.post<TemplateSummary>('/templates', input)).data;
}
export async function renameTemplate(id: string, name: string) {
  return (await api.patch<TemplateSummary>(url(id), { name })).data;
}
export async function deleteTemplate(id: string) {
  await api.delete(url(id));
}
export async function createTemplateProject(
  id: string,
  input: Pick<Portfolio, 'title' | 'slug' | 'categories' | 'description' | 'meta'>,
) {
  return (await api.post<{ projectId: string; pageId: string }>(url(id) + '/projects', input)).data;
}
export async function createTemplatePage(
  id: string,
  input: { projectId: string; title: string; slug: string; order?: number },
) {
  return (await api.post<{ pageId: string }>(url(id) + '/pages', input)).data;
}
