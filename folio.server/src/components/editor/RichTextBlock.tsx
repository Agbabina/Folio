import { useEffect, useMemo, useRef, useState } from 'react';
import { EditorContent, NodeViewWrapper, ReactNodeViewRenderer, useEditor, type NodeViewProps } from '@tiptap/react';
import { Node, mergeAttributes, nodeInputRule } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import { Code, Sigma, Bold, Italic, Underline as UnderlineIcon } from 'lucide-react';

function InlineMathNodeView({ node, selected, updateAttributes }: NodeViewProps) {
  const previewRef = useRef<HTMLSpanElement>(null);
  const latex = String(node.attrs.latex ?? '');
  useEffect(() => {
    const element = previewRef.current;
    if (!element) return;
    let cancelled = false;
    const render = async () => {
      if (!window.MathJax?.typesetPromise) return;
      window.MathJax.typesetClear?.([element]);
      element.textContent = '\\(' + latex + '\\)';
      try { await window.MathJax.typesetPromise([element]); } catch { /* Keep source if the TeX expression is invalid. */ }
      if (cancelled) window.MathJax?.typesetClear?.([element]);
    };
    void render();
    window.addEventListener('mathjax-ready', render);
    return () => {
      cancelled = true;
      window.removeEventListener('mathjax-ready', render);
      window.MathJax?.typesetClear?.([element]);
    };
  }, [latex]);
  return <NodeViewWrapper as="span" className="folio-inline-equation" contentEditable={false} data-selected={selected ? 'true' : undefined}>
    <span ref={previewRef} onDoubleClick={() => { const next = window.prompt('Edit LaTeX', latex); if (next !== null) updateAttributes({ latex: next }); }} title="Double-click to edit equation">{`\\(${latex}\\)`}</span>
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
    }), `\\(${latex}\\)`];
  },
  addNodeView() { return ReactNodeViewRenderer(InlineMathNodeView); },
  addInputRules() {
    return [nodeInputRule({
      find: /(?<!\$)\$([^$\n]+)\$(?!\$)/,
      type: this.type,
      getAttributes: match => ({ latex: match[1].trim() })
    })];
  }
});

type Props = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  inlineCodeOnly?: boolean;
  onSlashCommand?: (command: string) => boolean;
  className?: string;
};

function toEditorContent(value: string) {
  if (!value) return '<p></p>';
  if (/^\s*<(p|h[1-6]|blockquote|ul|ol|div)\b/i.test(value)) return value;
  const escaped = value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const withDisplayMath = escaped.replace(/\$\$([^$]+)\$\$/g, (_match, latex: string) => {
    const safeLatex = latex.replace(/"/g, '&quot;');
    return '<span data-inline-equation data-latex="' + safeLatex + '">\\(' + latex + '\\)</span>';
  });
  const withMath = withDisplayMath.replace(/(^|[^$])\$([^$\n]+)\$(?!\$)/g, (_match, prefix: string, latex: string) => {
    const safeLatex = latex.replace(/"/g, '&quot;');
    return prefix + '<span data-inline-equation data-latex="' + safeLatex + '">\\(' + latex + '\\)</span>';
  });
  return '<p>' + withMath.replace(/\n/g, '<br>') + '</p>';
}

const slashItems = [
  { command: '/text', label: 'Text', detail: 'Plain paragraph' },
  { command: '/h1', label: 'Heading 1', detail: 'Large section heading' },
  { command: '/h2', label: 'Heading 2', detail: 'Medium section heading' },
  { command: '/h3', label: 'Heading 3', detail: 'Small section heading' },
  { command: '/todo', label: 'To-do', detail: 'Task with checkbox' },
  { command: '/bullet', label: 'Bulleted list', detail: 'Unordered list item' },
  { command: '/numbered', label: 'Numbered list', detail: 'Numbered list item' },
  { command: '/quote', label: 'Quote', detail: 'Quoted text' },
  { command: '/code', label: 'Code', detail: 'Code editor' },
  { command: '/toggle', label: 'Toggle section', detail: 'Collapsible notes' },
  { command: '/table', label: 'Table', detail: 'Editable table' },
  { command: '/math', label: 'Math equation', detail: 'Displayed LaTeX equation' },
  { command: '/recall', label: 'Active recall', detail: 'Question with a hidden answer' },
  { command: '/flashcard', label: 'Flashcard', detail: 'Flip between front and back' },
  { command: '/database', label: 'Database', detail: 'Table, board and calendar views' }
];

export function RichTextBlock({ value, onChange, placeholder = 'Start writing…', headingLevel, inlineCodeOnly = false, onSlashCommand, className = '' }: Props) {
  const [slashQuery, setSlashQuery] = useState<string | null>(null);
  const [slashIndex, setSlashIndex] = useState(0);
  const slashStateRef = useRef<{ query: string } | null>(null);
  const slashIndexRef = useRef(0);
  const onSlashCommandRef = useRef(onSlashCommand);
  const plainTextRef = useRef('');
  onSlashCommandRef.current = onSlashCommand;
  const filteredSlashItems = slashQuery === null ? [] : slashItems.filter(item => (item.label + ' ' + item.command).toLowerCase().includes(slashQuery.toLowerCase()));
  const extensions = useMemo(() => [
    StarterKit.configure({ heading: { levels: [1, 2, 3, 4, 5, 6] }, codeBlock: false }),
    Underline,
    InlineEquation
  ], []);

  const editor = useEditor({
    extensions,
    content: toEditorContent(value),
    immediatelyRender: false,
    onCreate: ({ editor: current }) => {
      if (headingLevel) current.commands.setNode('heading', { level: headingLevel });
      if (inlineCodeOnly) {
        if (current.getText().length > 0 && !current.getHTML().includes('<code>')) {
          current.chain().selectAll().toggleCode().setTextSelection(0).run();
        } else if (current.getText().length === 0) {
          current.chain().focus().toggleCode().run();
        }
      }
    },
    editorProps: {
      attributes: {
        class: headingLevel ? `folio-rich-text folio-heading-level-${headingLevel}` : 'folio-rich-text',
        'data-placeholder': placeholder,
        'aria-label': placeholder
      },
      handleKeyDown: (_view, event) => {
        if (slashStateRef.current) {
          const matches = slashItems.filter(item => (item.label + ' ' + item.command).toLowerCase().includes(slashStateRef.current!.query.toLowerCase()));
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            const next = (slashIndexRef.current + (event.key === 'ArrowDown' ? 1 : -1) + matches.length) % Math.max(1, matches.length);
            slashIndexRef.current = next;
            setSlashIndex(next);
            return true;
          }
          if ((event.key === 'Tab' || (event.key === 'Enter' && !event.shiftKey)) && matches.length) {
            event.preventDefault();
            const selected = matches[slashIndexRef.current];
            if (selected) onSlashCommandRef.current?.(selected.command);
            slashStateRef.current = null;
            setSlashQuery(null);
            return true;
          }
          if (event.key === 'Escape') {
            event.preventDefault();
            slashStateRef.current = null;
            setSlashQuery(null);
            return true;
          }
        }
        return false;
      }
    },
    onUpdate: ({ editor: current }) => {
      const plainText = current.getText().trim();
      plainTextRef.current = plainText;
      const match = plainText.match(/(?:^|\s)\/([^\s]*)$/);
      if (match) {
        const nextQuery = match[1];
        slashStateRef.current = { query: nextQuery };
        slashIndexRef.current = 0;
        setSlashQuery(nextQuery);
        setSlashIndex(0);
      } else {
        slashStateRef.current = null;
        setSlashQuery(null);
      }
      onChange(current.getHTML());
    }
  });

  if (!editor) return <div className="folio-rich-text-loading" />;
  const activeEditor = editor;

  function insertMath() {
    const latex = window.prompt('Enter inline LaTeX', 'x^2 + y^2 = z^2');
    if (latex?.trim()) activeEditor.chain().focus().insertContent({
      type: 'inlineEquation',
      attrs: { latex: latex.trim() }
    }).run();
  }

  return <div className={`folio-rich-text-shell ${className}`}>
    {filteredSlashItems.length > 0 && <div className="folio-rich-slash-menu" role="listbox" aria-label="Block commands">{filteredSlashItems.map((item, index) => <button type="button" key={item.command} className={index === slashIndex ? 'selected' : ''} onMouseDown={event => { event.preventDefault(); onSlashCommand?.(item.command); slashStateRef.current = null; setSlashQuery(null); }}><strong>{item.label}</strong><span>{item.detail}</span><kbd>Tab</kbd></button>)}</div>}
    <div className="folio-inline-toolbar" contentEditable={false}>
      {!inlineCodeOnly && <>
        <button type="button" title="Bold" aria-label="Bold" onClick={() => activeEditor.chain().focus().toggleBold().run()} className={activeEditor.isActive('bold') ? 'active' : ''}><Bold size={14} /></button>
        <button type="button" title="Italic" aria-label="Italic" onClick={() => activeEditor.chain().focus().toggleItalic().run()} className={activeEditor.isActive('italic') ? 'active' : ''}><Italic size={14} /></button>
        <button type="button" title="Underline" aria-label="Underline" onClick={() => activeEditor.chain().focus().toggleUnderline().run()}><UnderlineIcon size={14} /></button>
      </>}
      <button type="button" title="Inline code" aria-label="Inline code" onClick={() => activeEditor.chain().focus().toggleCode().run()} className={activeEditor.isActive('code') ? 'active' : ''}><Code size={14} /></button>
      {!inlineCodeOnly && <button type="button" title="Insert inline equation" aria-label="Insert inline equation" onClick={insertMath}><Sigma size={14} /></button>}
    </div>
    <EditorContent editor={activeEditor} />
  </div>;
}
