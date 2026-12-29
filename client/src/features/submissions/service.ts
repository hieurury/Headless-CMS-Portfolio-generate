import api from '../../services/api';

export interface Submission {
  id: string;
  pageId: string;
  pageTitle: string;
  formId: string;
  formName: string;
  createdAt: string;
  fields: { name: string; label: string; value: string | number | boolean }[];
}

export interface SubmissionPage {
  items: Submission[];
  total: number;
  page: number;
  pageSize: number;
  forms: { id: string; name: string; pageId: string; pageTitle: string }[];
}

export interface SubmissionQuery {
  page: number;
  form?: Pick<Submission, 'pageId' | 'formId'>;
}

const path = (projectId: string) => `/projects/${encodeURIComponent(projectId)}/submissions`;

export async function listSubmissions(projectId: string, query: SubmissionQuery, signal: AbortSignal) {
  const { data } = await api.get<SubmissionPage>(path(projectId), {
    params: { page: query.page, ...query.form },
    signal,
  });
  return data;
}

export async function removeSubmission(projectId: string, id: string) {
  await api.delete(`${path(projectId)}/${encodeURIComponent(id)}`);
}
