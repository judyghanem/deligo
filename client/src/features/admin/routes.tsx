// Admin area routes + navigation. OWNED BY THE PHASE 5 SESSION.
// `index` is the admin home (/admin); `children` are paths under /admin.
// The router wraps each element in Suspense, so pages are code-split.
import { lazy } from 'react';
import type { RouteObject } from 'react-router-dom';
import { BarChart3, LayoutDashboard, MapPin, ShieldCheck, Store, Users } from 'lucide-react';
import type { NavItem } from '@/app/AppShell';

const Dashboard = lazy(() => import('@/pages/admin/Dashboard'));
const Businesses = lazy(() => import('@/pages/admin/Businesses'));
const Customers = lazy(() => import('@/pages/admin/Customers'));
const Zones = lazy(() => import('@/pages/admin/Zones'));
const Admins = lazy(() => import('@/pages/admin/Admins'));
const Analytics = lazy(() => import('@/pages/admin/Analytics'));

// Phones show the first five in the bottom bar; Admins is also linked from the dashboard.
export const adminNav: NavItem[] = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/businesses', label: 'Businesses', icon: Store },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/analytics', label: 'Insights', icon: BarChart3 },
  { to: '/admin/zones', label: 'Zones', icon: MapPin },
  { to: '/admin/admins', label: 'Admins', icon: ShieldCheck },
];
export const adminIndex = <Dashboard />;
export const adminChildren: RouteObject[] = [
  { path: 'businesses', element: <Businesses /> },
  { path: 'customers', element: <Customers /> },
  { path: 'zones', element: <Zones /> },
  { path: 'admins', element: <Admins /> },
  { path: 'analytics', element: <Analytics /> },
];
