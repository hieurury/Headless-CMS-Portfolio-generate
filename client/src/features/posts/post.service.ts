import { listBlogPosts } from '../collections/blogAdapter';
import api from '../../services/api';
import type { Post, CreatePostPayload } from './types';
export const postService = {
  getAll: async (postTypeId?: string): Promise<Post[]> => {
    if (postTypeId) return listBlogPosts(postTypeId);
    const res = await api.get<Post[]>('/posts');
    return res.data;
  },

  getById: async (id: string): Promise<Post> => {
    const res = await api.get<Post>(`/posts/${id}`);
    return res.data;
  },

  create: async (data: CreatePostPayload): Promise<Post> => {
    const res = await api.post<Post>('/posts', data);
    return res.data;
  },

  update: async (id: string, data: Partial<CreatePostPayload>): Promise<Post> => {
    const res = await api.patch<Post>(`/posts/${id}`, data);
    return res.data;
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/posts/${id}`);
  },

  /** Tăng viewCount khi người dùng mở bài viết */
  incrementView: async (id: string): Promise<void> => {
    await api.post(`/posts/${id}/view`);
  },
};
