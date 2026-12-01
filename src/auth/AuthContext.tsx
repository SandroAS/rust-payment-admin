import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { authApi } from '@/api';
import type { LoginInput, RegisterInput } from '@/api';
import { queryKeys } from '@/lib/queryKeys';
import { tokenStore } from './tokenStore';
import { AuthContext } from './useAuth';
import type { AuthContextValue } from './useAuth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const token = useSyncExternalStore(tokenStore.subscribe, tokenStore.get, tokenStore.get);

  const me = useQuery({
    queryKey: queryKeys.me,
    queryFn: authApi.me,
    enabled: token !== null,
    staleTime: 5 * 60_000,
  });

  // Token dropped (logout or a 401 anywhere): forget every cached merchant resource.
  useEffect(() => {
    if (token === null) queryClient.clear();
  }, [token, queryClient]);

  const login = useCallback(
    async (input: LoginInput) => {
      const { token: jwt, user } = await authApi.login(input);
      queryClient.setQueryData(queryKeys.me, user);
      tokenStore.set(jwt);
      return user;
    },
    [queryClient],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const { token: jwt, user } = await authApi.register(input);
      queryClient.setQueryData(queryKeys.me, user);
      tokenStore.set(jwt);
      return user;
    },
    [queryClient],
  );

  const logout = useCallback(() => tokenStore.clear(), []);

  const value = useMemo<AuthContextValue>(
    () => ({ token, user: me.data, isLoadingUser: me.isPending && token !== null, login, register, logout }),
    [token, me.data, me.isPending, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
