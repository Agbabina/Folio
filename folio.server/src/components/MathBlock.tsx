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

const mathTemplates = [
  ['Fraction', '\\frac{a}{b}'],
  ['Summation', '\\sum_{i=1}^{n} i'],
  ['Integral', '\\int_{a}^{b} f(x)\\,dx'],
  ['Limit', '\\lim_{x\\to 0} \\frac{\\sin x}{x}'],
  ['Matrix', '\\begin{bmatrix}a & b\\\\c & d\\end{bmatrix}'],
  ['Cases', '\\begin{cases}x^2 & x\\ge 0\\\\-x & x<0\\end{cases}']
] as const;
