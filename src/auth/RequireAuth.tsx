import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './useAuth';

export interface LoginRedirectState {
  from?: string;
}

/** Guards the private area. Dropping the token (logout / 401) re-renders this and redirects to /login. */
export function RequireAuth() {
  const { token } = useAuth();
  const location = useLocation();

  if (!token) {
    const state: LoginRedirectState = { from: `${location.pathname}${location.search}` };
    return <Navigate to="/login" replace state={state} />;
  }
  return <Outlet />;
}
