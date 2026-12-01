// Partner area routes + navigation (Phase 3). Pages are code-split.
import { lazy } from 'react';
import type { RouteObject } from 'react-router-dom';
import { BarChart3, LayoutDashboard, Package, Store } from 'lucide-react';
import type { NavItem } from '@/app/AppShell';

const Dashboard = lazy(() => import('@/pages/partner/Dashboard'));
const Business = lazy(() => import('@/pages/partner/Business'));
const Products = lazy(() => import('@/pages/partner/Products'));
const Performance = lazy(() => import('@/pages/partner/Performance'));

export const partnerNav: NavItem[] = [
  { to: '/partner', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/partner/business', label: 'My business', icon: Store },
  { to: '/partner/products', label: 'Products', icon: Package },
  { to: '/partner/performance', label: 'Performance', icon: BarChart3 },
];
export const partnerIndex = <Dashboard />;
export const partnerChildren: RouteObject[] = [
  { path: 'business', element: <Business /> },
  { path: 'products', element: <Products /> },
  { path: 'performance', element: <Performance /> },
];
