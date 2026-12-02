import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as cheerio from 'cheerio';
import { siteConfig } from '../src/config/site';

export const DEFAULT_INDEXNOW_KEY = 'c0nvert8892df91024gudmud';
const REQUIRED_SITEMAP_SHARDS = ['pages', 'tools', 'formats'] as const;
const OPTIONAL_SITEMAP_SHARDS = ['wordle'] as const;

export function resolveIndexNowKey(rawKey: string | undefined = process.env.INDEXNOW_KEY): string {
  const key = (rawKey ?? '').trim() || DEFAULT_INDEXNOW_KEY;
  if (!/^[a-zA-Z0-9-]{8,128}$/.test(key)) {
    throw new Error('Invalid IndexNow key.');
  }
  return key;
}

export function collectSitemapUrls(distDir: string = path.resolve('dist')): string[] {
  const urls = new Set<string>();
  const shards = [
    ...REQUIRED_SITEMAP_SHARDS,
    ...OPTIONAL_SITEMAP_SHARDS.filter((shard) =>
      fs.existsSync(path.join(distDir, `sitemap-${shard}.xml`))
    ),
  ];
  for (const shard of shards) {
    const filePath = path.join(distDir, `sitemap-${shard}.xml`);
    const xml = fs.readFileSync(filePath, 'utf-8');
    const $ = cheerio.load(xml, { xmlMode: true });
    $('url > loc').each((_, element) => {
      const url = new URL($(element).text().trim());
      if (url.origin !== siteConfig.url || url.search || url.hash) {
        throw new Error(`Invalid sitemap URL: ${url.href}`);
      }
      urls.add(url.href);
    });
  }
  const urlList = [...urls];
  if (!urlList.length) {
    throw new Error('No sitemap URLs found. Build first.');
  }
  return urlList;
}

export interface IndexNowRunOptions {
  argv?: string[];
  distDir?: string;
  key?: string;
  request?: typeof fetch;
}

export async function runIndexNow(options: IndexNowRunOptions = {}) {
  const argv = options.argv ?? process.argv;
  const isSubmit = argv.includes('--submit');
  const isDryRun = argv.includes('--dry-run');

  if (!isSubmit && !isDryRun) {
    console.log('[IndexNow] Build only. After deployment run: pnpm exec tsx scripts/indexnow.ts --submit');
    return { mode: 'idle' as const, submitted: 0 };
  }

  const key = resolveIndexNowKey(options.key ?? process.env.INDEXNOW_KEY);
  const keyLocation = `${siteConfig.url}/${key}.txt`;
  const urlList = collectSitemapUrls(options.distDir);

  if (isDryRun) {
    console.log(`[IndexNow] Dry run OK: ${urlList.length} canonical URLs validated (keyLocation: ${keyLocation}).`);
    return { mode: 'dry-run' as const, submitted: urlList.length, keyLocation, urlList };
  }

  let activeKey = key;
  let activeKeyLocation = keyLocation;
  const request = options.request ?? fetch;

  async function submitBatchWithKey(k: string, loc: string, batch: string[]) {
    const keyResp = await request(loc, { signal: AbortSignal.timeout(15000) });
    if (!keyResp.ok || (await keyResp.text()).trim() !== k) {
      throw new Error(`Deploy the matching IndexNow key file (${loc}) before submitting URLs.`);
    }
    return request('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: siteConfig.domain, key: k, keyLocation: loc, urlList: batch }),
      signal: AbortSignal.timeout(30000),
    });
  }

  let totalSubmitted = 0;
  // Participating engines share notifications; one endpoint is sufficient.
  for (let offset = 0; offset < urlList.length; offset += 10000) {
    const batch = urlList.slice(offset, offset + 10000);
    let response = await submitBatchWithKey(activeKey, activeKeyLocation, batch);
    if (response.status === 403 && activeKey !== DEFAULT_INDEXNOW_KEY) {
      console.warn(`[IndexNow] Key ${activeKey} returned HTTP 403; falling back to verified key ${DEFAULT_INDEXNOW_KEY}.`);
      activeKey = DEFAULT_INDEXNOW_KEY;
      activeKeyLocation = `${siteConfig.url}/${activeKey}.txt`;
      response = await submitBatchWithKey(activeKey, activeKeyLocation, batch);
    }
    if (response.status !== 200 && response.status !== 202) {
      throw new Error(`IndexNow HTTP ${response.status}`);
    }
    totalSubmitted += batch.length;
    console.log(`[IndexNow] ${batch.length} notifications accepted (HTTP ${response.status}). This does not confirm indexing. Google does not use IndexNow.`);
  }
  return { mode: 'submit' as const, submitted: totalSubmitted, keyLocation: activeKeyLocation };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  runIndexNow().catch((error) => {
    console.error(`[IndexNow] ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  });
}
