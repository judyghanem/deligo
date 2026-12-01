// Admin data hooks (TanStack Query). The server runs the Milestone 2 objects; the
// client only displays results and refreshes caches after an action.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AdminBusinessRow,
  AdminCustomerRow,
  AdminDashboard,
  AdminListRow,
  AdminProfileRow,
  AdminVoucherRow,
  AdminZoneRow,
  DailyRevenue,
  MarketInsights,
  RiderInsights,
  ZoneComparison,
} from '@deligo/shared';
import { api } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';

export const ak = {
  all: ['admin'] as const,
  profile: ['admin', 'profile'] as const,
  dashboard: ['admin', 'dashboard'] as const,
  pending: ['admin', 'businesses', 'pending'] as const,
  suspended: ['admin', 'businesses', 'suspended'] as const,
  businesses: (status: string, type: string) => ['admin', 'businesses', 'all', status, type] as const,
  customers: ['admin', 'customers'] as const,
  vouchers: ['admin', 'vouchers'] as const,
  admins: ['admin', 'admins'] as const,
  zones: ['admin', 'zones'] as const,
  zoneReport: (f: string, t: string) => ['admin', 'analytics', 'zones', f, t] as const,
  revenue: (d: string) => ['admin', 'analytics', 'revenue', d] as const,
  riders: (f: string, t: string) => ['admin', 'analytics', 'riders', f, t] as const,
  market: ['admin', 'analytics', 'market'] as const,
};

/** Role and zone come fresh from h_AdminProfile (a zone move applies at once). */
export const useAdminProfile = () => useQuery({ queryKey: ak.profile, queryFn: () => api.get<AdminProfileRow>('/admin/profile') });
export function useIsSuper() {
  const { data } = useAdminProfile();
  return { isSuper: data?.role === 'Super Admin', profile: data };
}

export const useDashboard = () => useQuery({ queryKey: ak.dashboard, queryFn: () => api.get<AdminDashboard>('/admin/dashboard'), refetchInterval: 60_000 });
export const usePending = () => useQuery({ queryKey: ak.pending, queryFn: () => api.get<AdminBusinessRow[]>('/admin/businesses/pending') });
export const useSuspended = () => useQuery({ queryKey: ak.suspended, queryFn: () => api.get<AdminBusinessRow[]>('/admin/businesses/suspended') });
export const useBusinesses = (status: string, type: string) =>
  useQuery({
    queryKey: ak.businesses(status, type),
    queryFn: () => api.get<AdminBusinessRow[]>(`/admin/businesses?${new URLSearchParams({ ...(status ? { status } : {}), ...(type ? { type } : {}) })}`),
    placeholderData: (prev) => prev,
  });
export const useCustomers = () => useQuery({ queryKey: ak.customers, queryFn: () => api.get<AdminCustomerRow[]>('/admin/customers') });
export const useVouchers = () => useQuery({ queryKey: ak.vouchers, queryFn: () => api.get<AdminVoucherRow[]>('/admin/vouchers') });
export const useAdmins = () => useQuery({ queryKey: ak.admins, queryFn: () => api.get<AdminListRow[]>('/admin/admins') });
export const useZones = () => useQuery({ queryKey: ak.zones, queryFn: () => api.get<AdminZoneRow[]>('/admin/zones') });

const range = (f: string, t: string) => `from=${f}&to=${t}`;
export const useZoneReport = (f: string, t: string, enabled = true) =>
  useQuery({
    queryKey: ak.zoneReport(f, t),
    queryFn: () => api.get<ZoneComparison>(`/admin/analytics/zones?${range(f, t)}`),
    enabled,
    placeholderData: (prev) => prev,
  });
export const useRevenue = (d: string, enabled = true) =>
  useQuery({ queryKey: ak.revenue(d), queryFn: () => api.get<DailyRevenue>(`/admin/analytics/revenue?date=${d}`), enabled, placeholderData: (prev) => prev });
export const useRiders = (f: string, t: string, enabled = true) =>
  useQuery({ queryKey: ak.riders(f, t), queryFn: () => api.get<RiderInsights>(`/admin/analytics/riders?${range(f, t)}`), enabled, placeholderData: (prev) => prev });
export const useMarket = () => useQuery({ queryKey: ak.market, queryFn: () => api.get<MarketInsights>('/admin/analytics/market') });

/** A mutation that shows the server's success message (or the friendly failure) and refreshes admin data. */
export function useAdminAction<TVars>(fn: (v: TVars) => Promise<{ data: unknown; message?: string }>, opts?: { onSuccess?: (v: TVars) => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: fn,
    onSuccess: (r, v) => {
      if (r.message) toast.success(r.message);
      qc.invalidateQueries({ queryKey: ak.all });
      opts?.onSuccess?.(v);
    },
    onError: (e) => {
      toast.fromError(e);
      // A -3/-4 means someone else changed it: show the current state.
      qc.invalidateQueries({ queryKey: ak.all });
    },
  });
}

/** Today in the browser's local time, YYYY-MM-DD. */
export const today = () => new Date().toLocaleDateString('en-CA');
/** Seed data lives in September 2026, so ranges start there by default. */
export const DATA_START = '2026-09-01';
