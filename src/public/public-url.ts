import { requiredEnv } from '../config/environment';
/**
 * Normalize a page slug for use in URLs.
 * Strips leading slashes and converts "/" (root) to "home".
 */
export function normalizeSlug(slug: string): string {
  const stripped = slug.replace(/^\/+/, '');
  return stripped.length > 0 ? stripped : 'home';
}
export function publicFrontendUrl() {
  return requiredEnv('FRONTEND_URL').replace(/\/$/, '');
}
