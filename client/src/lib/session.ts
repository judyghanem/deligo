import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import type { Role, SessionUser } from '@deligo/shared';
import { api } from './api';

export const sessionKey = ['session'] as const;

/** Who is signed in. The server decides from the httpOnly session cookie. */
export function useSession() {
  return useQuery({
    queryKey: sessionKey,
    queryFn: () => api.get<SessionUser | null>('/auth/me'),
    staleTime: 60_000,
  });
}

export const HOME_PATH: Record<Role, string> = {
  customer: '/customer',
  partner: '/partner',
  rider: '/rider',
  admin: '/admin',
};

export function useLogout() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: () => api.post<null>('/auth/logout'),
    onSettled: () => {
      qc.clear();
      qc.setQueryData(sessionKey, null);
      navigate('/', { replace: true });
    },
  });
}
