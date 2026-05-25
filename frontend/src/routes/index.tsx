import { lazy, Suspense } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router-dom';
import { AppShell } from '@/components/layout';

// ─── Lazy-loaded pages ────────────────────────────────────────────────────────

const DashboardPage     = lazy(() => import('@/modules/dashboard/DashboardPage'));
const AccountsPage      = lazy(() => import('@/modules/accounts/AccountsPage'));
const LeadsPage         = lazy(() => import('@/modules/leads/LeadsPage'));
const OpportunitiesPage = lazy(() => import('@/modules/opportunities/OpportunitiesPage'));
const DeliverablesPage  = lazy(() => import('@/modules/deliverables/DeliverablesPage'));
const IntegrationsPage  = lazy(() => import('@/modules/integrations/IntegrationsPage'));
const ActivitiesPage    = lazy(() => import('@/modules/activities/ActivitiesPage'));

// ─── Page Loader ─────────────────────────────────────────────────────────────

function PageLoader() {
  return (
    <div className="flex items-center justify-center h-full min-h-[400px]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        <p className="text-xs text-muted-foreground">Loading...</p>
      </div>
    </div>
  );
}

function withSuspense(Component: React.LazyExoticComponent<() => JSX.Element>) {
  return (
    <Suspense fallback={<PageLoader />}>
      <Component />
    </Suspense>
  );
}

// ─── Route Definitions ───────────────────────────────────────────────────────

const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      {
        index: true,
        element: withSuspense(DashboardPage),
        handle: { title: 'Dashboard', breadcrumb: 'Dashboard' },
      },
      {
        path: 'accounts',
        handle: { title: 'Accounts', breadcrumb: 'Accounts' },
        children: [
          {
            index: true,
            element: withSuspense(AccountsPage),
          },
          // Future: /accounts/:id detail page
        ],
      },
      {
        path: 'leads',
        handle: { title: 'Leads', breadcrumb: 'Leads' },
        children: [
          {
            index: true,
            element: withSuspense(LeadsPage),
          },
        ],
      },
      {
        path: 'opportunities',
        handle: { title: 'Opportunities', breadcrumb: 'Opportunities' },
        children: [
          {
            index: true,
            element: withSuspense(OpportunitiesPage),
          },
        ],
      },
      {
        path: 'deliverables',
        handle: { title: 'Deliverables', breadcrumb: 'Deliverables' },
        children: [
          {
            index: true,
            element: withSuspense(DeliverablesPage),
          },
        ],
      },
      {
        path: 'integrations',
        handle: { title: 'Integrations', breadcrumb: 'Integrations' },
        children: [
          {
            index: true,
            element: withSuspense(IntegrationsPage),
          },
        ],
      },
      {
        path: 'activities',
        handle: { title: 'Activities', breadcrumb: 'Activities' },
        children: [
          {
            index: true,
            element: withSuspense(ActivitiesPage),
          },
        ],
      },
      {
        path: 'settings',
        handle: { title: 'Settings', breadcrumb: 'Settings' },
        element: (
          <div className="p-6">
            <h2 className="text-xl font-bold text-foreground">Settings</h2>
            <p className="text-muted-foreground mt-1 text-sm">Configure your workspace preferences.</p>
          </div>
        ),
      },
      {
        // 404 catch-all within the app shell
        path: '*',
        element: (
          <div className="flex flex-col items-center justify-center h-full min-h-[400px] p-6 text-center">
            <p className="text-6xl font-bold text-muted-foreground/30">404</p>
            <h2 className="mt-4 text-lg font-semibold text-foreground">Page not found</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              The page you're looking for doesn't exist.
            </p>
          </div>
        ),
      },
    ],
  },
];

export const router = createBrowserRouter(routes);
