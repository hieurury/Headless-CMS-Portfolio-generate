type PageSummary = {
  _id: string;
  slug: string;
  draft?: { slug: string };
  updatedAt?: string;
};

export function isHomeSlug(slug: string) {
  return /^\/*(?:home)?$/.test(slug);
}

export function projectSlug(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-');
}

export function suggestedPageSlug(title: string) {
  const key = projectSlug(title.trim());
  if (key === 'trang-chu' || key === 'home') return '/';
  return key ? '/' + key : '';
}

export function projectSummary(project: { pages: (PageSummary | string)[]; updatedAt?: string }) {
  const pages = project.pages.filter((page): page is PageSummary => typeof page !== 'string');
  const home = pages.find((page) => isHomeSlug(page.draft?.slug ?? page.slug));
  const times = [project.updatedAt, ...pages.map((page) => page.updatedAt)]
    .map((date) => Date.parse(date ?? ''))
    .filter(Number.isFinite);
  return { homeId: home?._id, updatedAt: times.length ? Math.max(...times) : undefined };
}
