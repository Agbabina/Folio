import { useMemo, useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { cpp } from '@codemirror/lang-cpp';
import { json } from '@codemirror/lang-json';
import { sql } from '@codemirror/lang-sql';
import { EditorView } from '@codemirror/view';
import { ChevronDown, Copy, MoreHorizontal } from 'lucide-react';

type Theme = 'light' | 'dark';
type CodeLanguage = 'typescript' | 'tsx' | 'javascript' | 'jsx' | 'csharp' | 'java' | 'cpp' | 'c' | 'python' | 'json' | 'sql' | 'html' | 'css' | 'razor';

type CodeBlockProps = {
  value: string;
  theme: Theme;
  onChange: (value: string) => void;
  autoIndent?: boolean;
  autoCloseBrackets?: boolean;
};

const languageLabels: Record<CodeLanguage, string> = {
  typescript: 'TypeScript',
  tsx: 'TSX · React + TypeScript',
  javascript: 'JavaScript',
  jsx: 'JSX · React + JavaScript',
  python: 'Python',
  csharp: 'C#',
  java: 'Java',
  cpp: 'C++',
  c: 'C',
  json: 'JSON',
  sql: 'SQL',
  html: 'HTML',
  css: 'CSS',
  razor: 'Razor'
};

export function CodeBlock({ value, theme, onChange, autoIndent = true, autoCloseBrackets = true }: CodeBlockProps) {
  const [language, setLanguage] = useState<CodeLanguage>(() => {
    const saved = localStorage.getItem('folio.code-language') as CodeLanguage | null;
    return saved && Object.prototype.hasOwnProperty.call(languageLabels, saved) ? saved : 'typescript';
  });
  const [copied, setCopied] = useState(false);

  const languageExtension = useMemo(() => {
    switch (language) {
      case 'javascript': return javascript({ jsx: false });
      case 'jsx': return javascript({ jsx: true });
      case 'tsx': return javascript({ typescript: true, jsx: true });
      case 'typescript': return javascript({ typescript: true, jsx: false });
      case 'python': return python();
      case 'csharp':
      case 'java':
      case 'cpp':
      case 'c': return cpp();
      case 'html':
      case 'css':
      case 'razor': return javascript();
      case 'json': return json();
      case 'sql': return sql();
      default: return javascript({ typescript: true, jsx: false });
    }
  }, [language]);

  const editorTheme = useMemo(() => EditorView.theme({
    '&': {
      backgroundColor: theme === 'dark' ? '#171a20' : '#fffdfa',
      color: theme === 'dark' ? '#e8eaf0' : '#32343a',
      fontSize: '13px'
    },
    '.cm-content': {
      fontFamily: '"Cascadia Code", "SFMono-Regular", Consolas, monospace',
      caretColor: theme === 'dark' ? '#ff9b69' : '#e96b36',
      padding: '14px 0'
    },
    '.cm-gutters': {
      backgroundColor: theme === 'dark' ? '#171a20' : '#fffdfa',
      color: theme === 'dark' ? '#626b78' : '#a2a0a0',
      border: 'none',
      borderRight: '1px solid ' + (theme === 'dark' ? '#292e37' : '#efede8')
    },
    '.cm-activeLine': {
      backgroundColor: theme === 'dark' ? '#202630' : '#faf7f1'
    },
    '.cm-activeLineGutter': {
      backgroundColor: theme === 'dark' ? '#202630' : '#faf7f1'
    },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': {
      backgroundColor: theme === 'dark' ? '#3a4658' : '#f9dfd1'
    },
    '.cm-cursor': {
      borderLeftColor: theme === 'dark' ? '#ff9b69' : '#e96b36'
    }
  }, { dark: theme === 'dark' }), [theme]);

  const extensions = useMemo(() => [languageExtension, editorTheme, EditorView.lineWrapping], [languageExtension, editorTheme, autoIndent, autoCloseBrackets]);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className={'code-block-card ' + (theme === 'dark' ? 'code-block-dark' : '')}>
      <div className="code-window-bar">
        <div className="code-window-controls" aria-label="Editor window controls">
          <span className="control-red" /><span className="control-green" /><span className="control-blue" />
        </div>
        <div className="code-file-name"><span className="code-file-dot" /> untitled.{language === 'typescript' ? 'ts' : language === 'tsx' ? 'tsx' : language === 'javascript' ? 'js' : language === 'jsx' ? 'jsx' : language === 'python' ? 'py' : language === 'csharp' ? 'cs' : language === 'java' ? 'java' : language === 'cpp' ? 'cpp' : language === 'c' ? 'c' : language}</div>
        <button className="code-icon-button" onClick={copyCode} title="Copy code" aria-label="Copy code">{copied ? 'Copied' : <Copy size={14} />}</button>
        <button className="code-icon-button" title="More code actions" aria-label="More code actions"><MoreHorizontal size={16} /></button>
      </div>
      <div className="code-editor-toolbar">
        <label className="code-language-select">
          <span>LANGUAGE</span>
          <select value={language} onChange={(event) => { const next = event.target.value as CodeLanguage; setLanguage(next); localStorage.setItem('folio.code-language', next); }}>
            {Object.entries(languageLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
          <ChevronDown size={12} />
        </label>
        <span className="code-editor-hint">Tab to indent <span>·</span> Auto-close brackets</span>
      </div>
      <div className="code-editor-surface">
        <CodeMirror
          value={value}
          height={String(Math.max(96, Math.min(320, value.split('\n').length * 24 + 28))) + 'px'}
          theme={theme}
          extensions={extensions}
          indentWithTab
          basicSetup={{
            lineNumbers: true,
            highlightActiveLineGutter: true,
            foldGutter: true,
            indentOnInput: autoIndent,
            closeBrackets: autoCloseBrackets,
            bracketMatching: true,
            autocompletion: true,
            highlightActiveLine: true,
            highlightSelectionMatches: true
          }}
          onChange={onChange}
        />
      </div>
      <div className="code-editor-footer">
        <span>{languageLabels[language]}</span>
        <span>UTF-8 <i /> LF <i /> 2 spaces</span>
      </div>
    </div>
  );
}
