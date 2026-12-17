import { useEffect, useRef, useState } from 'react';
import { Copy, Sigma, Trash2, Eye, Code2 } from 'lucide-react';

type MathBlockProps = {
  value: string;
  onChange: (value: string) => void;
  onRemove: () => void;
};

const displayEnvironment = /^\\begin\{(?:equation|align|gather|multline|alignat|flalign|eqnarray)\*?\}/;

function prepareMathSource(source: string): string {
  const trimmed = source.trim();
  if (!trimmed) return '\\[\\,\\]';
  if (trimmed.startsWith('\\[') || trimmed.startsWith('$') || displayEnvironment.test(trimmed)) return trimmed;
  return '\\[' + trimmed + '\\]';
}

const mathTemplates = [
  ['Fraction', '\\frac{a}{b}'],
  ['Summation', '\\sum_{i=1}^{n} i'],
  ['Integral', '\\int_{a}^{b} f(x)\\,dx'],
  ['Limit', '\\lim_{x\\to 0} \\frac{\\sin x}{x}'],
  ['Matrix', '\\begin{bmatrix}a & b\\\\c & d\\end{bmatrix}'],
  ['Cases', '\\begin{cases}x^2 & x\\ge 0\\\\-x & x<0\\end{cases}']
] as const;

export function MathBlock({ value, onChange, onRemove }: MathBlockProps) {
  const previewRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<'preview' | 'latex'>('preview');

  useEffect(() => {
    const element = previewRef.current;
    if (!element) return;
    let cancelled = false;
    const typeset = async () => {
      if (!window.MathJax?.typesetPromise) return;
      window.MathJax.typesetClear?.([element]);
      element.textContent = prepareMathSource(value);
      try {
        await window.MathJax.typesetPromise([element]);
      } catch {
        // Keep the source visible; an invalid expression should not break the editor.
      }
      if (cancelled) window.MathJax?.typesetClear?.([element]);
    };
    void typeset();
    window.addEventListener('mathjax-ready', typeset);
    return () => {
      cancelled = true;
      window.removeEventListener('mathjax-ready', typeset);
      window.MathJax?.typesetClear?.([element]);
    };
  }, [value, mode]);

  async function copyLatex() {
    try { await navigator.clipboard.writeText(value); } catch { /* Clipboard may be unavailable offline. */ }
  }

  return (
    <div className="math-block-card">
      <div className="math-block-heading">
        <span className="math-block-icon"><Sigma size={15} /></span>
        <span>DISPLAY EQUATION</span>
        <div className="math-block-actions">
          <button type="button" className="block-action-button" onClick={copyLatex} title="Copy LaTeX" aria-label="Copy LaTeX"><Copy size={14} /></button>
          <button type="button" className="block-action-button danger" onClick={onRemove} title="Delete equation" aria-label="Delete equation"><Trash2 size={14} /></button>
        </div>
      </div>
      <div className="math-template-row">
        <span>INSERT TEMPLATE</span>
        {mathTemplates.map(([label, source]) => <button type="button" key={label} onClick={() => onChange(value ? value + '\n' + source : source)}>{label}</button>)}
      </div>
      <div className="math-mode-switch" role="tablist" aria-label="Equation view">
        <button type="button" role="tab" aria-selected={mode === 'preview'} className={mode === 'preview' ? 'active' : ''} onClick={() => setMode('preview')}><Eye size={13} /> Preview</button>
        <button type="button" role="tab" aria-selected={mode === 'latex'} className={mode === 'latex' ? 'active' : ''} onClick={() => setMode('latex')}><Code2 size={13} /> LaTeX source</button>
      </div>
      {mode === 'latex' ? <textarea
        className="math-source-input"
        value={value}
        onChange={event => onChange(event.target.value)}
        spellCheck={false}
        rows={Math.min(12, Math.max(4, value.split('\n').length))}
        placeholder="Write LaTeX, e.g. \\frac{a}{b} or \\sum_{i=1}^{n} i"
        aria-label="LaTeX source"
        autoFocus
      /> : <div className="math-preview-panel">
        <div className="math-preview-label">RENDERED EQUATION</div>
        <div className="math-preview-content" ref={previewRef} />
      </div>}
      <div className="math-block-footer"><span>{mode === 'latex' ? 'Editing LaTeX source' : 'Rendered with MathJax'}</span><span>Switch views without losing your work</span></div>
    </div>
  );
}
