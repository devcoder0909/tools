# Phase 1 Plan: Sitemap, Wireframes, Data Model & Conflicts

**Status:** Approved by owner (Phase 2 in progress).
**Source of truth:** `BUILD_SPEC.md` (kept at repo root).
**Site:** `ZixTool` · **Domain:** `https://zixtool.online/` (`zixtool.online`, canonical HTTPS apex) · **Plugin slug:** `zixtool-tools` · **Attribution:** site-level (no personal author name configured; `{{AUTHOR_NAME}}` and `{{CONTACT_EMAIL}}` removed by owner — never invent personal names or emails).
**Git remote:** `https://github.com/devcoder0909/tools.git` (`main` only; legacy history and `gh-pages` deleted by owner request).

---

## 1. Proposed Sitemap & URL Architecture

Trailing slashes throughout to match `BUILD_SPEC.md` section 2. One hostname, HTTPS only, English only at launch.

### 1.1 Launch-Eligible Pages (15 total)

| URL | WordPress Type | Schema (`@type`) | Primary Keyword | Role / Notes |
|---|---|---|---|---|
| `/` | Page (static front) | `WebSite`, `Organization` | *(brand / hub)* | Utility directory linking all tools, compatibility matrix, and privacy testing |
| `/csv-to-vcf/` | Page | `WebApplication` (price 0), `BreadcrumbList` | `csv to vcf` | Core tool; also serves `csv to vcard`; explains `.vcf` is vCard extension and genomics VCF is unsupported |
| `/vcf-to-csv/` | Page | `WebApplication` (price 0), `BreadcrumbList` | `vcf to csv` | Core tool; reads vCard 2.1/3.0/4.0, exports CSV (Google/Outlook/custom presets) |
| `/vcf-to-excel/` | Page | `WebApplication` (price 0), `BreadcrumbList` | `vcf to excel` | Core tool; lazy-loads XLSX writer, stores phone numbers as text |
| `/excel-to-vcf/` | Page | `WebApplication` (price 0), `BreadcrumbList` | `excel to vcf` | Core tool; lazy-loads XLSX reader, direct `.xlsx` → `.vcf` / ZIP |
| `/winmail-dat-opener/` | Page | `WebApplication` (price 0), `BreadcrumbList` | `winmail dat opener` | Core tool; TNEF parser (`0x223E9F78`), sandboxed HTML, ZIP download |
| `/how-to-open-winmail-dat/` | Page | `Article`, `BreadcrumbList` | `how to open winmail dat` | Guide covering browser tool, Windows, Mac, iPhone, Android, Gmail, sender fix |
| `/eml-viewer/` | Page | `WebApplication` (price 0), `BreadcrumbList` | `eml viewer` | Core tool; **gated on Keyword Planner volume validation first** (Conflict C-07) |
| `/dat-file-opener/` | Page | `WebApplication` (price 0), `BreadcrumbList` | `open dat file online` | Core tool; magic-byte detector, TNEF parser, safe text/hex preview, honest limits |
| `/vcard-compatibility/` | Page | `Article`, `BreadcrumbList` | *(original research)* | Tested vCard 2.1/3.0/4.0 × app field matrix; test date + method; untested cells left blank |
| `/about/` | Page | `AboutPage`, `BreadcrumbList` | — | Site purpose and site-level attribution (no personal author name configured) |
| `/contact/` | Page | `ContactPage`, `BreadcrumbList` | — | Contact method pending owner choice (no email configured); bug report guidance (never ask users to email real contacts) |
| `/privacy/` | Page | `WebPage`, `BreadcrumbList` | — | Browser-only processing commitment, zero upload guarantee, file-free analytics disclosure |
| `/terms/` | Page | `WebPage`, `BreadcrumbList` | — | Plain-language utility terms, no-warranty limits, acceptable use |
| `/how-we-test/` | Page | `Article`, `BreadcrumbList` | — | Fixture methodology, multilingual tests, zero-network verification, compatibility test procedure |

### 1.2 Programmatic SEO Drafts (15 spokes + 3 optional hubs = 18 ≤ 20 cap)

All imported as **`draft`** via WP-CLI in Phase 6. None may be published without passing the validator and explicit human approval.

| Hub (Optional) | Draft Spoke URLs | Product / Platform Notes |
|---|---|---|
| `/import-vcf/` | `/import-vcf/google-contacts/`<br>`/import-vcf/iphone/`<br>`/import-vcf/android/`<br>`/import-vcf/icloud/`<br>`/import-vcf/new-outlook/`<br>`/import-vcf/classic-outlook/` | 6 destinations. Each requires exact product/version, real screenshot, unique limits/troubleshooting, and field-mapping detail. Note: New Outlook lacks native bulk `.vcf` import (see `docs/research.md`). |
| `/export-contacts/` | `/export-contacts/google-contacts/`<br>`/export-contacts/iphone/`<br>`/export-contacts/icloud/`<br>`/export-contacts/outlook/` | 4 sources. Verify whether `outlook` splits classic vs new inside the page with clear headings (no extra URLs beyond cap). |
| `/open-winmail-dat/` | `/open-winmail-dat/windows/`<br>`/open-winmail-dat/mac/`<br>`/open-winmail-dat/iphone/`<br>`/open-winmail-dat/android/`<br>`/open-winmail-dat/gmail/` | 5 platforms. Distinct OS/client steps, native vs third-party vs browser limits, screenshots, and sender-side fix reference. |

### 1.3 Explicitly Excluded / Non-Indexed Routes

- **No separate pages** for word-order variants (`csv to vcard`, `vcard to csv`, `win dat opener`, etc.).
- **No "vCard to VCF" converter** (explained on `/csv-to-vcf/`).
- **Ignore** brand query `aconvert vcf to csv`.
- **No city, year, or thin variant pages.**
- **No indexable** internal search (`/?s=`), tag/category/author archives, attachment pages (redirect to parent or 404), or query-parameter URLs.
- **No** `draft` or `noindex` URLs in Rank Math XML sitemap.

### 1.4 XML Sitemap & Robots Plan

- **XML Sitemap (Rank Math):** `sitemap_index.xml` → `page-sitemap.xml` (only published, indexable, canonical `200` HTTPS URLs; `<lastmod>` updated only on substantive content changes; no `<priority>` or `<changefreq>`).
- **`robots.txt`:** Allow search crawlers and AI crawlers unless the owner directs otherwise (`BUILD_SPEC.md` section 11). Disallow internal search/admin paths if needed without blocking CSS/JS/Worker assets required for rendering. Reference `Sitemap: https://zixtool.online/sitemap_index.xml`.
- **`llms.txt`:** Optional; not treated as a Google Search SEO item.

### 1.5 Internal Linking Model

- **Header nav (minimal, ≤5 items):** Contacts Tools · Email & DAT Tools · Compatibility · Guides · How we test.
- **Lateral tool links:**
  - `/csv-to-vcf/` ↔ `/excel-to-vcf/`, `/vcf-to-csv/`, `/vcard-compatibility/`, `/import-vcf/*` (only published spokes).
  - `/vcf-to-csv/` ↔ `/vcf-to-excel/`, `/csv-to-vcf/`, `/vcard-compatibility/`, `/export-contacts/*`.
  - `/winmail-dat-opener/` ↔ `/how-to-open-winmail-dat/`, `/eml-viewer/`, `/dat-file-opener/`, `/open-winmail-dat/*`.
  - `/eml-viewer/` ↔ `/winmail-dat-opener/`, `/dat-file-opener/`, `/how-to-open-winmail-dat/`.
  - `/dat-file-opener/` ↔ `/winmail-dat-opener/`, `/eml-viewer/`.
- **Anchors:** Descriptive and varied (avoid repeating the exact target keyword across every link).
- **Breadcrumb hierarchy:** Matches URL path (e.g., `Home → Import VCF → Google Contacts` once hub exists, or `Home → CSV to VCF`).

### 1.6 Proposed Metadata Draft (Illustrative — subject to real Rank Math/Yoast plugin checks in Phase 5)

| URL | Proposed SEO Title (≤60 chars) | Length | Focus Keyword |
|---|---|---|---|
| `/csv-to-vcf/` | `CSV to VCF Converter: Free and Private (vCard 3.0)` | 50 | `csv to vcf` |
| `/vcf-to-csv/` | `VCF to CSV Converter: Keep All Your Contact Fields` | 50 | `vcf to csv` |
| `/vcf-to-excel/` | `VCF to Excel Converter: Export Contacts as XLSX` | 47 | `vcf to excel` |
| `/excel-to-vcf/` | `Excel to VCF Converter: XLSX to vCard in Browser` | 48 | `excel to vcf` |
| `/winmail-dat-opener/` | `Winmail.dat Opener: Get Your Attachments in 3 Steps` | 51 | `winmail dat opener` |
| `/how-to-open-winmail-dat/` | `How to Open Winmail.dat Files on Any Device` | 43 | `how to open winmail dat` |
| `/eml-viewer/` | `EML Viewer Online: Read Emails Privately in Browser` | 51 | `eml viewer` |
| `/dat-file-opener/` | `Open DAT File Online: Detect Type and Preview Safely` | 52 | `open dat file online` |

*(Meta descriptions 120–158 chars will be drafted alongside full copy in Phase 5 and verified inside Rank Math — zero invented scores before then.)*

---

## 2. Proposed Wireframes

### 2.1 Shared Visual Tokens & Guardrails (from `BUILD_SPEC.md` Section 5)

- **Light palette:** Paper `#FFFFFF`, Ink `#17202A`, Action Blue `#1F4FD8`, Mapping Green `#0F7B5F`, Warning `#A65300`, Rule `#D8DEE6`.
- **Dark theme:** Match via `prefers-color-scheme: dark` + manual toggle (high-contrast surface/ink pairs, exact dark hex values finalized in Phase 3 contrast check for WCAG AA ≥4.5:1).
- **Typography:** Self-hosted `IBM Plex Sans` with Noto fallbacks for Devanagari (Hindi), Oriya (Odia), Arabic (RTL), and CJK (Chinese), plus emoji fallback. Body `17px`, line length `<75ch`.
- **Disallowed:** Gradient blobs, glassmorphism, emoji icons, rows of identical rounded feature cards, all-caps eyebrow labels, fake stats, scroll-fade animations.
- **Copy:** Plain verbs, sentence case. Banned words: `unlock`, `seamless`, `effortless`, `revolutionise`, `delve`, `"in today's digital world"`.

### 2.2 Template A — Contacts Converter (`/csv-to-vcf/`, `/excel-to-vcf/`, `/vcf-to-csv/`, `/vcf-to-excel/`)

#### Mobile `390 × 844` — Above the Fold (tool usable without scrolling)

```text
+--------------------------------------+  y=0
| {{SITE_NAME}}       [Menu] [Theme]   |  ~52px single row, 1px #D8DEE6 rule
+--------------------------------------+
| Breadcrumb: Home / CSV to VCF        |  ~24px (13px muted text)
| CSV to VCF converter                 |  H1, ~28px, tight line-height
| Runs in your browser. Files stay     |  1 concise sentence (~40px)
| on this device.                      |
|                                      |
| +----------------------------------+ |
| |   Drop CSV, TSV or XLSX here     | |  ~180px tall dropzone,
| |                                  | |  #1F4FD8 dashed border on focus/drag
| |   [  Choose file  ]  (blue btn)  | |  44px min tap target
| |   or try a sample file           | |  text button (loads built-in dummy)
| +----------------------------------+ |
| Max size: XX MB (10,000 contacts)    |  honest limit line (13px)
| Contact files only, not genomics VCF |  disambiguation line (13px)
+--------------------------------------+  ~y=520–560 (fits easily inside 844px)
| Short direct answer (2-3 sentences)  |  begins below tool
```

#### Desktop `1440px` — Loaded State with Signature Live Field-Mapping View

```text
+-----------------------------------------------------------------------------+
| {{SITE_NAME}}     Contacts   Email & DAT   Compatibility   Guides   [Dark]  |
+-----------------------------------------------------------------------------+
| Home / CSV to VCF converter                                                 |
|                                                                             |
| CSV to VCF converter                                                        |
| Runs in your browser. No upload, no sign-up, zero file data sent anywhere.  |
|                                                                             |
| +-------------------------------------------------------------------------+ |
| | File bar: contacts.csv (2,418 rows · UTF-8 · Comma)  [Change] [Cancel]  | |
| | Overrides: Encoding [UTF-8 v]  Delimiter [Comma v]  Sheet [n/a v]       | |
| | Output:    vCard (o) 3.0 ( ) 4.0 ( ) 2.1   Mode [One .vcf v]            | |
| +-------------------------------------------------------------------------+ |
| | LIVE FIELD MAPPING  (Signature Element)             2,418 valid · 3 warn| |
| |                                                                         | |
| |  Spreadsheet columns          Mapping lines          Contact card       | |
| |  +----------------------+                            +----------------+ | |
| |  | First Name           | o------------------------o | N: Given name  | | |
| |  | Sample: Priya        |     (solid #0F7B5F)        | Priya          | | |
| |  +----------------------+                            +----------------+ | |
| |  | Mobile               | o------------------------o | TEL;TYPE=CELL  | | |
| |  | Sample: +91 98765... |     (solid #0F7B5F)        | +91 98765...   | | |
| |  +----------------------+                            +----------------+ | |
| |  | Phone (scientific!)  | o---(! #A65300 warning)--o | TEL;TYPE=HOME  | | |
| |  | Sample: 9.88E+11     |                            | [Fix in Excel] | | |
| |  +----------------------+                            +----------------+ | |
| |  | Notes_Internal       |   [ Do not import v ]      | (ignored)      | | |
| |  +----------------------+                            +----------------+ | |
| |                                                                         | |
| |  Row controls: [< Prev]  Contact 1 of 2,418  [Next >]  [Show all cols]  | |
| +-------------------------------------------------------------------------+ |
| | Issues panel (collapsible, #A65300 borders for warnings/errors)         | |
| | - 1 column shows Excel scientific notation (digits already lost)        | |
| | - 4 duplicate contacts detected (same phone or email) [Review]          | |
| | - Genomics VCF (##fileformat=VCF) displays hard error state here        | |
| +-------------------------------------------------------------------------+ |
| | [  Download contacts.vcf  ]  (#1F4FD8)    [ Download ZIP of 2,418 ]     | |
| | Progress bar + [Cancel] while Worker runs                               | |
| +-------------------------------------------------------------------------+ |
|                                                                             |
| --- Below tool: Editorial prose column (max-width ~68ch, left-aligned) ---  |
| 1. Short direct answer (2–3 sentences; clarifies `.vcf` = vCard, not        |
|    genomics Variant Call Format; explains no "vCard to VCF" needed)         |
| 2. Steps (numbered list, plain verbs)                                       |
| 3. Supported fields and limits (real HTML <table>)                          |
| 4. Worked example with downloadable dummy sample (.csv / .xlsx / .vcf)      |
| 5. Troubleshooting (encoding, leading zeros, scientific notation, photos)   |
| 6. FAQs (derived from real user problems; no FAQ rich-result expectation)   |
| 7. Related links (VCF to CSV, Excel to VCF, compatibility table, guides)    |
| 8. Author byline + Last updated date (changes only on real edits)           |
+-----------------------------------------------------------------------------+
```

**VCF → CSV / Excel variant:** Left side of mapping shows detected vCard properties (`FN`, `N`, `TEL;TYPE=CELL`, `EMAIL`, `ADR`, `PHOTO [skipped in table]`, etc.); right side shows output CSV/XLSX columns with preset selector (`Google Contacts`, `Outlook`, `Custom`) and formula-safety notice (`+` phone numbers kept as text in XLSX).
**No-JS SSR fallback:** Server renders H1, privacy statement, dropzone placeholder copy, `<noscript>` note explaining browser processing requires JavaScript, and the entire editorial section (items 1–8) as plain HTML in `post_content`.

### 2.3 Template B — Email & Binary Viewer (`/winmail-dat-opener/`, `/eml-viewer/`, `/dat-file-opener/`)

#### Mobile `390 × 844` — Above the Fold

```text
+--------------------------------------+
| {{SITE_NAME}}       [Menu] [Theme]   |
+--------------------------------------+
| Home / Winmail.dat opener            |
| Winmail.dat opener                   |
| Reads TNEF files in your browser.    |
| Files never leave this device.       |
|                                      |
| +----------------------------------+ |
| |   Drop winmail.dat here          | |
| |   [  Choose file  ]              | |
| |   or try a sample file           | |
| +----------------------------------+ |
| Max size: XX MB · HTML sandboxed     |
+--------------------------------------+
```

#### Desktop `1440px` — Loaded State

```text
+-----------------------------------------------------------------------------+
| Verdict bar: [ #0F7B5F TNEF verified (0x223E9F78) ] winmail.dat (1.4 MB)    |
|              or [ #A65300 Unknown binary .dat — signature not recognised ]  |
| Subject / From / To / Date (clean key-value list)                           |
+-----------------------------------------------------------------------------+
| Tabs: [ Body ]  [ Attachments (3) ]  [ Calendar / Contacts (1) ] [ Details ]|
+-----------------------------------------------------------------------------+
| Sandbox notice (#A65300 rule): Remote images and scripts are blocked inside |
| HTML preview.                                                               |
|                                                                             |
| [Body tab]                                                                  |
|   Format switch: (o) Safe HTML (iframe sandbox="")  ( ) Plain text  ( ) RTF |
|   +-----------------------------------------------------------------------+ |
|   | Sandboxed preview pane (no allow-scripts, no allow-same-origin,       | |
|   | CSP default-src 'none'; style-src 'unsafe-inline'; img-src data: cid:)| |
|   +-----------------------------------------------------------------------+ |
|                                                                             |
| [Attachments tab]                                                           |
|   | Filename (sanitised) | Type        | Size   | Action                  | |
|   | invoice-2026.pdf     | PDF         | 420 KB | [Download]              | |
|   | winmail.dat (nested) | MS-TNEF     |  88 KB | [Inspect] [Download]    | |
|   [ Download all as ZIP ]                                                   |
|                                                                             |
| [/dat-file-opener/ unknown binary state]                                    |
|   Honest message: "This .dat file does not match TNEF, email, or a known    |
|   text format. .dat is a generic extension whose contents depend on the     |
|   program that created it." Shows first 512 bytes hex/ASCII safely.         |
+-----------------------------------------------------------------------------+
| Below tool: Direct answer -> Steps -> Supported types & limits -> Sample    |
|             -> Troubleshooting -> FAQs -> Related links -> Author/Updated   |
+-----------------------------------------------------------------------------+
```

### 2.4 Template C — Guide Page (`/how-to-open-winmail-dat/`)

- Header → Breadcrumb → H1 → Author & last-updated date → 2–3 sentence direct answer → Compact platform jump links (Browser, Windows, Mac, iPhone, Android, Gmail, Stop Outlook sending it) → Numbered sections with real screenshots (or labelled owner placeholders) → Comparison table (Privacy / Install / Works on) → Troubleshooting → Related links to `/winmail-dat-opener/`, `/eml-viewer/`, `/dat-file-opener/`.

### 2.5 Template D — Programmatic Spoke Template (`/import-vcf/{dest}/`, `/export-contacts/{src}/`, `/open-winmail-dat/{platform}/`)

- Header → Breadcrumb → H1 → Metadata strip (`Product`, `Version tested`, `Last verified` — publish blocked if missing) → 2–3 sentence direct answer → **Unique structured detail table** (CSV field mapping or OS/client capability matrix specific to this product) → Real screenshot with dummy contacts (explicit dimensions, WebP/AVIF, descriptive alt) → Numbered verified steps → Product-specific limits & troubleshooting → Direct CTA to matching browser tool → Links to related sibling guides.

### 2.6 Template E — Homepage (`/`) & Compatibility Matrix (`/vcard-compatibility/`)

- **`/`:** Minimal header → H1 ("Private browser tools for contacts and email attachments") → 1-sentence privacy guarantee ("Every file stays in your browser. Zero uploads, zero sign-up.") → Two clean structured list/table groups (not identical rounded feature cards!): **Contacts (CSV, Excel, vCard)** and **Email & DAT attachments (winmail.dat, EML, DAT)** → Callout row linking to `/vcard-compatibility/` and `/how-we-test/` → Compact footer (About, Contact, Privacy, Terms, How we test).
- **`/vcard-compatibility/`:** H1 → Test date & method summary → Real horizontally scrollable `<table>` (apps as columns, vCard versions & fields as rows, blank cells where untested, legend: `Kept` / `Altered` / `Dropped` / `Failed` / *(blank = untested)*) → Downloadable test fixture `.vcf` files → Detailed notes per app → Links to converters.

---

## 3. Proposed Data Model

### 3.1 In-Browser TypeScript Domain Models (Zero Server Upload)

```text
ContactRecord
  id: string                        // client-only ephemeral ID
  sourceRow: number                 // 1-based source row/card index
  formattedName: string             // vCard FN
  nameParts:
    family: string                  // N[0]
    given: string                   // N[1]
    additional: string              // N[2]
    prefix: string                  // N[3]
    suffix: string                  // N[4]
  nickname?: string
  organization?: string             // ORG (company;department)
  title?: string                    // TITLE
  role?: string                     // ROLE
  phones: TypedValue[]              // { value: string, types: string[], pref?: number, warnings: IssueCode[] }
  emails: TypedValue[]              // { value: string, types: string[], pref?: number, warnings: IssueCode[] }
  addresses: PostalAddress[]        // { poBox, extended, street, locality, region, postalCode, country, types: string[] }
  urls: TypedValue[]
  birthday?: string                 // ISO/vCard raw preserved
  anniversary?: string
  notes?: string
  categories: string[]
  photoMeta?:
    present: boolean
    mimeType?: string
    byteLength: number
    inlineHandling: 'kept-in-vcard' | 'skipped-in-table'
  rawVersion?: '2.1' | '3.0' | '4.0'
  unsupportedProperties: string[]   // e.g. X-*, IMPP, GEO preserved as count/names for warnings
  issues: ConversionIssue[]

ParsedTabularFile
  format: 'csv' | 'tsv' | 'xlsx'
  fileName: string
  byteLength: number
  detectedEncoding: string          // e.g. 'utf-8', 'utf-16le', 'windows-1252'
  encodingOverridden: boolean
  detectedDelimiter?: ',' | ';' | '\t' | '|'
  delimiterOverridden: boolean
  sheetNames?: string[]             // XLSX only
  selectedSheet?: string
  headers: string[]
  rows: string[][]                  // stringified cells preserving leading zeros & raw text
  cellWarnings: Map<row:col, IssueCode>  // e.g. SCIENTIFIC_NOTATION detected on XLSX number cell / raw CSV text
  truncated: boolean

ColumnMapping
  sourceIndex: number
  sourceHeader: string
  targetField: CanonicalFieldKey | null
  slotIndex: number                 // 1..N for multi-value phones/emails/addresses
  typeLabel?: string                // CELL, WORK, HOME, etc.
  autoDetected: boolean
  confidence: 'high' | 'medium' | 'none'

ConversionIssue
  rowIndex: number | null           // null = file-level
  columnIndex?: number
  severity: 'error' | 'warning' | 'info'
  code:
    | 'GENOMICS_VCF_DETECTED'
    | 'SIZE_LIMIT_EXCEEDED'
    | 'ROW_LIMIT_EXCEEDED'
    | 'INVALID_TNEF_SIGNATURE'
    | 'INVALID_ENCODING_FALLBACK'
    | 'SCIENTIFIC_NOTATION'
    | 'LEADING_ZERO_AT_RISK'
    | 'FORMULA_NEUTRALIZED'
    | 'DUPLICATE_CONTACT'
    | 'MISSING_NAME'
    | 'PHOTO_SKIPPED_IN_TABLE'
    | 'VCARD_FOLD_OR_QP_REPAIRED'
    | 'UNSAFE_FILENAME_SANITIZED'
    | 'NESTED_TNEF_FOUND'
    | 'UNSUPPORTED_DAT_FORMAT'
  message: string

ExportPresetProfile
  id: 'generic' | 'google-contacts' | 'outlook-csv'
  label: string
  verifiedVersion: string           // empty while TODO-VERIFY
  verifiedDate: string              // empty while TODO-VERIFY
  status: 'verified' | 'TODO-VERIFY'
  encoding: 'utf-8' | 'utf-8-bom'
  columns: { header: string, field: CanonicalFieldKey, slot: number, typeLabel?: string }[]

SafeAttachment
  id: string
  sanitisedName: string             // path traversal, null bytes, control chars, reserved Win names stripped
  originalName: string              // shown as escaped text only
  mimeType: string
  byteLength: number
  data: Uint8Array                  // in-memory only; revoked Blob URL on reset/unload
  isTnef: boolean
  isVcard: boolean
  isIcal: boolean
  warnings: string[]

TnefContainer
  validSignature: boolean           // little-endian 0x223E9F78 (bytes 78 9F 3E 22)
  tnefVersion?: number
  oemCodepage?: number
  messageClass?: string
  subject?: string
  from?: string
  recipients: string[]
  sentDate?: string
  bodyPlain?: string
  bodyHtml?: string                 // untrusted: ONLY rendered in sandboxed iframe
  bodyRtf?: { compressed: boolean, magic: 'LZFu' | 'MELA' | 'unknown', rawRtf?: string, plainFallback?: string }
  attachments: SafeAttachment[]
  embeddedContacts: ContactRecord[]
  embeddedEvents: { summary?: string, dtStart?: string, dtEnd?: string, rawIcs: string }[]
  skippedAttributes: string[]
  issues: ConversionIssue[]

ParsedEmail
  fileName: string
  byteLength: number
  headers: { name: string, value: string }[]
  from?: string
  to: string[]
  cc: string[]
  replyTo?: string
  subject?: string
  date?: string
  messageId?: string
  bodyPlain?: string
  bodyHtml?: string                 // untrusted: ONLY rendered in sandboxed iframe
  inlineImages: Map<cid, SafeAttachment>
  attachments: SafeAttachment[]
  nestedTnefParts: SafeAttachment[]
  issues: ConversionIssue[]

DatInspectionResult
  fileName: string
  byteLength: number
  detectedKind: 'tnef' | 'eml' | 'vcf' | 'ics' | 'pdf' | 'zip' | 'png' | 'jpeg' | 'gif' | 'plain_text' | 'unknown_binary'
  signatureHex: string              // first 16 bytes
  previewText?: string              // bounded slice for plain_text / vcf / ics / eml
  hexPreview: string                // bounded first 512 bytes for unknown_binary
  honestNote: string

WorkerRequest  = { jobId, action: 'parse' | 'convert' | 'inspect' | 'cancel', payload, options }
WorkerResponse = { jobId, type: 'progress' | 'result' | 'error' | 'cancelled', progress?, data?, error? }
```

### 3.2 WordPress Content & SEO Model

- **Post type:** Use native **hierarchical `page`** for all launch pages and programmatic draft pages (gives exact clean slugs like `/import-vcf/google-contacts/` with zero custom rewrite edge cases, native breadcrumb support in Rank Math/Yoast, and simple WP-CLI import).
- **Custom block:** `{{prefix}}/tool-embed` (server-rendered dynamic block).
  - Attributes: `toolId` (`csv-to-vcf` | `vcf-to-csv` | `vcf-to-excel` | `excel-to-vcf` | `winmail-dat-opener` | `eml-viewer` | `dat-file-opener`), `sampleLabel`.
  - Enqueues only that tool's Vite entry bundle + Worker + CSS on pages containing that block (lazy-loads XLSX library only when an XLSX file is selected or XLSX export is requested).
  - All editorial copy (direct answer, steps, tables, worked example, troubleshooting, FAQs, related links) stays in **standard core blocks inside `post_content`** so Rank Math and Yoast analyze real HTML content.
- **Custom post meta (prefix finalized when `{{SITE_NAME}}` is set):**
  - `_<prefix>_page_kind`: `home | tool | guide | compatibility | trust | programmatic_hub | programmatic_spoke`
  - `_<prefix>_programmatic_key`: stable unique key for idempotent WP-CLI draft re-imports
  - `_<prefix>_substantive_updated_at`: ISO 8601 date updated only on real content edits (drives visible date and `<lastmod>`)
  - `_<prefix>_verified_version`: product + version string (for programmatic & compatibility pages)
  - `_<prefix>_human_approved`: boolean (`false` by default)
- **SEO metadata seed map (single JSON seed file → Rank Math primary, Yoast-compatible mirror function only on staging check):**
  - Rank Math keys: `rank_math_focus_keyword`, `rank_math_title`, `rank_math_description`, `rank_math_canonical_url`, `rank_math_robots`
  - Yoast staging mirror keys (never active simultaneously): `_yoast_wpseo_focuskw`, `_yoast_wpseo_title`, `_yoast_wpseo_metadesc`, `_yoast_wpseo_canonical`
- **Schema emission:** Emit `WebApplication` (price `0`, `applicationCategory`, `operatingSystem: All`, `browserRequirements`) via `rank_math/json_ld` (or `wpseo_schema_graph` when testing Yoast) so there is **one unified `@graph`** and zero duplicate JSON-LD with Rank Math. No `aggregateRating`. No `FAQPage` / `HowTo` rich-result claims.

### 3.3 Programmatic Dataset Schema (`data/programmatic-pages.json`)

```json
{
  "id": "import-vcf-google-contacts",
  "status": "draft",
  "template": "import-vcf",
  "slug": "/import-vcf/google-contacts/",
  "target_product": "Google Contacts (web)",
  "exact_version_tested": "TODO-VERIFY",
  "last_verified_date": "TODO-VERIFY",
  "official_sources": [],
  "seo": { "focus_keyword": "", "title": "", "description": "" },
  "direct_answer": "",
  "unique_detail_table": { "caption": "", "columns": [], "rows": [] },
  "steps": [{ "heading": "", "body": "" }],
  "limits": [],
  "troubleshooting": [{ "symptom": "", "fix": "" }],
  "screenshots": [{ "file": "", "alt": "", "width": 0, "height": 0, "dummy_contacts_confirmed": false }],
  "related_tool_url": "/csv-to-vcf/",
  "related_urls": [],
  "todo_verify_items": [],
  "human_approved": false,
  "approved_by": ""
}
```

**Validator publish gates (build fails on violation when `status !== "draft"`):**
- Total programmatic pages `≤ 20`.
- Zero empty required fields, zero `TODO-VERIFY` tokens left.
- `human_approved === true` and non-empty `approved_by`.
- `≥ 1` real screenshot file present on disk (WebP/AVIF, explicit dimensions, descriptive alt, dummy contacts flag true).
- Near-duplicate check: pairwise body uniqueness above threshold (flag `<40%` unique, hard-stop `<30%`), plus `metadata_template.py` title/description pattern check must not report `high` site risk.
- Hard quality checks: title ≤60 chars, meta description 120–158 chars, single H1, zero banned words, zero broken internal links.

### 3.4 Compatibility Matrix Schema (`data/vcard-compatibility.json`)

```json
{
  "last_tested_date": null,
  "method_summary": "",
  "apps": [{ "id": "google-contacts-web", "name": "Google Contacts (web)", "version": "TODO-VERIFY", "os": "Web" }],
  "vcard_versions": ["2.1", "3.0", "4.0"],
  "fields": ["FN", "N", "TEL", "TEL_TYPE", "EMAIL", "ADR", "ORG", "TITLE", "BDAY", "NOTE", "PHOTO", "NON_LATIN_EMOJI"],
  "cells": [
    { "app_id": "google-contacts-web", "vcard_version": "3.0", "field": "TEL_TYPE", "result": null, "note": "", "fixture": "" }
  ]
}
```

*(Allowed `result` values: `"kept" | "altered" | "dropped" | "failed" | null`. `null` renders as a blank cell per `BUILD_SPEC.md` section 11.)*

---

## 4. Conflicts, Spec Tensions, Unverified Claims & Open Decisions

### 4.1 Missing Owner Inputs (Blockers for Scaffolding/Launch)

| ID | Item | Current State | Action Needed |
|---|---|---|---|
| O-01 | `{{SITE_NAME}}` | Placeholder only | Supply exact site/brand name capitalization (e.g. `ZixTool` vs `zixtool`) |
| O-02 | `{{DOMAIN}}` | **Resolved** | `https://zixtool.online/` |
| O-03 | `{{AUTHOR_NAME}}` | **Removed by owner** | Confirm site-level attribution (e.g. brand editorial team) vs omitting byline; note `BUILD_SPEC.md` sections 7 & 11 ask for a visible/named author |
| O-04 | `{{CONTACT_EMAIL}}` | **Removed by owner** | Confirm `/contact/` mechanism (e.g. GitHub issues link, no-PII form, or remove `/contact/`) |
| O-05 | Analytics choice | Unspecified | Pick file-free event analytics (or none at launch); note no third-party scripts in tool area |
| O-06 | AI crawler policy | Default allow | Confirm whether to allow all search & AI crawlers in `robots.txt` |
| O-07 | Git repo replacement | **Pending confirmation** | `https://github.com/devcoder0909/tools.git` currently has `main` (`1e61100`) and `gh-pages` (`bbe21b8`); confirm exact meaning of "remove existing" and when to push |

### 4.2 Conflicts & Design Tensions

| ID | Conflict / Tension | Details | Recommended Resolution |
|---|---|---|---|
| C-01 | **OWASP CSV formula injection vs `+` phone numbers** | OWASP lists `+` as a formula-trigger prefix (`=`, `+`, `-`, `@`, `\t`, `\r`, `\n`, full-width variants). Naive prefixing with `'` mutates `+1555...` strings; leaving arbitrary `+...` cells unguarded risks injection. | In CSV: allowlist strict phone values matching `^\+[0-9][0-9\s().-]{0,30}$` (no operators, pipes, parens-as-calls, letters) and quote every field; prefix `'` on all other dangerous leading chars. In XLSX: write cells explicitly as string type (`t: 's'`) with text format `@`, never formula (`f`). Test re-import in Excel, LibreOffice, Google Sheets, Google Contacts & Outlook in Phase 2 (`TODO-VERIFY`). |
| C-02 | **`BUILD_SPEC.md` path mismatch** | User prompt says `docs/BUILD_SPEC.md`; spec rule 0.5 says "Keep this spec in `docs/`."; actual file is at repo root `BUILD_SPEC.md`. | Confirm whether to move `BUILD_SPEC.md` to `docs/BUILD_SPEC.md` (with approval before moving). |
| C-03 | **Rank Math Free vs `WebApplication` schema** | Rank Math Free includes `SoftwareApplication` preset, not the PRO visual Custom Schema Builder or multiple schemas per page. Spec requires `WebApplication` (price 0) + no duplicates + single SEO plugin. | Emit `WebApplication` inside Rank Math's existing `@graph` via `rank_math/json_ld` PHP filter (and mirror via `wpseo_schema_graph` on Yoast staging). Stays on Rank Math Free with zero duplicates. |
| C-04 | **Strict CSP vs WordPress inline scripts/styles** | WordPress core outputs inline emoji scripts, block styles, speculation rules, importmaps; Rank Math outputs inline JSON-LD `<script>`. Pure `script-src 'self'` breaks inline JSON-LD/WP UI unless handled. | Disable unused WP frontend scripts (emoji, etc.), use nonces/hashes on inline scripts & JSON-LD via server headers (or Cloudflare/reverse-proxy), and verify zero third-party scripts inside the tool container in Phase 3/7. |
| C-05 | **Tool JS `<150 KB` compressed vs XLSX + ZIP libraries** | SheetJS (`xlsx`) alone exceeds 150 KB compressed if bundled eagerly; legacy npm `xlsx` package is stale. | Lazy-load XLSX library only when user picks `.xlsx` or requests `.xlsx` export. Use a small ZIP lib (`fflate` ~8 KB gzipped vs `jszip` ~25 KB). Evaluate maintained XLSX library + licence + security in Phase 2 (e.g. `write-excel-file` / `read-excel-file` / vendored SheetJS / `exceljs` size check). |
| C-06 | **10,000 contacts + embedded `PHOTO` payloads** | Large vCard exports with base64 photos can exceed browser memory quickly if kept in JS strings/tables. | Define explicit per-file MB limit & max contact count (e.g. test 10,000 contacts in Phase 2), strip/skip base64 photo bytes from CSV/XLSX table state while recording `photoMeta`, and keep Worker cancellable with progress updates. |
| C-07 | **`/eml-viewer/` volume gate** | `BUILD_SPEC.md` section 2 explicitly says `open eml file online (validate volume first)`. No Keyword Planner volume CSV was supplied in this repo. | Owner to confirm Keyword Planner volume bucket for `eml viewer` / `open eml file online` before building Phase 4's EML UI (or confirm building it anyway because the MIME parser overlaps with `winmail.dat`). |
| C-08 | **Programmatic hub count vs 20-page cap** | 15 spoke URLs are specified; adding 3 hub index pages (`/import-vcf/`, `/export-contacts/`, `/open-winmail-dat/`) makes 18 drafts (still `≤ 20`). | Confirm whether to create the 3 hub pages as drafts too (recommended for breadcrumb structure & clean hierarchy). |
| C-09 | **vCard 2.1 is not an IETF RFC** | Spec references "RFCs" for vCard 3.0, 4.0, and 2.1; vCard 2.1 was published by versit/IMC (1996), not IETF (`RFC 2426` = 3.0 [obsoleted by `RFC 6350`], `RFC 6350` = 4.0). | Use versit/IMC vCard 2.1 rules (`ENCODING=QUOTED-PRINTABLE`, trailing `=` soft breaks, `=0D=0A` newlines) for 2.1 and RFC 2426 / 6350 for 3.0 / 4.0; cite Library of Congress / archival spec for 2.1. |
| C-10 | **Rank Math 90+ target vs no filler / no forced power words** | Rank Math deducts points if titles lack numbers/power words or content is shorter than its heuristic target. | Spec section 8 takes precedence: keep copy natural and report any skipped Rank Math test and why it was left. |
| C-11 | **WordPress 7.2 compatibility check** | `wordpress.org/download/` reports WordPress **7.2** (released Dec 8, 2026) as current stable. Need to verify Rank Math & `@wordpress/env` compatibility before pinning. | Check plugin/tooling tested-up-to versions at start of Phase 3. |
| C-12 | **GitHub Pages (`gh-pages`) vs WordPress stack** | `https://github.com/devcoder0909/tools.git` has both `main` and `gh-pages` branches. GitHub Pages hosts static files only and **cannot run WordPress/PHP or Rank Math**. Removing `gh-pages` or wiping `main` may also take down whatever is currently live at `zixtool.online`. | Confirm whether to keep WordPress (hosted elsewhere) or switch to a static architecture, and confirm before any destructive git push or branch deletion. |

### 4.3 Unverified Claims (`TODO-VERIFY` Register)

All items below must remain marked `TODO-VERIFY` (and any affected page kept in `draft`) until checked against official live documentation, real exports, or hands-on product testing:

1. **Exact Google Contacts CSV header list** (`First Name` / `Last Name` vs `Given Name` / `Family Name`, full `Phone N - Type/Value`, `E-mail N - Type/Value`, `Address N - ...` column names across current Google Contacts UI export).
2. **Exact Classic Outlook & New Outlook CSV header lists** (and UTF-8 BOM requirement / whether New Outlook has added direct bulk `.vcf` import since the searched MS Support doc).
3. **vCard compatibility matrix (all cells)** — Google Contacts web, iPhone iOS (current version), Android Contacts (current version), iCloud.com, Classic Outlook, New Outlook × vCard 2.1 / 3.0 / 4.0 × all fields (`FN`, `N`, `TEL`, `TEL+TYPE`, `EMAIL`, `ADR`, `ORG`, `TITLE`, `BDAY`, `NOTE`, `PHOTO`, Indic/Arabic/CJK/emoji).
4. **Live Google SERP top-10 exact rankings, ads, PAA, AI Overviews & direct tool testing** — `search_web` returns grounding summaries, not exact Google rank positions or live browser network-tab inspection of competitors (see `docs/research.md`).
5. **Exact Keyword Planner volume for `eml viewer` / `open eml file online`** (not present in workspace).
6. **Exact `MS-OXTNEF` attribute IDs & `MS-OXRTFCP` LZFu initial dictionary bytes** (confirm directly against Microsoft Open Specifications PDFs/pages during Phase 2 parser implementation).
7. **Exact vCard 2.1 primary archival spec details** (Library of Congress / versit archived text) for edge-case escaping.
8. **Current mobile UI step labels & screenshots** for iPhone, Android, Mac, Windows, iCloud, Gmail, Classic Outlook, and New Outlook (real screenshots required before publishing any programmatic page).
9. **Excel/LibreOffice/Google Sheets CSV re-import behavior** for `+` phone numbers after formula-injection mitigation.
10. **Exact Rank Math Free vs WP 7.2 compatibility** and exact `wp-env` / Docker versions to pin.
