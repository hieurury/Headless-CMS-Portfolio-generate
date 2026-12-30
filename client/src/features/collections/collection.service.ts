import { isAxiosError } from 'axios';
import api from '../../services/api';
import type { CollectionDefinition, Entry, EntryStatus } from './types';
import type { Data, FormError } from './formValues';

export type CustomCollection = Extract<CollectionDefinition, { kind: 'custom' }>;

export function formError(error: unknown): FormError {
  if (isAxiosError(error)) {
    const response = error.response?.data;
    const message = response?.message;
    return {
      message: Array.isArray(message) ? message.join(', ') : (message ?? error.message),
      fieldPath: response?.fieldPath,
    };
  }
  if (error && typeof error === 'object' && 'message' in error) return error as FormError;
  return { message: String(error) };
}

const entriesUrl = (id: string) => `/collections/${id}/entries`;

export const collections = {
  async list(withSummary = false, signal?: AbortSignal) {
    const { data } = await api.get<CollectionDefinition[]>('/collections', {
      params: withSummary ? { summary: true } : undefined,
      signal,
    });
    return data;
  },
  async create(name: string, fields: unknown[]) {
    return (await api.post<CustomCollection>('/collections', { name, fields })).data;
  },
  async entries(id: string) {
    return (await api.get<Entry[]>(entriesUrl(id))).data;
  },
  async save(id: string, existing: Entry | undefined, data: Data, status: EntryStatus) {
    const path = entriesUrl(id);
    if (!existing) return (await api.post<Entry>(path, { data, status })).data;
    const unset = Object.keys(existing.data).filter((key) => !Object.hasOwn(data, key));
    return (await api.patch<Entry>(path + '/' + existing.id, { data, unset, status })).data;
  },
};
