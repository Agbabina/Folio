import { useMemo, useState } from 'react';
import { AlertTriangle, AlignLeft, Braces, CheckSquare, Code2, Image, Info, List, ListOrdered, Quote, Sigma, ToggleLeft, TriangleAlert, Minus, Lightbulb, Heading1 } from 'lucide-react';
import { BlockType } from '../../types/block';

const choices = [
  { type: BlockType.Paragraph, label: 'Text', hint: 'Plain text', icon: AlignLeft, command: '/text' },
  { type: BlockType.Heading1, label: 'Heading 1', hint: 'Large section heading', icon: Heading1, command: '/h1' },
  { type: BlockType.Heading2, label: 'Heading 2', hint: 'Medium section heading', icon: Heading1, command: '/h2' },
  { type: BlockType.Heading3, label: 'Heading 3', hint: 'Small section heading', icon: Heading1, command: '/h3' },
  { type: BlockType.Heading4, label: 'Heading 4', hint: 'Heading level four', icon: Heading1, command: '/h4' },
  { type: BlockType.Heading5, label: 'Heading 5', hint: 'Heading level five', icon: Heading1, command: '/h5' },
  { type: BlockType.Heading6, label: 'Heading 6', hint: 'Heading level six', icon: Heading1, command: '/h6' },
  { type: BlockType.Todo, label: 'To-do', hint: 'A task with a checkbox', icon: CheckSquare, command: '/todo' },
  { type: BlockType.BulletedList, label: 'Bulleted list', hint: 'Unordered list', icon: List, command: '/bullet' },
  { type: BlockType.NumberedList, label: 'Numbered list', hint: 'Ordered list', icon: ListOrdered, command: '/number' },
  { type: BlockType.Toggle, label: 'Toggle', hint: 'Expandable content', icon: ToggleLeft, command: '/toggle' },
  { type: BlockType.Quote, label: 'Quote', hint: 'Quoted text', icon: Quote, command: '/quote' },
  { type: BlockType.Divider, label: 'Divider', hint: 'Visual separator', icon: Minus, command: '/divider' },
  { type: BlockType.Code, label: 'Code block', hint: 'Code with syntax highlighting', icon: Code2, command: '/code' },
  { type: BlockType.InlineCode, label: 'Inline code', hint: 'Code within a sentence', icon: Braces, command: '/inlinecode' },
  { type: BlockType.Image, label: 'Image', hint: 'Image URL or upload', icon: Image, command: '/image' },
  { type: BlockType.Information, label: 'Information', hint: 'Helpful context', icon: Info, command: '/info' },
  { type: BlockType.DangerZone, label: 'Danger', hint: 'Important caution', icon: AlertTriangle, command: '/danger' },
  { type: BlockType.Warning, label: 'Warning', hint: 'Something to watch', icon: TriangleAlert, command: '/warning' },
  { type: BlockType.Example, label: 'Example', hint: 'Worked example', icon: Lightbulb, command: '/example' },
  { type: BlockType.InlineEquation, label: 'Inline equation', hint: 'Math inside a sentence', icon: Sigma, command: '/inline-math' },
  { type: BlockType.BlockEquation, label: 'Display equation', hint: 'Standalone LaTeX', icon: Sigma, command: '/math' }
];

export function BlockPicker({ onSelect, onClose }: { onSelect: (type: BlockType) => void; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => choices.filter(item => `${item.label} ${item.hint} ${item.command}`.toLowerCase().includes(query.toLowerCase())), [query]);
  return <div className="folio-block-picker" role="dialog" aria-label="Insert a block">
    <input autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="Find a block…" aria-label="Find a block" />
    <div className="folio-block-picker-list">
      {filtered.map(item => {
        const Icon = item.icon;
        return <button key={item.type} type="button" onClick={() => { onSelect(item.type); onClose(); }}>
          <span className="folio-picker-icon"><Icon size={15} /></span>
          <span className="folio-picker-copy"><strong>{item.label}</strong><small>{item.hint}</small></span>
          <kbd>{item.command}</kbd>
        </button>;
      })}
      {filtered.length === 0 && <p className="folio-picker-empty">No matching block type.</p>}
    </div>
  </div>;
}
