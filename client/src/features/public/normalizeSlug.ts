/** Mirror the backend normalizeSlug utility on the frontend */
export function normalizeSlug(slug: string): string {
  const stripped = slug.replace(/^\/+/, '');
  return stripped.length > 0 ? stripped : 'home';
}
