import api from '../../services/api';
import type { PostType, CreatePostTypePayload } from './types';
export const postTypeService = {
  getAll: async (): Promise<PostType[]> => {
    const res = await api.get<PostType[]>('/posttype');
    return res.data;
  },

  getById: async (id: string): Promise<PostType> => {
    const res = await api.get<PostType>(`/posttype/${id}`);
    return res.data;
  },

  create: async (data: CreatePostTypePayload): Promise<PostType> => {
    const res = await api.post<PostType>('/posttype', data);
    return res.data;
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/posttype/${id}`);
  },
};
