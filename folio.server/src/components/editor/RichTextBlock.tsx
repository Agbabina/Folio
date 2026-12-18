import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { EditorContent, NodeViewWrapper, ReactNodeViewRenderer, useEditor, type NodeViewProps } from '@tiptap/react';
import { Node, mergeAttributes } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import { Code, Sigma, Bold, Italic, Underline as UnderlineIcon } from 'lucide-react';

function InlineMathNodeView({ node, selected }: NodeViewProps) {
  const previewRef = useRef<HTMLSpanElement>(null);
  const latex = String(node.attrs.latex ?? '');
  useEffect(() => {
    const element = previewRef.current;
    if (!element) return;
    const render = async () => {
      if (!window.MathJax?.typesetPromise) return;
      window.MathJax.typesetClear?.([element]);
      element.textContent = '\\(' + latex + '\\)';
      try { await window.MathJax.typesetPromise([element]); } catch { /* Keep the original TeX source visible. */ }
    };
    void render();
    window.addEventListener('mathjax-ready', render);
    return () => {
      window.removeEventListener('mathjax-ready', render);
      window.MathJax?.typesetClear?.([element]);
    };
  }, [latex]);
  return <NodeViewWrapper as="span" className="folio-inline-equation" contentEditable={false} data-selected={selected ? 'true' : undefined}>
    <span ref={previewRef}>{'\\(' + latex + '\\)'}</span>
  </NodeViewWrapper>;
}
const InlineEquation = Node.create({
  name: 'inlineEquation',
  group: 'inline',
  inline: true,
  atom: true,
  addAttributes() {
    return {
      latex: {
        default: '',
        parseHTML: element => element.getAttribute('data-latex') ?? '',
        renderHTML: attributes => ({ 'data-latex': attributes.latex })
      }
    };
  },
  parseHTML() { return [{ tag: 'span[data-inline-equation]' }]; },
  renderHTML({ HTMLAttributes }) {
    const latex = String(HTMLAttributes.latex ?? '');
    return ['span', mergeAttributes(HTMLAttributes, {
      'data-inline-equation': '',
      'data-latex': latex,
      class: 'folio-inline-equation'
    }), '\\(' + latex + '\\)'];
  },
  addNodeView() { return ReactNodeViewRenderer(InlineMathNodeView); }
});

type Props = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  inlineCodeOnly?: boolean;
  onSlashCommand?: (command: string) => boolean;
};

const slashCommands = [
  { command: '/text', label: 'Text', hint: 'Plain paragraph' },
  { command: '/h1', label: 'Heading 1', hint: 'Large section heading' },
  { command: '/h2', label: 'Heading 2', hint: 'Medium section heading' },
  { command: '/h3', label: 'Heading 3', hint: 'Small section heading' },
  { command: '/h4', label: 'Heading 4', hint: 'Heading level four' },
  { command: '/h5', label: 'Heading 5', hint: 'Heading level five' },
  { command: '/h6', label: 'Heading 6', hint: 'Heading level six' },
  { command: '/todo', label: 'To-do', hint: 'Checkbox task' },
  { command: '/bullet', label: 'Bulleted list', hint: 'Unordered list' },
  { command: '/number', label: 'Numbered list', hint: 'Ordered list' },
  { command: '/toggle', label: 'Toggle', hint: 'Collapsible content' },
  { command: '/quote', label: 'Quote', hint: 'Quoted text' },
  { command: '/divider', label: 'Divider', hint: 'Visual separator' },
  { command: '/code', label: 'Code', hint: 'Syntax-highlighted code' },
  { command: '/inlinecode', label: 'Inline code', hint: 'Code in a sentence' },
  { command: '/image', label: 'Image', hint: 'Add an image' },
  { command: '/info', label: 'Information', hint: 'Definition or context' },
  { command: '/warning', label: 'Warning', hint: 'Important caution' },
  { command: '/danger', label: 'Danger', hint: 'Critical warning' },
  { command: '/example', label: 'Example', hint: 'Worked example' },
  { command: '/inline-math', label: 'Inline math', hint: 'Equation in a sentence' },
  { command: '/math', label: 'Display math', hint: 'Standalone LaTeX equation' },
  { command: '/latex', label: 'LaTeX', hint: 'Standalone LaTeX equation' }
];

export function RichTextBlock({ value, onChange, placeholder = 'Start writing…', headingLevel, inlineCodeOnly = false, onSlashCommand }: Props) {
  const [slashQuery, setSlashQuery] = useState('');
  const [slashOpen, setSlashOpen] = useState(false);
  const [activeCommand, setActiveCommand] = useState(0);
  const [mathInputOpen, setMathInputOpen] = useState(false);
  const [mathInput, setMathInput] = useState('x^2 + y^2 = z^2');
  const mathInputRef = useRef<HTMLInputElement>(null);
  const extensions = useMemo(() => [
    StarterKit.configure({ heading: { levels: [1, 2, 3, 4, 5, 6] }, codeBlock: false }),
    Underline,
    InlineEquation
  ], []);
  const filteredCommands = useMemo(() => slashCommands.filter(item =>
    (item.command + ' ' + item.label + ' ' + item.hint).toLowerCase().includes(slashQuery.toLowerCase())
  ), [slashQuery]);

  const editor = useEditor({
    extensions,
    content: value || '',
    immediatelyRender: false,
    onCreate: ({ editor: current }) => {
      if (headingLevel) current.commands.setNode('heading', { level: headingLevel });
      if (inlineCodeOnly && current.getText().length === 0) current.chain().focus().toggleCode().run();
    },
    editorProps: {
      attributes: {
        class: headingLevel ? `folio-rich-text folio-heading-level-${headingLevel}` : 'folio-rich-text',
        'data-placeholder': placeholder,
        'aria-label': placeholder
      }
    },
    onUpdate: ({ editor: current }) => {
      const plainText = current.getText().trim();
      const slashMatch = plainText.match(/^\/([a-z-]*)$/i);
      if (slashMatch && !inlineCodeOnly) {
        setSlashQuery(slashMatch[1]);
        setSlashOpen(true);
        setActiveCommand(0);
      } else {
        setSlashOpen(false);
      }
      onChange(current.getHTML());
    }
  });

  if (!editor) return <div className="folio-rich-text-loading" />;

  function chooseSlashCommand(command: string) {
    setSlashOpen(false);
    setSlashQuery('');

    // These are inline editor actions: they must not convert the entire paragraph
    // into a separate block. The slash token is the only text in this paragraph.
    if (command === '/inlinecode') {
      editor.chain().focus().selectAll().deleteSelection().toggleCode().run();
      return;
    }
    if (command === '/inline-math') {
      editor.chain().focus().selectAll().deleteSelection().run();
      setMathInput('x^2 + y^2 = z^2');
      setMathInputOpen(true);
      requestAnimationFrame(() => mathInputRef.current?.focus());
      return;
    }

    const handled = onSlashCommand?.(command) ?? false;
    if (!handled) editor.chain().focus().run();
  }

  function commitInlineMath() {
    const latex = mathInput.trim();
    if (!latex) {
      setMathInputOpen(false);
      editor.chain().focus().run();
      return;
    }
    editor.chain().focus().insertContent({
      type: 'inlineEquation',
      attrs: { latex }
    }).run();
    setMathInputOpen(false);
    setMathInput('');
  }

  function handleEditorKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape' && mathInputOpen) {
      event.preventDefault();
      event.stopPropagation();
      setMathInputOpen(false);
      editor.chain().focus().run();
      return;
    }
    if (event.key === 'Escape' && slashOpen) {
      event.preventDefault();
      event.stopPropagation();
      setSlashOpen(false);
      return;
    }
    if (!slashOpen) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      setActiveCommand(index => filteredCommands.length ? (index + direction + filteredCommands.length) % filteredCommands.length : 0);
      return;
    }
    if ((event.key === 'Enter' || event.key === 'Tab') && filteredCommands.length) {
      event.preventDefault();
      event.stopPropagation();
      chooseSlashCommand(filteredCommands[activeCommand]?.command ?? filteredCommands[0].command);
      return;
    }
  }

  function insertMath() {
    setMathInput('x^2 + y^2 = z^2');
    setMathInputOpen(true);
    requestAnimationFrame(() => mathInputRef.current?.focus());
  }

  return <div className="folio-rich-text-shell" onKeyDown={handleEditorKeyDown}>
    {slashOpen && !inlineCodeOnly && <div className="folio-slash-menu" role="listbox" aria-label="Block commands">
      <div className="folio-slash-menu-heading">INSERT BLOCK <kbd>↑</kbd><kbd>↓</kbd><kbd>Tab</kbd></div>
      {filteredCommands.map((item, index) => <button
        type="button"
        role="option"
        aria-selected={index === activeCommand}
        className={index === activeCommand ? 'active' : ''}
        key={item.command}
        onMouseDown={event => event.preventDefault()}
        onClick={() => chooseSlashCommand(item.command)}
      >
        <span><strong>{item.label}</strong><small>{item.hint}</small></span><kbd>{item.command}</kbd>
      </button>)}
      {filteredCommands.length === 0 && <p className="folio-slash-empty">No matching command.</p>}
    </div>}
    <div className="folio-inline-toolbar" contentEditable={false}>
      {!inlineCodeOnly && <>
        <button type="button" title="Bold" aria-label="Bold" onClick={() => editor.chain().focus().toggleBold().run()} className={editor.isActive('bold') ? 'active' : ''}><Bold size={14} /></button>
        <button type="button" title="Italic" aria-label="Italic" onClick={() => editor.chain().focus().toggleItalic().run()} className={editor.isActive('italic') ? 'active' : ''}><Italic size={14} /></button>
        <button type="button" title="Underline" aria-label="Underline" onClick={() => editor.chain().focus().toggleUnderline().run()}><UnderlineIcon size={14} /></button>
      </>}
      <button type="button" title="Inline code" aria-label="Inline code" onClick={() => editor.chain().focus().toggleCode().run()} className={editor.isActive('code') ? 'active' : ''}><Code size={14} /></button>
      {!inlineCodeOnly && <button type="button" title="Insert inline equation" aria-label="Insert inline equation" onClick={insertMath}><Sigma size={14} /></button>}
    </div>
    {mathInputOpen && <form className="folio-inline-math-dialog" onSubmit={event => { event.preventDefault(); commitInlineMath(); }}>
      <label htmlFor="folio-inline-math-source">Insert inline LaTeX</label>
      <input
        ref={mathInputRef}
        id="folio-inline-math-source"
        value={mathInput}
        onChange={event => setMathInput(event.target.value)}
        placeholder="e.g. \\frac{a}{b}"
        spellCheck={false}
        onKeyDown={event => {
          if (event.key === 'Escape') {
            event.preventDefault();
            setMathInputOpen(false);
            editor.chain().focus().run();
          }
        }}
      />
      <div><kbd>Enter</kbd> insert <kbd>Esc</kbd> cancel</div>
      <button type="submit">Insert equation</button>
    </form>}
    <EditorContent editor={editor} />
  </div>;
}
