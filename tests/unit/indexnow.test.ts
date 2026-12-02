import { describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  DEFAULT_INDEXNOW_KEY,
  resolveIndexNowKey,
  collectSitemapUrls,
  runIndexNow,
} from '../../scripts/indexnow';

function createTempSitemaps(
  urlsByShard: Record<'pages' | 'tools' | 'formats', string[]> & { wordle?: string[] }
) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zixtool-indexnow-'));
  for (const shard of ['pages', 'tools', 'formats', 'wordle'] as const) {
    const list = urlsByShard[shard];
    if (!list) continue;
    const entries = list.map((u) => `<url><loc>${u}</loc></url>`).join('');
    fs.writeFileSync(
      path.join(dir, `sitemap-${shard}.xml`),
      `<?xml version="1.0" encoding="UTF-8"?><urlset>${entries}</urlset>`,
      'utf8'
    );
  }
  return dir;
}

describe('automated IndexNow submission', () => {
  it('resolves unified canonical key cleanly and trims whitespace', () => {
    expect(resolveIndexNowKey(undefined)).toBe(DEFAULT_INDEXNOW_KEY);
    expect(resolveIndexNowKey(`  ${DEFAULT_INDEXNOW_KEY}\n`)).toBe(DEFAULT_INDEXNOW_KEY);
    expect(() => resolveIndexNowKey('invalid key!')).toThrow('Invalid IndexNow key.');
  });

  it('collects and deduplicates valid sitemap URLs including optional wordle shard while rejecting off-origin URLs', () => {
    const validDir = createTempSitemaps({
      pages: ['https://zixtool.online/', 'https://zixtool.online/tip-calculator/'],
      tools: ['https://zixtool.online/tip-calculator/', 'https://zixtool.online/army-body-fat-calculator/'],
      formats: ['https://zixtool.online/formats/heic/'],
      wordle: ['https://zixtool.online/wordle/', 'https://zixtool.online/wordle/fr/'],
    });
    try {
      const urls = collectSitemapUrls(validDir);
      expect(urls).toEqual([
        'https://zixtool.online/',
        'https://zixtool.online/tip-calculator/',
        'https://zixtool.online/army-body-fat-calculator/',
        'https://zixtool.online/formats/heic/',
        'https://zixtool.online/wordle/',
        'https://zixtool.online/wordle/fr/',
      ]);
    } finally {
      fs.rmSync(validDir, { recursive: true, force: true });
    }

    const badDir = createTempSitemaps({
      pages: ['https://evil.example.com/'],
      tools: [],
      formats: [],
    });
    try {
      expect(() => collectSitemapUrls(badDir)).toThrow('Invalid sitemap URL');
    } finally {
      fs.rmSync(badDir, { recursive: true, force: true });
    }
  });

  it('validates dry-run cleanly without network requests and verifies live key before submit', async () => {
    const dir = createTempSitemaps({
      pages: ['https://zixtool.online/'],
      tools: ['https://zixtool.online/tip-calculator/'],
      formats: ['https://zixtool.online/formats/jpg/'],
    });
    try {
      const fetchSpy = vi.fn();
      const dryOut = await runIndexNow({ argv: ['node', 'indexnow.ts', '--dry-run'], distDir: dir, request: fetchSpy });
      expect(dryOut.mode).toBe('dry-run');
      expect(dryOut.submitted).toBe(3);
      expect(fetchSpy).not.toHaveBeenCalled();

      const badKeyFetch = vi.fn().mockResolvedValue(new Response('wrong-key', { status: 200 }));
      await expect(
        runIndexNow({ argv: ['node', 'indexnow.ts', '--submit'], distDir: dir, request: badKeyFetch })
      ).rejects.toThrow('Deploy the matching IndexNow key file');

      const okFetch = vi
        .fn()
        .mockResolvedValueOnce(new Response(DEFAULT_INDEXNOW_KEY, { status: 200 }))
        .mockResolvedValueOnce(new Response('', { status: 202 }));
      const submitOut = await runIndexNow({ argv: ['node', 'indexnow.ts', '--submit'], distDir: dir, request: okFetch });
      expect(submitOut.mode).toBe('submit');
      expect(submitOut.submitted).toBe(3);
      expect(okFetch).toHaveBeenCalledTimes(2);
      expect(okFetch.mock.calls[0][0]).toBe(`https://zixtool.online/${DEFAULT_INDEXNOW_KEY}.txt`);
      expect(okFetch.mock.calls[1][0]).toBe('https://api.indexnow.org/indexnow');

      // Verify automatic fallback when custom env key returns HTTP 403 UserForbiddedToAccessSite
      const fallbackFetch = vi
        .fn()
        .mockResolvedValueOnce(new Response('stale-key', { status: 200 }))
        .mockResolvedValueOnce(new Response('UserForbiddedToAccessSite', { status: 403 }))
        .mockResolvedValueOnce(new Response(DEFAULT_INDEXNOW_KEY, { status: 200 }))
        .mockResolvedValueOnce(new Response('', { status: 200 }));
      const fallbackOut = await runIndexNow({
        argv: ['node', 'indexnow.ts', '--submit'],
        distDir: dir,
        key: 'stale-key',
        request: fallbackFetch,
      });
      expect(fallbackOut.mode).toBe('submit');
      expect(fallbackOut.keyLocation).toBe(`https://zixtool.online/${DEFAULT_INDEXNOW_KEY}.txt`);
      expect(fallbackFetch).toHaveBeenCalledTimes(4);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
