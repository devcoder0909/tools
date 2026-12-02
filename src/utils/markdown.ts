/**
 * Robust markdown to semantic HTML parser for tool content guides.
 * Renders tables, lists, images, headings, blockquotes, code, and links cleanly.
 */

import { isValidInlineMath, latexToHtml } from './latex-html';

export interface ArticleHeading { id: string; text: string }

export function renderToolMarkdown(rawMarkdown: string, toolName?: string, onQuestion?: (heading: ArticleHeading) => void): string {
  // Strip YAML frontmatter
  let text = rawMarkdown.replace(/^---[\s\S]*?---\s*/, '');
  // Strip duplicate FAQ section if present in markdown (handled canonically by FAQ.astro)
  text = text.replace(/## (?:Frequently Asked Questions|FAQ)[\s\S]*$/i, '').trim();

  const lines = text.split(/\r?\n/);
  const output: string[] = [];
  const headingIds = new Set<string>();
  let inUl = false;
  let inOl = false;
  let inTable = false;
  let inSection = false;
  let hasRenderedImage = false;
  let tableRows: string[][] = [];

  function headingId(heading: string, level: 2 | 3): string {
    // A tool renders one article. Guide pages render multiple independent excerpts.
    if (!toolName) return '';
    const text = heading.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*`]/g, '').trim();
    const slug = text.normalize('NFKC').toLowerCase().replace(/['’]/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
    const base = `article-${slug || 'section'}`;
    let id = base;
    for (let suffix = 2; headingIds.has(id); suffix++) id = `${base}-${suffix}`;
    headingIds.add(id);
    if (level === 2 && text.endsWith('?')) onQuestion?.({ id, text });
    return ` id="${id}"`;
  }

  function closeLists(): string {
    let res = '';
    if (inUl) {
      res += '</ul>\n';
      inUl = false;
    }
    if (inOl) {
      res += '</ol>\n';
      inOl = false;
    }
    return res;
  }

  function startSection(): string {
    let res = '';
    if (inSection) {
      res += '</section>\n';
    }
    inSection = true;
    res += '<section class="space-y-4">\n';
    return res;
  }

  function closeAll(): string {
    let res = closeLists();
    res += closeTable();
    if (inSection) {
      res += '</section>\n';
      inSection = false;
    }
    return res;
  }

  function closeTable(): string {
    if (!inTable) return '';
    inTable = false;
    if (tableRows.length === 0) return '';
    
    const headers = tableRows[0];
    const dataRows = tableRows.slice(1);
    
    let html = '<div class="my-6 overflow-x-auto rounded-xl border border-slate-200">\n';
    html += '  <table class="w-full text-left text-xs sm:text-sm border-collapse bg-white">\n';
    html += '    <thead>\n      <tr class="bg-slate-50 border-b border-slate-200 text-slate-900 font-bold">\n';
    for (const h of headers) {
      html += `        <th class="p-3 sm:p-4">${formatInline(h)}</th>\n`;
    }
    html += '      </tr>\n    </thead>\n    <tbody>\n';
    for (const row of dataRows) {
      html += '      <tr class="border-b border-slate-100 hover:bg-slate-50/50 transition">\n';
      for (const cell of row) {
        html += `        <td class="p-3 sm:p-4 text-slate-700">${formatInline(cell)}</td>\n`;
      }
      html += '      </tr>\n';
    }
    html += '    </tbody>\n  </table>\n</div>\n';
    tableRows = [];
    return html;
  }

  function formatInline(s: string): string {
    const tokens: string[] = [];
    const stash = (html: string) => {
      const idx = tokens.length;
      tokens.push(html);
      return `\x00TOK${idx}\x00`;
    };

    // 1. Preserve inline code spans first
    let work = s.replace(/`([^`]+)`/g, (_, code) => {
      const safe = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return stash(`<code class="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-800 text-xs font-mono border border-slate-200/60">${safe}</code>`);
    });

    // 2. Convert inline $$...$$ or $...$ math without greedy currency capture
    work = work.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => stash(latexToHtml(tex, false)));
    let scanned = '';
    for (let pos = 0; pos < work.length; ) {
      if (work[pos] === '$' && work[pos - 1] !== '\\' && work[pos + 1] !== '$') {
        let close = pos + 1;
        let foundClose = -1;
        while (close < work.length) {
          if (work[close] === '\\') {
            close += 2;
            continue;
          }
          if (work[close] === '$' && work[close + 1] !== '$') {
            foundClose = close;
            break;
          }
          close++;
        }
        if (foundClose !== -1) {
          const inner = work.slice(pos + 1, foundClose);
          const right = work.slice(foundClose + 1);
          if (isValidInlineMath(inner, right)) {
            scanned += stash(latexToHtml(inner, false));
            pos = foundClose + 1;
            continue;
          }
        }
      }
      scanned += work[pos];
      pos++;
    }
    work = scanned;

    // 3. Standard inline HTML escaping + Markdown formatting
    work = work
      .replace(/\\([%$])/g, '$1')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="text-emerald-700 hover:text-emerald-800 hover:underline font-medium">$1</a>');

    return work.replace(/\x00TOK(\d+)\x00/g, (_, n) => tokens[Number(n)]);
  }

  function renderBlockquote(quoteLines: string[]): string {
    const cleaned = quoteLines.map((l) => l.replace(/^>\s?/, '').trim()).filter(Boolean);
    if (cleaned.length === 0) return '';
    const alertMatch = cleaned[0].match(/^\[!(IMPORTANT|NOTE|TIP|WARNING|CAUTION)\]$/i);
    if (alertMatch) {
      const kind = alertMatch[1].toUpperCase();
      const body = cleaned.slice(1).join(' ');
      const styles =
        kind === 'WARNING' || kind === 'CAUTION'
          ? 'border-amber-500 bg-amber-50/70 text-amber-950'
          : kind === 'NOTE'
          ? 'border-slate-400 bg-slate-50 text-slate-800'
          : 'border-emerald-500 bg-emerald-50/60 text-slate-800';
      const label = kind.charAt(0) + kind.slice(1).toLowerCase();
      return `<aside class="p-4 my-4 border-l-4 ${styles} rounded-r-2xl text-sm shadow-2xs not-italic"><strong class="font-bold mr-1.5">${label}:</strong>${formatInline(body)}</aside>`;
    }
    return `<blockquote class="p-4 my-4 border-l-4 border-emerald-500 bg-emerald-50/50 rounded-r-2xl text-slate-700 italic text-sm shadow-2xs">${formatInline(cleaned.join(' '))}</blockquote>`;
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const stripped = line.trim();

    // Multi-line or standalone $$ ... $$ display math blocks
    if (stripped.startsWith('$$')) {
      output.push(closeLists());
      output.push(closeTable());
      if (stripped.endsWith('$$') && stripped.length > 4) {
        output.push(latexToHtml(stripped.slice(2, -2), true));
        continue;
      }
      const mathLines = [stripped.slice(2)];
      while (i + 1 < lines.length && !lines[i + 1].trim().endsWith('$$')) {
        i++;
        mathLines.push(lines[i]);
      }
      if (i + 1 < lines.length) {
        i++;
        mathLines.push(lines[i].trim().slice(0, -2));
      }
      output.push(latexToHtml(mathLines.join(' '), true));
      continue;
    }

    // Table row detection
    if (stripped.startsWith('|') && stripped.endsWith('|')) {
      const cells = stripped
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim());
      
      // Check if separator line e.g. |:---|:---|
      if (cells.every((c) => /^:?-+:?$/.test(c))) {
        continue;
      }
      if (!inTable) {
        output.push(closeLists());
        inTable = true;
      }
      tableRows.push(cells);
      continue;
    } else if (inTable) {
      output.push(closeTable());
    }

    if (!stripped) {
      output.push(closeLists());
      continue;
    }

    if (stripped === '---') {
      output.push(closeLists());
      output.push('<hr class="my-8 border-slate-200" />');
      continue;
    }

    // Markdown Image detection ![alt](url)
    const imgMatch = stripped.match(/^!\[(.*?)\]\((.*?)\)$/);
    if (imgMatch) {
      output.push(closeLists());
      let alt = imgMatch[1];
      const src = imgMatch[2];
      if (toolName && !alt.toLowerCase().includes(toolName.toLowerCase())) {
        alt = `${toolName} - ${alt}`;
      }
      const lazyAttr = hasRenderedImage ? ' loading="lazy"' : '';
      hasRenderedImage = true;
      output.push(
        `<figure class="my-8">` +
        `<img src="${src}" alt="${alt}" width="800" height="450" class="rounded-xl border border-slate-200 max-w-full h-auto mx-auto"${lazyAttr} decoding="async" />` +
        `<figcaption class="text-xs text-slate-500 mt-2.5 text-center font-medium">${alt}</figcaption>` +
        `</figure>`
      );
      continue;
    }

    // Headings (ensure no H1 inside content body for strict 1-H1 quality gate)
    if (stripped.startsWith('#### ')) {
      output.push(closeLists());
      output.push(`<h4 class="text-base font-bold text-slate-900 mt-6 mb-2">${formatInline(stripped.slice(5))}</h4>`);
      continue;
    }
    if (stripped.startsWith('### ')) {
      output.push(closeLists());
      output.push(closeTable());
      output.push(startSection());
      const heading = stripped.slice(4);
      output.push(`<h3${headingId(heading, 3)} class="text-lg sm:text-xl font-bold text-slate-900 mt-8 mb-3 tracking-tight scroll-mt-20">${formatInline(heading)}</h3>`);
      continue;
    }
    if (stripped.startsWith('## ') || stripped.startsWith('# ')) {
      output.push(closeLists());
      output.push(closeTable());
      output.push(startSection());
      const heading = stripped.startsWith('## ') ? stripped.slice(3) : stripped.slice(2);
      output.push(`<h2${headingId(heading, 2)} class="text-xl sm:text-2xl font-bold text-slate-900 mt-10 mb-4 tracking-tight scroll-mt-20">${formatInline(heading)}</h2>`);
      continue;
    }

    if (!inSection) {
      output.push(startSection());
    }

    // Blockquote & GitHub alerts (merge consecutive > lines)
    if (stripped.startsWith('>')) {
      output.push(closeLists());
      const quoteLines = [stripped];
      while (i + 1 < lines.length && lines[i + 1].trim().startsWith('>')) {
        i++;
        quoteLines.push(lines[i].trim());
      }
      output.push(renderBlockquote(quoteLines));
      continue;
    }

    // Unordered list
    if (stripped.startsWith('- ') || stripped.startsWith('* ')) {
      if (inOl) output.push(closeLists());
      if (!inUl) {
        output.push('<ul class="list-disc pl-5 space-y-2 my-4 text-slate-700 leading-relaxed">');
        inUl = true;
      }
      output.push(`  <li>${formatInline(stripped.slice(2))}</li>`);
      continue;
    }

    // Ordered list
    const olMatch = stripped.match(/^(\d+)\.\s+(.*)$/);
    if (olMatch) {
      if (inUl) output.push(closeLists());
      if (!inOl) {
        output.push('<ol class="list-decimal pl-5 space-y-2 my-4 text-slate-700 leading-relaxed">');
        inOl = true;
      }
      output.push(`  <li>${formatInline(olMatch[2])}</li>`);
      continue;
    }

    // Regular paragraph
    output.push(closeLists());
    output.push(`<p class="mb-4 text-slate-700 leading-relaxed">${formatInline(stripped)}</p>`);
  }

  output.push(closeAll());

  return output.filter(Boolean).join('\n');
}
