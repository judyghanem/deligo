import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { Role } from '@deligo/shared';
import { HOME_PATH, useSession } from '@/lib/session';
import { FullPageLoader } from '@/components/ui/States';

/** Pages of a user type open only for a signed-in user of that type (3.1.c).
 *  This is UX only - every API route is guarded on the server as well. */
export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { data: user, isPending } = useSession();
  const location = useLocation();
  if (isPending) return <FullPageLoader label="Checking your session" />;
  if (!user) return <Navigate to={`/auth/${role}/login`} replace state={{ from: location.pathname }} />;
  if (user.role !== role) return <Navigate to={HOME_PATH[user.role]} replace />;
  return <>{children}</>;
}
