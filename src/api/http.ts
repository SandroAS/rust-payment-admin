import { tokenStore } from '@/auth/tokenStore';
import { config } from '@/config';
import { createApiClient } from './client';

/** App-wide client: reads the JWT from the token store and drops it on 401 (which redirects to /login). */
export const http = createApiClient({
  baseUrl: config.apiUrl,
  getToken: tokenStore.get,
  onUnauthorized: tokenStore.clear,
});
