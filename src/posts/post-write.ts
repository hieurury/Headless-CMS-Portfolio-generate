import type { CreatePostDto } from './dto/create-post.dto';
import type { UpdatePostDto } from './dto/update-post.dto';
import { POST_STATUS } from './post-status';

export type NewPost = ReturnType<typeof prepareNewPost>;
export type PostChanges = ReturnType<typeof preparePostUpdate>;

function resolvePublishedAt(status?: POST_STATUS, publishedAt?: string) {
  if (status === POST_STATUS.PUBLISHED) {
    return publishedAt ? new Date(publishedAt) : new Date();
  }
  if (status === POST_STATUS.SCHEDULED && publishedAt) {
    return new Date(publishedAt);
  }
}

export function prepareNewPost(dto: CreatePostDto, authorId: string) {
  const baseSlug = dto.title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  const status = dto.status ?? POST_STATUS.DRAFT;

  return {
    ...dto,
    slug: `${baseSlug}-${Date.now()}`,
    authorId,
    layout: { sections: [] },
    status,
    publishedAt: resolvePublishedAt(status, dto.publishedAt),
  };
}

export function preparePostUpdate(dto: UpdatePostDto) {
  const publishedAt = resolvePublishedAt(dto.status, dto.publishedAt);
  // PATCH giữ nguyên dữ liệu gửi lên nếu trạng thái không ấn định ngày mới.
  return publishedAt ? { ...dto, publishedAt } : { ...dto };
}
