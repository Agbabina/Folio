import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  authenticate, clearSession, currentUser, hasSession, loadWorkspaces, loadPages, loadBlocks,
  createWorkspace, createPage, createBlock, updateBlock, deleteBlock, updatePage, restoreSession, syncPending, pendingCount,
  type Workspace, type Page, type Block, type User
} from './lib/folio';
import { CodeBlock } from './components/CodeBlock';
import { MathBlock } from './components/MathBlock';
import { DatabaseBlock } from './components/DatabaseBlock';
import { RichTextBlock } from './components/editor/RichTextBlock';
import './App.css';
import './styles/editor.css';

const blockNames = ['Text', 'Heading 1', 'Heading 2', 'Bulleted list', 'Numbered list', 'To-do', 'Quote', 'Code', 'Toggle section', 'Table', 'Math equation', 'Active recall', 'Flashcard', 'Nested toggles', 'Database'];
const blockTypes = [0, 1, 2, 8, 9, 7, 11, 13, 21, 22, 24, 25, 26, 27, 28];
const iconFor = (page: Page) => page.icon || '📄';

function TableBlock({ block, onSave }: { block: Block; onSave: (block: Block, content: string) => void }) {
  let parsed: string[][];
  try { parsed = JSON.parse(block.content); } catch { parsed = []; }
  const initial = Array.isArray(parsed) && parsed.length ? parsed : [['Column 1', 'Column 2'], ['', '']];
  const [cells, setCells] = useState<string[][]>(initial);
  useEffect(() => {
    try { const next = JSON.parse(block.content); if (Array.isArray(next)) setCells(next); } catch { /* keep current table */ }
  }, [block.id]);
  function update(next: string[][]) { setCells(next); onSave(block, JSON.stringify(next)); }
  return <div className="folio-table-wrap"><table className="folio-table"><tbody>{cells.map((row, ri) => <tr key={ri}>{row.map((cell, ci) => <td key={ci}><input aria-label={`Table row ${ri + 1} column ${ci + 1}`} value={cell} onChange={e => { const next = cells.map(r => [...r]); next[ri][ci] = e.target.value; update(next); }} /></td>)}</tr>)}</tbody></table><div className="table-actions"><button onClick={() => update([...cells, Array(cells[0]?.length || 2).fill('')])}>＋ Row</button><button onClick={() => update(cells.map(row => [...row, '']))}>＋ Column</button><button onClick={() => update([['Column 1','Column 2'],['','']])}>Reset table</button></div></div>;
}

function ToggleBlock({ block, onSave }: { block: Block; onSave: (block: Block, content: string) => void }) {
  const [open, setOpen] = useState(false);
  const parts = block.content.split('\n');
  const heading = parts[0] || 'Toggle section';
  const body = parts.slice(1).join('\n');
  return <div className="folio-toggle"><button className="toggle-heading" aria-expanded={open} onClick={() => setOpen(value => !value)}><span>{open ? '⌄' : '›'}</span>{heading}</button>{open && <textarea className="toggle-content" value={body} placeholder="Write the hidden details…" rows={Math.max(2, body.split('\n').length)} onChange={e => onSave(block, heading + '\n' + e.target.value)} />}</div>;
}


type NestedToggleNode = { id: string; title: string; body: string; children: NestedToggleNode[] };

function NestedToggleItem({ node, onChange, onDelete }: { node: NestedToggleNode; onChange: (next: NestedToggleNode) => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  return <div className="nested-toggle-item">
    <div className="nested-toggle-heading"><button type="button" className="nested-toggle-arrow" aria-expanded={open} onClick={() => setOpen(v => !v)}>{open ? '⌄' : '›'}</button><input value={node.title} placeholder="Toggle title" onChange={e => onChange({ ...node, title: e.target.value })} /><button type="button" className="nested-toggle-remove" title="Remove nested toggle" onClick={onDelete}>×</button></div>
    {open && <div className="nested-toggle-body"><textarea value={node.body} placeholder="Write inside this toggle…" rows={2} onChange={e => onChange({ ...node, body: e.target.value })} />
      <div className="nested-toggle-children">{node.children.map(child => <NestedToggleItem key={child.id} node={child} onDelete={() => onChange({ ...node, children: node.children.filter(item => item.id !== child.id) })} onChange={next => onChange({ ...node, children: node.children.map(item => item.id === next.id ? next : item) })} />)}</div>
      <button type="button" className="nested-toggle-add" onClick={() => onChange({ ...node, children: [...node.children, { id: crypto.randomUUID(), title: 'Nested toggle', body: '', children: [] }] })}>＋ Add nested toggle</button>
    </div>}
  </div>;
}

function NestedToggleBlock({ block, onSave }: { block: Block; onSave: (block: Block, content: string) => void }) {
  let nodes: NestedToggleNode[];
  try { const parsed = JSON.parse(block.content); nodes = Array.isArray(parsed) ? parsed : []; } catch { nodes = []; }
  const save = (next: NestedToggleNode[]) => onSave(block, JSON.stringify(next));
  return <section className="nested-toggle-block">
    <div className="nested-toggle-block-title">NESTED TOGGLES <span>{nodes.length} sections</span></div>
    {nodes.map(node => <NestedToggleItem key={node.id} node={node} onChange={next => save(nodes.map(item => item.id === next.id ? next : item))} onDelete={() => save(nodes.filter(item => item.id !== node.id))} />)}
    <button type="button" className="nested-toggle-add root" onClick={() => save([...nodes, { id: crypto.randomUUID(), title: 'New toggle', body: '', children: [] }])}>＋ Add toggle</button>
  </section>;
}

function TaskBlock({ block, onSave }: { block: Block; onSave: (block: Block, content: string) => void }) {
  let task: { text: string; done: boolean; dueDate?: string; priority?: 'Low' | 'Medium' | 'High' };
  try {
    const parsed = JSON.parse(block.content);
    task = typeof parsed === 'object' && parsed !== null && 'text' in parsed
      ? { text: String(parsed.text || ''), done: Boolean(parsed.done), dueDate: parsed.dueDate || '', priority: parsed.priority || 'Medium' }
      : { text: block.content, done: false, priority: 'Medium' };
  } catch { task = { text: block.content, done: false, priority: 'Medium' }; }
  const save = (patch: Partial<typeof task>) => onSave(block, JSON.stringify({ ...task, ...patch }));
  return <section className={task.done ? 'folio-task is-done' : 'folio-task'}>
    <div className="folio-task-main"><input type="checkbox" aria-label="Mark task complete" checked={task.done} onChange={e => save({ done: e.target.checked })} /><input className="folio-task-title" aria-label="Task title" value={task.text} placeholder="What needs to get done?" onChange={e => save({ text: e.target.value })} /></div>
    <div className="folio-task-meta"><label>Due <input type="date" value={task.dueDate || ''} onChange={e => save({ dueDate: e.target.value })} /></label><label>Priority <select value={task.priority || 'Medium'} onChange={e => save({ priority: e.target.value as 'Low' | 'Medium' | 'High' })}><option>Low</option><option>Medium</option><option>High</option></select></label><span className={'task-priority priority-' + (task.priority || 'Medium').toLowerCase()}>{task.priority || 'Medium'}</span></div>
  </section>;
}

function ActiveRecallBlock({ block, onSave }: { block: Block; onSave: (block: Block, content: string) => void }) {
  const [open, setOpen] = useState(false);
  const [question, answer = ''] = block.content.split('\n');
  return <section className="folio-recall-card"><div className="folio-special-label">ACTIVE RECALL</div>
    <textarea aria-label="Recall question" value={question} placeholder="Question or prompt…" rows={2} onChange={e => onSave(block, e.target.value + '\n' + answer)} />
    <button className="recall-reveal" aria-expanded={open} onClick={() => setOpen(v => !v)}>{open ? 'Hide answer' : 'Reveal answer'}</button>
    {open && <textarea aria-label="Recall answer" value={answer} placeholder="Write the answer…" rows={3} onChange={e => onSave(block, question + '\n' + e.target.value)} />}
  </section>;
}

function FlashcardBlock({ block, onSave }: { block: Block; onSave: (block: Block, content: string) => void }) {
  let data: { front: string; back: string };
  try { data = JSON.parse(block.content); } catch { data = { front: '', back: '' }; }
  const [revealed, setRevealed] = useState(false);
  const [editing, setEditing] = useState(false);
  return <section className="folio-flashcard-editor">
    <div className="folio-flashcard-top"><span>STUDY CARD</span><button type="button" onClick={() => setEditing(v => !v)}>{editing ? 'Hide editor' : 'Edit card'}</button></div>
    {editing && <div className="folio-flashcard-fields">
      <label>FRONT <textarea value={data.front} placeholder="Question or term…" rows={2} onChange={e => onSave(block, JSON.stringify({ ...data, front: e.target.value }))} /></label>
      <label>BACK <textarea value={data.back} placeholder="Answer or explanation…" rows={2} onChange={e => onSave(block, JSON.stringify({ ...data, back: e.target.value }))} /></label>
    </div>}
    <div className="folio-flip-scene"><button type="button" className={revealed ? 'folio-flip-card is-flipped' : 'folio-flip-card'} onClick={() => setRevealed(v => !v)} aria-label="Flip flashcard">
      <span className="folio-flip-face folio-flip-front"><small>QUESTION · CLICK TO FLIP</small><strong>{data.front || 'Your question appears here'}</strong></span>
      <span className="folio-flip-face folio-flip-back"><small>ANSWER · CLICK TO RETURN</small><strong>{data.back || 'Your answer appears here'}</strong></span>
    </button></div>
  </section>;
}

function CalloutBlock({ block, onSave }: { block: Block; onSave: (block: Block, content: string) => void }) {
  const labels: Record<number, string> = { 17: 'INFORMATION', 18: 'DANGER ZONE', 19: 'WARNING', 20: 'KEY TAKEAWAY' };
  return <section className={'folio-callout callout-' + block.type}><div className="folio-callout-label">{labels[block.type] || 'CALLOUT'}</div>
    <textarea className="block-input" value={block.content} rows={Math.max(2, Math.min(7, block.content.split('\n').length))} placeholder="Write something worth remembering…" onChange={e => onSave(block, e.target.value)} />
  </section>;
}
function App() {
  const desktopMode = new URLSearchParams(window.location.search).get('desktop') === '1';
  const [notes, setNotes] = useState<Record<string,string>>(() => JSON.parse(localStorage.getItem('folio.block-notes') || '{}'));
  const [focusMode, setFocusMode] = useState(false);
  const [font, setFont] = useState(() => { const saved = localStorage.getItem('folio.font'); return saved && saved !== 'Inter' ? saved : 'Space Grotesk'; });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [autoIndent, setAutoIndent] = useState(() => localStorage.getItem('folio.autoIndent') !== 'false');
  const [autoCloseBrackets, setAutoCloseBrackets] = useState(() => localStorage.getItem('folio.autoCloseBrackets') !== 'false');
  const [user, setUser] = useState<User | null>(currentUser());
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [pages, setPages] = useState<Page[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [backlinks, setBacklinks] = useState<{ page: Page; excerpts: string[] }[]>([]);
  const [workspaceId, setWorkspaceId] = useState('');
  const [pageId, setPageId] = useState('');
  const [title, setTitle] = useState('');
  const [query, setQuery] = useState('');
  const [navView, setNavView] = useState<'all' | 'recent' | 'favourites'>('all');
  const [favouriteVersion, setFavouriteVersion] = useState(0);
  const [collapsedHeadings, setCollapsedHeadings] = useState<Set<string>>(() => new Set());
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [auth, setAuth] = useState({ displayName: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [online, setOnline] = useState(navigator.onLine);
  const [queued, setQueued] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [editorMenu, setEditorMenu] = useState<{ blockId: string; kind: 'slash' | 'mention'; query: string; index: number; start: number } | null>(null);
  const slashItems = [
    { label: 'Text', detail: 'Plain paragraph', command: '/text', type: 0 },
    { label: 'Heading 1', detail: 'Large section heading', command: '/h1', type: 1 },
    { label: 'Heading 2', detail: 'Medium section heading', command: '/h2', type: 2 },
    { label: 'Heading 3', detail: 'Small section heading', command: '/h3', type: 3 },
    { label: 'To-do', detail: 'Task with checkbox', command: '/todo', type: 7 },
    { label: 'Bulleted list', detail: 'Unordered list item', command: '/bullet', type: 8 },
    { label: 'Numbered list', detail: 'Numbered list item', command: '/numbered', type: 9 },
    { label: 'Quote', detail: 'Quoted text', command: '/quote', type: 11 },
    { label: 'Divider', detail: 'Horizontal separator', command: '/divider', type: 12 },
    { label: 'Code', detail: 'Code block', command: '/code', type: 13 },
    { label: 'Inline code', detail: 'Monospaced text', command: '/inline-code', type: 15 },
    { label: 'Image', detail: 'Image block', command: '/image', type: 16 },
    { label: 'Callout', detail: 'Information callout', command: '/callout', type: 17 },
    { label: 'Warning', detail: 'Warning callout', command: '/warning', type: 19 },
    { label: 'Example', detail: 'Example or exercise', command: '/example', type: 20 },
    { label: 'Toggle section', detail: 'Collapsible notes', command: '/toggle', type: 21 },
    { label: 'Table', detail: 'Editable rows and columns', command: '/table', type: 22 },
    { label: 'Math equation', detail: 'Displayed LaTeX equation', command: '/math', type: 24 },
    { label: 'Active recall', detail: 'Question with a hidden answer', command: '/recall', type: 25 },
    { label: 'Flashcard', detail: 'Flip between front and back', command: '/flashcard', type: 26 },
    { label: 'Nested toggles', detail: 'Collapsible sections inside sections', command: '/nested-toggle', type: 27 },
    { label: 'Database', detail: 'Table, board and calendar views', command: '/database', type: 28 },
  ];
  const editorSuggestions = editorMenu?.kind === 'slash'
    ? slashItems.filter(item => (item.label + ' ' + item.command).toLowerCase().includes(editorMenu.query.toLowerCase()))
    : editorMenu?.kind === 'mention'
      ? pages.filter(page => page.title.toLowerCase().includes(editorMenu.query.toLowerCase())).map(page => ({ label: page.title || 'Untitled', detail: 'Mention page', command: '@' + (page.title || 'Untitled'), type: -1 }))
      : [];
  const selectedPage = pages.find(page => page.id === pageId);
  const visibleBlocks = useMemo(() => {
    const collapsed: number[] = [];
    return blocks.filter(block => {
      const level = block.type >= 1 && block.type <= 3 ? block.type : 0;
      if (level) {
        while (collapsed.length && collapsed[collapsed.length - 1] >= level) collapsed.pop();
        const hidden = collapsed.length > 0;
        if (!hidden && collapsedHeadings.has(block.id)) collapsed.push(level);
        return !hidden;
      }
      return collapsed.length === 0;
    });
  }, [blocks, collapsedHeadings]);
  const taskSummary = useMemo(() => {
    const states = blocks.filter(block => block.type === 7).map(block => {
      try { const value = JSON.parse(block.content); return typeof value === 'object' && value !== null ? Boolean(value.done) : false; }
      catch { return false; }
    });
    return { total: states.length, done: states.filter(Boolean).length };
  }, [blocks]);
  const filteredPages = useMemo(() => {
    const favourites = new Set<string>(JSON.parse(localStorage.getItem('folio.favourites') || '[]'));
    const scoped = pages.filter(page => navView === 'recent' || page.workspaceId === workspaceId).filter(page => navView !== 'favourites' || favourites.has(page.id));
    const ordered = navView === 'recent' ? [...scoped].sort((a, b) => (b.lastOpenedAt || '').localeCompare(a.lastOpenedAt || '')) : scoped;
    return ordered.filter(page => page.title.toLowerCase().includes(query.toLowerCase()));
  }, [pages, query, navView, favouriteVersion, workspaceId]);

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
    const workspaceList = await loadWorkspaces();
    let values = (await Promise.all(workspaceList.map(item => loadPages(item.id)))).flat();
    const currentWorkspacePages = values.filter(page => page.workspaceId === id);
    if (desktopMode && currentWorkspacePages.length === 0) {
      const blank = await createPage(id, '');
      const example = await createPage(id, 'Example');
      await createBlock(example.id, 1, 'Welcome to Folio', 0);
      await createBlock(example.id, 0, 'This is a separate example page. Your default page stays blank.', 1);
      values = [...values, blank, example];
    }
    setPages(values);
    if (!pageId) setPageId(values.find(page => page.workspaceId === id)?.id || '');
  }, [pageId, desktopMode]);
  const refreshBlocks = useCallback(async (id: string) => {
    if (!id) { setBlocks([]); return; }
    setBlocks(await loadBlocks(id));
  }, []);

  useEffect(() => { void restoreSession().then(() => setUser(currentUser())); }, []);
  useEffect(() => { document.documentElement.style.setProperty('--folio-font', JSON.stringify(font)); localStorage.setItem('folio.font', font); }, [font]);
  useEffect(() => { localStorage.setItem('folio.autoIndent', String(autoIndent)); }, [autoIndent]);
  useEffect(() => { localStorage.setItem('folio.autoCloseBrackets', String(autoCloseBrackets)); }, [autoCloseBrackets]);
  useEffect(() => {
    const onOnline = () => { setOnline(true); void syncPending().then(refreshQueue).catch(() => setMessage('Some changes could not sync yet.')); };
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline); window.addEventListener('offline', onOffline);
    return () => { window.removeEventListener('online', onOnline); window.removeEventListener('offline', onOffline); };
  }, [refreshQueue]);
  useEffect(() => { if (user) void refreshWorkspaces().catch(error => setMessage(error.message)); }, [user, refreshWorkspaces]);
  useEffect(() => { void refreshPages(workspaceId).catch(error => setMessage(error.message)); }, [workspaceId, refreshPages]);
  useEffect(() => { void refreshBlocks(pageId).catch(error => setMessage(error.message)); }, [pageId, refreshBlocks]);
  useEffect(() => {
    let cancelled = false;
    async function findBacklinks() {
      const target = (selectedPage?.title || '').trim().toLocaleLowerCase();
      if (!target) { setBacklinks([]); return; }
      const matches: { page: Page; excerpts: string[] }[] = [];
      for (const page of pages) {
        if (page.id === selectedPage?.id) continue;
        const pageBlocks = await loadBlocks(page.id);
        const excerpts = pageBlocks.flatMap(item => {
          const plain = item.content.replace(/<[^>]*>/g, ' ');
          return plain.toLocaleLowerCase().includes('[[' + target + ']]') ? [plain.replace(/\s+/g, ' ').slice(0, 180)] : [];
        });
        if (excerpts.length) matches.push({ page, excerpts });
      }
      if (!cancelled) setBacklinks(matches);
    }
    void findBacklinks().catch(() => { if (!cancelled) setBacklinks([]); });
    return () => { cancelled = true; };
  }, [pages, selectedPage?.id, selectedPage?.title]);

  useEffect(() => { void refreshQueue(); }, [refreshQueue]);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setPaletteOpen(value => !value); }
      if (event.key === 'Escape') { setPaletteOpen(false); setHistoryOpen(false); setMenuOpen(false); }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);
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
  async function openMathSection() {
    let allWorkspaces = await loadWorkspaces();
    let mathWorkspace = allWorkspaces.find(item => item.name === 'Math notebooks');
    if (!mathWorkspace) {
      mathWorkspace = await createWorkspace('Math notebooks');
      allWorkspaces = [...allWorkspaces, mathWorkspace];
    }
    setWorkspaces(allWorkspaces);
    let notebooks = await loadPages(mathWorkspace.id);
    const topics = [
      ['Algebra', 'Equations, inequalities, polynomials, sequences and olympiad techniques.'],
      ['Number Theory', 'Divisibility, primes, congruences, Diophantine equations and proofs.'],
      ['Geometry', 'Euclidean geometry, angles, circles, transformations and constructions.'],
      ['Combinatorics', 'Counting, invariants, extremal arguments, graph theory and probability.']
    ];
    for (const [topic, introduction] of topics) {
      if (!notebooks.some(page => page.title === topic)) {
        const page = await createPage(mathWorkspace.id, topic);
        await createBlock(page.id, 1, topic, 0);
        await createBlock(page.id, 0, introduction + '\\n\\nUse /math to insert a displayed equation. Type $...$ in a paragraph for inline mathematics.', 1);
        notebooks = [...notebooks, page];
      }
    }
    setPages(notebooks);
    setWorkspaceId(mathWorkspace.id);
    setPageId(notebooks[0]?.id || '');
    await refreshQueue();
  }
  async function addBlock(type: number) {
    if (!pageId) return;
    const defaultContent = type === 21 ? 'Toggle section\nWrite details here…' : type === 22 ? JSON.stringify([['Column 1','Column 2'],['','']]) : type === 25 ? 'Question\nAnswer' : type === 26 ? JSON.stringify({ front: '', back: '' }) : type === 27 ? JSON.stringify([]) : type === 23 || type === 24 ? '\\frac{a}{b}' : '';
    const value = await createBlock(pageId, type, defaultContent, blocks.length);
    setBlocks(old => [...old, value]); setMenuOpen(false); await refreshQueue();
  }
  async function removeBlock(block: Block) {
    const label = block.type === 24 ? 'equation' : block.type === 13 ? 'code block' : 'block';
    if (!window.confirm('Delete this ' + label + '? This cannot be undone.')) return;
    await deleteBlock(block);
    setBlocks(old => old.filter(item => item.id !== block.id));
    setNotes(old => { const next = { ...old }; delete next[block.id]; localStorage.setItem('folio.block-notes', JSON.stringify(next)); return next; });
    await refreshQueue();
  }
  async function persistBlock(block: Block) { await updateBlock(block, block.content); await refreshQueue(); }
  async function editBlock(block: Block, content: string, type = block.type) {
    setBlocks(old => old.map(item => item.id === block.id ? { ...item, content, type } : item));
    const updated = await updateBlock(block, content, type);
    setBlocks(old => old.map(item => item.id === block.id ? updated : item)); await refreshQueue();
  }
  async function runSlashCommand(block: Block, raw: string) {
    const command = raw.trim().split(/\s+/)[0].toLowerCase();
    const commands: Record<string, number> = { '/database': 28, '/text': 0, '/paragraph': 0, '/h1': 1, '/h2': 2, '/h3': 3, '/todo': 7, '/task': 7, '/bullet': 8, '/numbered': 9, '/quote': 11, '/divider': 12, '/code': 13, '/inline-code': 15, '/image': 16, '/callout': 17, '/info': 17, '/danger': 18, '/warning': 19, '/example': 20, '/exercise': 20, '/toggle': 21, '/table': 22, '/math': 24, '/equation': 24, '/recall': 25, '/flashcard': 26, '/nested-toggle': 27, '/nested': 27 };
    const type = commands[command];
    if (type === undefined) return false;
    const content = raw.trim().slice(command.length).trim() || (type === 28 ? JSON.stringify({ name: 'React Learning Tracker', properties: [{ id: 'topic', name: 'Topic', kind: 'text' }, { id: 'status', name: 'Status', kind: 'status' }, { id: 'due', name: 'Due date', kind: 'date' }, { id: 'priority', name: 'Priority', kind: 'select' }], records: [] }) : type === 21 ? 'Toggle section\\nWrite details here…' : type === 22 ? JSON.stringify([['Column 1','Column 2'],['','']]) : type === 25 ? 'Question\\nAnswer' : type === 26 ? JSON.stringify({ front: '', back: '' }) : type === 27 ? JSON.stringify([]) : type === 23 || type === 24 ? '\\frac{a}{b}' : '');
    const updated = await updateBlock(block, content, type);
    setBlocks(old => old.map(item => item.id === block.id ? updated : item));
    await refreshQueue(); return true;
  }

  function saveBlockNote(blockId: string) {
    const note = window.prompt('Note for this block', notes[blockId] || '');
    if (note === null) return;
    const next = { ...notes, [blockId]: note };
    setNotes(next); localStorage.setItem('folio.block-notes', JSON.stringify(next));
  }
  async function duplicatePage() {
    if (!selectedPage) return;
    const copy = await createPage(workspaceId, (selectedPage.title || 'Untitled') + ' copy');
    const sourceBlocks = await loadBlocks(selectedPage.id);
    for (const block of sourceBlocks) await createBlock(copy.id, block.type, block.content, block.position);
    setPages(old => [copy, ...old]); setPageId(copy.id); await refreshQueue();
  }
  function exportMarkdown() {
    if (!selectedPage) return;
    const lines = ['# ' + (title || 'Untitled'), ''];
    for (const block of blocks) {
      if (block.type === 1) lines.push('# ' + block.content);
      else if (block.type === 2) lines.push('## ' + block.content);
      else if (block.type === 8) lines.push('- ' + block.content);
      else if (block.type === 9) lines.push('1. ' + block.content);
      else if (block.type === 7) lines.push('- [ ] ' + block.content);
      else if (block.type === 13) lines.push('~~~\n' + block.content + '\n~~~');
      else if (block.type === 24) lines.push('\\[\n' + block.content + '\n\\]');
      else if (block.type === 11) lines.push('> ' + block.content);
      else lines.push(block.content);
      lines.push('');
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a');
    link.href = url; link.download = (title || 'folio-note').replace(/[^a-z0-9-_]/gi, '-') + '.md'; link.click(); URL.revokeObjectURL(url);
  }
  async function addTemplate(kind: 'tutorial' | 'lesson') {
    if (!workspaceId) return;
    const page = await createPage(workspaceId, kind === 'tutorial' ? 'New tutorial' : 'Lesson notes');
    const rows: [number,string][] = kind === 'tutorial'
      ? [[1,'Tutorial title'],[0,'What you will build'],[2,'Prerequisites'],[0,'List the tools and knowledge needed.'],[2,'Step 1 — Explain the concept'],[0,'Write the explanation here.'],[2,'Code example'],[13,'// Add your code'],[2,'Try it yourself'],[7,'Complete the exercise']]
      : [[1,'Lesson title'],[0,'Learning objectives'],[2,'Key concepts'],[0,'Write your notes here.'],[2,'Questions'],[7,'Review this concept']];
    for (let i=0;i<rows.length;i++) await createBlock(page.id, rows[i][0], rows[i][1], i);
    setPages(old => [page, ...old]); setPageId(page.id); await refreshQueue();
  }
  function toggleFavourite() {
    if (!selectedPage) return;
    const ids = JSON.parse(localStorage.getItem('folio.favourites') || '[]') as string[];
    const next = ids.includes(selectedPage.id) ? ids.filter(id => id !== selectedPage.id) : [...ids, selectedPage.id];
    localStorage.setItem('folio.favourites', JSON.stringify(next));
    setMessage(next.includes(selectedPage.id) ? 'Added to favourites' : 'Removed from favourites');
    setFavouriteVersion(v => v + 1);
  }
  async function saveTitle(value: string) {
    setTitle(value);
    const page = selectedPage; if (!page) return;
    const next = { ...page, title: value };
    setPages(old => old.map(item => item.id === page.id ? next : item));
  }

  if ((!user || !hasSession()) && !desktopMode) return (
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
    <div className={focusMode ? "app-shell focus-mode" : "app-shell"}>
      <aside className={sidebarOpen ? 'sidebar' : 'sidebar collapsed'}>
        <div className="sidebar-top">
          <button className="brand" onClick={() => setSidebarOpen(!sidebarOpen)}><span className="brand-mark small">f<span>.</span></span>{sidebarOpen && <span>folio</span>}</button>
          <button className="icon-button" title="Collapse sidebar" onClick={() => setSidebarOpen(!sidebarOpen)}>☰</button>
        </div>
        {sidebarOpen && <>
          <div className="profile-row"><div className="avatar">{(user?.displayName || 'F').slice(0,1).toUpperCase()}</div><div className="profile-copy"><strong>{user?.displayName || 'Local workspace'}</strong><span>Personal workspace</span></div><button className="icon-button" onClick={() => { clearSession(); setUser(null); }}>↗</button></div>
          <div className="search-box"><span>⌕</span><input placeholder="Search pages…" value={query} onChange={e => setQuery(e.target.value)} /><kbd>⌘ K</kbd></div>
          <div className="nav-label">WORKSPACE</div>
          <button className={navView === 'all' ? 'nav-item active' : 'nav-item'} onClick={() => setNavView('all')}><span>⌂</span> All pages</button>
          <button className={navView === 'recent' ? 'nav-item active' : 'nav-item'} onClick={() => setNavView('recent')}><span>◷</span> Recently opened</button>
          <button className={navView === 'favourites' ? 'nav-item active' : 'nav-item'} onClick={() => setNavView('favourites')}><span>☆</span> Favourites</button>
          <button className="nav-item" onClick={() => void openMathSection()}><span>∑</span> Math notebooks</button>
          <div className="section-heading"><span>YOUR WORKSPACES</span><button className="icon-button" onClick={addWorkspace}>＋</button></div>
          {workspaces.map(workspace => <button key={workspace.id} className={workspace.id === workspaceId ? 'workspace-item selected' : 'workspace-item'} onClick={() => { setWorkspaceId(workspace.id); setPageId(''); }}><span>{workspace.icon || '▦'}</span><span className="truncate">{workspace.name}</span><span className="count">{workspace.pageCount}</span></button>)}
          <button className="new-workspace" onClick={addWorkspace}>＋ Add workspace</button>
          <div className="section-heading page-heading"><span>PAGES</span><button className="icon-button" onClick={addPage}>＋</button></div>
          <div className="page-list">{filteredPages.map(page => <button key={page.id} className={page.id === pageId ? 'page-item selected' : 'page-item'} onClick={() => { setWorkspaceId(page.workspaceId); setPageId(page.id); }}><span>{iconFor(page)}</span><span className="truncate">{page.title || 'Untitled'}</span></button>)}{filteredPages.length === 0 && <p className="sidebar-empty">{navView === 'favourites' ? 'No favourites yet' : query ? 'No matching pages' : 'No pages yet'}</p>}</div>
          <div className="sidebar-bottom"><span className={online ? 'status-dot' : 'status-dot offline'}></span><span>{desktopMode ? 'Stored on this device' : online ? 'Online' : 'Working offline'}</span><span className="sync-count">{desktopMode ? 'No cloud sync' : queued ? `${queued} pending` : 'Up to date'}</span></div>
        </>}
      </aside>
      <main className="main-panel">
        <header className="topbar"><div className="breadcrumbs"><span>{workspaces.find(item => item.id === workspaceId)?.name || 'Workspace'}</span><b>/</b><strong>{selectedPage?.title || 'Home'}</strong></div><div className="top-actions"><button className="icon-button" title="Command palette (Ctrl+K)" onClick={() => setPaletteOpen(true)}>⌘</button><button className="icon-button" title="Page history" onClick={() => setHistoryOpen(true)}>◷</button><button className="icon-button" title="Focus mode" onClick={() => setFocusMode(v => !v)}>◉</button><span className={desktopMode ? 'sync-pill offline' : online ? 'sync-pill' : 'sync-pill offline'}><i />{desktopMode ? 'Local only' : online ? queued ? 'Sync pending' : 'Synced' : 'Offline mode'}</span><button className="icon-button settings-trigger" title="Settings" aria-label="Settings" onClick={() => setSettingsOpen(value => !value)}>⚙</button><button className="icon-button" title="Add page" onClick={addPage}>＋</button><button className="avatar mini">{(user?.displayName || 'F').slice(0,1).toUpperCase()}</button></div></header>
        {settingsOpen && <div className="folio-settings-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setSettingsOpen(false); }}><section className="folio-settings-dialog" role="dialog" aria-modal="true" aria-label="Folio settings"><div className="folio-settings-title"><div><span>PERSONALISE</span><h2>Editor settings</h2></div><button onClick={() => setSettingsOpen(false)} aria-label="Close settings">×</button></div><label className="folio-setting-row"><span><strong>App &amp; writing font</strong><small>Changes the workspace, pages, menus and writing text.</small></span><select value={font} onChange={event => setFont(event.target.value)}><option>Space Grotesk</option><option>Inter</option><option>Arial</option><option>Jakarta Sans</option><option>JetBrains Mono</option></select></label><label className="folio-setting-row"><span><strong>Automatic indentation</strong><small>Indent new lines based on code structure.</small></span><input type="checkbox" checked={autoIndent} onChange={event => setAutoIndent(event.target.checked)} /></label><label className="folio-setting-row"><span><strong>Auto-close brackets</strong><small>Insert matching parentheses, square brackets and braces while typing.</small></span><input type="checkbox" checked={autoCloseBrackets} onChange={event => setAutoCloseBrackets(event.target.checked)} /></label><p className="folio-settings-note">These preferences are saved on this device and work offline.</p></section></div>}
        {selectedPage ? <article className="editor">
          <div className="editor-meta"><span>✧ &nbsp; DOCUMENT</span><span>Saved locally · {online ? 'Sync when connected' : 'Offline'}</span></div>
          <input className="page-title" value={title} onChange={e => void saveTitle(e.target.value)} placeholder="Untitled" /><div className="page-tools"><button onClick={toggleFavourite}>{(JSON.parse(localStorage.getItem("folio.favourites") || "[]") as string[]).includes(pageId) ? "★ Favourite" : "☆ Favourite"}</button><button onClick={() => void duplicatePage()}>⧉ Duplicate</button><button onClick={exportMarkdown}>↓ Export Markdown</button><span>{taskSummary.total > 0 ? `${taskSummary.done}/${taskSummary.total} tasks done · ` : ''}{blocks.reduce((n,b)=>n+b.content.trim().split(/\s+/).filter(Boolean).length,0)} words · {Math.max(1,Math.ceil(blocks.reduce((n,b)=>n+b.content.length,0)/1000))} min read</span></div>
          <p className="editor-hint">A page for your thoughts. Start writing, or add a block.</p>
          <div className="block-stack">
            {visibleBlocks.map(block => <div className="block-row" key={block.id}>
              {block.type === 8 ? <span className="bullet">•</span> : block.type === 9 ? <span className="number">{block.position + 1}.</span> : block.type === 7 ? <span className="block-handle">⋮⋮</span> : <span className="block-handle">⋮⋮</span>}<button className="block-note" title={notes[block.id] || "Add a note"} onClick={() => saveBlockNote(block.id)} aria-label="Block note">ⓘ</button>{block.type !== 24 && <button className="block-delete" title="Delete block" aria-label="Delete block" onClick={() => void removeBlock(block)}><span>×</span></button>}
              {block.type === 28 ? <DatabaseBlock block={block} onSave={editBlock} /> : block.type === 7 ? <TaskBlock block={block} onSave={editBlock} /> : block.type === 21 ? <ToggleBlock block={block} onSave={editBlock} /> : block.type === 22 ? <TableBlock block={block} onSave={editBlock} /> : block.type === 25 ? <ActiveRecallBlock block={block} onSave={editBlock} /> : block.type === 26 ? <FlashcardBlock block={block} onSave={editBlock} /> : block.type === 27 ? <NestedToggleBlock block={block} onSave={editBlock} /> : [17,18,19,20].includes(block.type) ? <CalloutBlock block={block} onSave={editBlock} /> : block.type === 24 ? <MathBlock value={block.content} onChange={value => void editBlock(block, value)} onRemove={() => void removeBlock(block)} /> : block.type === 13 ? <CodeBlock value={block.content} theme="light" onChange={value => void editBlock(block, value)} autoIndent={autoIndent} autoCloseBrackets={autoCloseBrackets} /> : block.type === 23 ? <RichTextBlock value={block.content.includes('data-inline-equation') ? block.content : String.fromCharCode(36, 36) + block.content + String.fromCharCode(36, 36)} placeholder="Inline equation" className="legacy-math-inline" onChange={value => void editBlock(block, value)} /> : [0, 1, 2, 3, 11].includes(block.type) ? <><span className="heading-collapse-slot">{block.type >= 1 && block.type <= 3 && <button type="button" className="heading-collapse" aria-label={collapsedHeadings.has(block.id) ? 'Expand section' : 'Collapse section'} aria-expanded={!collapsedHeadings.has(block.id)} onClick={() => setCollapsedHeadings(old => { const next = new Set(old); if (next.has(block.id)) next.delete(block.id); else next.add(block.id); return next; })}>{collapsedHeadings.has(block.id) ? '▸' : '▾'}</button>}</span><RichTextBlock value={block.content} placeholder={block.type === 1 ? 'Heading 1' : block.type === 2 ? 'Heading 2' : block.type === 3 ? 'Heading 3' : 'Start writing… Type ' + String.fromCharCode(36, 36) + '…' + String.fromCharCode(36, 36) + ' for inline math.'} headingLevel={block.type === 1 ? 1 : block.type === 2 ? 2 : block.type === 3 ? 3 : undefined} className={`block-input type-${block.type}`} onChange={value => void editBlock(block, value)} onSlashCommand={command => { const match = command.match(/^\/(?:text|paragraph|h1|h2|h3|todo|task|bullet|numbered|quote|divider|code|inline-code|image|callout|info|danger|warning|example|exercise|toggle|table|math|equation|recall|flashcard|nested-toggle|nested)(?:\s|$)/); if (!match) return false; void runSlashCommand(block, command); return true; }} /></> : <div className="block-editor-control">
              <textarea
                className={`block-input type-${block.type}`}
                value={block.content}
                rows={Math.max(1, Math.min(8, block.content.split('\n').length))}
                placeholder={block.type === 8 || block.type === 9 ? 'List item' : block.type === 7 ? 'Task — press Enter for another' : block.type === 1 ? 'Heading 1' : block.type === 2 ? 'Heading 2' : block.type === 13 ? 'Write code…' : block.type === 15 ? 'Inline code…' : block.type === 17 ? 'Information callout…' : block.type === 18 ? 'Danger zone…' : block.type === 19 ? 'Warning…' : block.type === 20 ? 'Example or exercise…' : 'Type / for a block command…'}
                onChange={e => {
                  const value = e.target.value;
                  void editBlock(block, value);
                  const beforeCaret = value.slice(0, e.target.selectionStart);
                  const match = beforeCaret.match(/(^|\s)(\/|@)([^\s]*)$/);
                  if (match) {
                    const kind = match[2] === '/' ? 'slash' : 'mention';
                    setEditorMenu({ blockId: block.id, kind, query: match[3], index: 0, start: e.target.selectionStart - match[0].length + match[1].length });
                  } else setEditorMenu(null);
                }}
                onBlur={() => { window.setTimeout(() => setEditorMenu(current => current?.blockId === block.id ? null : current), 120); void persistBlock({ ...block, content: blocks.find(item => item.id === block.id)?.content ?? block.content }); }}
                onKeyDown={event => {
                  if (editorMenu?.blockId === block.id && editorSuggestions.length) {
                    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                      event.preventDefault();
                      setEditorMenu(current => current ? { ...current, index: (current.index + (event.key === 'ArrowDown' ? 1 : -1) + editorSuggestions.length) % editorSuggestions.length } : current);
                      return;
                    }
                    if (event.key === 'Tab' || (event.key === 'Enter' && !event.shiftKey)) {
                      event.preventDefault();
                      const suggestion = editorSuggestions[editorMenu.index];
                      if (suggestion) {
                        if (editorMenu.kind === 'slash') {
                          const remainder = block.content.slice(editorMenu.start).replace(/^\/[^\s]*\s?/, '');
                          void runSlashCommand(block, (suggestion.command + ' ' + remainder).trimEnd());
                        } else {
                          const tokenEnd = editorMenu.start + editorMenu.query.length + 1;
                          const nextContent = block.content.slice(0, editorMenu.start) + suggestion.command + ' ' + block.content.slice(tokenEnd);
                          void editBlock(block, nextContent);
                        }
                      }
                      setEditorMenu(null);
                      return;
                    }
                    if (event.key === 'Escape') { event.preventDefault(); setEditorMenu(null); return; }
                  }
                  if (event.key === 'Enter' && !event.shiftKey && block.content.trim().startsWith('/')) { event.preventDefault(); void runSlashCommand(block, block.content); return; }
                  if (event.key === 'Enter' && !event.shiftKey && (block.type === 8 || block.type === 9 || block.type === 7)) {
                    event.preventDefault();
                    void addBlock(block.type);
                  }
                }}
              />
              {block.type === 13 && <button className="copy-code" title="Copy code" onClick={() => void navigator.clipboard.writeText(block.content).then(() => setMessage('Code copied'))}>Copy</button>}
              </div>}
              {editorMenu?.blockId === block.id && editorSuggestions.length > 0 && <div className="editor-autocomplete" role="listbox">
                <div className="autocomplete-heading">{editorMenu.kind === 'slash' ? 'BLOCKS' : 'PAGES'} <span>↑ ↓ navigate · Tab insert</span></div>
                {editorSuggestions.slice(0, 9).map((item, index) => <button type="button" role="option" aria-selected={index === editorMenu.index} className={index === editorMenu.index ? 'selected' : ''} key={item.command} onMouseDown={event => event.preventDefault()} onClick={() => {
                  if (editorMenu.kind === 'slash') void runSlashCommand(block, item.command);
                  else {
                    const tokenEnd = editorMenu.start + editorMenu.query.length + 1;
                    void editBlock(block, block.content.slice(0, editorMenu.start) + item.command + ' ' + block.content.slice(tokenEnd));
                  }
                  setEditorMenu(null);
                }}><strong>{item.label}</strong><span>{item.detail}</span><kbd>{item.command}</kbd></button>)}
              </div>}
            </div>)}
          </div>
          {backlinks.length > 0 && <section className="folio-backlinks"><div className="folio-backlinks-heading">↗ LINKED MENTIONS <span>{backlinks.reduce((n, item) => n + item.excerpts.length, 0)}</span></div>{backlinks.map(item => <button key={item.page.id} onClick={() => setPageId(item.page.id)}><strong>{item.page.title || 'Untitled'}</strong><small>{item.excerpts[0]}</small></button>)}</section>}
          <div className="insert-area"><div className="insert-menu-wrap"><button className="add-block" onClick={() => setMenuOpen(!menuOpen)}>＋ <span>Add a block</span></button>{menuOpen && <div className="block-menu">{blockNames.map((name, index) => <button key={name} onClick={() => void addBlock(blockTypes[index])}><span>{['T','H₁','H₂','•','1.','□','❝','‹›','⌄','▦','∑','?','▣','⌄','▤'][index]}</span>{name}</button>)}</div>}</div><div className="template-actions"><button onClick={() => void addTemplate("tutorial")}>＋ Tutorial template</button><button onClick={() => void addTemplate("lesson")}>＋ Lesson template</button></div><span className="muted tiny">Type /database for a table, board or calendar · $...$ for inline math · [[Page title]] to reference a page</span></div>
        </article> : <section className="welcome"><div className="welcome-icon">✳</div><p className="eyebrow">A LITTLE SPACE TO THINK</p><h1>Make something<br/>meaningful.</h1><p className="muted">Your ideas, notes and plans belong here.</p><button className="primary" onClick={addPage}>＋ Create your first page</button></section>}
        {paletteOpen && <div className="command-overlay" onMouseDown={event => { if (event.target === event.currentTarget) setPaletteOpen(false); }}><div className="command-dialog"><input autoFocus placeholder="Search pages or commands…" value={paletteQuery} onChange={event => setPaletteQuery(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { const match = filteredPages.find(page => page.title.toLowerCase().includes(paletteQuery.toLowerCase())); if (match) { setWorkspaceId(match.workspaceId); setPageId(match.id); setPaletteOpen(false); setPaletteQuery(''); } } }} /><div className="command-results"><button onClick={() => { void addPage(); setPaletteOpen(false); }}>＋ Create page</button><button onClick={() => { setHistoryOpen(true); setPaletteOpen(false); }}>◷ Page history</button>{filteredPages.filter(page => page.title.toLowerCase().includes(paletteQuery.toLowerCase())).map(page => <button key={page.id} onClick={() => { setWorkspaceId(page.workspaceId); setPageId(page.id); setPaletteOpen(false); setPaletteQuery(''); }}>{iconFor(page)} {page.title}</button>)}</div><p>Enter to open · Esc to close · Ctrl+K to toggle</p></div></div>}
        {historyOpen && <div className="command-overlay" onMouseDown={event => { if (event.target === event.currentTarget) setHistoryOpen(false); }}><div className="command-dialog"><h3>Page history</h3><p>Folio keeps your current edits on this device and syncs them when you reconnect.</p><p className="muted">Version snapshots and restore are coming in the next history layer. Your current page remains safely stored in IndexedDB.</p><button className="primary" onClick={() => setHistoryOpen(false)}>Close</button></div></div>}
        {message && <div className="toast">{message}<button onClick={() => setMessage('')}>×</button></div>}
      </main>
    </div>
  );
}
export default App;
