import { useCallback, useMemo, useState } from 'react';
import { Compass, Heart, Home, Receipt, UserRound } from 'lucide-react';
import { AppShell, type NavItem } from '@/app/AppShell';
import { CartUIContext } from './api';
import { CartButton, CartDrawer } from './CartDrawer';

export const CUSTOMER_NAV: NavItem[] = [
  { to: '/customer', label: 'Home', icon: Home, end: true },
  { to: '/customer/explore', label: 'Explore', icon: Compass },
  { to: '/customer/orders', label: 'Orders', icon: Receipt },
  { to: '/customer/favorites', label: 'Favorites', icon: Heart },
  { to: '/customer/profile', label: 'Profile', icon: UserRound },
];

/** Customer area: top navigation, global cart button + slide-out cart drawer. */
export function CustomerLayout() {
  const [isOpen, setOpen] = useState(false);
  const [bump, setBump] = useState(0);
  const open = useCallback(() => setOpen(true), []);
  const close = useCallback(() => setOpen(false), []);
  const notifyAdded = useCallback(() => setBump((b) => b + 1), []);
  const value = useMemo(() => ({ isOpen, open, close, bump, notifyAdded }), [isOpen, open, close, bump, notifyAdded]);
  return (
    <CartUIContext.Provider value={value}>
      <AppShell role="customer" nav={CUSTOMER_NAV} headerExtra={<CartButton />} />
      <CartDrawer />
    </CartUIContext.Provider>
  );
}
