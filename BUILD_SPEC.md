# Build spec: private file tools for contacts and email attachments

Fill in before use: none remaining (`ZixTool`, `https://zixtool.online/`; `{{AUTHOR_NAME}}` and `{{CONTACT_EMAIL}}` removed by owner).

## 0. Your role and working rules

You are the lead engineer, technical SEO and product designer for ZixTool.

1. Work in the phases in section 12. After each phase, show what you built, the test results and screenshots, then wait for approval.
2. Before coding, research the live results for each primary keyword: the top 10 pages, what their tools do, what they miss. Save this to `docs/research.md` with URLs.
3. Verify every technical claim and import step against official documentation (Google, Apple, Microsoft, IETF RFCs). If you cannot verify it, mark it `TODO-VERIFY` and keep the page in draft.
4. Never invent ratings, reviews, user counts, testimonials, authors or credentials.
5. Create a short `AGENTS.md` (under 12,000 characters) with the stack, commands and hard rules. Keep this spec in `docs/`.

## 1. Goal and product

Earn organic traffic by being the most useful and most private tool for each task. Every file is processed **in the browser**. No uploads, no sign-up, no file contents or contact data in logs or analytics. Say this on each tool page and make it true: the site must pass a test showing zero network requests containing file data.

## 2. Keyword map (one URL per search intent)

Source: Google Keyword Planner. Volumes are broad buckets and close variants overlap, so do not add them up. "Competition: Low" refers to ads, not ranking difficulty.

| URL | Primary keyword | Secondary keywords (use naturally, only where they fit) |
|---|---|---|
| `/csv-to-vcf/` | csv to vcf | csv to vcard, convert csv to vcf, convert csv to vcard, csv to vcf converter, csv file to vcard converter, change csv to vcf, csv to vcf online, csv to vcard free converter |
| `/vcf-to-csv/` | vcf to csv | vcard to csv, convert vcf to csv, vcard to csv converter, vcf file to csv, vcf to csv converter online, change vcf to csv |
| `/vcf-to-excel/` | vcf to excel | vcf in excel, vcards to excel, excel vcf, vcard to excel converter |
| `/excel-to-vcf/` | excel to vcf | excel to vcard converter, excel vcf |
| `/winmail-dat-opener/` | winmail dat opener | winmail opener, open winmail dat online, win dat opener, windat file opener, winmail file viewer, read winmail dat |
| `/how-to-open-winmail-dat/` | how to open winmail dat | how do i open winmail dat files, how to open win dat |
| `/eml-viewer/` | eml viewer | open eml file online (validate volume first) |
| `/dat-file-opener/` | open dat file online | open dat file online free |

Rules:
- "csv to vcf" and "csv to vcard" are the same job. Do not create separate pages for word-order variants.
- `.vcf` is the usual vCard file extension. Do not build a "vCard to VCF" converter. Explain this on `/csv-to-vcf/`.
- "VCF" also means Variant Call Format in genomics. State clearly that these tools handle contact files. If a genomics file is uploaded (`##fileformat=VCF`), say it is unsupported.
- Ignore the brand query "aconvert vcf to csv".
- `/dat-file-opener/` must be honest: detect the type by file signature, handle TNEF, preview plain text, and explain that other `.dat` files depend on the program that made them.

## 3. Stack (updated by owner for Cloudflare \$0)

- **Framework & Hosting:** **Astro (`output: 'static'`) + Cloudflare Workers Static Assets** (no SSR Worker script, no `run_worker_first` — unlimited free static requests on Workers Free; \$0/month, no WordPress/PHP host, no database).
- **SEO & Validation:** `@astrojs/sitemap`, single unified JSON-LD `@graph`, Astro Content Collections + Zod build-time validator (replaces Rank Math / Yoast plugin scores; never invent fake plugin scores).
- **Tools:** Vanilla TypeScript + Vite Web Workers (via Astro), loaded only on each tool's own page, lazy-loading XLSX (`read-excel-file` / `write-excel-file`) on demand. Each tool page renders semantic HTML, headings, copy, and fallback markup without JavaScript.
- **Analytics:** Zero analytics at launch (strictest privacy; zero third-party scripts anywhere).
- **Local dev & CI:** Node/npm + Astro + Cloudflare Workers Static Assets (`wrangler` / `cf` local preview). Commit source, tests, fixtures, and build config to `main`.

## 4. Tool requirements

**CSV/Excel to VCF**
- Accept CSV, TSV, XLSX. Detect delimiter and encoding, with manual override.
- Auto-map columns, then let the user correct them. Multiple phones, emails, addresses.
- Output vCard 3.0 (default), 4.0 or 2.1. Follow the RFCs for escaping and line folding.
- Preserve leading zeros and `+` in phone numbers. Warn when Excel has already turned a number into scientific notation.
- Show a contact preview, row errors and duplicates before download. One file or a ZIP of individual cards.

**VCF to CSV/Excel**
- Read vCard 2.1, 3.0, 4.0, including quoted-printable and multi-contact files. Photos must not break parsing.
- Column selection; presets for Google Contacts and Outlook (verify headers); XLSX keeps phone numbers as text.
- Neutralise spreadsheet formula injection, without corrupting `+` phone numbers.

**Winmail.dat opener**
- Parse TNEF per Microsoft's MS-OXTNEF spec; check the signature first.
- Extract attachments, message text, HTML or compressed RTF body, and embedded calendar or contact data.
- Download one or all as ZIP. Sanitise filenames. Render HTML in a sandbox with scripts and remote content blocked.

**EML viewer**
- Headers, body, attachments, nested winmail.dat. Same sandbox rules.

**All tools:** drag and drop, file picker, "try a sample file", progress, cancel, clear errors, keyboard and screen reader support, handles 10,000 contacts without freezing. State the real size limit. Test with Hindi, Odia, Arabic, Chinese and emoji.

## 5. Design

Look: a precise, calm utility made for this task. The tool is the hero and is usable without scrolling on a 390px phone.

- Colours: paper `#FFFFFF`, ink `#17202A`, action blue `#1F4FD8`, mapping green `#0F7B5F`, warning `#A65300`, rule `#D8DEE6`. Provide a dark theme.
- Type: IBM Plex Sans, self-hosted, with Noto fallbacks for other scripts. Body 17px, lines under 75 characters.
- The one memorable element: a live field-mapping view showing spreadsheet columns connecting to contact-card fields.
- Left-aligned text, clear hierarchy, real tables for comparisons.
- Not allowed: gradient blobs, glassmorphism, emoji icons, rows of identical rounded feature cards, all-caps eyebrow labels, fake stats, scroll-fade animations.
- Copy: plain verbs, sentence case. Banned words: unlock, seamless, effortless, revolutionise, delve, "in today's digital world".

## 6. Images

- First choice: real screenshots of our tool and of actual import steps, with dummy contacts. If you cannot capture a third-party screen, leave a labelled placeholder for the owner.
- Second: simple original SVG diagrams.
- External photos only where they explain something, from Unsplash, Pexels or Wikimedia Commons. Check each licence, record source and licence in `docs/image-credits.md`, download and self-host. No hotlinking.
- WebP or AVIF, explicit dimensions, descriptive filenames and alt text, lazy-load below the fold, never lazy-load the main image.

## 7. On-page SEO

- One H1. SEO title about 60 characters, meta description about 155, short slug.
- Primary keyword in title (near the start), description, URL, first paragraph, one H2 and one image alt, where it reads naturally.
- Page order: tool, short direct answer, steps, supported fields and limits, worked example with downloadable sample, troubleshooting, FAQs from real user problems, related links.
- Internal links between related tools and guides with varied anchors. Outbound links to official sources.
- Visible author, last-updated date that changes only on real edits, About, Contact, Privacy, Terms and a "How we test" page.

Example titles:
- CSV to VCF Converter: Free and Private (vCard 3.0)
- VCF to CSV Converter: Keep All Your Contact Fields
- Winmail.dat Opener: Get Your Attachments in 3 Steps

## 8. Rank Math and Yoast

- Set the focus keyword, title and description for every page through the seed script.
- Target: Rank Math 90+ (at minimum green, 81+) and Yoast green where checked on a staging copy. Reach 100 only if it needs no padding or awkward wording.
- Never add filler for word count, stuff keywords, or force power words and numbers into titles. Report every failed test and why you left it.
- Scores come from the real plugin in the editor. Do not build a fake score widget or claim a score you have not seen.

## 9. Programmatic SEO (quality gated)

Start with at most 20 pages from a structured data file, imported as **drafts** with WP-CLI.

- `/import-vcf/{destination}/`: Google Contacts, iPhone, Android, iCloud, new Outlook, classic Outlook.
- `/export-contacts/{source}/`: Google Contacts, iPhone, iCloud, Outlook.
- `/open-winmail-dat/{platform}/`: Windows, Mac, iPhone, Android, Gmail.

A page may be published only if it has: verified steps for that exact product and version, at least one real screenshot, its own limits and troubleshooting, and a CSV field mapping or platform detail that sibling pages lack. A validation script fails the build on missing fields or near-duplicate text. A human approves each page. Noindex nothing by accident; do not publish thin pages. Never generate city, year or word-order variants. Expand only after Search Console shows impressions.

## 10. Technical SEO and performance

- Self-referencing canonicals, XML sitemap (Rank Math), robots.txt, clean 404s, breadcrumbs, Open Graph images, HTTPS, one hostname.
- No indexable search, tag or parameter pages.
- JSON-LD: `Organization`, `WebSite`, `BreadcrumbList`, `WebApplication` (price 0), `Article` on guides. No duplicates with Rank Math output. No `aggregateRating` unless real, visible, compliant ratings exist. Do not expect FAQ or HowTo rich results.
- Field targets: LCP under 2.5s, INP under 200ms, CLS under 0.1. Lighthouse mobile 95+. Tool JavaScript under 150 KB compressed where possible; load the XLSX library on demand.
- Security: strict CSP, no third-party scripts in the tool area, pinned dependencies.
- English only at launch.

## 11. AI search (LLM visibility)

- Follow normal SEO: crawlable server-rendered text, a clear 2 to 3 sentence answer near the top, accurate tables and limits, named author, original test results.
- Publish one original resource: a tested compatibility table of which vCard version and fields each contact app actually keeps. Show test date and method. Leave untested cells blank.
- Allow search and AI crawlers in robots.txt unless the owner says otherwise.
- `llms.txt` is optional for non-Google tools. Google Search does not use it, so do not treat it as an SEO item.

## 12. Phases and acceptance

1. Research, sitemap, wireframes, data model. **Stop for approval.**
2. Parsers with unit tests and fixture files (broken, huge, multilingual).
3. Theme and CSV/VCF tools, tested in the browser at 390px and 1440px.
4. Winmail.dat, EML and DAT tools.
5. Content, images, schema, Rank Math fields.
6. Programmatic drafts and validator.
7. QA and launch: all tests pass, no console errors, no file data in network traffic, schema validates, no broken links, SEO scores reported per page, analytics (file-free events only), Search Console and Bing Webmaster setup.

Also deliver `docs/launch-and-growth.md`: indexing checklist, 90-day Search Console review plan, and honest link-earning ideas (open-source the parser, publish the compatibility table, answer real support questions with disclosure). No bought links or spam.
