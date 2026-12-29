import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { dashboardSection } from '../src/components/layout/dashboardNavigation.ts';

describe('dashboardSection', () => {
  describe('projects routes', () => {
    const cases = [
      '/alice/dashboard',
      '/alice/dashboard/portfolios/p1',
      '/alice/dashboard/portfolios/507f1f77bcf86cd799439011',
      '/alice/dashboard/portfolios/p1/submissions',
      '/alice/dashboard/portfolios/507f1f77bcf86cd799439011/submissions',
      '/alice_dev-01/dashboard',
      '/alice.smith/dashboard/portfolios/my-site_2/submissions',
      // Portfolio IDs coinciding with other route names
      '/alice/dashboard/portfolios/media',
      '/alice/dashboard/portfolios/collections',
      '/alice/dashboard/portfolios/edit',
      '/alice/dashboard/portfolios/dashboard',
      '/alice/dashboard/portfolios/media/submissions',
      '/alice/dashboard/portfolios/collections/submissions',
    ];

    for (const pathname of cases) {
      it(`returns "projects" for ${pathname}`, () => {
        assert.equal(dashboardSection(pathname), 'projects');
      });
    }
  });

  describe('collections routes and nested sources', () => {
    const cases = [
      '/alice/dashboard/collections',
      '/alice/dashboard/collections/blog',
      '/alice/dashboard/collections/projects/proj-1',
      '/alice/dashboard/collections/projects/507f1f77bcf86cd799439011',
      // Collection routes supported by the router
      '/alice/dashboard/collections/blog/new',

      '/alice/dashboard/collections/blog/post-1/edit',

      // Source IDs coinciding with other route names
      '/alice/dashboard/collections/projects/media',
      '/alice/dashboard/collections/projects/submissions',
      '/alice/dashboard/collections/projects/edit',
      '/alice/dashboard/collections/projects/dashboard',
    ];

    for (const pathname of cases) {
      it(`returns "collections" for ${pathname}`, () => {
        assert.equal(dashboardSection(pathname), 'collections');
      });
    }
  });

  describe('media routes', () => {
    const cases = ['/alice/dashboard/media', '/alice_dev-01/dashboard/media', '/alice.smith/dashboard/media'];

    for (const pathname of cases) {
      it(`returns "media" for ${pathname}`, () => {
        assert.equal(dashboardSection(pathname), 'media');
      });
    }
  });

  describe('trailing slashes', () => {
    const cases = [
      ['/alice/dashboard/', 'projects'],
      ['/alice/dashboard/portfolios/p1/', 'projects'],
      ['/alice/dashboard/portfolios/p1/submissions/', 'projects'],
      ['/alice/dashboard/collections/', 'collections'],
      ['/alice/dashboard/collections/blog/', 'collections'],
      ['/alice/dashboard/collections/projects/proj-1/', 'collections'],

      ['/alice/dashboard/media/', 'media'],
      ['/alice/dashboard/portfolios/p1/pages/page-1/edit/', null],
      ['/preview/p1/home/', null],
      ['/alice/', null],
      ['/', null],
    ];

    for (const [pathname, expected] of cases) {
      it(`returns ${JSON.stringify(expected)} for ${pathname}`, () => {
        assert.equal(dashboardSection(pathname), expected);
      });
    }
  });

  describe('editor, preview, public, and unknown routes', () => {
    const cases = [
      // Editor routes
      '/alice/dashboard/portfolios/p1/pages/page-1/edit',
      '/alice/dashboard/portfolios/507f1f77bcf86cd799439011/pages/507f1f77bcf86cd799439012/edit',
      '/alice/dashboard/portfolios/media/pages/edit/edit',
      // Preview routes
      '/preview/p1/home',
      '/preview/p1/dashboard',
      '/preview/p1/media',
      '/preview/p1/collections',
      '/preview/p1/edit',
      '/preview/p1/dashboard/media',
      // Public routes
      '',
      '/',
      '//',
      '/login',
      '/register',
      '/alice',
      '/alice/my-portfolio',
      '/alice/my-portfolio/about',
      '/alice/my-portfolio/dashboard',
      '/alice/my-portfolio/dashboard/media',
      '/alice/my-portfolio/dashboard/collections/blog',
      '/u/alice/dashboard',
      // Unknown dashboard routes
      '/unknown',
      '//dashboard',
      '///dashboard/media',
      '/alice/settings',
      '/alice/dashboard/unknown',
      '/alice/dashboard/settings',
      '/alice/dashboard/portfolios',
      '/alice/dashboard/portfolios/',
      '/alice/dashboard/portfolios/p1/unknown',
      '/alice/dashboard/portfolios/p1/pages/page-1',
      '/alice/dashboard/portfolios/p1/pages/page-1/edit/extra',
      '/alice/dashboard/media/unknown',
      '/alice/dashboard/collections/blog/post-1/preview',
      '/alice/dashboard/collections/not-a-route',
    ];

    for (const pathname of cases) {
      it(`returns null for ${JSON.stringify(pathname)}`, () => {
        assert.equal(dashboardSection(pathname), null);
      });
    }
  });

  describe('similar prefixes', () => {
    const cases = [
      '/alice/dashboard2',
      '/alice/dashboard-beta',
      '/alice/dashboards',
      '/alice/dashboards/media',
      '/alice/dashboard_v2/collections',
      '/alice/dashboard/media-library',
      '/alice/dashboard/medias',
      '/alice/dashboard/media2',
      '/alice/dashboard/collection',
      '/alice/dashboard/collections-v2',
      '/alice/dashboard/collections2/blog',
      '/alice/dashboard/collections_archive/projects/p1',
      '/alice/dashboard/portfolio/p1',
      '/alice/dashboard/portfolios-old/p1',
      '/alice/dashboard/portfolios2/p1',
      '/alice/dashboard/portfolios/p1/submissions-export',
      '/alice/dashboard/portfolios/p1/pages/page-1/editor',
      '/previews/p1/home',
    ];

    for (const pathname of cases) {
      it(`returns null for similar prefix ${pathname}`, () => {
        assert.equal(dashboardSection(pathname), null);
      });
    }
  });

  describe('username coinciding with route names', () => {
    const cases = [
      // Missing username prefix (top-level route name only)
      ['/dashboard', null],
      ['/dashboard/', null],
      ['/dashboard/media', null],
      ['/dashboard/collections', null],
      ['/dashboard/collections/blog', null],
      ['/dashboard/portfolios/p1', null],
      ['/media', null],
      ['/collections', null],
      ['/portfolios', null],
      // Username = "dashboard"
      ['/dashboard/dashboard', 'projects'],
      ['/dashboard/dashboard/', 'projects'],
      ['/dashboard/dashboard/portfolios/p1', 'projects'],
      ['/dashboard/dashboard/portfolios/p1/submissions', 'projects'],
      ['/dashboard/dashboard/collections', 'collections'],
      ['/dashboard/dashboard/collections/blog', 'collections'],
      ['/dashboard/dashboard/collections/projects/p1', 'collections'],
      ['/dashboard/dashboard/media', 'media'],
      ['/dashboard/dashboard/portfolios/p1/pages/page-1/edit', null],
      // Username = "media"
      ['/media/dashboard', 'projects'],
      ['/media/dashboard/media', 'media'],
      ['/media/dashboard/collections', 'collections'],
      ['/media/dashboard/portfolios/p1', 'projects'],
      ['/media/dashboard/portfolios/p1/pages/page-1/edit', null],
      // Username = "collections"
      ['/collections/dashboard', 'projects'],
      ['/collections/dashboard/collections/blog', 'collections'],
      ['/collections/dashboard/media', 'media'],
      // Username = "portfolios"
      ['/portfolios/dashboard', 'projects'],
      ['/portfolios/dashboard/portfolios/p1/submissions', 'projects'],
      ['/portfolios/dashboard/media', 'media'],
      // Username = "projects"
      ['/projects/dashboard', 'projects'],
      ['/projects/dashboard/collections/projects/proj-1', 'collections'],
      ['/projects/dashboard/media', 'media'],
      // Username = "blog" | "submissions" | "edit" | "pages"
      ['/blog/dashboard', 'projects'],
      ['/blog/dashboard/media', 'media'],
      ['/submissions/dashboard/collections', 'collections'],
      ['/edit/dashboard', 'projects'],
      ['/edit/dashboard/portfolios/p1', 'projects'],
      ['/pages/dashboard/portfolios/p1/submissions', 'projects'],
    ];

    for (const [pathname, expected] of cases) {
      it(`returns ${JSON.stringify(expected)} for ${pathname}`, () => {
        assert.equal(dashboardSection(pathname), expected);
      });
    }
  });
});
