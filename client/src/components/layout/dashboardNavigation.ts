import { matchPath } from 'react-router-dom';

const sections = {
  projects: ['', '/portfolios/:portfolioId', '/portfolios/:portfolioId/submissions'],
  collections: [
    '/collections',
    '/collections/projects/:projectId?',
    '/collections/blog',
    '/collections/blog/new',
    '/collections/blog/:entryId/edit',
    '/portfolios/:portfolioId/posts/new',
    '/portfolios/:portfolioId/posts/:entryId/edit',
  ],
  media: ['/media'],
} as const;

export function dashboardSection(pathname: string) {
  for (const key of Object.keys(sections) as Array<keyof typeof sections>) {
    if (sections[key].some((suffix) => matchPath('/:username/dashboard' + suffix, pathname))) return key;
  }
  return null;
}
