/**
 * Token storage boundary.
 *
 * The web client keeps refresh credentials in sessionStorage (not localStorage),
 * while access tokens remain in memory. Native desktop/mobile builds should
 * provide an OS-backed implementation (Windows Credential Manager / Keychain /
 * Android Keystore) behind this interface before shipping persistent sessions.
 */
const REFRESH_TOKEN_KEY = 'folio.auth.refresh.v1';

export interface TokenVault {
  readRefreshToken(): string | null;
  writeRefreshToken(token: string): void;
  clear(): void;
}

export const sessionTokenVault: TokenVault = {
  readRefreshToken() {
    try { return window.sessionStorage.getItem(REFRESH_TOKEN_KEY); }
    catch { return null; }
  },
  writeRefreshToken(token) {
    try { window.sessionStorage.setItem(REFRESH_TOKEN_KEY, token); }
    catch { /* Private browsing or restricted storage: session remains in memory. */ }
  },
  clear() {
    try { window.sessionStorage.removeItem(REFRESH_TOKEN_KEY); }
    catch { /* Nothing to clear. */ }
  }
};
