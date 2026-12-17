export type Workspace = { id: string; name: string; icon?: string | null; pageCount: number; createdAt: string };
export type Page = { id: string; title: string; icon?: string | null; coverImageUrl?: string | null; isFavourite: boolean; lastOpenedAt: string; workspaceId: string };
export type Block = { id: string; pageId: string; type: number; content: string; position: number; createdAt?: string; updatedAt?: string };
export type SyncState = 'synced' | 'pending' | 'offline' | 'error';

const DB_NAME = 'folio-local';
const DB_VERSION = 1;
type StoreName = 'workspaces' | 'pages' | 'blocks' | 'queue';
type QueueItem = { id: string; method: string; path: string; body?: unknown; createdAt: number };
let database: Promise<IDBDatabase> | undefined;

function db() {
  if (!('indexedDB' in window)) return Promise.reject(new Error('IndexedDB is unavailable in this browser.'));
  if (!database) database = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const value = request.result;
      for (const store of ['workspaces', 'pages', 'blocks', 'queue'] as StoreName[]) {
        if (!value.objectStoreNames.contains(store)) value.createObjectStore(store, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return database;
}

async function all<T>(store: StoreName): Promise<T[]> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const request = d.transaction(store, 'readonly').objectStore(store).getAll();
    request.onsuccess = () => resolve(request.result as T[]);
    request.onerror = () => reject(request.error);
  });
}
async function put<T extends { id: string }>(store: StoreName, value: T) {
  const d = await db();
  return new Promise<void>((resolve, reject) => {
    const tx = d.transaction(store, 'readwrite');
    tx.objectStore(store).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
async function remove(store: StoreName, id: string) {
  const d = await db();
  return new Promise<void>((resolve, reject) => {
    const tx = d.transaction(store, 'readwrite');
    tx.objectStore(store).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

const API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const LOCAL_ONLY = new URLSearchParams(window.location.search).get('desktop') === '1';

let accessToken = sessionStorage.getItem('folio.access') || '';
let refreshToken = localStorage.getItem('folio.refresh') || '';
export type User = { id: string; displayName: string; email: string };
export function currentUser(): User | null {
  if (LOCAL_ONLY) return { id: 'local-user', displayName: 'Local workspace', email: 'local@folio.invalid' };
  const raw = localStorage.getItem('folio.user');
  try { return raw ? JSON.parse(raw) as User : null; } catch { return null; }
}
export function hasSession() { return LOCAL_ONLY || Boolean(currentUser()); }
export async function restoreSession() { if (LOCAL_ONLY) return true; if (!refreshToken || !navigator.onLine) return Boolean(currentUser()); try { await refresh(); } catch { return Boolean(currentUser()); } return Boolean(currentUser()); }

async function refresh() {
  if (!refreshToken) return false;
  const response = await fetch(`${API}/api/auth/refresh`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
  if (!response.ok) { clearSession(); return false; }
  const result = await response.json();
  saveSession(result);
  return true;
}
function saveSession(result: { accessToken: string; refreshToken: string; user: User }) {
  accessToken = result.accessToken;
  refreshToken = result.refreshToken;
  sessionStorage.setItem('folio.access', accessToken);
  localStorage.setItem('folio.refresh', refreshToken);
  localStorage.setItem('folio.user', JSON.stringify(result.user));
}
export function clearSession() {
  accessToken = ''; refreshToken = '';
  sessionStorage.removeItem('folio.access');
  localStorage.removeItem('folio.refresh');
  localStorage.removeItem('folio.user');
}
export async function authenticate(mode: 'login' | 'register', payload: Record<string, string>) {
  const response = await fetch(`${API}/api/auth/${mode}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Unable to sign in. Check your details and API connection.');
  saveSession(data);
  return data.user as User;
}

async function request<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  let response: Response;
  try { response = await fetch(`${API}${path}`, { ...init, headers }); }
  catch { throw new Error('You are offline. Your changes are saved on this device.'); }
  if (response.status === 401 && retry && await refresh()) return request<T>(path, init, false);
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || `Request failed (${response.status}).`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export async function loadWorkspaces() {
  if (LOCAL_ONLY) return all<Workspace>('workspaces');
  try {
    const values = await request<Workspace[]>('/api/workspace');
    for (const value of values) await put('workspaces', value);
    return values;
  } catch (error) {
    const cached = await all<Workspace>('workspaces');
    if (cached.length || !navigator.onLine) return cached;
    throw error;
  }
}
export async function loadPages(workspaceId: string) {
  if (LOCAL_ONLY) return (await all<Page>('pages')).filter(value => value.workspaceId === workspaceId);
  try {
    const values = await request<Omit<Page, 'workspaceId'>[]>(`/api/page?workspaceId=${workspaceId}`);
    const pages = values.map(value => ({ ...value, workspaceId }));
    for (const value of pages) await put('pages', value);
    return pages;
  } catch (error) {
    const cached = (await all<Page>('pages')).filter(value => value.workspaceId === workspaceId);
    if (cached.length || !navigator.onLine) return cached;
    throw error;
  }
}
export async function loadBlocks(pageId: string) {
  if (LOCAL_ONLY) return (await all<Block>('blocks')).filter(value => value.pageId === pageId).sort((a, b) => a.position - b.position);
  try {
    const values = await request<Block[]>(`/api/block?pageId=${pageId}`);
    for (const value of values) await put('blocks', value);
    return values.sort((a, b) => a.position - b.position);
  } catch (error) {
    const cached = (await all<Block>('blocks')).filter(value => value.pageId === pageId);
    if (cached.length || !navigator.onLine) return cached.sort((a, b) => a.position - b.position);
    throw error;
  }
}

async function enqueue(method: string, path: string, body?: unknown) {
  if (LOCAL_ONLY) return;
  await put<QueueItem>('queue', { id: crypto.randomUUID(), method, path, body, createdAt: Date.now() });
}
export async function syncPending() {
  if (LOCAL_ONLY) return;
  if (!navigator.onLine || !hasSession()) return;
  const queue = (await all<QueueItem>('queue')).sort((a, b) => a.createdAt - b.createdAt);
  for (const item of queue) {
    await request(item.path, { method: item.method, body: item.body === undefined ? undefined : JSON.stringify(item.body) });
    await remove('queue', item.id);
  }
}
export async function pendingCount() { return (await all<QueueItem>('queue')).length; }

export async function createWorkspace(name: string) {
  const local = { id: crypto.randomUUID(), name, icon: '📚', pageCount: 0, createdAt: new Date().toISOString() };
  await put('workspaces', local);
  if (!LOCAL_ONLY && navigator.onLine && hasSession()) {
    try {
      const saved = await request<Workspace>('/api/workspace', { method: 'POST', body: JSON.stringify({ id: local.id, name, icon: local.icon }) });
      await remove('workspaces', local.id); await put('workspaces', saved); return saved;
    } catch { /* keep local copy and queue below */ }
  }
  await enqueue('POST', '/api/workspace', { id: local.id, name, icon: local.icon });
  return local;
}
export async function createPage(workspaceId: string, title: string) {
  const local: Page = { id: crypto.randomUUID(), title, icon: '📄', isFavourite: false, lastOpenedAt: new Date().toISOString(), workspaceId };
  await put('pages', local);
  if (!LOCAL_ONLY && navigator.onLine && hasSession()) {
    try {
      const saved = await request<Omit<Page, 'workspaceId'>>(`/api/page?workspaceId=${workspaceId}`, { method: 'POST', body: JSON.stringify({ id: local.id, title, icon: local.icon, coverImageUrl: null }) });
      const page = { ...saved, workspaceId }; await remove('pages', local.id); await put('pages', page); return page;
    } catch { /* queue for later */ }
  }
  await enqueue('POST', `/api/page?workspaceId=${workspaceId}`, { id: local.id, title, icon: local.icon, coverImageUrl: null });
  return local;
}
export async function createBlock(pageId: string, type: number, content: string, position: number) {
  const local: Block = { id: crypto.randomUUID(), pageId, type, content, position };
  await put('blocks', local);
  const body = { id: local.id, pageId, type, content, position };
  if (!LOCAL_ONLY && navigator.onLine && hasSession()) {
    try {
      const saved = await request<Block>('/api/block', { method: 'POST', body: JSON.stringify(body) });
      await remove('blocks', local.id); await put('blocks', saved); return saved;
    } catch { /* queue for later */ }
  }
  await enqueue('POST', '/api/block', body);
  return local;
}
export async function deleteBlock(block: Block) {
  await remove('blocks', block.id);
  if (!LOCAL_ONLY && navigator.onLine && hasSession()) {
    try { await request(`/api/block/${block.id}`, { method: 'DELETE' }); return; }
    catch { /* queue deletion for the next sync */ }
  }
  await enqueue('DELETE', `/api/block/${block.id}`);
}

export async function updateBlock(block: Block, content: string, type = block.type) {
  const updated = { ...block, type, content, updatedAt: new Date().toISOString() };
  await put('blocks', updated);
  const body = { type, content };
  if (!LOCAL_ONLY && navigator.onLine && hasSession()) {
    try { await request(`/api/block/${block.id}`, { method: 'PUT', body: JSON.stringify(body) }); return updated; }
    catch { /* queue for later */ }
  }
  await enqueue('PUT', `/api/block/${block.id}`, body);
  return updated;
}

export async function updatePage(page: Page, title: string) {
  const updated = { ...page, title };
  await put('pages', updated);
  const body = { title, icon: page.icon ?? null, coverImageUrl: page.coverImageUrl ?? null };
  if (!LOCAL_ONLY && navigator.onLine && hasSession()) {
    try { await request(`/api/page/${page.id}`, { method: 'PUT', body: JSON.stringify(body) }); return updated; }
    catch { /* persist for the next sync */ }
  }
  await enqueue('PUT', `/api/page/${page.id}`, body);
  return updated;
}
