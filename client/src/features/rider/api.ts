// Rider data hooks (TanStack Query). The server/database decides everything (who is
// assigned, earnings, ratings); the client only displays it and refreshes caches.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { RiderDashboard, RiderPerformance } from '@deligo/shared';
import { api } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';

export const rk = {
  all: ['rider'] as const,
  dashboard: ['rider', 'dashboard'] as const,
  performance: (from: string, to: string) => ['rider', 'performance', from, to] as const,
};

export const useDashboard = () =>
  useQuery({ queryKey: rk.dashboard, queryFn: () => api.get<RiderDashboard>('/rider/dashboard'), refetchInterval: 30_000 });

export const usePerformance = (from: string, to: string, enabled: boolean) =>
  useQuery({
    queryKey: rk.performance(from, to),
    queryFn: () => api.get<RiderPerformance>(`/rider/performance?${new URLSearchParams({ from, to })}`),
    enabled,
    placeholderData: (prev) => prev,
  });

/** A rider action: shows the friendly failure, refreshes rider data. */
export function useRiderAction<TVars>(
  fn: (v: TVars) => Promise<{ data: unknown; message?: string }>,
  opts?: { toastSuccess?: boolean; onSuccess?: (message: string | undefined, v: TVars) => void },
) {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: fn,
    onSuccess: (r, v) => {
      if (opts?.toastSuccess && r.message) toast.success(r.message);
      qc.invalidateQueries({ queryKey: rk.all });
      opts?.onSuccess?.(r.message, v);
    },
    onError: (e) => {
      toast.fromError(e);
      qc.invalidateQueries({ queryKey: rk.all });
    },
  });
}

export const useSetAvailability = () =>
  useRiderAction((is_available: boolean) => api.post('/rider/availability', { is_available }), { toastSuccess: true });

/** Local calendar day as YYYY-MM-DD (never shifted by UTC). */
export function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const dateTime = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—';
export const timeOnly = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
