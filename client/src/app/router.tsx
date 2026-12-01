import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router-dom';
import type { Role } from '@deligo/shared';
import Landing from '@/pages/Landing';
import AuthPage from '@/pages/AuthPage';
import NotFound from '@/pages/NotFound';
import MascotSheet from '@/pages/MascotSheet';
import { partnerChildren, partnerIndex, partnerNav } from '@/features/partner/routes';
import { riderChildren, riderIndex, riderNav } from '@/features/rider/routes';
import { adminChildren, adminIndex, adminNav } from '@/features/admin/routes';
import { FullPageLoader } from '@/components/ui/States';
import { CustomerLayout } from '@/features/customer/CustomerLayout';
import { AppShell, type NavItem } from './AppShell';
import { RequireRole } from './RequireRole';

// Customer pages are code-split: each loads when first visited.
const CustomerHomePage = lazy(() => import('@/pages/customer/Home'));
const ExplorePage = lazy(() => import('@/pages/customer/Explore'));
const BusinessPage = lazy(() => import('@/pages/customer/Business'));
const CheckoutPage = lazy(() => import('@/pages/customer/Checkout'));
const OrdersPage = lazy(() => import('@/pages/customer/Orders'));
const OrderDetailPage = lazy(() => import('@/pages/customer/OrderDetail'));
const FavoritesPage = lazy(() => import('@/pages/customer/Favorites'));
const ProfilePage = lazy(() => import('@/pages/customer/Profile'));

const page = (el: ReactNode) => <Suspense fallback={<FullPageLoader />}>{el}</Suspense>;

// Each area owns its navigation and pages in features/<area>/routes.tsx.
const area = (role: Exclude<Role, 'customer'>, nav: NavItem[], home: ReactNode, children: RouteObject[]): RouteObject => ({
  path: `/${role}`,
  element: (
    <RequireRole role={role}>
      <AppShell role={role} nav={nav} />
    </RequireRole>
  ),
  children: [{ index: true, element: page(home) }, ...children.map((c) => ({ ...c, element: page(c.element) }))],
});

export const router = createBrowserRouter([
  { path: '/', element: <Landing /> },
  { path: '/auth/:role/:mode', element: <AuthPage /> },
  {
    path: '/customer',
    element: (
      <RequireRole role="customer">
        <CustomerLayout />
      </RequireRole>
    ),
    children: [
      { index: true, element: page(<CustomerHomePage />) },
      { path: 'explore', element: page(<ExplorePage />) },
      { path: 'business/:id', element: page(<BusinessPage />) },
      { path: 'checkout', element: page(<CheckoutPage />) },
      { path: 'orders', element: page(<OrdersPage />) },
      { path: 'orders/:id', element: page(<OrderDetailPage />) },
      { path: 'favorites', element: page(<FavoritesPage />) },
      { path: 'profile', element: page(<ProfilePage />) },
    ],
  },
  area('partner', partnerNav, partnerIndex, partnerChildren),
  area('rider', riderNav, riderIndex, riderChildren),
  area('admin', adminNav, adminIndex, adminChildren),
  ...(import.meta.env.DEV ? [{ path: '/dev/mascot', element: <MascotSheet /> }] : []),
  { path: '*', element: <NotFound /> },
]);
