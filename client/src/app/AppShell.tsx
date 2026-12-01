import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { LogOut, MoreHorizontal } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { ROLE_LABEL, type Role } from '@deligo/shared';
import { Logo } from '@/brand/Logo';
import { HOME_PATH, useLogout, useSession } from '@/lib/session';
import { cn } from '@/lib/cn';

export type NavItem = { to: string; label: string; icon: LucideIcon; end?: boolean };

function initials(name?: string) {
  return (name ?? '?')
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

function UserChip({ dark }: { dark?: boolean }) {
  const { data: user } = useSession();
  const logout = useLogout();
  return (
    <div className="flex items-center gap-2">
      <span
        className={cn(
          'grid size-9 place-items-center rounded-full text-sm font-bold',
          dark ? 'bg-navy-soft text-white' : 'bg-gradient-to-br from-brand-400 to-brand-700 text-white',
        )}
        aria-hidden
      >
        {initials(user?.name)}
      </span>
      <span className={cn('hidden text-sm font-semibold lg:inline', dark ? 'text-white' : 'text-ink')}>{user?.name}</span>
      <button
        type="button"
        onClick={() => logout.mutate()}
        disabled={logout.isPending}
        className={cn(
          'ml-1 inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-colors',
          dark ? 'text-white/80 hover:bg-white/10 hover:text-white' : 'text-ink-soft hover:bg-brand-50 hover:text-ink',
        )}
      >
        <LogOut className="size-4" aria-hidden />
        <span>Log out</span>
      </button>
    </div>
  );
}

/** Phone tab bar. Up to 5 tabs; with more, the first 4 + a "More" tab that opens the rest. */
function BottomTabs({ nav }: { nav: NavItem[] }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setMoreOpen(false), [pathname]);
  if (nav.length < 2) return null;
  const overflow = nav.length > 5;
  const tabs = overflow ? nav.slice(0, 4) : nav;
  const rest = overflow ? nav.slice(4) : [];
  const restActive = rest.some((n) => pathname === n.to || pathname.startsWith(`${n.to}/`));
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-brand-100 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      {moreOpen && (
        <>
          <button type="button" aria-label="Close menu" className="fixed inset-0 -z-10 cursor-default bg-ink/20" onClick={() => setMoreOpen(false)} />
          <ul id="more-tabs" className="absolute bottom-full right-3 mb-2 min-w-48 overflow-hidden rounded-2xl border border-stone-200 bg-white py-1 shadow-lift">
            {rest.map((n) => (
              <li key={n.to}>
                <NavLink
                  to={n.to}
                  end={n.end}
                  className={({ isActive }) =>
                    cn('flex items-center gap-3 px-4 py-3 text-sm font-semibold', isActive ? 'bg-brand-50 text-brand-700' : 'text-ink-soft hover:bg-stone-50')
                  }
                >
                  <n.icon className="size-5" aria-hidden />
                  {n.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </>
      )}
      <ul className="mx-auto flex max-w-lg justify-around">
        {overflow && (
          <li className="order-last flex-1">
            <button
              type="button"
              aria-expanded={moreOpen}
              aria-controls="more-tabs"
              onClick={() => setMoreOpen((o) => !o)}
              className={cn('flex w-full flex-col items-center gap-0.5 py-2.5 text-[0.7rem] font-semibold', restActive || moreOpen ? 'text-brand-700' : 'text-stone-500')}
            >
              <MoreHorizontal className="size-5" aria-hidden />
              More
            </button>
          </li>
        )}
        {tabs.map((n) => (
          <li key={n.to} className="flex-1">
            <NavLink
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                cn('flex flex-col items-center gap-0.5 py-2.5 text-[0.7rem] font-semibold', isActive ? 'text-brand-700' : 'text-stone-500')
              }
            >
              <n.icon className="size-5" aria-hidden />
              {n.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Admin: dark navy sidebar, like an operations dashboard. */
function AdminShell({ nav }: { nav: NavItem[] }) {
  const { data: user } = useSession();
  return (
    <div className="min-h-dvh bg-paper md:flex">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-navy px-4 py-6 md:flex">
        <Link to="/admin" className="flex items-center gap-2 px-2">
          <Logo tone="light" size={32} />
          <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[0.65rem] font-bold uppercase tracking-wider text-white/70">Admin</span>
        </Link>
        <p className="mt-6 px-3 text-xs font-semibold uppercase tracking-wider text-white/40">
          {user?.adminRole}
          {user?.zoneName ? ` · ${user.zoneName}` : ''}
        </p>
        <nav aria-label="Admin" className="mt-2 flex flex-col gap-1">
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors',
                  isActive ? 'bg-white/12 text-white' : 'text-white/65 hover:bg-white/6 hover:text-white',
                )
              }
            >
              <n.icon className="size-4.5" aria-hidden />
              {n.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-stone-200/70 bg-white/80 px-4 backdrop-blur-md sm:px-8">
          <Link to="/admin" className="md:hidden">
            <Logo size={30} />
          </Link>
          <div className="ml-auto">
            <UserChip />
          </div>
        </header>
        <main id="main" className="px-4 pb-28 pt-6 sm:px-8 md:pb-12">
          <Outlet />
        </main>
      </div>
      <BottomTabs nav={nav} />
    </div>
  );
}

/** Customer, partner, rider: warm top bar; nav in the header (customer) or a side rail. */
/** True while the page is scrolled less than `px` (header sits over a full-width galaxy hero). */
function useAtTop(px: number, enabled: boolean) {
  const [top, setTop] = useState(true);
  useEffect(() => {
    if (!enabled) return;
    const on = () => setTop(window.scrollY < px);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, [px, enabled]);
  return enabled && top;
}

export function AppShell({ role, nav, headerExtra }: { role: Role; nav: NavItem[]; headerExtra?: ReactNode }) {
  const { pathname } = useLocation();
  // Customer home draws its galaxy hero edge to edge, under a see-through header.
  const galaxyPage = role === 'customer' && pathname === '/customer';
  const overGalaxy = useAtTop(300, galaxyPage);
  if (role === 'admin') return <AdminShell nav={nav} />;
  const topNav = role === 'customer';

  return (
    <div className="min-h-dvh overflow-x-clip bg-paper">
      <header
        className={cn(
          'sticky top-0 z-40 border-b backdrop-blur-md transition-colors duration-300',
          overGalaxy ? 'border-transparent bg-transparent text-white' : 'border-stone-200/60 bg-paper/85 text-ink',
        )}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
          <Link to={HOME_PATH[role]} aria-label="DeliGo home" className="shrink-0">
            <Logo tone={overGalaxy ? 'light' : 'dark'} />
          </Link>
          {topNav && nav.length > 1 ? (
            <nav aria-label="Main" className="hidden items-center gap-7 text-sm font-semibold md:flex">
              {nav.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  end={n.end}
                  className={({ isActive }) =>
                    cn(
                      'relative py-5 transition-colors',
                      isActive
                        ? cn(
                            'after:absolute after:bottom-0 after:left-0 after:h-[3px] after:w-full after:rounded-full',
                            overGalaxy ? 'text-white after:bg-mint-400' : 'text-brand-700 after:bg-brand-500',
                          )
                        : overGalaxy
                          ? 'text-white/70 hover:text-white'
                          : 'text-ink-soft hover:text-ink',
                    )
                  }
                >
                  {n.label}
                </NavLink>
              ))}
            </nav>
          ) : (
            <span className="hidden rounded-md bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700 sm:inline">{ROLE_LABEL[role]}</span>
          )}
          <div className="ml-auto flex items-center gap-1">
            {headerExtra}
            <UserChip dark={overGalaxy} />
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-8 px-4 pb-28 pt-6 sm:px-6 md:pb-12">
        {!topNav && nav.length > 1 && (
          <nav aria-label="Main" className="sticky top-22 hidden h-fit w-56 shrink-0 flex-col gap-1 md:flex">
            {nav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors',
                    isActive ? 'bg-white text-ink shadow-card' : 'text-stone-600 hover:bg-brand-50 hover:text-ink',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <n.icon className={cn('size-4.5', isActive ? 'text-brand-600' : 'text-stone-400')} aria-hidden />
                    {n.label}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        )}
        <main id="main" className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
      <BottomTabs nav={nav} />
    </div>
  );
}
