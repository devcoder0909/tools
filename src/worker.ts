import { isRemovedGonePath } from './config/removed-urls';
import { handleWordleApiRequest } from './wordle/worker-api';

interface Env {
  ASSETS: {
    fetch: typeof fetch;
  };
}

const INDEXNOW_KEY = 'c0nvert8892df91024gudmud';

const GENERAL_CSP =
  "default-src 'self'; object-src 'none'; base-uri 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://pagead2.googlesyndication.com https://www.googletagmanager.com https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; connect-src 'self' https: blob: data:; worker-src 'self' blob:; frame-ancestors 'self'";

function applyResponseHeaders(pathname: string, base: Response): Response {
  const headers = new Headers(base.headers);
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  if (pathname.startsWith('/embed/')) {
    headers.delete('X-Frame-Options');
    headers.set('Content-Security-Policy', 'frame-ancestors *');
    headers.set('X-Robots-Tag', 'noindex, nofollow');
  } else {
    headers.set('X-Frame-Options', 'SAMEORIGIN');
    headers.set('Content-Security-Policy', GENERAL_CSP);
  }

  if (pathname.startsWith('/_astro/') || pathname.startsWith('/assets/')) {
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  } else if (pathname === '/sw.js') {
    headers.set('Cache-Control', 'no-cache, max-age=0, must-revalidate');
  } else if (pathname === '/cmdk.js' || pathname === '/search-index.json') {
    headers.set('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
  } else if (pathname.startsWith('/wordle-dict/')) {
    headers.set('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
  } else if (pathname.startsWith('/images/') || pathname.startsWith('/icons/')) {
    headers.set('Cache-Control', 'public, max-age=604800, stale-while-revalidate=2592000');
  } else if (pathname === '/robots.txt' || /^\/sitemap.*\.xml$/.test(pathname)) {
    headers.set('Cache-Control', 'public, max-age=300, must-revalidate');
  }

  return new Response(base.body, {
    status: base.status,
    statusText: base.statusText,
    headers,
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // 1. 301 Permanent Redirect for any traffic hitting workers.dev or old domains
    if (
      url.hostname.endsWith('workers.dev') ||
      url.hostname === 'app.gudmud.in' ||
      url.hostname === 'convert.gudmud.site' ||
      url.hostname === 'www.zixtool.online' ||
      (url.hostname === 'zixtool.online' && url.protocol !== 'https:')
    ) {
      const canonicalTarget = `https://zixtool.online${url.pathname}${url.search}`;
      return Response.redirect(canonicalTarget, 301);
    }

    // 1a. Live server-validated Wordle API endpoints (exclude from trailing-slash redirect)
    if (url.pathname.startsWith('/api/wordle/')) {
      return handleWordleApiRequest(request);
    }

    // 1b. Permanent 301 for /index.html and extensionless routes missing trailing slash (prevents Cloudflare Assets 307)
    if (url.pathname.endsWith('/index.html')) {
      const stripped = url.pathname.slice(0, -10) || '/';
      return Response.redirect(`https://zixtool.online${stripped}${url.search}`, 301);
    }
    const lastSegment = url.pathname.split('/').pop() || '';
    if (url.pathname !== '/' && !url.pathname.endsWith('/') && !lastSegment.includes('.')) {
      return Response.redirect(`https://zixtool.online${url.pathname}/${url.search}`, 301);
    }

    // 1b2. Permanent 301 consolidation for alternate trust & character-counter paths
    if (url.pathname === '/privacy-policy/') {
      return Response.redirect(`https://zixtool.online/privacy/${url.search}`, 301);
    }
    if (url.pathname === '/character-counter/') {
      return Response.redirect(`https://zixtool.online/word-counter/${url.search}`, 301);
    }

    // 1c. Explicitly return 410 Gone for pruned thin/redundant tools, GTA guides, and EU clones
    if (isRemovedGonePath(url.pathname)) {
      return applyResponseHeaders(
        url.pathname,
        new Response(
          '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><title>410 Gone | ZixTool</title></head><body><h1>410 Gone</h1><p>This utility has been permanently retired. Visit <a href="https://zixtool.online/tools/">ZixTool Flagship Utilities</a>.</p></body></html>',
          {
            status: 410,
            headers: {
              'Content-Type': 'text/html; charset=utf-8',
              'X-Robots-Tag': 'noindex, nofollow',
              'Cache-Control': 'public, max-age=86400',
            },
          }
        )
      );
    }

    // 2. Google Search Console & IndexNow Key verification responses
    if (url.pathname === '/googlefc307c410c314053.html') {
      return new Response('google-site-verification: googlefc307c410c314053.html', {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache',
        },
      });
    }

    if (
      url.pathname === `/${INDEXNOW_KEY}.txt` ||
      url.pathname === '/fbfbc05b9070df2dcd6684c6d12c7a0b.txt'
    ) {
      const keyToReturn = url.pathname.includes(INDEXNOW_KEY)
        ? INDEXNOW_KEY
        : 'fbfbc05b9070df2dcd6684c6d12c7a0b';
      return new Response(keyToReturn, {
        status: 200,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'public, max-age=86400',
        },
      });
    }

    // 3. Fallback to static assets with robust try/catch
    try {
      const response = await env.ASSETS.fetch(request);
      if (response.status === 404 && url.pathname === '/sitemap.xml') {
        const sitemapIndexUrl = new URL('/sitemap-index.xml', request.url);
        const fallback = await env.ASSETS.fetch(new Request(sitemapIndexUrl, request));
        return applyResponseHeaders('/sitemap.xml', fallback);
      }
      return applyResponseHeaders(url.pathname, response);
    } catch {
      return new Response('Resource temporarily unavailable', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }
  },
};
