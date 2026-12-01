import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { AppProviders, AppRoutes } from '@/App';
import { tokenStore } from '@/auth/tokenStore';
import { createQueryClient } from '@/queryClient';
import { VALID_TOKEN } from './handlers';

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
}

/** Renders the real app routes at `route`, optionally already signed in. */
export function renderApp(route: string, { signedIn = true }: { signedIn?: boolean } = {}) {
  if (signedIn) tokenStore.set(VALID_TOKEN);
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({ queries: { ...queryClient.getDefaultOptions().queries, retry: false } });
  const user = userEvent.setup();
  const utils = render(
    <MemoryRouter initialEntries={[route]}>
      <AppProviders queryClient={queryClient}>
        <AppRoutes />
        <LocationProbe />
      </AppProviders>
    </MemoryRouter>,
  );
  return { ...utils, user, queryClient };
}

/** Renders a single element inside the providers (no app routes). */
export function renderWithProviders(ui: ReactElement, route = '/') {
  const queryClient = createQueryClient();
  const user = userEvent.setup();
  const utils = render(
    <MemoryRouter initialEntries={[route]}>
      <AppProviders queryClient={queryClient}>
        <Routes>
          <Route path="*" element={ui} />
        </Routes>
      </AppProviders>
    </MemoryRouter>,
  );
  return { ...utils, user, queryClient };
}
