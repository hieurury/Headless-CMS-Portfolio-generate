import api from '../../services/api';
import type { BlogCollection, BlogEntry, BlogField, CollectionDefinition, Entry } from './types';

const id = (value: string) => {
  if (!/^[a-f\d]{24}$/i.test(value)) throw new Error('Invalid ID');
  return value;
};
const collectionPath = (collectionId: string) => '/collections/' + id(collectionId);
const entriesPath = (collectionId: string) => collectionPath(collectionId) + '/entries';

export async function createBlog(name: string, description: string, fields: Omit<BlogField, 'id'>[]) {
  return (await api.post<BlogCollection>('/collections/blog', { name, description, fields })).data;
}

export async function savePublicFields(collectionId: string, publicFieldIds: string[]) {
  await api.patch(collectionPath(collectionId) + '/public-fields', { publicFieldIds });
}

export async function removeCollection(collectionId: string) {
  await api.delete(collectionPath(collectionId));
}

export async function removeEntry(collectionId: string, entryId: string) {
  await api.delete(entriesPath(collectionId) + '/' + id(entryId));
}

export async function listEntries(collectionId?: string, signal?: AbortSignal) {
  const path = collectionId === undefined ? '/collections/blog/entries' : entriesPath(collectionId);
  return (await api.get<BlogEntry[]>(path, { signal })).data;
}

export async function loadBlog(
  collectionId: string | null,
  entryId: string | undefined,
  signal: AbortSignal,
) {
  let entry: BlogEntry | undefined;
  if (entryId) {
    // Older preview links identify the entry only. Never retry a mismatched collection.
    const path = collectionId === null ? '/collections/blog/entries' : entriesPath(collectionId);
    const { data } = await api.get<Entry | BlogEntry>(path + '/' + id(entryId), { signal });
    if (!('blog' in data)) throw new Error('Expected Blog entry');
    entry = data;
  }
  const collection = await getCollection(entry?.collectionId ?? collectionId ?? '', signal);
  return { collection, entry };
}

export async function getCollection(collectionId: string, signal?: AbortSignal) {
  const { data: collection } = await api.get<CollectionDefinition>(collectionPath(collectionId), { signal });
  if (collection.kind !== 'blog') throw new Error('Expected Blog collection');
  return collection;
}

export type BlogInput = Pick<BlogEntry, 'status' | 'publishedAt' | 'data'> & {
  blog: Pick<BlogEntry['blog'], 'title' | 'coverImage' | 'excerpt' | 'tags' | 'isFeatured'>;
};

export async function saveEntry(collectionId: string, entryId: string | undefined, input: BlogInput) {
  const path = entriesPath(collectionId);
  if (entryId) await api.patch(path + '/' + id(entryId), input);
  else await api.post(path, input);
}
