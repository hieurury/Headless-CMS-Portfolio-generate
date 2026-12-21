import api from '../../services/api';
import type { Post } from '../posts/types';
import type { PostType } from '../posttypes/types';
import type { CollectionDefinition, Entry } from './types';

type BlogEntry = Entry & {
  blog: Pick<Post, 'title' | 'slug' | 'excerpt' | 'coverImage' | 'tags' | 'isFeatured'
    | 'readingTime' | 'viewCount' | 'layout' | 'seoMeta'>;
};

// Keep the editor and preview on their existing view models.
export async function listBlogTypes(): Promise<PostType[]> {
  const { data } = await api.get<CollectionDefinition[]>('/collections');
  return data.filter((type) => type.kind === 'blog').map((type) => ({
    _id: type.id,
    name: type.name,
    description: type.description,
    slug: type.blog.slug,
    publicFieldIds: type.blog.publicFieldIds,
    createdAt: type.createdAt,
    customFieldsSchema: type.fields.map(({ id, key, label, schema }) => ({
      _id: id,
      name: key,
      label,
      type: schema.type,
      options: schema.options,
    })),
  }));
}

export async function listBlogPosts(collectionId: string): Promise<Post[]> {
  const { data } = await api.get<(BlogEntry | Entry)[]>(`/collections/${collectionId}/entries`);
  return data.map((entry) => {
    if (!('blog' in entry)) throw new Error('Expected Blog entry');
    return {
      ...entry.blog,
      _id: entry.id,
      authorId: entry.createdBy,
      postTypeId: entry.collectionId,
      customFieldsData: entry.data,
      status: entry.status,
      publishedAt: entry.publishedAt,
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt,
    };
  });
}
