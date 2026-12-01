import { createContext, useContext } from 'react';
import type { LoginInput, RegisterInput, User } from '@/api';

export interface AuthContextValue {
  token: string | null;
  user: User | undefined;
  isLoadingUser: boolean;
  login: (input: LoginInput) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
