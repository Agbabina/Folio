import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  authenticate, clearSession, currentUser, hasSession, loadWorkspaces, loadPages, loadBlocks,
  createWorkspace, createPage, createBlock, updateBlock, updatePage, restoreSession, syncPending, pendingCount,
  type Workspace, type Page, type Block, type User
} from './lib/folio';
import './App.css';

const blockNames = ['Text', 'Heading 1', 'Heading 2', 'Bulleted list', 'Numbered list', 'To-do', 'Quote', 'Code'];
const blockTypes = [0, 1, 2, 8, 9, 7, 11, 13];
const iconFor = (page: Page) => page.icon || '📄';

function App() {
  const [user, setUser] = useState<User | null>(currentUser());
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [pages, setPages] = useState<Page[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [workspaceId, setWorkspaceId] = useState('');
  const [pageId, setPageId] = useState('');
  const [title, setTitle] = useState('');
  const [query, setQuery] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [auth, setAuth] = useState({ displayName: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [online, setOnline] = useState(navigator.onLine);
  const [queued, setQueued] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const selectedPage = pages.find(page => page.id === pageId);
  const filteredPages = useMemo(() => pages.filter(page => page.title.toLowerCase().includes(query.toLowerCase())), [pages, query]);

  const refreshQueue = useCallback(async () => setQueued(await pendingCount()), []);
  const refreshWorkspaces = useCallback(async () => {
    let values = await loadWorkspaces();
    if (values.length === 0) {
      const first = await createWorkspace('My workspace');
      values = [first];
    }
    setWorkspaces(values);
    if (!workspaceId && values[0]) setWorkspaceId(values[0].id);
  }, [workspaceId]);
  const refreshPages = useCallback(async (id: string) => {
    if (!id) { setPages([]); return; }
    const values = await loadPages(id); setPages(values);
    if (!pageId && values[0]) setPageId(values[0].id);
  }, [pageId]);
  const refreshBlocks = useCallback(async (id: string) => {
    if (!id) { setBlocks([]); return; }
    setBlocks(await loadBlocks(id));
  }, []);

  useEffect(() => { void restoreSession().then(() => setUser(currentUser())); }, []);
  useEffect(() => {
    const onOnline = () => { setOnline(true); void syncPending().then(refreshQueue).catch(() => setMessage('Some changes could not sync yet.')); };
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline); window.addEventListener('offline', onOffline);
    return () => { window.removeEventListener('online', onOnline); window.removeEventListener('offline', onOffline); };
  }, [refreshQueue]);
  useEffect(() => { if (user) void refreshWorkspaces().catch(error => setMessage(error.message)); }, [user, refreshWorkspaces]);
  useEffect(() => { void refreshPages(workspaceId).catch(error => setMessage(error.message)); }, [workspaceId, refreshPages]);
  useEffect(() => { void refreshBlocks(pageId).catch(error => setMessage(error.message)); }, [pageId, refreshBlocks]);
  useEffect(() => { void refreshQueue(); }, [refreshQueue]);
  useEffect(() => {
    if (!selectedPage) return;
    setTitle(selectedPage.title);
  }, [selectedPage?.id]);
  useEffect(() => {
    if (!selectedPage || title === selectedPage.title) return;
    const timer = window.setTimeout(() => {
      void updatePage(selectedPage, title)
        .then(updated => setPages(old => old.map(item => item.id === updated.id ? updated : item)))
        .then(refreshQueue);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [title, selectedPage?.id]);

  async function submitAuth(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      const result = await authenticate(authMode, authMode === 'login'
        ? { email: auth.email, password: auth.password, deviceName: 'Folio on this device' }
        : auth);
      setUser(result); await syncPending(); await refreshQueue();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Authentication failed.'); }
    finally { setBusy(false); }
  }
  async function addWorkspace() {
    const name = window.prompt('Name your workspace'); if (!name?.trim()) return;
    const value = await createWorkspace(name.trim()); setWorkspaces(old => [...old, value]); setWorkspaceId(value.id); await refreshQueue();
  }
  async function addPage() {
    if (!workspaceId) return;
    const value = await createPage(workspaceId, 'Untitled'); setPages(old => [value, ...old]); setPageId(value.id); await refreshQueue();
  }
  async function addBlock(type: number) {
    if (!pageId) return;
    const value = await createBlock(pageId, type, '', blocks.length);
    setBlocks(old => [...old, value]); setMenuOpen(false); await refreshQueue();
  }
  async function editBlock(block: Block, content: string) {
    setBlocks(old => old.map(item => item.id === block.id ? { ...item, content } : item));
    const updated = await updateBlock(block, content);
    setBlocks(old => old.map(item => item.id === block.id ? updated : item)); await refreshQueue();
  }
  async function saveTitle(value: string) {
    setTitle(value);
    const page = selectedPage; if (!page) return;
    const next = { ...page, title: value };
    setPages(old => old.map(item => item.id === page.id ? next : item));
  }

  if (!user || !hasSession()) return (
    <main className="auth-shell">
      <div className="auth-card">
        <div className="brand-mark">f<span>.</span></div>
        <p className="eyebrow">YOUR PERSONAL WORKSPACE</p>
        <h1>{authMode === 'login' ? 'Welcome back.' : 'Make room for ideas.'}</h1>
        <p className="muted">A calm place for notes, plans and everything you're building.</p>
        <form onSubmit={submitAuth}>
          {authMode === 'register' && <label>Your name<input value={auth.displayName} onChange={e => setAuth({ ...auth, displayName: e.target.value })} required /></label>}
          <label>Email address<input type="email" value={auth.email} onChange={e => setAuth({ ...auth, email: e.target.value })} required /></label>
          <label>Password<input type="password" value={auth.password} onChange={e => setAuth({ ...auth, password: e.target.value })} required minLength={8} /></label>
          {message && <p className="notice">{message}</p>}
          <button className="primary wide" disabled={busy}>{busy ? 'Please wait…' : authMode === 'login' ? 'Sign in to Folio' : 'Create your account'}</button>
        </form>
        <button className="text-button" onClick={() => { setAuthMode(authMode === 'login' ? 'register' : 'login'); setMessage(''); }}>
          {authMode === 'login' ? 'New to Folio? Create an account' : 'Already have an account? Sign in'}
        </button>
        <p className="tiny muted">Your pages are cached on this device for offline access after your first sign-in.</p>
      </div>
    </main>
  );

  return (
    <div className="app-shell">
      <aside className={sidebarOpen ? 'sidebar' : 'sidebar collapsed'}>
        <div className="sidebar-top">
          <button className="brand" onClick={() => setSidebarOpen(!sidebarOpen)}><span className="brand-mark small">f<span>.</span></span>{sidebarOpen && <span>folio</span>}</button>
          <button className="icon-button" title="Collapse sidebar" onClick={() => setSidebarOpen(!sidebarOpen)}>☰</button>
        </div>
        {sidebarOpen && <>
          <div className="profile-row"><div className="avatar">{user.displayName.slice(0,1).toUpperCase()}</div><div className="profile-copy"><strong>{user.displayName}</strong><span>Personal workspace</span></div><button className="icon-button" onClick={() => { clearSession(); setUser(null); }}>↗</button></div>
          <div className="search-box"><span>⌕</span><input placeholder="Search pages…" value={query} onChange={e => setQuery(e.target.value)} /><kbd>⌘ K</kbd></div>
          <div className="nav-label">WORKSPACE</div>
          <button className="nav-item active"><span>⌂</span> Home</button>
          <button className="nav-item"><span>◷</span> Recently opened</button>
          <button className="nav-item"><span>☆</span> Favourites</button>
          <div className="section-heading"><span>YOUR WORKSPACES</span><button className="icon-button" onClick={addWorkspace}>＋</button></div>
          {workspaces.map(workspace => <button key={workspace.id} className={workspace.id === workspaceId ? 'workspace-item selected' : 'workspace-item'} onClick={() => { setWorkspaceId(workspace.id); setPageId(''); }}><span>{workspace.icon || '▦'}</span><span className="truncate">{workspace.name}</span><span className="count">{workspace.pageCount}</span></button>)}
          <button className="new-workspace" onClick={addWorkspace}>＋ Add workspace</button>
          <div className="section-heading page-heading"><span>PAGES</span><button className="icon-button" onClick={addPage}>＋</button></div>
          <div className="page-list">{filteredPages.map(page => <button key={page.id} className={page.id === pageId ? 'page-item selected' : 'page-item'} onClick={() => setPageId(page.id)}><span>{iconFor(page)}</span><span className="truncate">{page.title || 'Untitled'}</span></button>)}</div>
          <div className="sidebar-bottom"><span className={online ? 'status-dot' : 'status-dot offline'}></span><span>{online ? 'Online' : 'Working offline'}</span><span className="sync-count">{queued ? `${queued} pending` : 'Up to date'}</span></div>
        </>}
      </aside>
      <main className="main-panel">
        <header className="topbar"><div className="breadcrumbs"><span>{workspaces.find(item => item.id === workspaceId)?.name || 'Workspace'}</span><b>/</b><strong>{selectedPage?.title || 'Home'}</strong></div><div className="top-actions"><span className={online ? 'sync-pill' : 'sync-pill offline'}><i />{online ? queued ? 'Sync pending' : 'Synced' : 'Offline mode'}</span><button className="icon-button" title="Add page" onClick={addPage}>＋</button><button className="avatar mini">{user.displayName.slice(0,1).toUpperCase()}</button></div></header>
        {selectedPage ? <article className="editor">
          <div className="editor-meta"><span>✧ &nbsp; DOCUMENT</span><span>Saved locally · {online ? 'Sync when connected' : 'Offline'}</span></div>
          <input className="page-title" value={title} onChange={e => void saveTitle(e.target.value)} placeholder="Untitled" />
          <p className="editor-hint">A page for your thoughts. Start writing, or add a block.</p>
          <div className="block-stack">
            {blocks.map(block => <div className="block-row" key={block.id}>
              {block.type === 8 ? <span className="bullet">•</span> : block.type === 9 ? <span className="number">{block.position + 1}.</span> : block.type === 7 ? <span className="todo-box">□</span> : <span className="block-handle">⋮⋮</span>}
              <textarea
                className={`block-input type-${block.type}`}
                value={block.content}
                rows={Math.max(1, Math.min(8, block.content.split('\n').length))}
                placeholder={block.type === 8 ? 'List item' : block.type === 9 ? 'List item' : block.type === 1 ? 'Heading 1' : block.type === 2 ? 'Heading 2' : block.type === 13 ? 'Write code…' : 'Type something…'}
                onChange={e => editBlock(block, e.target.value)}
                onBlur={() => void persistBlock({ ...block, content: blocks.find(item => item.id === block.id)?.content ?? block.content })}
                onKeyDown={event => {
                  if (event.key === 'Enter' && !event.shiftKey && (block.type === 8 || block.type === 9)) {
                    event.preventDefault();
                    void addBlock(block.type);
                  }
                }}
              />
            </div>)}
          </div>
          <div className="insert-area"><div className="insert-menu-wrap"><button className="add-block" onClick={() => setMenuOpen(!menuOpen)}>＋ <span>Add a block</span></button>{menuOpen && <div className="block-menu">{blockNames.map((name, index) => <button key={name} onClick={() => void addBlock(blockTypes[index])}><span>{['T','H₁','H₂','•','1.','□','❝','‹›'][index]}</span>{name}</button>)}</div>}</div><span className="muted tiny">Tip: use the plus menu to insert a block</span></div>
        </article> : <section className="welcome"><div className="welcome-icon">✳</div><p className="eyebrow">A LITTLE SPACE TO THINK</p><h1>Make something<br/>meaningful.</h1><p className="muted">Your ideas, notes and plans belong here.</p><button className="primary" onClick={addPage}>＋ Create your first page</button></section>}
        {message && <div className="toast">{message}<button onClick={() => setMessage('')}>×</button></div>}
      </main>
    </div>
  );
}
export default App;
