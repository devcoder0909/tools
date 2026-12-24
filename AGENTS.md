# AGENTS.md

Source of truth: `BUILD_SPEC.md` (currently at repo root; spec rule 0.5 asks to keep it in `docs/` — confirm move before editing).

Site: `ZixTool` · Domain: `https://zixtool.online/` (`zixtool.online`, canonical HTTPS apex) · Git: `https://github.com/devcoder0909/tools.git` (`main` only; legacy history and `gh-pages` deleted by owner request). (`{{AUTHOR_NAME}}` and `{{CONTACT_EMAIL}}` removed by owner — never invent personal names or emails.)

## Current Phase

**Phase 6 built — awaiting owner approval** before committing/pushing Phase 6 or starting Phase 7 (final QA, `docs/launch-and-growth.md`, Search Console & Bing setup, Cloudflare deploy checklist). Phases 1–5 complete and pushed to `main` (`98e8ada`).

## Stack

- **Framework & Hosting:** **Astro (`output: 'static'`) + Cloudflare Workers Static Assets** (free, unlimited static asset requests; no SSR Worker invocation, no WordPress/PHP host, no database, \$0/month).
- **Tool frontend:** **Vanilla TypeScript** (bundled per-page by Astro/Vite), parsing in **Web Workers**, reusing pure `src/parsers/` modules. Lazy-load XLSX libraries on demand.
- **Rendering:** Static pre-rendered HTML (`0 KB` JS on editorial/guide/programmatic pages); semantic headings, copy, and fallback markup exist without JS on every tool page.
- **SEO & Validation:** `@astrojs/sitemap`, single unified JSON-LD `@graph`, Astro Content Collections + Zod build-time validator (replaces Rank Math/Yoast — never fabricate plugin scores).
- **Security headers:** Strict CSP, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, immutable asset caching in `public/_headers`.
- **Analytics:** **Zero analytics at launch** (no third-party scripts anywhere).
- **Language:** English only at launch.

## Commands

Verified commands (Node `v24.19.0`, npm `11.17.0`):
- `npm run dev` — Astro dev server
- `npm run build` — Astro static build + `@astrojs/sitemap` (`dist/`)
- `npm run preview` — preview built `dist/` locally
- `npm run typecheck` — TypeScript strict check (`tsc --noEmit`)
- `npm test` — Vitest unit test suite (`vitest run`)
- `npm run fixtures:huge` — generates `tests/fixtures/huge-10k.csv` and `huge-10k.vcf` locally
- `npm run validate:programmatic` — validates `data/programmatic-pages.json` publish/uniqueness gates & zero draft leaks in `dist/`
- `npm run cf:dev` / `npm run cf:deploy` — Cloudflare Workers Static Assets (`wrangler`)
- `node --experimental-strip-types scripts/check-dist-seo.ts` — static HTML SEO & sitemap gate
- `node --experimental-strip-types scripts/verify-phase3-browser.ts` — Playwright CSV/VCF/XLSX strict-CSP check
- `node --experimental-strip-types scripts/verify-phase4-browser.ts` — Playwright TNEF/EML/DAT sandbox/CSP check
- `node --experimental-strip-types scripts/verify-phase5-browser.ts` — Playwright guide/trust/SVG `0 KB` tool-JS check

## Hard Rules

### Workflow & Verification
1. Follow Phases 1–7 in `BUILD_SPEC.md` section 12. After each phase, show what was built, test results, and screenshots, then wait for owner approval.
2. Research live search results for each primary keyword before coding and save URLs and notes to `docs/research.md`.
3. Verify every technical claim and import step against official docs (Google, Apple, Microsoft, IETF RFCs). Mark unverified claims `TODO-VERIFY` and keep affected pages in `draft`.
4. Never invent ratings, reviews, user counts, testimonials, authors, credentials, or SEO plugin scores.
5. Keep this file under 12,000 characters.

### Privacy & Security
- Process every file **100% in the browser**. Zero uploads, zero sign-up, zero file contents or contact data in logs or analytics.
- Enforce automated tests proving zero network requests carry file data.
- Strict CSP, no third-party scripts in the tool area, pinned dependencies.
- Sanitise extracted filenames. Render email HTML (`.eml`, `winmail.dat`) in a sandbox with scripts and remote content blocked.
- Neutralise spreadsheet formula injection on CSV/Excel export without corrupting `+` phone numbers.

### Keyword & Scope Rules
- One URL per search intent (8 core URLs): `/csv-to-vcf/`, `/vcf-to-csv/`, `/vcf-to-excel/`, `/excel-to-vcf/`, `/winmail-dat-opener/`, `/how-to-open-winmail-dat/`, `/eml-viewer/`, `/dat-file-opener/`.
- Do not split "csv to vcf" and "csv to vcard" (same intent).
- Do not build a "vCard to VCF" converter; explain `.vcf` is the usual vCard extension on `/csv-to-vcf/`.
- Clarify tools handle contact VCFs, not genomics Variant Call Format. Reject files starting with `##fileformat=VCF` with a clear unsupported message.
- Ignore brand query `aconvert vcf to csv`.
- `/dat-file-opener/` must be honest: detect by file signature, parse TNEF, preview plain text, and state other `.dat` files depend on the creating program.

### Tool Standards
- **CSV/Excel → VCF:** Accept CSV/TSV/XLSX; detect delimiter/encoding with manual override; auto-map columns + user correction; multiple phones/emails/addresses; output vCard 3.0 (default), 4.0, 2.1 per RFC escaping/folding; preserve leading zeros and `+`; warn on Excel scientific notation; preview, row errors, duplicates before download; single `.vcf` or ZIP.
- **VCF → CSV/Excel:** Read vCard 2.1/3.0/4.0 including quoted-printable and multi-contact files; photos must not break parsing; column picker; verified Google Contacts & Outlook presets; XLSX stores phone numbers as text; formula-injection safe.
- **Winmail.dat opener:** Parse TNEF per MS-OXTNEF; check signature first; extract attachments, text/HTML/compressed RTF body, embedded calendar/contact data; download one or all as ZIP; sandboxed HTML.
- **EML viewer:** Headers, body, attachments, nested `winmail.dat`; same sandbox rules.
- **All tools:** Drag & drop, file picker, sample file button, progress, cancel, clear errors, keyboard + screen-reader support, 10,000 contacts without freezing, honest size limit, tested with Hindi, Odia, Arabic, Chinese, and emoji.

### Design & Copy
- Palette: paper `#FFFFFF`, ink `#17202A`, action blue `#1F4FD8`, mapping green `#0F7B5F`, warning `#A65300`, rule `#D8DEE6`, plus dark theme.
- Font: self-hosted IBM Plex Sans with Noto script fallbacks. Body 17px, measure <75ch.
- Tool is usable without scrolling on a 390px phone. Signature element: live field-mapping view connecting spreadsheet columns to contact-card fields.
- Left-aligned text, real comparison tables.
- **Disallowed:** gradient blobs, glassmorphism, emoji icons, rows of identical rounded feature cards, all-caps eyebrow labels, fake stats, scroll-fade animations.
- **Copy:** plain verbs, sentence case. **Banned words:** `unlock`, `seamless`, `effortless`, `revolutionise`, `delve`, `"in today's digital world"`.

### Images
- Priority: (1) real tool/import screenshots with dummy contacts (labelled placeholder if third-party screen unavailable), (2) original simple SVGs, (3) self-hosted Unsplash/Pexels/Wikimedia photos only when explanatory, with licence recorded in `docs/image-credits.md`.
- No hotlinking. WebP/AVIF, explicit dimensions, descriptive filenames & alt text, lazy-load below fold only (never the main/LCP image).

### SEO, Schema & Performance
- On-page: 1 H1, SEO title ≤60 chars, meta description 120–158 chars (~155), short slug, primary keyword placed naturally in title (near start), meta description, URL, first paragraph, one H2, and one image alt.
- Tool page order: tool → short direct answer → steps → supported fields & limits → worked example with sample download → troubleshooting → FAQs → related links.
- Trust pages: real last-updated date, site-level attribution (no personal author name invented), About, Contact (via GitHub Issues `https://github.com/devcoder0909/tools/issues`, no personal email), Privacy, Terms, "How we test".
- Build-time SEO gates (replaces Rank Math/Yoast after switching to Astro + Cloudflare): enforce single H1, title ≤60 chars, meta description 120–158 chars, canonical, valid unified JSON-LD, zero banned words, zero broken links, and real Lighthouse / `claude-seo` verification. Never fabricate scores.
- Schema JSON-LD: `Organization`, `WebSite`, `BreadcrumbList`, `WebApplication` (price 0), `Article` on guides — one unified `@graph`, zero duplicates. No `aggregateRating` unless real/visible/compliant. Do not rely on FAQ or HowTo rich results.
- Index control: self-referencing canonicals, `@astrojs/sitemap` XML sitemap, `robots.txt` allowing search and AI crawlers (unless owner says otherwise), clean `404.html`, HTTPS, one hostname, no indexable search/tag/parameter pages.
- Performance: LCP <2.5s, INP <200ms, CLS <0.1, Lighthouse mobile 95+, tool JS <150 KB compressed (lazy-load XLSX library).
- AI visibility: crawlable SSR text, 2–3 sentence direct answer near top, original tested vCard compatibility table (blank untested cells, test date + method). `llms.txt` optional, not an SEO item.

### Programmatic SEO (Max 20 Drafts Initially)
- Templates: `/import-vcf/{destination}/` (6), `/export-contacts/{source}/` (4), `/open-winmail-dat/{platform}/` (5) — total 15 defined, cap 20.
- Import programmatic records as **`draft`** (`status: "draft"` in `data/programmatic-pages.json`; never emit draft HTML routes or sitemap entries). Publish only after human approval, validator pass (no missing fields, no `TODO-VERIFY`, no near-duplicate text), verified steps for exact product & version, ≥1 real screenshot, unique limits/troubleshooting, and unique CSV field mapping or platform detail.
- Never generate city, year, or word-order variants. Expand only after Search Console shows impressions.
