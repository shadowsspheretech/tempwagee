import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '../store/auth';
import type { Role } from '../lib/api';

/**
 * Sends signed-out visitors back to the welcome screen, and anyone whose
 * role does not match to their own home. Returns `true` once it is safe
 * to render the protected content.
 */
export function useRequireAuth(...roles: Role[]): boolean {
  const { ready, user } = useAuth();
  const router = useRouter();

  const allowed = !!user && (roles.length === 0 || roles.includes(user.role));

  useEffect(() => {
    if (!ready) return;

    if (!user) {
      router.replace('/splash_screen');
      return;
    }
    if (roles.length > 0 && !roles.includes(user.role)) {
      router.replace(HOME_FOR[user.role]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, user?.id, user?.role]);

  return ready && allowed;
}

export const HOME_FOR: Record<Role, string> = {
  worker: '/jobs',
  employer: '/employer',
  admin: '/admin',
};
