import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { tokenStore } from '@/auth/tokenStore';
import { resetDb } from './handlers';
import { server } from './server';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  resetDb();
  window.localStorage.clear();
  tokenStore.reload();
});
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());
