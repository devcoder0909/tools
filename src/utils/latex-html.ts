/**
 * Lightweight build-time LaTeX-to-HTML converter.
 * Renders formulas into crisp semantic HTML with zero client-side JavaScript overhead.
 */

const SYMBOLS: Record<string, string> = {
  times: ' × ',
  div: ' ÷ ',
  cdot: ' · ',
  approx: ' ≈ ',
  leq: ' ≤ ',
  le: ' ≤ ',
  geq: ' ≥ ',
  ge: ' ≥ ',
  neq: ' ≠ ',
  pm: ' ± ',
  implies: ' ⇒ ',
  to: ' → ',
  in: ' ∈ ',
  infty: '∞',
  sum: '∑',
  Delta: 'Δ',
  pi: 'π',
  sigma: 'σ',
  mu: 'μ',
  sim: '~',
  circ: '°',
  dots: '…',
  lceil: '⌈',
  rceil: '⌉',
  quad: '\u2003',
  gcd: 'gcd',
  lim: 'lim',
  ln: 'ln',
  log: 'log',
  sin: 'sin',
  cos: 'cos',
  tan: 'tan',
  arcsin: 'arcsin',
  arccos: 'arccos',
  arctan: 'arctan',
  max: 'max',
  min: 'min',
};

function escHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function readBraced(src: string, start: number): { value: string; next: number } | null {
  let i = start;
  while (i < src.length && /\s/.test(src[i])) i++;
  if (src[i] !== '{') return null;
  let depth = 0;
  const contentStart = i + 1;
  for (; i < src.length; i++) {
    if (src[i] === '\\') {
      i++;
      continue;
    }
    if (src[i] === '{') depth++;
    else if (src[i] === '}') {
      depth--;
      if (depth === 0) {
        return { value: src.slice(contentStart, i), next: i + 1 };
      }
    }
  }
  return null;
}

function readAtom(src: string, start: number): { value: string; next: number } | null {
  const braced = readBraced(src, start);
  if (braced) return braced;
  let i = start;
  while (i < src.length && /\s/.test(src[i])) i++;
  if (i >= src.length) return null;
  if (src[i] === '\\') {
    const m = src.slice(i).match(/^\\([a-zA-Z]+|[%$])/);
    if (m) return { value: m[0], next: i + m[0].length };
  }
  return { value: src[i], next: i + 1 };
}

function renderTexSegment(src: string): string {
  let out = '';
  let i = 0;

  while (i < src.length) {
    const ch = src[i];

    if (ch === '\\') {
      const escSym = src[i + 1];
      if (escSym === '$' || escSym === '%' || escSym === '{' || escSym === '}') {
        out += escSym;
        i += 2;
        continue;
      }
      if (escSym === ',' || escSym === ';' || escSym === ' ') {
        out += ' ';
        i += 2;
        continue;
      }

      const cmdMatch = src.slice(i + 1).match(/^[a-zA-Z]+/);
      if (cmdMatch) {
        const cmd = cmdMatch[0];
        let cursor = i + 1 + cmd.length;

        if (cmd === 'left' || cmd === 'right') {
          while (cursor < src.length && src[cursor] === ' ') cursor++;
          const delim = src[cursor] || '';
          if (['(', ')', '[', ']', '|'].includes(delim)) {
            out += delim;
            cursor++;
          } else if (src.slice(cursor, cursor + 2) === '\\{' || src.slice(cursor, cursor + 2) === '\\}') {
            out += src[cursor + 1];
            cursor += 2;
          }
          i = cursor;
          continue;
        }

        if (cmd === 'text' || cmd === 'textrm' || cmd === 'mathrm') {
          const grp = readBraced(src, cursor);
          if (grp) {
            out += `<span class="m-txt">${escHtml(grp.value)}</span>`;
            i = grp.next;
            continue;
          }
        }

        if (cmd === 'mathbf' || cmd === 'textbf') {
          const grp = readBraced(src, cursor);
          if (grp) {
            out += `<strong>${renderTexSegment(grp.value)}</strong>`;
            i = grp.next;
            continue;
          }
        }

        if (cmd === 'frac') {
          const num = readBraced(src, cursor);
          const den = num ? readBraced(src, num.next) : null;
          if (num && den) {
            out += `<span class="m-f"><span class="m-n">${renderTexSegment(num.value)}</span><span class="m-d">${renderTexSegment(den.value)}</span></span>`;
            i = den.next;
            continue;
          }
        }

        if (cmd === 'sqrt') {
          const rad = readBraced(src, cursor);
          if (rad) {
            out += `√(${renderTexSegment(rad.value)})`;
            i = rad.next;
            continue;
          }
        }

        if (cmd === 'pmod') {
          const mod = readAtom(src, cursor);
          if (mod) {
            out += ` (mod ${renderTexSegment(mod.value)})`;
            i = mod.next;
            continue;
          }
        }

        if (cmd in SYMBOLS) {
          out += SYMBOLS[cmd];
          i = cursor;
          continue;
        }

        out += escHtml(cmd);
        i = cursor;
        continue;
      }

      i += 2;
      continue;
    }

    if (ch === '^' || ch === '_') {
      const atom = readAtom(src, i + 1);
      if (atom) {
        const tag = ch === '^' ? 'sup' : 'sub';
        out += `<${tag}>${renderTexSegment(atom.value)}</${tag}>`;
        i = atom.next;
        continue;
      }
    }

    if (ch === '{' || ch === '}') {
      i++;
      continue;
    }

    if (ch === '<' || ch === '>' || ch === '&' || ch === '"') {
      out += escHtml(ch);
      i++;
      continue;
    }

    out += ch;
    i++;
  }

  return out.replace(/\s{2,}/g, ' ').trim();
}

export function isValidInlineMath(inner: string, rightContext: string): boolean {
  if (!inner) return false;
  // Never steal currency ranges like "$10-$20" where closing delimiter precedes a digit
  if (/^\d/.test(rightContext)) return false;

  // Explicit LaTeX syntax or super/subscripts or braces (trim tolerant for typos like "$ -273^\circ\text{C}$")
  if (/\\([a-zA-Z]+|[%$])|[_^{}]/.test(inner)) {
    return !/\b(?:and|the|for|with|from|per|off)\b/i.test(inner.replace(/\\text\{[^}]*\}/g, ''));
  }

  if (/^\s|\s$/.test(inner)) return false;

  // Simple tight numeric token e.g. $0.15$ or $2000$ or comma-separated numbers $28, 29, 30,$
  if (/^[+-]?\d+(?:[.,]\d+)?(?:,\s*\d+)*,?$/.test(inner)) return true;

  // Single variable or simple math relation/comparison without English words
  if (/^[A-Za-z](?:\([A-Za-z0-9, ]+\))?$/.test(inner)) return true;
  if (inner.length <= 45 && /[=<>]/.test(inner) && !/\b(?:and|the|for|with|from|to|per|off)\b/i.test(inner)) {
    return true;
  }

  return false;
}

export function latexToHtml(tex: string, display: boolean): string {
  const rendered = renderTexSegment(tex.trim());
  if (display) {
    return `<div class="m-blk" role="math">${rendered}</div>`;
  }
  return `<span class="m-in">${rendered}</span>`;
}
