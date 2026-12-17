import { useState, type KeyboardEvent } from 'react';
import {
  AlignLeft,
  CheckSquare,
  Code2,
  GripVertical,
  Heading1,
  MoreHorizontal,
  Plus,
  Quote,
  Sigma,
  Trash2
} from 'lucide-react';
import { CodeBlock } from './CodeBlock';
import { MathBlock } from './MathBlock';

type Theme = 'light' | 'dark';
type BlockType = 'paragraph' | 'heading' | 'quote' | 'math' | 'code' | 'todo';

type FolioBlock = {
  id: string;
  type: BlockType;
  content: string;
  checked?: boolean;
};

type BlockEditorProps = {
  pageTitle: string;
  onTitleChange: (title: string) => void;
  theme: Theme;
};

const initialBlocks: FolioBlock[] = [
  { id: 'intro-heading', type: 'heading', content: 'The language of prime numbers' },
  {
    id: 'intro-copy',
    type: 'paragraph',
    content: 'Every integer greater than 1 can be written as a product of prime numbers. The remarkable part is that this factorisation is unique, apart from the order of the factors.'
  },
  {
    id: 'main-equation',
    type: 'math',
    content: 'n = p_1^{a_1}p_2^{a_2}\\cdots p_k^{a_k}'
  },
  {
    id: 'second-copy',
    type: 'paragraph',
    content: 'This is the fundamental theorem of arithmetic. A proof rests on two ideas: existence follows by repeatedly factoring composite numbers, while uniqueness follows from Euclid’s lemma.'
  },
  {
    id: 'code-example',
    type: 'code',
    content: 'function isPrime(n: number): boolean {\\n  if (n < 2) return false;\\n\\n  for (let divisor = 2; divisor * divisor <= n; divisor++) {\\n    if (n % divisor === 0) return false;\\n  }\\n\\n  return true;\\n}'
  }
];

function createBlock(type: BlockType, content = ''): FolioBlock {
  return { id: crypto.randomUUID(), type, content, checked: false };
}

function shouldConvertImmediately(input: string): boolean {
  const value = input.trim();
  return value === '/code'
    || value === '/math'
    || value === '/latex'
    || /^\/[a-zA-Z]\d+$/.test(value)
    || /^\/sigma\s*=\s*range:\s*[^,]+,\s*index:\s*[a-zA-Z]$/i.test(value);
}

function parseSlashCommand(input: string): FolioBlock | null {
  const value = input.trim();

  if (value === '/code') {
    return createBlock('code', 'function solve(input: number) {\\n  return input;\\n}');
  }
  if (value === '/math' || value === '/latex') return createBlock('math', '');
  if (value.startsWith('/math ')) return createBlock('math', value.slice(6));
  if (value.startsWith('/latex ')) return createBlock('math', value.slice(7));
  if (value.startsWith('/\\')) return createBlock('math', value.slice(1));

  const power = value.match(/^\/([a-zA-Z])(\d+)$/);
  if (power) return createBlock('math', power[1] + '^{' + power[2] + '}');

  const sigma = value.match(/^\/sigma\s*=\s*range:\s*([^,]+),\s*index:\s*([a-zA-Z])$/i);
  if (sigma) return createBlock('math', '\\sum_{' + sigma[2] + '=1}^{' + sigma[1].trim() + '}');

  if (value.startsWith('/h1 ')) return createBlock('heading', value.slice(4));
  if (value.startsWith('/quote ')) return createBlock('quote', value.slice(7));

  return null;
}

export function BlockEditor({ pageTitle, onTitleChange, theme }: BlockEditorProps) {
  const [blocks, setBlocks] = useState<FolioBlock[]>(initialBlocks);
  const [showInsertMenu, setShowInsertMenu] = useState(false);

  function updateBlock(id: string, patch: Partial<FolioBlock>) {
    setBlocks((current) => current.map((block) => block.id === id ? { ...block, ...patch } : block));
  }

  function removeBlock(id: string) {
    setBlocks((current) => current.filter((block) => block.id !== id));
  }

  function addBlock(type: BlockType) {
    setBlocks((current) => [...current, createBlock(type)]);
    setShowInsertMenu(false);
  }

  function handleTextChange(block: FolioBlock, value: string) {
    const command = shouldConvertImmediately(value) ? parseSlashCommand(value) : null;
    if (command) {
      setBlocks((current) => current.map((item) => item.id === block.id ? command : item));
      return;
    }

    updateBlock(block.id, { content: value });
  }

  function handleTextKeyDown(event: KeyboardEvent<HTMLTextAreaElement>, block: FolioBlock) {
    if (event.key !== 'Enter' || event.shiftKey) return;
    event.preventDefault();

    const command = parseSlashCommand(block.content);
    if (command) {
      setBlocks((current) => current.flatMap((item) => item.id === block.id ? [command] : [item]));
      return;
    }

    const next = createBlock('paragraph');
    setBlocks((current) => {
      const position = current.findIndex((item) => item.id === block.id);
      return [...current.slice(0, position + 1), next, ...current.slice(position + 1)];
    });
  }

  function convertBlock(block: FolioBlock, type: BlockType) {
    const replacement = createBlock(type, type === 'code' ? 'function solve() {\\n  return true;\\n}' : '');
    setBlocks((current) => current.map((item) => item.id === block.id ? replacement : item));
    setShowInsertMenu(false);
  }

  return (
    <div className="document-editor">
      <div className="document-cover">
        <div className="document-cover-art">
          <div className="cover-orbit orbit-one" />
          <div className="cover-orbit orbit-two" />
          <div className="cover-core">f.</div>
        </div>
      </div>

      <div className="document-content">
        <div className="document-meta-row">
          <span className="document-type-pill">MATHEMATICS</span>
          <span className="document-updated">Edited just now <span>·</span> Draft preview</span>
        </div>
        <input className="document-title-input" value={pageTitle} onChange={(event) => onTitleChange(event.target.value)} aria-label="Page title" />
        <p className="document-subtitle">Ideas, definitions and proofs — organised as you think.</p>

        <div className="document-divider" />

        <div className="block-list">
          {blocks.map((block, index) => (
            <section className="editor-block" key={block.id}>
              <div className="block-gutter">
                <button className="block-grip" title="Block handle" aria-label={'Block ' + (index + 1)}><GripVertical size={16} /></button>
              </div>

              <div className="block-content">
                {block.type === 'heading' && (
                  <input
                    className="block-heading-input"
                    value={block.content}
                    onChange={(event) => updateBlock(block.id, { content: event.target.value })}
                    placeholder="Untitled heading"
                    aria-label="Heading block"
                  />
                )}

                {block.type === 'paragraph' && (
                  <>
                    <textarea
                      className="block-paragraph-input"
                      value={block.content}
                      onChange={(event) => handleTextChange(block, event.target.value)}
                      onKeyDown={(event) => handleTextKeyDown(event, block)}
                      placeholder="Write something… type / for blocks"
                      rows={Math.max(2, Math.ceil(block.content.length / 92))}
                      aria-label="Paragraph block"
                    />
                    {block.content.startsWith('/') && !parseSlashCommand(block.content) && (
                      <div className="slash-command-menu">
                        <div className="slash-menu-heading">INSERT A BLOCK <span>↵</span></div>
                        <button onClick={() => convertBlock(block, 'math')}><Sigma size={15} /><span><strong>Equation</strong><small>Write and preview LaTeX</small></span><kbd>/math</kbd></button>
                        <button onClick={() => convertBlock(block, 'code')}><Code2 size={15} /><span><strong>Code</strong><small>Open the code editor</small></span><kbd>/code</kbd></button>
                        <button onClick={() => convertBlock(block, 'heading')}><Heading1 size={15} /><span><strong>Heading</strong><small>Start a new section</small></span><kbd>/h1</kbd></button>
                        <button onClick={() => convertBlock(block, 'quote')}><Quote size={15} /><span><strong>Quote</strong><small>Set text apart</small></span><kbd>/quote</kbd></button>
                      </div>
                    )}
                  </>
                )}

                {block.type === 'quote' && (
                  <div className="quote-block">
                    <Quote size={16} />
                    <textarea value={block.content} onChange={(event) => updateBlock(block.id, { content: event.target.value })} onKeyDown={(event) => handleTextKeyDown(event, block)} rows={2} placeholder="Write a quote…" aria-label="Quote block" />
                  </div>
                )}

                {block.type === 'math' && (
                  <MathBlock value={block.content} onChange={(value) => updateBlock(block.id, { content: value })} onRemove={() => removeBlock(block.id)} />
                )}

                {block.type === 'code' && (
                  <CodeBlock value={block.content} theme={theme} onChange={(value) => updateBlock(block.id, { content: value })} />
                )}

                {block.type === 'todo' && (
                  <label className="todo-block">
                    <input type="checkbox" checked={Boolean(block.checked)} onChange={(event) => updateBlock(block.id, { checked: event.target.checked })} />
                    <textarea className={block.checked ? 'todo-complete' : ''} value={block.content} onChange={(event) => updateBlock(block.id, { content: event.target.value })} rows={1} placeholder="To-do item…" aria-label="To-do block" />
                  </label>
                )}
              </div>

              <div className="block-actions">
                <button className="block-action-button" onClick={() => removeBlock(block.id)} title="Delete block" aria-label="Delete block"><Trash2 size={14} /></button>
                <button className="block-action-button" title="More block actions" aria-label="More block actions"><MoreHorizontal size={15} /></button>
              </div>
            </section>
          ))}
        </div>

        <div className="insert-block-area">
          <button className="insert-block-button" onClick={() => addBlock('paragraph')}><Plus size={16} /> Click to add a block</button>
          <button className="insert-toolbar-toggle" onClick={() => setShowInsertMenu((open) => !open)} aria-label="Show block types"><Plus size={16} /></button>
          {showInsertMenu && (
            <div className="insert-block-menu">
              <button onClick={() => addBlock('paragraph')}><AlignLeft size={15} /> Text</button>
              <button onClick={() => addBlock('heading')}><Heading1 size={15} /> Heading</button>
              <button onClick={() => addBlock('math')}><Sigma size={15} /> Equation</button>
              <button onClick={() => addBlock('code')}><Code2 size={15} /> Code</button>
              <button onClick={() => addBlock('todo')}><CheckSquare size={15} /> To-do</button>
              <button onClick={() => addBlock('quote')}><Quote size={15} /> Quote</button>
            </div>
          )}
        </div>

        <div className="editor-bottom-hint">Press <kbd>Enter</kbd> to create a new block · Type <kbd>/</kbd> for commands · <kbd>Shift + Enter</kbd> for a line break</div>
      </div>
    </div>
  );
}
