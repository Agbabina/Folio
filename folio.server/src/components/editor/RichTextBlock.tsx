import { EditorContent, NodeViewWrapper, ReactNodeViewRenderer, useEditor, type NodeViewProps } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import { Code, Sigma, Bold, Italic, Underline as UnderlineIcon } from 'lucide-react';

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
  },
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

];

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
    immediatelyRender: false,
    onCreate: ({ editor: current }) => {
      if (headingLevel) current.commands.setNode('heading', { level: headingLevel });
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
      } else {
      }
      onChange(current.getHTML());
    }
  });

  if (!editor) return <div className="folio-rich-text-loading" />;

      type: 'inlineEquation',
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

    <div className="folio-inline-toolbar" contentEditable={false}>
      {!inlineCodeOnly && <>
      </>}
      {!inlineCodeOnly && <button type="button" title="Insert inline equation" aria-label="Insert inline equation" onClick={insertMath}><Sigma size={14} /></button>}
    </div>
  </div>;
}
