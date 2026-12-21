import { listBlogTypes } from '../collections/blogAdapter';
import api from '../../services/api';
import type { PostType, CreatePostTypePayload } from './types';
export const postTypeService = {
  getAll: listBlogTypes,

  getById: async (id: string): Promise<PostType> => {
    const res = await api.get<PostType>(`/posttype/${id}`);
    return res.data;
  },

  create: async (data: CreatePostTypePayload): Promise<PostType> => {
    const res = await api.post<PostType>('/posttype', data);
    return res.data;
  },

  setPublicFields: async (id: string, publicFieldIds: string[]): Promise<PostType> => {
    const res = await api.patch<PostType>(`/posttype/${id}/public-fields`, { publicFieldIds });
    return res.data;
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/posttype/${id}`);
  },
};
