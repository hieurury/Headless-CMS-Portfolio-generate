import type { Lang } from './request-routing';
/** Structural diff between old and new top-level sections */
export interface LayoutDiff {
  /** IDs of sections that are new in the result */
  added: string[];
  /** IDs of sections that existed before and were kept/changed */
  modified: string[];
  /** Sections from the old layout that no longer exist */
  deleted: Array<{ id: string; type: string; label: string }>;
}
/**
 * Compare top-level sections from old vs new layout by their IDs.
 * Returns which sections were added, kept/modified, or deleted.
 */
export function computeTopLevelDiff(
  oldSections: unknown[],
  newSections: unknown[],
): LayoutDiff {
  const toNode = (s: unknown) =>
    s as {
      id?: string;
      type?: string;
      name?: string;
      props?: Record<string, unknown>;
    };

  const oldMap = new Map<string, ReturnType<typeof toNode>>();
  for (const s of oldSections) {
    const n = toNode(s);
    if (n.id) oldMap.set(n.id, n);
  }

  const newIds = new Set<string>();
  const added: string[] = [];
  const modified: string[] = [];

  for (const s of newSections) {
    const n = toNode(s);
    const id = n.id ?? '';
    newIds.add(id);
    if (oldMap.has(id)) {
      modified.push(id);
    } else {
      added.push(id);
    }
  }

  const deleted: LayoutDiff['deleted'] = [];
  for (const [id, n] of oldMap) {
    if (!newIds.has(id)) {
      const label = (n.props?.text ?? n.props?.label ?? n.name ?? '') as string;
      deleted.push({
        id,
        type: n.type ?? '?',
        label: String(label).slice(0, 50),
      });
    }
  }

  return { added, modified, deleted };
}

/**
 * Build a human-friendly, non-technical summary of what the AI did.
 * No emojis, no technical jargon, language matches user's prompt.
 */
export function buildFriendlySummary(
  lang: Lang,
  sectionsCount: number,
  diff: LayoutDiff | null,
  isModification: boolean,
): string {
  if (lang === 'vi') {
    if (!isModification || !diff) {
      return `Trang của bạn vừa được tạo xong với ${sectionsCount} phần nội dung. Bạn có thể xem trước và tiếp tục chỉnh sửa bên dưới.`;
    }
    const parts: string[] = [];
    if (diff.added.length > 0) {
      parts.push(`thêm ${diff.added.length} phần mới`);
    }
    if (diff.modified.length > 0) {
      parts.push(`cập nhật ${diff.modified.length} phần hiện có`);
    }
    if (diff.deleted.length > 0) {
      parts.push(`xóa ${diff.deleted.length} phần`);
    }
    if (parts.length === 0) {
      return 'Trang đã được xử lý. Cấu trúc hiện tại không có thay đổi lớn.';
    }
    return `Đã ${parts.join(', ')} theo yêu cầu của bạn.`;
  } else {
    if (!isModification || !diff) {
      return `Your page has been created with ${sectionsCount} sections. You can preview and continue editing below.`;
    }
    const parts: string[] = [];
    if (diff.added.length > 0)
      parts.push(
        `added ${diff.added.length} new section${diff.added.length > 1 ? 's' : ''}`,
      );
    if (diff.modified.length > 0)
      parts.push(
        `updated ${diff.modified.length} existing section${diff.modified.length > 1 ? 's' : ''}`,
      );
    if (diff.deleted.length > 0)
      parts.push(
        `removed ${diff.deleted.length} section${diff.deleted.length > 1 ? 's' : ''}`,
      );
    if (parts.length === 0)
      return 'Page processed. No major structural changes detected.';
    return `Done — ${parts.join(', ')} based on your request.`;
  }
}
