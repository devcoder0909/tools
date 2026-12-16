import { describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import worker from '../../src/worker';
import { getAllTools, getRelatedTools, getToolsForFormat } from '../../src/registry';
import { searchGuides } from '../../src/content/guides';
import wrangler from '../../wrangler.json';

describe('search architecture', () => {
  it('recommends only reviewed and indexable tools from format guides', () => {
    const pdfTools = getToolsForFormat('pdf');
    expect(pdfTools.some(tool => tool.slug === 'pdf-to-jpg')).toBe(false);
    expect(pdfTools.some(tool => tool.slug === 'heic-to-pdf')).toBe(false);
    expect(pdfTools.every(tool => tool.indexable && tool.reviewed && tool.last_reviewed)).toBe(true);
  });
  it('links related pages by real attributes, excludes current and noindex pages', () => {
    for (const tool of getAllTools()) {
      const related = getRelatedTools(tool);
      expect(new Set(related.map(item => item.slug)).size).toBe(related.length);
      for (const item of related) {
        expect(item.slug).not.toBe(tool.slug);
        expect(item.indexable && item.reviewed).toBe(true);
        if (!tool.related?.includes(item.slug)) expect(
          (tool.from && item.from === tool.from) || (tool.to && item.to === tool.to) || item.kind === tool.kind || item.engine === tool.engine
        ).toBeTruthy();
      }
    }
  });
  it('has unique guide URLs, sections and valid tool associations', () => {
    const tools = new Set(getAllTools().map(tool => tool.slug));
    expect(new Set(searchGuides.map(guide => guide.slug)).size).toBe(searchGuides.length);
    for (const guide of searchGuides) {
      expect(new Set(guide.sections.map(section => section.id)).size).toBe(guide.sections.length);
      for (const tool of guide.tools) expect(tools.has(tool)).toBe(true);
      expect(guide.answer.trim()).not.toBe('');
      expect(guide.sections.length).toBeGreaterThan(0);
      for (const section of guide.sections) {
        expect(section.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
        expect(section.title.trim()).not.toBe('');
        expect(section.body.trim()).not.toBe('');
      }
      expect(guide.sources.length).toBeGreaterThan(0);
      for (const source of guide.sources) expect(new URL(source.url).protocol).toBe('https:');
    }
  });
  it('redirects noncanonical worker hosts and HTTP while preserving path and query', async () => {
    expect(wrangler.assets.run_worker_first).toBe(true);
    const fetch = vi.fn();
    for (const origin of ['http://zixtool.online', 'https://www.zixtool.online', 'https://tools.example.workers.dev']) {
      const response = await worker.fetch(new Request(`${origin}/merge-pdf/?source=test`), { ASSETS: { fetch } });
      expect(response.status).toBe(301);
      expect(response.headers.get('location')).toBe('https://zixtool.online/merge-pdf/?source=test');
    }
    expect(fetch).not.toHaveBeenCalled();
  });
  it('serves canonical HTTPS assets with HSTS/CSP headers and without a redirect loop', async () => {
    const request = new Request('https://zixtool.online/merge-pdf/?source=test');
    const assetResponse = new Response('Tool page', { status: 200 });
    const fetch = vi.fn().mockResolvedValue(assetResponse);
    const out = await worker.fetch(request, { ASSETS: { fetch } });
    expect(fetch).toHaveBeenCalledWith(request);
    expect(out.status).toBe(200);
    expect(await out.text()).toBe('Tool page');
    expect(out.headers.get('Strict-Transport-Security')).toContain('max-age=31536000');
    expect(out.headers.get('Content-Security-Policy')).toContain("default-src 'self'");
  });
  it('strips X-Frame-Options and allows framing on /embed/ widget routes', async () => {
    const request = new Request('https://zixtool.online/embed/tip-calculator/');
    const assetResponse = new Response('<div>embed</div>', {
      status: 200,
      headers: { 'X-Frame-Options': 'SAMEORIGIN', 'Content-Type': 'text/html' },
    });
    const fetch = vi.fn().mockResolvedValue(assetResponse);
    const out = await worker.fetch(request, { ASSETS: { fetch } });
    expect(out.status).toBe(200);
    expect(out.headers.get('X-Frame-Options')).toBeNull();
    expect(out.headers.get('Content-Security-Policy')).toBe('frame-ancestors *');
    expect(out.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
  });
  it('returns permanent 301 for /index.html and extensionless URLs missing trailing slash', async () => {
    const fetch = vi.fn();
    const resNoSlash = await worker.fetch(new Request('https://zixtool.online/tip-calculator?bill=50'), { ASSETS: { fetch } });
    expect(resNoSlash.status).toBe(301);
    expect(resNoSlash.headers.get('location')).toBe('https://zixtool.online/tip-calculator/?bill=50');

    const resIndex = await worker.fetch(new Request('https://zixtool.online/tip-calculator/index.html'), { ASSETS: { fetch } });
    expect(resIndex.status).toBe(301);
    expect(resIndex.headers.get('location')).toBe('https://zixtool.online/tip-calculator/');

    const resRootIndex = await worker.fetch(new Request('https://zixtool.online/index.html'), { ASSETS: { fetch } });
    expect(resRootIndex.status).toBe(301);
    expect(resRootIndex.headers.get('location')).toBe('https://zixtool.online/');

    const resPrivacyPolicy = await worker.fetch(new Request('https://zixtool.online/privacy-policy/'), { ASSETS: { fetch } });
    expect(resPrivacyPolicy.status).toBe(301);
    expect(resPrivacyPolicy.headers.get('location')).toBe('https://zixtool.online/privacy/');

    const resCharCounter = await worker.fetch(new Request('https://zixtool.online/character-counter/'), { ASSETS: { fetch } });
    expect(resCharCounter.status).toBe(301);
    expect(resCharCounter.headers.get('location')).toBe('https://zixtool.online/word-counter/');
    expect(fetch).not.toHaveBeenCalled();
  });
  it('aligns worker and IndexNow submission key with published verification file', async () => {
    const canonicalKey = 'c0nvert8892df91024gudmud';
    const keyFile = fs.readFileSync(path.resolve(`public/${canonicalKey}.txt`), 'utf8').trim();
    expect(keyFile).toBe(canonicalKey);
    const indexNowScript = fs.readFileSync(path.resolve('scripts/indexnow.ts'), 'utf8');
    expect(indexNowScript).toContain(canonicalKey);

    const res = await worker.fetch(new Request(`https://zixtool.online/${canonicalKey}.txt`), { ASSETS: { fetch: vi.fn() } });
    expect(res.status).toBe(200);
    expect(await res.text()).toBe(canonicalKey);
  });
  it('exposes valid AI agent discovery signals in robots.txt and .well-known/ai-catalog.json', () => {
    const robots = fs.readFileSync(path.resolve('public/robots.txt'), 'utf8');
    expect(robots).toContain('Content-Signal:');
    expect(robots).toContain('Googlebot');
    expect(robots).toContain('Bingbot');
    expect(robots).toContain('Applebot');
    expect(robots).toContain('Sitemap: https://zixtool.online/sitemap-index.xml');
    expect(robots).toContain('Sitemap: https://zixtool.online/sitemap.xml');
    const catalog = JSON.parse(fs.readFileSync(path.resolve('public/.well-known/ai-catalog.json'), 'utf8'));
    expect(catalog.specVersion).toBe('1.0');
    expect(catalog.discovery?.llms_txt).toBe('https://zixtool.online/llms.txt');
    expect(catalog.entries?.length).toBeGreaterThanOrEqual(8);
    expect(catalog.topic_hubs?.length).toBeGreaterThanOrEqual(6);
  });
  it('returns HTTP 410 Gone with noindex for retired clones, GTA guides, and EU translations', async () => {
    const fetch = vi.fn();
    for (const removedPath of [
      '/gta-6-pc-specs-calculator/',
      '/currency-converter/',
      '/whatsapp-dp-downloader/',
      '/de/trinkgeld-rechner/',
      '/guides/gta-6-cheat-codes-and-phone-numbers-guide/',
      '/formats/webp/',
    ]) {
      const res = await worker.fetch(new Request(`https://zixtool.online${removedPath}`), { ASSETS: { fetch } });
      expect(res.status).toBe(410);
      expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    }
    expect(fetch).not.toHaveBeenCalled();

    const avifRes = await worker.fetch(
      new Request('https://zixtool.online/avif-to-jpg/'),
      { ASSETS: { fetch: vi.fn().mockResolvedValue(new Response('AVIF', { status: 200 })) } }
    );
    expect(avifRes.status).toBe(200);
  });
  it('routes /api/wordle/ endpoints server-side without trailing-slash redirect and caches wordle-dict assets', async () => {
    const fetchSpy = vi.fn();
    const apiRes = await worker.fetch(
      new Request('https://zixtool.online/api/wordle/daily?lang=en'),
      { ASSETS: { fetch: fetchSpy } }
    );
    expect(apiRes.status).toBe(200);
    expect(apiRes.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect(fetchSpy).not.toHaveBeenCalled();

    const dictAsset = new Response('["CRANE"]', { status: 200 });
    const dictFetch = vi.fn().mockResolvedValue(dictAsset);
    const dictRes = await worker.fetch(
      new Request('https://zixtool.online/wordle-dict/en.json/'),
      { ASSETS: { fetch: dictFetch } }
    );
    expect(dictRes.status).toBe(200);
    expect(dictRes.headers.get('Cache-Control')).toContain('max-age=86400');
  });
});
