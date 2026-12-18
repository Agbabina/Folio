import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { GripVertical, Plus, Quote, Trash2, Image as ImageIcon } from 'lucide-react';
import { CodeBlock } from './CodeBlock';
import { MathBlock } from './MathBlock';
import { RichTextBlock } from './editor/RichTextBlock';
import { BlockPicker } from './editor/BlockPicker';
import { BlockType } from '../types/block';
import '../styles/editor.css';

type Theme = 'light' | 'dark';
type FolioBlock = { id: string; type: BlockType; content: string; checked?: boolean };
type BlockEditorProps = { pageTitle: string; onTitleChange: (title: string) => void; theme: Theme };

const initialBlocks: FolioBlock[] = [
  { id: 'intro-heading', type: BlockType.Heading1, content: 'The language of prime numbers' },
  { id: 'intro-copy', type: BlockType.Paragraph, content: 'Every integer greater than 1 can be written as a product of prime numbers. The remarkable part is that this factorisation is unique, apart from the order of the factors.' },
  { id: 'main-equation', type: BlockType.BlockEquation, content: 'n = p_1^{a_1}p_2^{a_2}\\cdots p_k^{a_k}' },
  { id: 'second-copy', type: BlockType.Paragraph, content: 'This is the fundamental theorem of arithmetic. A proof rests on two ideas: existence follows by repeatedly factoring composite numbers, while uniqueness follows from Euclid’s lemma.' },
  { id: 'code-example', type: BlockType.Code, content: 'function isPrime(n: number): boolean {\n  if (n < 2) return false;\n\n  for (let divisor = 2; divisor * divisor <= n; divisor++) {\n    if (n % divisor === 0) return false;\n  }\n\n  return true;\n}' }
];

const headingLevel = (type: BlockType): 1 | 2 | 3 | 4 | 5 | 6 | undefined => {
  const level = type - BlockType.Heading1 + 1;
  return level >= 1 && level <= 6 ? level as 1 | 2 | 3 | 4 | 5 | 6 : undefined;
};

function createBlock(type: BlockType): FolioBlock {
  return { id: crypto.randomUUID(), type, content: '', checked: false };
}

function parseSlashCommand(value: string): { type: BlockType; content: string } | null {
  const command = value.trim().toLowerCase();
  const exact: Record<string, BlockType> = {
    '/text': BlockType.Paragraph,
    '/h1': BlockType.Heading1, '/h2': BlockType.Heading2, '/h3': BlockType.Heading3,
    '/h4': BlockType.Heading4, '/h5': BlockType.Heading5, '/h6': BlockType.Heading6,
    '/todo': BlockType.Todo, '/bullet': BlockType.BulletedList,
    '/number': BlockType.NumberedList, '/numbered': BlockType.NumberedList, '/toggle': BlockType.Toggle,
    '/quote': BlockType.Quote, '/divider': BlockType.Divider,
    '/code': BlockType.Code, '/inlinecode': BlockType.InlineCode, '/inline-code': BlockType.InlineCode,
    '/image': BlockType.Image, '/info': BlockType.Information,
    '/danger': BlockType.DangerZone, '/warning': BlockType.Warning,
    '/example': BlockType.Example, '/inline-math': BlockType.InlineEquation,
    '/math': BlockType.BlockEquation, '/latex': BlockType.BlockEquation, '/display-math': BlockType.BlockEquation
  };
  if (exact[command] !== undefined) {
    const type = exact[command];
    return { type, content: type === BlockType.Code ? 'function solve() {\n  return true;\n}' : '' };
  }
  const sigma = value.trim().match(/^\/sigma\s+range:([^\s]+)\s+index:([a-zA-Z])$/i);
  if (sigma) return { type: BlockType.BlockEquation, content: '\\sum_{' + sigma[2] + '=1}^{' + sigma[1] + '}' };
  const power = value.trim().match(/^\/([a-zA-Z])(\d+)$/);
  if (power) return { type: BlockType.BlockEquation, content: power[1] + '^{' + power[2] + '}' };
  return null;
}

function handleSlashCommand(
  id: string,
  value: string,
  setBlocks: Dispatch<SetStateAction<FolioBlock[]>>
): boolean {
  const parsed = parseSlashCommand(value);
  if (!parsed) return false;
  setBlocks(current => current.map(block => block.id === id
    ? { ...block, type: parsed.type, content: parsed.content }
    : block));
  return true;
}

export function BlockEditor({ pageTitle, onTitleChange, theme }: BlockEditorProps) {
  const [blocks, setBlocks] = useState<FolioBlock[]>(() => [...initialBlocks, createBlock(BlockType.Paragraph)]);
  const [showPicker, setShowPicker] = useState(false);

  useEffect(() => {
    const firstEmpty = blocks[blocks.length - 1];
    if (!firstEmpty) return;
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`#folio-block-${firstEmpty.id} .ProseMirror`)?.focus());
    // Focus the ready-to-write paragraph once when a page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function updateBlock(id: string, patch: Partial<FolioBlock>) {
    setBlocks(current => current.map(block => block.id === id ? { ...block, ...patch } : block));
  }
  function removeBlock(id: string) {
    setBlocks(current => current.filter(block => block.id !== id));
  }
  function addBlock(type: BlockType) {
    const next = createBlock(type);
    setBlocks(current => [...current, next]);
    setShowPicker(false);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`#folio-block-${next.id} .ProseMirror, #folio-block-${next.id} textarea, #folio-block-${next.id} .cm-content`)?.focus());
  }

  function insertParagraphAfter(id: string) {
    const next = createBlock(BlockType.Paragraph);
    setBlocks(current => {
      const index = current.findIndex(block => block.id === id);
      if (index < 0) return [...current, next];
      return [...current.slice(0, index + 1), next, ...current.slice(index + 1)];
    });
    requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector<HTMLElement>(`#folio-block-${next.id} .ProseMirror`)?.focus()));
  }

  function renderBlock(block: FolioBlock) {
    const level = headingLevel(block.type);
    if (block.type === BlockType.Paragraph || level || block.type === BlockType.InlineCode || block.type === BlockType.InlineEquation) {
      return <RichTextBlock value={block.content} onChange={content => updateBlock(block.id, { content })} placeholder={level ? 'Untitled heading' : 'Write something…'} headingLevel={level} inlineCodeOnly={block.type === BlockType.InlineCode} onSlashCommand={command => handleSlashCommand(block.id, command, setBlocks)} />;
    }
    if (block.type === BlockType.BlockEquation) {
      return <MathBlock value={block.content} onChange={content => updateBlock(block.id, { content })} onRemove={() => removeBlock(block.id)} />;
    }
    if (block.type === BlockType.Code) {
      return <CodeBlock value={block.content} theme={theme} onChange={content => updateBlock(block.id, { content })} />;
    }
    if (block.type === BlockType.Todo) {
      return <label className="todo-block"><input type="checkbox" checked={Boolean(block.checked)} onChange={event => updateBlock(block.id, { checked: event.target.checked })} /><textarea className={block.checked ? 'todo-complete' : ''} value={block.content} onChange={event => updateBlock(block.id, { content: event.target.value })} rows={1} placeholder="To-do item…" /></label>;
    }
    if (block.type === BlockType.BulletedList || block.type === BlockType.NumberedList) {
      const Tag = block.type === BlockType.BulletedList ? 'ul' : 'ol';
      const lines = block.content.split('\n').filter(Boolean);
      return <div className="folio-list-editor"><Tag>{lines.map((line, i) => <li key={i}>{line}</li>)}</Tag><textarea className="folio-list-block" value={block.content} onChange={event => updateBlock(block.id, { content: event.target.value })} placeholder="One item per line…" /></div>;
    }
    if (block.type === BlockType.Toggle) {
      const [summary, ...rest] = block.content.split('\n');
      return <details className="folio-toggle-block" open><summary>{summary || 'Toggle heading'}</summary><textarea className="folio-block-textarea" value={rest.join('\n')} onChange={event => updateBlock(block.id, { content: (summary || 'Toggle heading') + '\n' + event.target.value })} placeholder="Hidden content…" rows={3} /></details>;
    }
    if (block.type === BlockType.Quote) {
      return <div className="quote-block"><Quote size={16} /><textarea value={block.content} onChange={event => updateBlock(block.id, { content: event.target.value })} rows={2} placeholder="Write a quote…" /></div>;
    }
    if (block.type === BlockType.Divider) return <hr className="folio-divider-block" />;
    if (block.type === BlockType.Image) {
      return <div className="folio-image-block"><label><ImageIcon size={15} /> Image URL</label><input value={block.content} onChange={event => updateBlock(block.id, { content: event.target.value })} placeholder="https://example.com/image.png" />{block.content && <img src={block.content} alt="Page attachment" loading="lazy" onError={event => { event.currentTarget.style.display = 'none'; }} />}</div>;
    }
    const calloutTypes = new Map<BlockType, [string, string]>([
      [BlockType.Information, ['information', 'Information']],
      [BlockType.DangerZone, ['danger', 'Danger']],
      [BlockType.Warning, ['warning', 'Warning']],
      [BlockType.Example, ['example', 'Example']]
    ]);
    const callout = calloutTypes.get(block.type);
    if (callout) return <div className="folio-callout" data-kind={callout[0]}><span className="folio-callout-label">{callout[1]}</span><textarea className="folio-block-textarea" value={block.content} onChange={event => updateBlock(block.id, { content: event.target.value })} placeholder={\`Write your ${callout[1].toLowerCase()}…\`} rows={2} /></div>;
    return <RichTextBlock value={block.content} onChange={content => updateBlock(block.id, { content })} />;
  }

  return <div className="document-editor">
    <div className="document-cover"><div className="document-cover-art"><div className="cover-orbit orbit-one" /><div className="cover-orbit orbit-two" /><div className="cover-core">f.</div></div></div>
    <div className="document-content">
      <div className="document-meta-row"><span className="document-type-pill">FOLIO PAGE</span><span className="document-updated">Local editor · Ready to write</span></div>
      <input className="document-title-input" value={pageTitle} onChange={event => onTitleChange(event.target.value)} aria-label="Page title" />
      <p className="document-subtitle">Ideas, definitions and proofs — organised as you think.</p>
      <div className="document-divider" />
      <div className="block-list">
        {blocks.map((block, index) => <section id={`folio-block-${block.id}`} className="editor-block" key={block.id} onKeyDown={event => {
          if (event.key === 'Escape' && !event.defaultPrevented) {
            event.preventDefault();
            insertParagraphAfter(block.id);
          }
        }}>
          <div className="block-gutter"><button className="block-grip" title="Block handle" aria-label={\`Block ${index + 1}\`}><GripVertical size={16} /></button></div>
          <div className="block-content">{renderBlock(block)}</div>
          <div className="block-actions"><button className="block-action-button" onClick={() => removeBlock(block.id)} title="Delete block" aria-label="Delete block"><Trash2 size={14} /></button></div>
        </section>)}
      </div>
      <div className="insert-block-area">
        <button className="insert-block-button" onClick={() => addBlock(BlockType.Paragraph)}><Plus size={16} /> Add a block</button>
        <button className="insert-toolbar-toggle" onClick={() => setShowPicker(open => !open)} aria-label="Show all block types"><Plus size={16} /></button>
        {showPicker && <BlockPicker onSelect={addBlock} onClose={() => setShowPicker(false)} />}
      </div>
      <div className="editor-bottom-hint">Use the block picker to add content · Inline code and math are available in text formatting.</div>
    </div>
  </div>;
}
