import type { CreatePostPayload, PostStatus } from './types';
interface PostForm {
  title: string;
  coverImage: string;
  customFieldsData: Record<string, unknown>;
  status: PostStatus;
  tags: string;
  excerpt: string;
  isFeatured: boolean;
  publishedAt: string;
}
export function postFields({
  title,
  coverImage,
  customFieldsData,
  status,
  tags,
  excerpt,
  isFeatured,
  publishedAt,
}: PostForm): Omit<CreatePostPayload, 'postTypeId'> {
  return {
    title: title.trim(),
    coverImage: coverImage || undefined,
    customFieldsData,
    status,
    tags: tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean),
    excerpt: excerpt.trim() || undefined,
    isFeatured,
    publishedAt: status === 'scheduled' && publishedAt ? publishedAt : undefined,
  };
}
