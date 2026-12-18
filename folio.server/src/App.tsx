import { useState } from 'react';
import { AuthProvider, useAuth } from './auth/AuthProvider';
import { AuthPage } from './components/AuthPage';
import {
  Bell,
  ChevronRight,
  Command,
  Moon,
  Search,
  Settings2,
  Sun,
  Wifi
} from 'lucide-react';
import { LandingPage } from './components/LandingPage';
import { BlockEditor } from './components/BlockEditor';
import { WorkspaceSidebar, type WorkspacePage } from './components/WorkspaceSidebar';
import { SettingsPanel } from './components/SettingsPanel';
import './App.css';

type Theme = 'light' | 'dark';
type View = 'landing' | 'workspace' | 'settings';

// Desktop builds launch with ?desktop=1 so they never require a cloud account.
// The browser build keeps the normal sign-in flow.
const isDesktopBuild = new URLSearchParams(window.location.search).get('desktop') === '1';

const starterPages: WorkspacePage[] = [
  { id: 'number-theory', title: 'Number Theory', icon: '∑', favourite: true },
  { id: 'linear-algebra', title: 'Linear Algebra', icon: '▦', favourite: true },
  { id: 'project-notes', title: 'Project Notes', icon: '◇' },
  { id: 'reading-list', title: 'Reading List', icon: '⌑' }
];

function FolioApp() {
  const { logout } = useAuth();
  const [view, setView] = useState<View>('landing');
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = window.localStorage.getItem('folio-theme');
    return saved === 'dark' ? 'dark' : 'light';
  });
  const [pages, setPages] = useState<WorkspacePage[]>(starterPages);
  const [activePageId, setActivePageId] = useState('number-theory');
  const [search, setSearch] = useState('');

  const activePage = pages.find((page) => page.id === activePageId) ?? pages[0];

  function changeTheme(nextTheme: Theme) {
    setTheme(nextTheme);
    window.localStorage.setItem('folio-theme', nextTheme);
  }

  function openPage(id: string) {
    setActivePageId(id);
    setView('workspace');
  }

  function createPage() {
    const page = { id: crypto.randomUUID(), title: 'Untitled page', icon: '＋' };
    setPages((current) => [...current, page]);
    setActivePageId(page.id);
    setView('workspace');
  }

  function renamePage(title: string) {
    if (!activePage) return;
    setPages((current) => current.map((page) => page.id === activePage.id ? { ...page, title } : page));
  }

  return (
    <div className="folio-app" data-theme={theme}>
      {view === 'landing' ? (
        <LandingPage onOpenWorkspace={() => setView('workspace')} />
      ) : (
        <div className="workspace-shell">
          <WorkspaceSidebar
            pages={pages}
            activePageId={activePage?.id ?? ''}
            search={search}
            onSearchChange={setSearch}
            onSelectPage={openPage}
            onCreatePage={createPage}
            onOpenSettings={() => setView('settings')}
          />

          <div className="workspace-main">
            <header className="workspace-topbar">
              <div className="topbar-breadcrumbs">
                <span>Personal workspace</span>
                <ChevronRight size={14} />
                <strong>{view === 'settings' ? 'Settings' : activePage?.title}</strong>
              </div>
              <div className="topbar-actions">{!isDesktopBuild && <button className="topbar-settings" onClick={() => void logout()}>Sign out</button>}
                <span className="preview-status"><span /> Preview mode</span>
                <button className="icon-button topbar-icon" title="Search" aria-label="Search" onClick={() => document.querySelector<HTMLInputElement>('.sidebar-search input')?.focus()}><Search size={17} /></button>
                <button className="icon-button topbar-icon" title="Notifications" aria-label="Notifications"><Bell size={17} /></button>
                <span className="topbar-separator" />
                <button className="icon-button topbar-icon theme-toggle" onClick={() => changeTheme(theme === 'light' ? 'dark' : 'light')} title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'} aria-label="Toggle theme">
                  {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
                </button>
                <button className="topbar-settings" onClick={() => setView(view === 'settings' ? 'workspace' : 'settings')}><Settings2 size={16} /><span>Settings</span></button>
              </div>
            </header>

            <main className="workspace-canvas">
              {view === 'settings' ? (
                <SettingsPanel theme={theme} onThemeChange={changeTheme} />
              ) : activePage ? (
                <BlockEditor
                  key={activePage.id}
                  pageTitle={activePage.title}
                  onTitleChange={renamePage}
                  theme={theme}
                />
              ) : (
                <div className="empty-workspace">
                  <Command size={28} />
                  <h1>Your workspace is ready.</h1>
                  <p>Create a page and start putting ideas into order.</p>
                  <button className="button button-primary" onClick={createPage}>Create your first page</button>
                </div>
              )}
            </main>

            <footer className="workspace-statusbar">
              <div><Wifi size={13} /><span>Local UI preview</span><i /></div>
              <div><span>Folio workspace</span><span className="statusbar-divider">/</span><span>{view === 'settings' ? 'Preferences' : 'Editor'}</span></div>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}

function AuthenticatedApp() {
  const { user, isLoading } = useAuth();
  if (isDesktopBuild) return <FolioApp />;
  if (isLoading) return <div className="auth-loading"><span className="auth-brand-mark">f.</span><p>Preparing your workspace…</p></div>;
  if (!user) return <AuthPage />;
  return <FolioApp />;
}

export default function App() {
  return <AuthProvider><AuthenticatedApp /></AuthProvider>;
}
