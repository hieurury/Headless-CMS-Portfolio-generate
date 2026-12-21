import type { StateCreator } from 'zustand';
import type { PostType, CreatePostTypePayload } from './types';
import { postTypeService } from './postType.service';

export interface PostTypeSlice {
  postTypes: PostType[];
  currentPostType: PostType | null;
  fetchPostTypes: () => Promise<void>;
  fetchPostTypeById: (id: string) => Promise<void>;
  createPostType: (data: CreatePostTypePayload) => Promise<PostType>;
  removePostType: (id: string) => Promise<void>;
  setPublicFields: (id: string, fields: string[]) => Promise<void>;
  setCurrentPostType: (pt: PostType | null) => void;
}
type RequestState = { isLoading: boolean; error: string | null };
export const initialPostTypes = { postTypes: [], currentPostType: null };
export const createPostTypeSlice: StateCreator<
  PostTypeSlice & RequestState,
  [],
  [],
  PostTypeSlice
> = (set) => ({
  ...initialPostTypes,
  fetchPostTypes: async () => {
    set({ isLoading: true, error: null });
    try {
      const postTypes = await postTypeService.getAll();
      set({ postTypes, isLoading: false });
    } catch {
      set({ error: 'Failed to load post types', isLoading: false });
    }
  },

  fetchPostTypeById: async (id) => {
    try {
      const pt = await postTypeService.getById(id);
      set({ currentPostType: pt });
    } catch {
      set({ error: 'Failed to load post type' });
    }
  },

  setCurrentPostType: (pt) => set({ currentPostType: pt }),

  createPostType: async (data) => {
    const pt = await postTypeService.create(data);
    set((state) => ({ postTypes: [pt, ...state.postTypes] }));
    return pt;
  },

  setPublicFields: async (id, fields) => {
    const updated = await postTypeService.setPublicFields(id, fields);
    set((state) => ({
      postTypes: state.postTypes.map((type) => (type._id === id ? updated : type)),
      currentPostType: state.currentPostType?._id === id ? updated : state.currentPostType,
    }));
  },

  removePostType: async (id) => {
    await postTypeService.remove(id);
    set((state) => ({ postTypes: state.postTypes.filter((p) => p._id !== id) }));
  },
});
