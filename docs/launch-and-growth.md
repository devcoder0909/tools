# Launch & Growth Plan — ZixTool (`https://zixtool.online/`)

**Stack:** Astro (`output: 'static'`) + Cloudflare Workers Static Assets (`\$0/month`, unlimited static requests, no SSR Worker invocation, zero analytics scripts at launch).
**Repo:** `https://github.com/devcoder0909/tools` (`main` branch only).

---

## 1. Cloudflare Workers Static Assets Deployment Checklist

1. **Connect GitHub or deploy via Wrangler CLI:**
   - **Option A — Cloudflare Workers Builds (recommended CI/CD):** In Cloudflare Dashboard → Workers & Pages → Create → Connect Git (`devcoder0909/tools`, branch `main`). Build command: `npm run build`. Output directory: `dist`. Zero SSR entrypoint required (`wrangler.jsonc` configures `assets.directory = "./dist"`, `html_handling = "auto-trailing-slash"`, `not_found_handling = "404-page"`).
   - **Option B — Manual CLI deploy:** Run `npx wrangler login`, confirm the target account with `npx wrangler whoami`, then run `npm run cf:deploy` (`astro build && wrangler deploy`).
2. **Attach canonical apex domain:**
   - Bind `zixtool.online` as the custom domain for the Worker.
   - Add a Redirect Rule redirecting `www.zixtool.online` → `https://zixtool.online` (`301` permanent) so only **one hostname** is indexable.
   - Force HTTPS (Always Use HTTPS enabled in Cloudflare SSL/TLS).
3. **Verify edge headers (`public/_headers`):**
   - Confirm `curl -sI https://zixtool.online/csv-to-vcf/` returns HTTP `200`, `Content-Security-Policy` (strict, zero `unsafe-inline`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.
   - Confirm `/_astro/*` returns `Cache-Control: public, max-age=31536000, immutable`.
   - Confirm a non-existent path returns HTTP `404` serving `404.html`.
4. **Confirm legacy GitHub Pages cleanup:**
   - Because `gh-pages` was removed by owner request, ensure no DNS `A`/`CNAME` records still point at GitHub Pages IPs.

---

## 2. Post-Deploy QA & Indexing Checklist

Run every check against live `https://zixtool.online/` immediately after first deploy:

- [ ] Verify all **15 indexable URLs** return HTTP `200` with matching `<link rel="canonical">`:
  - `/`
  - `/csv-to-vcf/`, `/excel-to-vcf/`, `/vcf-to-csv/`, `/vcf-to-excel/`
  - `/winmail-dat-opener/`, `/how-to-open-winmail-dat/`, `/eml-viewer/`, `/dat-file-opener/`
  - `/vcard-compatibility/`, `/how-we-test/`
  - `/about/`, `/contact/`, `/privacy/`, `/terms/`
- [ ] Verify `https://zixtool.online/robots.txt` returns `200`, allows search and AI crawlers, and links `https://zixtool.online/sitemap-index.xml`.
- [ ] Verify `https://zixtool.online/sitemap-index.xml` and `sitemap-0.xml` list **exactly 15 URLs** (no `/404`, no drafts, no parameters).
- [ ] Test representative URLs in **Schema.org Validator** and **Google Rich Results Test** (`Organization`, `WebSite`, `BreadcrumbList`, `WebApplication` price `0`, `Article`; zero errors, zero duplicates, no fake `aggregateRating`).
- [ ] Run **Google PageSpeed Insights** (mobile & desktop) on `/`, `/csv-to-vcf/`, `/winmail-dat-opener/`, and `/how-to-open-winmail-dat/` — record **real** scores against targets (LCP `<2.5s`, INP `<200ms`, CLS `<0.1`, Lighthouse mobile `95+`). Never claim scores before measuring live.
- [ ] Open browser DevTools Network tab on `/csv-to-vcf/` and `/winmail-dat-opener/`, load sample files, convert/extract, and confirm **zero outbound requests** carrying file data and **zero console/CSP errors**.
- [ ] Spot-check **OG social card** (`https://zixtool.online/images/og-zixtool.png`, `1200×630`) renders properly when shared.
- [ ] Confirm zero analytics scripts, zero cookies (only `localStorage` key `zixtool-theme`).

---

## 3. Google Search Console & Bing Webmaster Tools Setup

### Google Search Console (GSC)
1. Add a **Domain property** for `zixtool.online` using Cloudflare DNS TXT verification (covers `http`/`https`/apex).
2. Submit `https://zixtool.online/sitemap-index.xml` under **Sitemaps**.
3. Use **URL Inspection** to verify rendering and request initial indexing for the 8 core URLs (`/csv-to-vcf/`, `/vcf-to-csv/`, `/vcf-to-excel/`, `/excel-to-vcf/`, `/winmail-dat-opener/`, `/how-to-open-winmail-dat/`, `/eml-viewer/`, `/dat-file-opener/`) plus `/` and `/vcard-compatibility/`.
4. Check **Core Web Vitals** and **HTTPS** reports once field data accumulates (CrUX requires real traffic volume).

### Bing Webmaster Tools (feeds Microsoft Copilot & Bing Search)
1. Sign in to Bing Webmaster Tools and **Import from Google Search Console** (fastest DNS-free verification).
2. Confirm `https://zixtool.online/sitemap-index.xml` is registered.
3. Optional later: generate an **IndexNow** key file hosted at `https://zixtool.online/<key>.txt` and submit changed URLs on substantive updates only (do not spam unchanged URLs).

---

## 4. 90-Day Search Console Review Plan

Zero third-party analytics means Search Console + Bing Webmaster are the privacy-respecting measurement baseline.

### Days 1–30 (Indexation & baseline)
- Confirm all **15** sitemap URLs show **Indexed** (investigate any `Crawled - currently not indexed` or `Discovered - currently not indexed` immediately).
- Capture baseline **queries, impressions, average position, and CTR** per URL.
- Clear highest-impact `TODO-VERIFY` items:
  - Test real Google Contacts, iPhone, Android, iCloud, Classic Outlook, and New Outlook exports to fill `data/vcard-compatibility.json` and update `/vcard-compatibility/`.
  - Verify live Google Contacts & Outlook CSV column header lists in `src/parsers/mapping.ts` (remove `TODO-VERIFY` labels once verified).
  - Resolve the **eml viewer** Keyword Planner volume check if prioritization changes.

### Days 31–60 (On-page & snippet tuning + first selective programmatic drafts)
- Identify queries with **impressions at positions 8–20** and high impression / low CTR pages — tighten title/description wording naturally (no stuffing, stay within `≤60ch` / `120–158ch`).
- Check query-to-URL cannibalization (ensure `csv to vcard` consolidates onto `/csv-to-vcf/`, not splitting with `/excel-to-vcf/`).
- Only where real impressions justify demand **and** you have real dummy screenshots + verified steps for exact product versions, promote **2–4** high-value programmatic drafts from `data/programmatic-pages.json` (run `npm run validate:programmatic` — never publish incomplete drafts!).

### Days 61–90 (Double down on winners & refresh evidence)
- Compare 30-day vs 90-day impressions/clicks per tool intent.
- Update `/vcard-compatibility/` `last_tested_date` and notes as app versions release (only change `<lastmod>` / visible `Last updated` date on real edits).
- Decide whether to expand beyond the initial 15 programmatic spoke templates **only after** Search Console shows sustained impressions on existing hubs/spokes.
- Re-audit Core Web Vitals, `npm audit`, and strict CSP headers.

---

## 5. Honest Link-Earning Plan (Zero Bought Links, Zero Spam)

1. **Publish the tested vCard compatibility matrix:** Once cells in `data/vcard-compatibility.json` are genuinely filled with app version + date + downloadable test fixtures, it becomes a rare primary reference worth citing by developers, IT admins, and support docs.
2. **Keep the pure TypeScript parsers open source:** `src/parsers/` (`csv`, `xlsx`, `vcard`, `rtf`, `tnef`, `eml`, `dat`) has zero DOM dependencies and `22` parser tests. Publishing it cleanly (or splitting an npm package with README + MIT licence + link to ZixTool demo) earns genuine developer references.
3. **Verify & share real privacy proof:** The `public/_headers` strict CSP and Playwright zero-network tests give technical readers a verifiable claim unlike server-upload converters.
4. **Answer real support questions with disclosure:** On Stack Overflow, Super User, Reddit (`r/techsupport`, `r/Outlook`, `r/iphone`), and GitHub discussions where users hit `winmail.dat` or broken Excel→VCF imports, explain the root cause and fix first — link ZixTool only when genuinely useful, disclosing that you built it.
5. **Never:** buy backlinks, run PBNs/link exchanges, mass-post promotional comments, or publish thin location/year/word-order pages.

---

## 6. Remaining Pre-Publish `TODO-VERIFY` Items

These items are intentionally kept unfilled/draft until verified hands-on (zero fabrication):

- `data/vcard-compatibility.json`: all app × version × field cells (`null` → blank until imported & re-exported in real apps).
- `src/parsers/mapping.ts`: exact live CSV header exports for `google-contacts` and `outlook-csv` presets.
- `data/programmatic-pages.json`: all **18** records remain `status: "draft"` pending real screenshots with dummy contacts, exact product/version verification, and human sign-off (`human_approved: true`).
- `docs/research.md`: exact live Google top-10 SERP URLs, ads, PAA, AI Overviews, Keyword Planner bucket for `eml viewer`, and browser network-tab inspection of competitor privacy claims.
- `src/pages/how-to-open-winmail-dat.astro`: exact New Outlook for Windows sender-side setting path.
