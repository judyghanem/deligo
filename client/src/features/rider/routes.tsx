// Rider area routes + navigation. OWNED BY THE PHASE 4 SESSION.
// `index` is the rider home (/rider); `children` are paths under /rider.
// Pages are code-split; the main router wraps each element in Suspense.
import { lazy } from 'react';
import type { RouteObject } from 'react-router-dom';
import { BarChart3, Bike } from 'lucide-react';
import type { NavItem } from '@/app/AppShell';

const RiderHomePage = lazy(() => import('@/pages/rider/Home'));
const RiderPerformancePage = lazy(() => import('@/pages/rider/Performance'));

export const riderNav: NavItem[] = [
  { to: '/rider', label: 'Deliveries', icon: Bike, end: true },
  { to: '/rider/performance', label: 'Performance', icon: BarChart3 },
];
export const riderIndex = <RiderHomePage />;
export const riderChildren: RouteObject[] = [{ path: 'performance', element: <RiderPerformancePage /> }];
