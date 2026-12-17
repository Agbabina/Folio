import {
  ChevronDown,
  CircleHelp,
  FilePlus2,
  FolderClosed,
  Hash,
  Home,
  Search,
  Settings2,
  Star,
  Trash2,
  UserRound
} from 'lucide-react';

export type WorkspacePage = {
  id: string;
  title: string;
  icon: string;
  favourite?: boolean;
};

type WorkspaceSidebarProps = {
  pages: WorkspacePage[];
  activePageId: string;
  search: string;
  onSearchChange: (value: string) => void;
  onSelectPage: (id: string) => void;
  onCreatePage: () => void;
  onOpenSettings: () => void;
};

export function WorkspaceSidebar({
  pages,
  activePageId,
  search,
  onSearchChange,
  onSelectPage,
  onCreatePage,
  onOpenSettings
}: WorkspaceSidebarProps) {
  const filteredPages = pages.filter((page) => page.title.toLowerCase().includes(search.toLowerCase()));
  const favourites = filteredPages.filter((page) => page.favourite);

  return (
    <aside className="workspace-sidebar">
      <div className="sidebar-brand-row">
        <a className="brand-lockup" href="#workspace">
          <span className="brand-mark">f.</span><span>folio</span>
        </a>
        <button className="icon-button sidebar-help" title="Help" aria-label="Help"><CircleHelp size={17} /></button>
      </div>

      <button className="workspace-switcher">
        <span className="workspace-avatar">P</span>
        <span className="workspace-switcher-copy"><strong>Personal workspace</strong><small>Free workspace</small></span>
        <ChevronDown size={15} />
      </button>

      <label className="sidebar-search">
        <Search size={15} />
        <input value={search} onChange={(event) => onSearchChange(event.target.value)} placeholder="Search pages" aria-label="Search pages" />
        <kbd>⌘ K</kbd>
      </label>

      <div className="sidebar-section">
        <div className="sidebar-section-title">WORKSPACE</div>
        <button className="sidebar-nav-item"><Home size={16} /> Home</button>
        <button className="sidebar-nav-item"><FolderClosed size={16} /> All pages <span className="nav-count">{pages.length}</span></button>
      </div>

      {favourites.length > 0 && (
        <div className="sidebar-section">
          <div className="sidebar-section-title">FAVOURITES</div>
          {favourites.map((page) => (
            <button key={page.id} className={'sidebar-page-item' + (activePageId === page.id ? ' active' : '')} onClick={() => onSelectPage(page.id)}>
              <span className="page-emoji">{page.icon}</span><span>{page.title}</span>
            </button>
          ))}
        </div>
      )}

      <div className="sidebar-section sidebar-pages-section">
        <div className="sidebar-section-heading">
          <div className="sidebar-section-title">YOUR PAGES</div>
          <button className="icon-button tiny-icon-button" onClick={onCreatePage} title="Create page" aria-label="Create page"><FilePlus2 size={15} /></button>
        </div>
        {filteredPages.map((page) => (
          <button key={page.id} className={'sidebar-page-item' + (activePageId === page.id ? ' active' : '')} onClick={() => onSelectPage(page.id)}>
            <span className="page-emoji">{page.icon}</span><span>{page.title}</span>
            {page.favourite && <Star size={12} className="page-favourite" />}
          </button>
        ))}
        <button className="sidebar-add-page" onClick={onCreatePage}><span>+</span> New page</button>
      </div>

      <div className="sidebar-spacer" />
      <div className="sidebar-bottom">
        <button className="sidebar-nav-item" onClick={onOpenSettings}><Settings2 size={16} /> Settings</button>
        <button className="sidebar-nav-item"><Trash2 size={16} /> Trash</button>
        <div className="sidebar-profile">
          <span className="profile-avatar"><UserRound size={16} /></span>
          <span><strong>Your account</strong><small>Personal space</small></span>
          <Hash size={14} />
        </div>
      </div>
    </aside>
  );
}
