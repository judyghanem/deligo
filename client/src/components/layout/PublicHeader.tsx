import { Link, useLocation } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Logo } from '@/brand/Logo';
import { cn } from '@/lib/cn';

const LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Businesses', href: '/#businesses' },
  { label: 'Categories', href: '/#categories' },
  { label: 'About', href: '/#about' },
];

/** Minimal public navigation shared by the landing and auth pages. `dark` sits on the night backdrop. */
export function PublicHeader({ loginRole = 'customer', tone = 'light' }: { loginRole?: string; tone?: 'light' | 'dark' }) {
  const { pathname, hash } = useLocation();
  const current = pathname === '/' ? `/${hash}` : '';
  const dark = tone === 'dark';
  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b backdrop-blur-md',
        dark ? 'border-white/10 bg-[#120B33]/40' : 'border-stone-200/60 bg-white/70',
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-4 sm:px-6">
        <Link to="/" aria-label="DeliGo home">
          <Logo size={34} tone={dark ? 'light' : 'dark'} />
        </Link>
        <nav aria-label="Site" className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => {
            const active = current === l.href || (l.href === '/' && current === '/');
            return (
              <Link
                key={l.label}
                to={l.href}
                className={cn(
                  'relative rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
                  dark
                    ? active
                      ? 'text-white'
                      : 'text-white/65 hover:bg-white/10 hover:text-white'
                    : active
                      ? 'text-brand-700'
                      : 'text-ink-soft hover:bg-brand-50 hover:text-ink',
                )}
              >
                {l.label}
                {active && <span className="absolute inset-x-3 -bottom-[0.6rem] h-[3px] rounded-full bg-gradient-to-r from-brand-500 to-mint-400" />}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link
            to={`/auth/${loginRole}/login`}
            className={cn(
              'inline-flex h-10 items-center rounded-[0.7rem] border px-4 text-sm font-semibold transition-colors',
              dark ? 'border-white/20 text-white hover:border-white/50 hover:bg-white/10' : 'border-stone-200 bg-white text-ink hover:border-brand-300 hover:text-brand-800',
            )}
          >
            Log in
          </Link>
          <Link
            to="/auth/customer/register"
            className={cn(
              'group relative inline-flex h-10 items-center gap-1.5 overflow-hidden rounded-[0.7rem] px-4 text-sm font-semibold transition-all hover:-translate-y-px',
              dark
                ? 'bg-white text-brand-800 shadow-[0_8px_24px_-8px_rgb(45_212_191/0.7)] hover:shadow-[0_0_0_1px_#2DD4BF,0_10px_30px_-8px_rgb(45_212_191/0.9)]'
                : 'bg-[linear-gradient(110deg,#7C3AED,#5B21B6)] text-white shadow-brand',
            )}
          >
            Get started
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </div>
      </div>
    </header>
  );
}
