import { useEffect, useRef } from 'react';
import { Braces, Copy, Sigma } from 'lucide-react';

type MathBlockProps = {
  value: string;
  onChange: (value: string) => void;
  onRemove: () => void;
};

const displayEnvironment = /^\\begin\{(?:equation|align|gather|multline|alignat|flalign|eqnarray)\*?\}/;

function prepareMathSource(source: string): string {
  const trimmed = source.trim();
  if (!trimmed) return '\\[\\,\\]';

  // These environments already establish their own display-math context.
  if (trimmed.startsWith('\\[') || trimmed.startsWith('$') || displayEnvironment.test(trimmed)) {
    return trimmed;
  }

  return '\\[' + trimmed + '\\]';
}

const mathTemplates = [\n  ['Fraction', '\\\\frac{a}{b}'],\n  ['Summation', '\\\\sum_{i=1}^{n} i'],\n  ['Integral', '\\\\int_{a}^{b} f(x)\\\\,dx'],\n  ['Limit', '\\\\lim_{x\\\\to 0} \\\\frac{\\\\sin x}{x}'],\n  ['Matrix', '\\\\begin{bmatrix}a & b\\\\\\\\c & d\\\\end{bmatrix}'],\n  ['Cases', '\\\\begin{cases}x^2 & x\\\\ge 0\\\\\\\\-x & x<0\\\\end{cases}']\n] as const;\n\nexport function MathBlock({ value, onChange, onRemove }: MathBlockProps) {
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = previewRef.current;
    if (!element) return;

    const typeset = async () => {
      if (!window.MathJax?.typesetPromise) return;
      window.MathJax.typesetClear?.([element]);
      element.textContent = prepareMathSource(value);
      try {
        await window.MathJax.typesetPromise([element]);
      } catch {
        // Keep the source visible; an invalid expression should not break the editor.
      }
    };

    void typeset();
    window.addEventListener('mathjax-ready', typeset);
    return () => {
      window.removeEventListener('mathjax-ready', typeset);
      window.MathJax?.typesetClear?.([element]);
    };
  }, [value]);

  async function copyLatex() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Clipboard access may be unavailable in insecure contexts.
    }
  }

  return (
    <div className="math-block-card">
      <div className="math-block-heading">
        <span className="math-block-icon"><Sigma size={15} /></span>
        <span>DISPLAY EQUATION</span>
        <div className="math-block-actions">
          <button className="block-action-button" onClick={copyLatex} title="Copy LaTeX" aria-label="Copy LaTeX"><Copy size={14} /></button>
          <button className="block-action-button" onClick={onRemove} title="Remove equation" aria-label="Remove equation"><Braces size={14} /></button>
        </div>
      </div>
      <textarea
        className="math-source-input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        spellCheck={false}
        rows={Math.min(5, Math.max(2, value.split('\\n').length))}
        placeholder="Write LaTeX here, for example: \frac{a}{b} or \sum_{i=1}^{n} i"
        aria-label="LaTeX source"
      />
      <div className="math-preview-panel">
        <div className="math-preview-label">LIVE PREVIEW</div>
        <div className="math-preview-content" ref={previewRef} />
      </div>
      <div className="math-block-footer"><span>LaTeX / MathJax</span><span>Supports standard TeX math syntax</span></div>
    </div>
  );
}
