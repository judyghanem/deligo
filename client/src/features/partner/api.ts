import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MyBusiness, MyProduct, PartnerOverview, PartnerPerformance } from '@deligo/shared';
import { api } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';

export const pk = {
  all: ['partner'] as const,
  overview: ['partner', 'overview'] as const,
  business: ['partner', 'business'] as const,
  products: ['partner', 'products'] as const,
  performance: (from: string, to: string) => ['partner', 'performance', from, to] as const,
};

export const useOverview = () => useQuery({ queryKey: pk.overview, queryFn: () => api.get<PartnerOverview>('/partner/overview') });
export const useMyBusiness = () => useQuery({ queryKey: pk.business, queryFn: () => api.get<MyBusiness | null>('/partner/business') });
export const useMyProducts = () => useQuery({ queryKey: pk.products, queryFn: () => api.get<MyProduct[]>('/partner/products') });
export const usePerformance = (from: string, to: string, enabled = true) =>
  useQuery({
    queryKey: pk.performance(from, to),
    queryFn: () => api.get<PartnerPerformance>(`/partner/performance?from=${from}&to=${to}`),
    enabled: enabled && !!from && !!to && from <= to,
    placeholderData: (prev) => prev,
  });

/** Partner write: shows the server message, refreshes partner data. */
export function usePartnerAction<TVars>(fn: (v: TVars) => Promise<{ data: unknown; message?: string }>, opts?: { onSuccess?: () => void; quietError?: boolean }) {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: fn,
    onSuccess: (r) => {
      if (r.message) toast.success(r.message);
      qc.invalidateQueries({ queryKey: pk.all });
      opts?.onSuccess?.();
    },
    onError: (e) => {
      if (!opts?.quietError) toast.fromError(e);
    },
  });
}

/** "2026-09-01" -> "1 Sept 2026" (local date, never shifted by UTC). */
export function niceDate(ymd: string) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Default period covering the seed data (Sept 2026) through today. */
export function defaultPeriod() {
  const today = new Date();
  const to = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  return { from: '2026-09-01', to };
}
