import { create } from 'zustand';
import { postService } from './post.service';
import type { Post, CreatePostPayload } from './types';
import {
  createPostTypeSlice,
  initialPostTypes,
  type PostTypeSlice,
} from '../posttypes/postTypeSlice';

// Keep the shared request status and atomic reset used by the editor and preview.
interface PostStore extends PostTypeSlice {
  posts: Post[];
  currentPost: Post | null;
  isLoading: boolean;
  error: string | null;

  // Posts
  fetchPosts: (postTypeId?: string) => Promise<void>;
  fetchPostById: (id: string) => Promise<void>;
  createPost: (data: CreatePostPayload) => Promise<Post>;
  updatePost: (id: string, data: Partial<CreatePostPayload>) => Promise<void>;
  removePost: (id: string) => Promise<void>;

  reset: () => void;
}

export const usePostStore = create<PostStore>((set, get, store) => ({
  ...createPostTypeSlice(set, get, store),
  posts: [],
  currentPost: null,
  isLoading: false,
  error: null,

  // ── Posts ──────────────────────────────────────────────────────────────────

  fetchPosts: async (postTypeId?: string) => {
    set({ isLoading: true, error: null });
    try {
      const posts = await postService.getAll(postTypeId);
      set({ posts, isLoading: false });
    } catch {
      set({ posts: [], error: 'Failed to load posts', isLoading: false });
    }
  },

  fetchPostById: async (id: string) => {
    set({ isLoading: true, error: null, currentPost: null, currentPostType: null });
    try {
      const post = await postService.getById(id);
      set({ currentPost: post, isLoading: false });
    } catch {
      set({ error: 'Failed to load post', isLoading: false });
    }
  },

  createPost: async (data) => {
    const post = await postService.create(data);
    set((state) => ({ posts: [post, ...state.posts] }));
    return post;
  },

  updatePost: async (id, data) => {
    const updated = await postService.update(id, data);
    set((state) => ({
      posts: state.posts.map((p) => (p._id === id ? updated : p)),
    }));
  },

  removePost: async (id) => {
    await postService.remove(id);
    set((state) => ({ posts: state.posts.filter((p) => p._id !== id) }));
  },
  reset: () =>
    set({
      posts: [],
      ...initialPostTypes,
      currentPost: null,
      isLoading: false,
      error: null,
    }),
}));
