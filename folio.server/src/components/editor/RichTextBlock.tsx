import { useEffect, useMemo, useRef } from 'react';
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
    if (!element || !window.MathJax?.typesetPromise) return;
    let cancelled = false;
    const render = async () => {
      window.MathJax?.typesetClear?.([element]);
      element.textContent = `\\(${latex}\\)`;
      try { await window.MathJax?.typesetPromise?.([element]); } catch { /* Keep source if the TeX expression is invalid. */ }
      if (cancelled) window.MathJax?.typesetClear?.([element]);
    };
    void render();
    return () => { cancelled = true; window.MathJax?.typesetClear?.([element]); };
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
      find: /\$\$([^$\n]+)\$\$/,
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
  const withMath = escaped.replace(/\$\$([^$]+)\$\$/g, (_match, latex: string) => {
    const safeLatex = latex.replace(/"/g, '&quot;');
    return '<span data-inline-equation data-latex="' + safeLatex + '">\\(' + latex + '\\)</span>';
  });
  return '<p>' + withMath.replace(/\n/g, '<br>') + '</p>';
}

export function RichTextBlock({ value, onChange, placeholder = 'Start writing…', headingLevel, inlineCodeOnly = false, onSlashCommand, className = '' }: Props) {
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
      }
    },
    onUpdate: ({ editor: current }) => {
      const plainText = current.getText().trim();
      if (plainText.startsWith('/') && onSlashCommand?.(plainText)) return;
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
