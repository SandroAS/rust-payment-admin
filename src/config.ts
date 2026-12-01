const trimTrailingSlash = (value: string) => value.replace(/\/+$/, '');

export const config = {
  apiUrl: trimTrailingSlash(import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1'),
  checkoutUrl: trimTrailingSlash(import.meta.env.VITE_CHECKOUT_URL || 'http://localhost:3000'),
} as const;

export const checkoutLink = (productId: string) => `${config.checkoutUrl}/checkout/${productId}`;
