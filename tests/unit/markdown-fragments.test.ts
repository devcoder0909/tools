import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { renderToolMarkdown, type ArticleHeading } from '../../src/utils/markdown';
import { searchGuides } from '../../src/content/guides';
import { getAllFormats } from '../../src/registry';

describe('tool article fragments', () => {
  it('assigns repeatable unique IDs and reports only visible top-level questions', () => {
    const questions: ArticleHeading[] = [];
    const markdown = '## **Cost**?\n### Cost?\n## Cost 2\n## !!!\n## ¿Cuánto?\n## FAQ\n## Invisible?';
    const html = renderToolMarkdown(markdown, 'Calculator', entry => questions.push(entry));
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(match => match[1]);
    expect(ids).toEqual(['article-cost', 'article-cost-2', 'article-cost-2-2', 'article-section', 'article-cuánto']);
    expect(questions).toEqual([{ id: 'article-cost', text: 'Cost?' }, { id: 'article-cuánto', text: '¿Cuánto?' }]);
    expect(renderToolMarkdown(markdown, 'Calculator')).toBe(html);
    expect(renderToolMarkdown(markdown)).not.toContain(' id=');
  });

  it('resolves every calculator directory article link to a single rendered heading', () => {
    const directory = readFileSync('src/pages/calculators/index.astro', 'utf8');
    const links = [...directory.matchAll(/href="\/([^/]+)\/#(article-[^"]+)"/g)];
    expect(links.length).toBeGreaterThanOrEqual(3);
    for (const [, tool, fragment] of links) {
      const source = readFileSync(`src/content/tools/${tool}.mdx`, 'utf8');
      expect(renderToolMarkdown(source, tool).split(` id="${fragment}"`)).toHaveLength(2);
    }
  });

  it('renders LaTeX formulas and alert callouts without leaking raw TeX or stealing prose currency', () => {
    const md = [
      'A $25 bill with a 20% tip comes to $30, or $10-$20 for small tabs.',
      '',
      '$$\\text{Original} = \\frac{\\text{Sale}}{1 - \\frac{\\text{Discount}}{100}} = \\mathbf{\\$80.00}$$',
      '',
      'Inline math: $\\left(\\frac{18}{100}\\right) \\times 250 = \\mathbf{\\$45.00}$ and $15\\%$.',
      '',
      '> [!IMPORTANT]',
      '> Check pre-tax subtotal before calculating margin.',
    ].join('\n');

    const html = renderToolMarkdown(md, 'Test Tool');
    expect(html).toContain('A $25 bill with a 20% tip comes to $30, or $10-$20 for small tabs.');
    expect(html).toContain('role="math"');
    expect(html).toContain('<span class="m-f">');
    expect(html).toContain('$45.00');
    expect(html).toContain('15%');
    expect(html).toContain('Important:');
    expect(html).not.toMatch(/\\frac|\\text\{|\\mathbf|\\left|\\right|\\times|\[!IMPORTANT\]|\$\$/);
  });

  it('leaves zero raw LaTeX or alert syntax across all tool, guide, and format pages', () => {
    const leaks: string[] = [];
    const check = (label: string, raw: string) => {
      const text = renderToolMarkdown(raw, label).replace(/<[^>]+>/g, ' ');
      const bad = text.match(/\\frac|\\text\{|\\times|\\cdot|\\left|\\right|\\mathbf|\$\$|\[!(?:IMPORTANT|NOTE|TIP|WARNING)\]|\\\\%|\\\$/g);
      if (bad) leaks.push(`${label}: ${[...new Set(bad)].join(', ')}`);
    };

    for (const file of readdirSync('src/content/tools')) {
      check(file, readFileSync(join('src/content/tools', file), 'utf8'));
    }
    for (const guide of searchGuides) {
      for (const sec of guide.sections) check(`${guide.slug}#${sec.id}`, sec.body);
    }
    for (const fmt of getAllFormats()) {
      if (fmt.content) check(`fmt:${fmt.id}`, fmt.content);
    }
    expect(leaks).toEqual([]);
  });
});
