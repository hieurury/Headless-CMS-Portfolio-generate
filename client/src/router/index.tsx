import React from 'react';
import { LoadingState } from '../components/shared/Feedback';
import { useUIStore } from '../store/uiStore';
import {
  createBrowserRouter,
  RouterProvider,
  Navigate,
  Outlet,
  useLocation,
  useParams,
} from 'react-router-dom';
import { useAuthStore } from '../features/auth/authStore';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { DashboardPage } from '../pages/dashboard/DashboardPage';
import { ProfilePage } from '../pages/dashboard/ProfilePage';
import { PortfolioDetailPage } from '../pages/dashboard/PortfolioDetailPage';
import { BlogEntryPage } from '../features/collections/BlogEntryPage';
import { MediaGalleryPage } from '../pages/dashboard/MediaGalleryPage';
import { PortfolioPreviewPage } from '../pages/renderer/PortfolioPreviewPage';
import { PublicPortfolioPage } from '../pages/public/PublicPortfolioPage';
import { PublicPortfolioHubPage } from '../pages/public/PublicPortfolioHubPage';

import { PublicBlogEntryPage } from '../pages/public/PublicBlogEntryPage';
import { ExplorePage } from '../pages/explore/ExplorePage';
import { HomePage } from '../pages/home/HomePage';
import { NotFoundPage } from '../pages/error/NotFoundPage';

// ─── Static path segments that must NOT be caught by /:username ───────────────
// These are reserved paths that take priority over dynamic username routes.

// ─── Route Guards ──────────────────────────────────────────────────────────

const PublicRoute: React.FC = () => {
  const { isAuthenticated, user, logout } = useAuthStore();
  const location = useLocation();

  React.useEffect(() => {
    if (isAuthenticated && (!user || !user.username)) {
      logout();
    }
  }, [isAuthenticated, user, logout]);

  if (isAuthenticated && user?.username && location.pathname !== '/register') {
    return <Navigate to={`/${user.username}/dashboard`} replace />;
  }
  return <Outlet />;
};

function LegacyBlogPreview() {
  const { entryId } = useParams();
  const username = useAuthStore((s) => s.user?.username);
  const { search } = useLocation();
  if (!username || !entryId) return <Navigate to="/login" replace />;
  return (
    <Navigate
      to={`/${username}/dashboard/collections/blog/${encodeURIComponent(entryId)}/preview${search}`}
      replace
    />
  );
}

const StrictDashboardGuard: React.FC = () => {
  const { isAuthenticated, user, logout } = useAuthStore();
  const { username } = useParams();

  React.useEffect(() => {
    if (isAuthenticated && (!user || !user.username)) {
      logout();
      useAuthStore.setState({
        error: 'Phiên đăng nhập không hợp lệ hoặc dữ liệu cũ. Vui lòng đăng nhập lại.',
      });
    }
  }, [isAuthenticated, user, logout]);

  if (!isAuthenticated || !user || !user.username) {
    return <Navigate to="/login" replace />;
  }

  if (user.username !== username) {
    return <Navigate to={`/${user.username}/dashboard`} replace />;
  }

  return <Outlet />;
};

// ─── Router ────────────────────────────────────────────────────────────────

function DashboardLoading() {
  const vi = useUIStore((state) => state.language === 'vi');
  return <LoadingState label={vi ? 'Đang tải…' : 'Loading…'} />;
}

const router = createBrowserRouter([
  // ── Home ─────────────────────────────────────────────────────────
  {
    path: '/',
    element: <HomePage />,
  },

  // ── Auth (redirect if logged in) ─────────────────────────────────
  {
    element: <PublicRoute />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
    ],
  },

  // Bookmarked previews had no username segment. Resolve to a protected Blog URL.
  { path: '/preview-post/:portfolioId/:entryId', element: <LegacyBlogPreview /> },

  // ── Explore (no auth required) ───────────────────────────────────
  {
    path: '/explore',
    element: <ExplorePage />,
  },

  // ── Protected Dashboard + Editor ─────────────────────────────────
  {
    element: <StrictDashboardGuard />,
    HydrateFallback: DashboardLoading,
    children: [
      { path: '/:username/dashboard', element: <DashboardPage /> },
      {
        path: '/:username/dashboard/portfolios/:portfolioId',
        element: <PortfolioDetailPage />,
      },
      {
        path: '/:username/dashboard/portfolios/:portfolioId/submissions',
        lazy: async () => ({ Component: (await import('../features/submissions/Inbox')).default }),
      },
      {
        path: '/:username/dashboard/portfolios/:portfolioId/pages/:pageId/edit',
        lazy: async () => ({ Component: (await import('../pages/editor/PageEditorPage')).PageEditorPage }),
      },
      {
        path: '/:username/dashboard/portfolios/:portfolioId/posts/new',
        element: <BlogEntryPage />,
      },
      {
        path: '/:username/dashboard/portfolios/:portfolioId/posts/:entryId/edit',
        element: <BlogEntryPage />,
      },
      {
        path: '/:username/dashboard/collections',
        lazy: async () => ({
          Component: (await import('../features/collections/CollectionsPage')).default,
        }),
      },
      {
        path: '/:username/dashboard/collections/projects/:projectId?',
        lazy: async () => ({
          Component: (await import('../features/collections/ProjectSourcesPage')).default,
        }),
      },
      {
        path: '/:username/dashboard/collections/blog',
        lazy: async () => ({ Component: (await import('../features/collections/BlogLibrary')).default }),
      },
      { path: '/:username/dashboard/collections/blog/new', element: <BlogEntryPage /> },
      { path: '/:username/dashboard/collections/blog/:entryId/edit', element: <BlogEntryPage /> },
      { path: '/:username/dashboard/media', element: <MediaGalleryPage /> },
      { path: '/preview/:portfolioId/:pageId', element: <PortfolioPreviewPage /> },
      { path: '/:username/dashboard/collections/blog/:entryId/preview', element: <BlogEntryPage preview /> },
    ],
  },

  // ── Public user profile routes (:username/*) ──────────────────────
  // IMPORTANT: These MUST come AFTER all static routes above.
  // /:username is a catch-all dynamic segment; reserved paths above take priority
  // because they are defined first in this array and react-router matches
  // more specific (static) paths before dynamic ones at the same level.
  {
    path: '/:username/profile',
    element: <ProfilePage />,
  },
  // ── Public Portfolio routes ───────────────────────────────────────
  // URL format: /:username/:portfolioSlug[/:pageSlug | /post/:blogSlug]
  // NOTE: /post/:blogSlug MUST be declared before /:pageSlug to avoid
  //       "post" being treated as a pageSlug.
  {
    path: '/:username/:portfolioSlug',
    element: <PublicPortfolioHubPage />,
  },
  {
    path: '/:username/:portfolioSlug/post/:blogSlug',
    element: <PublicBlogEntryPage />,
  },
  {
    path: '/:username/:portfolioSlug/:pageSlug/:entrySlug?',
    element: <PublicPortfolioPage />,
  },

  // ── 404 ──────────────────────────────────────────────────────────
  {
    path: '*',
    element: <NotFoundPage />,
  },
]);

export const Router: React.FC = () => <RouterProvider router={router} />;
