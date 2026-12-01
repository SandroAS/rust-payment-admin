/**
 * JWT holder: the in-memory value is the source of truth; localStorage only
 * persists it across reloads. Subscribable so React can react to logout/401.
 */
const STORAGE_KEY = 'rust-payment-admin.token';

type Listener = () => void;

function readPersisted(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function persist(token: string | null) {
  try {
    if (token) window.localStorage.setItem(STORAGE_KEY, token);
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // storage unavailable (private mode, quota) - keep the in-memory token only
  }
}

let token: string | null = typeof window === 'undefined' ? null : readPersisted();
const listeners = new Set<Listener>();

export const tokenStore = {
  get: () => token,
  set(next: string | null) {
    if (next === token) return;
    token = next;
    persist(next);
    listeners.forEach((listener) => listener());
  },
  clear() {
    tokenStore.set(null);
  },
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  /** Re-reads localStorage (used by tests and cross-tab sync). */
  reload() {
    token = readPersisted();
    listeners.forEach((listener) => listener());
  },
  storageKey: STORAGE_KEY,
};
