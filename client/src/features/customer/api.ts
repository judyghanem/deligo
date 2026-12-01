// Customer data hooks (TanStack Query). The server computes everything (prices,
// totals, ETA, eligibility); the client only displays it and invalidates caches.
import { createContext, useContext } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  Address,
  BusinessCardRow,
  BusinessPage,
  Cart,
  CustomerHome,
  OrderDetail,
  OrderSummary,
  ProductRow,
  SavedCard,
  Voucher,
} from '@deligo/shared';
import { api } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';

export const ck = {
  all: ['customer'] as const,
  home: ['customer', 'home'] as const,
  cart: (v?: number | null) => ['customer', 'cart', v ?? null] as const,
  explore: (q: string, c: string) => ['customer', 'explore', q, c] as const,
  business: (id: number) => ['customer', 'business', id] as const,
  favorites: ['customer', 'favorites'] as const,
  orders: ['customer', 'orders'] as const,
  order: (id: number) => ['customer', 'order', id] as const,
  addresses: ['customer', 'addresses'] as const,
  cards: ['customer', 'cards'] as const,
  vouchers: ['customer', 'vouchers'] as const,
  profile: ['customer', 'profile'] as const,
};

export const useHome = () => useQuery({ queryKey: ck.home, queryFn: () => api.get<CustomerHome>('/customer/home') });
export const useCart = (voucherId?: number | null) =>
  useQuery({
    queryKey: ck.cart(voucherId),
    queryFn: () => api.get<Cart>(`/customer/cart${voucherId ? `?voucher_id=${voucherId}` : ''}`),
    placeholderData: (prev) => prev,
  });
export const useExplore = (q: string, category: string) =>
  useQuery({
    queryKey: ck.explore(q, category),
    queryFn: () =>
      api.get<{ source: string; zone: string | null; hasAddress: boolean; businesses: BusinessCardRow[] }>(
        `/customer/businesses?${new URLSearchParams({ ...(q ? { q } : {}), ...(category ? { category } : {}) })}`,
      ),
    placeholderData: (prev) => prev,
  });
export const useBusiness = (id: number) => useQuery({ queryKey: ck.business(id), queryFn: () => api.get<BusinessPage>(`/customer/businesses/${id}`) });
export const useFavorites = () =>
  useQuery({ queryKey: ck.favorites, queryFn: () => api.get<{ products: ProductRow[]; businesses: (BusinessCardRow & { status: string })[] }>('/customer/favorites') });
export const useOrders = () => useQuery({ queryKey: ck.orders, queryFn: () => api.get<OrderSummary[]>('/customer/orders') });
export const useOrder = (id: number) =>
  useQuery({ queryKey: ck.order(id), queryFn: () => api.get<OrderDetail>(`/customer/orders/${id}`), refetchInterval: 30_000 });
export const useAddresses = () => useQuery({ queryKey: ck.addresses, queryFn: () => api.get<Address[]>('/customer/addresses') });
export const useCards = () => useQuery({ queryKey: ck.cards, queryFn: () => api.get<SavedCard[]>('/customer/cards') });
export const useVouchers = () => useQuery({ queryKey: ck.vouchers, queryFn: () => api.get<Voucher[]>('/customer/vouchers') });
export const useProfile = () =>
  useQuery({ queryKey: ck.profile, queryFn: () => api.get<CustomerHome['profile']>('/customer/profile') });

/** A mutation that shows the server's success message (or friendly failure) and refreshes customer data. */
export function useCustomerAction<TVars>(
  fn: (v: TVars) => Promise<{ data: unknown; message?: string }>,
  opts?: { quiet?: boolean; quietError?: boolean; onSuccess?: (data: unknown, v: TVars) => void },
) {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: fn,
    onSuccess: (r, v) => {
      if (!opts?.quiet && r.message) toast.success(r.message);
      qc.invalidateQueries({ queryKey: ck.all });
      opts?.onSuccess?.(r.data, v);
    },
    onError: (e) => {
      if (!opts?.quietError) toast.fromError(e);
    },
  });
}

/* ------------------------------------------------------------------ cart drawer UI state */

type CartUI = { open: () => void; close: () => void; isOpen: boolean; bump: number; notifyAdded: () => void };
export const CartUIContext = createContext<CartUI | null>(null);
export function useCartUI() {
  const v = useContext(CartUIContext);
  if (!v) throw new Error('useCartUI must be used inside the customer layout');
  return v;
}

/** Add a product to the cart (Create_Cart if needed, then Add_To_Cart). */
export function useAddToCart() {
  const ui = useCartUI();
  return useCustomerAction(
    (v: { product_id: number; quantity: number; notes?: string }) => api.post('/customer/cart/items', v),
    { onSuccess: () => ui.notifyAdded() },
  );
}

/** Optimistic favorite heart: flips immediately, rolls back if Toggle_Favorite fails. */
export function useToggleFavorite() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (v: { item_type: 'Business' | 'Product'; item_id: number }) => api.post<{ is_favorite: boolean }>('/customer/favorites/toggle', v),
    onSuccess: () => qc.invalidateQueries({ queryKey: ck.all }),
    onError: (e) => {
      toast.fromError(e);
      qc.invalidateQueries({ queryKey: ck.all });
    },
  });
}
