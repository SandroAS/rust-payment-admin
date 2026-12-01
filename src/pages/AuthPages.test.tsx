import { screen, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { tokenStore } from '@/auth/tokenStore';
import { API, apiError, VALID_TOKEN } from '@/test/handlers';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

const location = () => screen.getByTestId('location').textContent;

describe('authentication', () => {
  it('redirects anonymous users to /login', async () => {
    renderApp('/sales', { signedIn: false });
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(location()).toBe('/login');
  });

  it('validates the login form before calling the API', async () => {
    const { user } = renderApp('/login', { signedIn: false });
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter a valid email')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
  });

  it('shows a friendly message on wrong credentials', async () => {
    const { user } = renderApp('/login', { signedIn: false });
    await user.type(screen.getByLabelText('Email'), 'ana@shop.com');
    await user.type(screen.getByLabelText('Password'), 'wrong-pass');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
    expect(tokenStore.get()).toBeNull();
  });

  it('logs in, persists the token and returns to the page that was requested', async () => {
    const { user } = renderApp('/sales', { signedIn: false });
    await user.type(await screen.findByLabelText('Email'), 'ana@shop.com');
    await user.type(screen.getByLabelText('Password'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('heading', { name: 'Sales' })).toBeInTheDocument();
    expect(location()).toBe('/sales');
    expect(tokenStore.get()).toBe(VALID_TOKEN);
    expect(window.localStorage.getItem(tokenStore.storageKey)).toBe(VALID_TOKEN);
  });

  it('logs out and clears the stored token', async () => {
    const { user } = renderApp('/');
    await user.click(await screen.findByRole('button', { name: 'Log out' }));
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(window.localStorage.getItem(tokenStore.storageKey)).toBeNull();
  });

  it('drops the session and redirects to /login when the API answers 401', async () => {
    server.use(http.get(`${API}/sales`, () => apiError(401, 'unauthorized', 'token expired')));
    renderApp('/sales');
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    await waitFor(() => expect(tokenStore.get()).toBeNull());
  });

  it('registers a merchant and shows conflict errors', async () => {
    const { user } = renderApp('/register', { signedIn: false });
    await user.type(screen.getByLabelText('Name'), 'Ana');
    await user.type(screen.getByLabelText('Email'), 'ana@shop.com');
    await user.type(screen.getByLabelText('Password'), 'short');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Password must have at least 8 characters')).toBeInTheDocument();

    await user.clear(screen.getByLabelText('Password'));
    await user.type(screen.getByLabelText('Password'), 'long-enough');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('An account with this email already exists.');

    await user.clear(screen.getByLabelText('Email'));
    await user.type(screen.getByLabelText('Email'), 'new@shop.com');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
  });
});
