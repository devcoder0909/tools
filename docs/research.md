# Live Search & Official Spec Research

**Date:** 2026-12-25
**Data source:** `search_web` (web search grounding summaries and citations).
**Scope:** 8 primary keywords from `BUILD_SPEC.md` section 2, plus official documentation checks (Google, Apple, Microsoft, IETF RFCs, GA4GH VCF, OWASP, WordPress, Rank Math).

> **Research limitation:** `search_web` returns summarized results and Google grounding redirect links, **not** exact live Google SERP positions 1–10, ads, People Also Ask boxes, AI Overview snapshots, or Keyword Planner search volumes. Exact URL paths are listed **only** where explicitly confirmed verbatim in search results; all other rows record the verified domain and mark the exact path and hands-on browser inspection (network tab, JS size, privacy claim verification, exact feature limits) as `TODO-VERIFY` before coding/launch. Do not treat competitor claims (e.g., "local processing") as verified without network-tab inspection.

---

## 1. Keyword-by-Keyword Competitive Research

### 1.1 `csv to vcf` (URL: `/csv-to-vcf/`)

- **Search intent & SERP consensus:** Dominant page type = **Interactive browser converter tool** (plus brief how-to steps and phone import instructions). No mismatch with our Tool page type.
- **Secondary variants sharing intent (do not split):** `csv to vcard`, `convert csv to vcf`, `convert csv to vcard`, `csv to vcf converter`, `csv file to vcard converter`, `change csv to vcf`, `csv to vcf online`, `csv to vcard free converter`.

| # | Site / Source | Confirmed URL / Path | What search summary reports it does | Likely gaps / what to inspect (`TODO-VERIFY`) |
|---|---|---|---|---|
| 1 | ConvertSimple | `convertsimple.com` *(exact path `TODO-VERIFY`)* | Free browser-based CSV → VCF tool; drag & drop, field mapping, single `.vcf` or ZIP; claims local processing, no sign-up | Check XLSX direct input, vCard 2.1/3.0/4.0 selection, scientific-notation warning, Indic/Arabic/Odia/CJK handling, live mapping UI |
| 2 | WADesk (`vcf.wadesk.io`) | `vcf.wadesk.io` *(exact path `TODO-VERIFY`)* | Client-side converter for Excel/CSV/text → vCard; column mapping | Inspect network tab for zero-upload claim, ads/upsells to WADesk, RFC escaping/folding accuracy |
| 3 | VCFConverter | `vcfconverter.com` *(exact path `TODO-VERIFY`)* | Claims local browser parsing, zero server upload, auto/manual field mapping | Verify exact encoding overrides, duplicate detection, photo/multi-phone handling, 10k row performance |
| 4 | Asli Tools | `aslitools.com` *(exact path `TODO-VERIFY`)* | Client-side JS CSV → vCard; maps fields, vCard 2.1/3.0/4.0, single `.vcf` or ZIP | Check XLSX support, error/row reporting, scientific-notation warning, mobile 390px UX |
| 5 | Thunderbit | `thunderbit.com` *(exact path `TODO-VERIFY`)* | Drag-and-drop CSV → vCard, field mapping, v2.1/3.0/4.0 export | Inspect if tool is standalone or lead-gen for extension/SaaS; verify privacy claim |
| 6 | Uwarp | `uwarp.design` *(exact path `TODO-VERIFY`)* | Drag-and-drop CSV → vCard with v2.1/3.0/4.0 options | Verify client-side execution, large file support, RFC compliance |
| 7 | CSV-to-VCF | `csv-to-vcf.com` *(exact path `TODO-VERIFY`)* | Dedicated CSV-to-VCF utility with vCard documentation notes | Verify exact features, server vs browser execution, sample files |
| 8 | CSVTool.io | `csvtool.io` *(exact path `TODO-VERIFY`)* | CSV → VCF converter defaulting to vCard 3.0 | Verify XLSX, encoding/delimiter overrides, ZIP output |
| 9 | Mammoth | `mammoth.io` *(exact path `TODO-VERIFY`)* | Browser-based paste/upload CSV utility context | Verify whether dedicated CSV→VCF page exists (`TODO-VERIFY`) |
| 10 | *(Slot open)* | — | — | Confirm exact #10 live Google SERP URL in incognito/DataForSEO |

**Opportunities / what competitors commonly miss:**
- Proven **zero-network-traffic** test (not just a privacy claim).
- Explicit **Excel scientific-notation warning** (e.g. `9.88E+11`) and leading-zero/`+` preservation.
- Honest **genomics VCF (`##fileformat=VCF`) rejection** and clear note that `.vcf` = vCard (no fake "vCard to VCF").
- Visual **live field-mapping view** usable on 390px mobile.
- Verified compatibility table showing which fields each contact app actually keeps.
- Tested non-Latin fixtures (Hindi, Odia, Arabic RTL, Chinese, emoji) + real 10,000-contact performance.

---

### 1.2 `vcf to csv` (URL: `/vcf-to-csv/`)

- **Search intent & SERP consensus:** Dominant page type = **Interactive converter tool** (mixed between browser-local utilities, server-upload converters, and desktop apps). Aligned with Tool page type.
- **Excluded brand query:** Ignore `aconvert vcf to csv`.

| # | Site / Source | Confirmed URL / Path | What search summary reports it does | Likely gaps / what to inspect (`TODO-VERIFY`) |
|---|---|---|---|---|
| 1 | ConvertSimple | `convertsimple.com` *(exact path `TODO-VERIFY`)* | Free unlimited browser VCF → CSV, drag & drop, bulk, no sign-up | Check Google Contacts / Outlook verified presets, quoted-printable v2.1, photo stripping, formula injection |
| 2 | Tribulant | `tribulant.com` *(exact path `TODO-VERIFY`)* | Converts Android/iPhone/Mac/Outlook `.vcf` → standard CSV / Gmail CSV | Check server upload vs local processing, privacy policy, vCard 4.0 & non-Latin support |
| 3 | Aconvert | `aconvert.com` *(exact path `TODO-VERIFY`)* | General cloud file converter (server upload) | Uploads sensitive contacts to servers; weak field mapping/presets; brand query excluded |
| 4 | GroupDocs | `groupdocs.app` *(exact path `TODO-VERIFY`)* | Cloud drag-and-drop document converter (server upload) | Privacy risk for contact files; generic UI lacking contact presets/preview |
| 5 | CardScanner | `cardscanner.co` *(exact path `TODO-VERIFY`)* | Online VCF → CSV converter for Excel/Sheets | Verify server vs browser execution, formula injection, quoted-printable handling |
| 6 | Vovsoft | `vovsoft.com` *(exact path `TODO-VERIFY`)* | Desktop offline VCF → CSV/XLS software (requires install) | Not instant browser-based; Windows-focused install friction |
| 7 | SysInfoTools | `sysinfotools.com` *(exact path `TODO-VERIFY`)* | Desktop bulk VCF → CSV migration utility | Requires desktop install; commercial upsell friction |
| 8 | CoolUtils | `coolutils.com` *(exact path `TODO-VERIFY`)* | General CSV/Excel converter suite (desktop Total CSV Converter) | Verify whether direct online VCF→CSV exists |
| 9 | Microsoft Store apps | `apps.microsoft.com` *(summary linked `microsoft.com`)* | Native Windows utilities for VCF→CSV | Install required; not cross-platform web |
| 10 | *(Slot open)* | — | — | Confirm exact live Google SERP URLs (excluding `aconvert` brand query) |

**Opportunities / what competitors commonly miss:**
- **Zero-upload** alternative to server converters (`aconvert`, `groupdocs`, `cardscanner`).
- **Quoted-printable vCard 2.1** + **photo-safe parsing** (many naive regex parsers choke on base64 `PHOTO` lines).
- **Spreadsheet formula-injection mitigation** without corrupting valid `+` phone numbers.
- **Verified presets** for Google Contacts & Outlook CSV headers (currently `TODO-VERIFY` against live exports).

---

### 1.3 `vcf to excel` (URL: `/vcf-to-excel/`)

- **Search intent & SERP consensus:** Dominant page type = **Interactive converter tool** producing `.xlsx` (or CSV framed for Excel). Notice Google Contacts is frequently cited as a free bridge workaround. Aligned with Tool page type.

| # | Site / Source | Confirmed URL / Path | What search summary reports it does | Likely gaps / what to inspect (`TODO-VERIFY`) |
|---|---|---|---|---|
| 1 | VCFExcelConverter | `vcfexcelconverter.com` *(exact path `TODO-VERIFY`)* | Dedicated online VCF → Excel (`.xlsx`/`.xls`) or CSV | Verify client-side vs upload, phone text formatting (vs scientific notation), formula safety |
| 2 | CardScanner | `cardscanner.co` *(exact path `TODO-VERIFY`)* | Online VCF → Excel converter | Verify upload privacy, column selection, multi-phone expansion |
| 3 | PythonAndVBA | `pythonandvba.com` *(exact path `TODO-VERIFY`)* | Claims client-side local browser VCF → Excel converter | Inspect UX, vCard 2.1 QP, photos, 10k contacts, mobile 390px layout |
| 4 | Aconvert | `aconvert.com` *(exact path `TODO-VERIFY`)* | Server-upload VCF → XLS/XLSX | Privacy risk (contact upload); minimal mapping controls |
| 5 | GroupDocs | `groupdocs.app` *(exact path `TODO-VERIFY`)* | Cloud VCF → spreadsheet converter | Privacy risk; generic converter wrapper |
| 6 | Fileoholic | `fileoholic.com` *(exact path `TODO-VERIFY`)* | Claims in-browser VCF → Excel without uploads, maps phones/emails/addresses | Inspect network tab, XLSX cell types (`string` vs numeric), formula injection |
| 7 | ConversionTab | `conversiontab.com` *(exact path `TODO-VERIFY`)* | Browser vCard → formatted `.xlsx` tool | Inspect privacy, multi-value field handling, presets, size limits |
| 8 | AiOneChat | `aionechat.com` *(exact path `TODO-VERIFY`)* | Claims client-side JS VCF → Excel/CSV | Verify trustworthiness, ads, feature depth |
| 9 | WADesk | `wadesk.io` *(exact path `TODO-VERIFY`)* | Local browser VCF → Excel/CSV | Verify upsell friction, encoding, formula handling |
| 10 | SourceForge | `sourceforge.net` *(exact path `TODO-VERIFY`)* | Downloadable desktop tools/scripts | Install required; not zero-install browser tool |

**Opportunities / what competitors commonly miss:**
- Real **`.xlsx` output with explicit text cell type** (`@` format) so Excel never strips leading zeros or turns `+919876543210` into `9.87654E+11`.
- Formula-injection safety + column picker + verified presets.
- Lazy-loaded XLSX module keeping initial tool JS `<150 KB` compressed.

---

### 1.4 `excel to vcf` (URL: `/excel-to-vcf/`)

- **Search intent & SERP consensus:** Dominant page type = **Interactive converter tool** accepting `.xlsx` directly (not forcing users to Save As CSV first). Aligned with Tool page type.

| # | Site / Source | Confirmed URL / Path | What search summary reports it does | Likely gaps / what to inspect (`TODO-VERIFY`) |
|---|---|---|---|---|
| 1 | ConversionTab | `conversiontab.com` *(exact path `TODO-VERIFY`)* | Upload `.xlsx`, select worksheet, map columns → vCard | Check local vs upload, vCard version selector, scientific-notation warning, duplicate check |
| 2 | WADesk | `wadesk.io` / `vcf.wadesk.io` *(exact path `TODO-VERIFY`)* | Client-side Excel/CSV → VCF | Verify zero-upload, multi-sheet picker, ZIP of individual cards |
| 3 | VCFConverter | `vcfconverter.com` *(exact path `TODO-VERIFY`)* | Excel/CSV → VCF with column mapping | Verify XLSX native parsing vs CSV workaround |
| 4 | CoolUtils | `coolutils.com` *(exact path `TODO-VERIFY`)* | Advises saving Excel as CSV first, then CSV → VCF | Friction! Forces manual CSV export step (which corrupts UTF-8/leading zeros in Excel!) |
| 5 | Rapid Sender | `rapid-sender.com` *(exact path `TODO-VERIFY`)* | Bulk Excel → vCard, auto-detect phone & country codes | Inspect privacy/upload, WhatsApp-marketing upsells, RFC escaping |
| 6 | ExcelTool.io | `exceltool.io` *(exact path `TODO-VERIFY`)* | Claims client-side Excel → vCard, header auto-map, unified `.vcf` | Check vCard 2.1/3.0/4.0, multi-phone/email, row errors, duplicate review |
| 7 | VCFConvert | `vcfconvert.com` *(exact path `TODO-VERIFY`)* | Claims privacy-focused `.xlsx` auto-detect + preview + download | Inspect network tab, encoding, scientific-notation warning, mobile UX |
| 8 | *(Slots 8–10 open)* | — | — | Confirm exact live Google SERP URLs #8–#10 |

**Opportunities / what competitors commonly miss:**
- Direct `.xlsx` worksheet reading in the browser (no broken "Save As CSV" detour), with **lazy-loaded XLSX parser**.
- Detecting **already-corrupted Excel scientific notation** (`1.23E+10`) inside numeric cells and warning users honestly instead of silently emitting broken phone numbers.
- Multi-phone, multi-email, structured address mapping + duplicate/error review before download.

---

### 1.5 `winmail dat opener` (URL: `/winmail-dat-opener/`)

- **Search intent & SERP consensus:** Dominant page type = **Interactive online extractor/viewer tool**. Aligned with Tool page type.

| # | Site / Source | Confirmed URL / Path | What search summary reports it does | Likely gaps / what to inspect (`TODO-VERIFY`) |
|---|---|---|---|---|
| 1 | Winmaildat.com | `https://www.winmaildat.com/` | Classic free tool; **uploads file to server**, auto-deletes after 20 minutes per privacy docs; third-party ad cookies | **Major privacy gap:** uploads confidential invoices/contracts to server + ad tracking; check RTF/calendar/contact extraction & HTML sandboxing |
| 2 | Winmail.dat Opener | `https://winmaildatopener.com/` | Browser TNEF utility; search summaries conflict slightly (one says "upload", another says "local browser APIs") — verify actual network tab! | Inspect actual uploads, RTF body decoding, embedded vCard/iCal, HTML sandboxing |
| 3 | Dave Birss Viewer | `https://davebirss.com/winmaildat/` | Free client-side browser decoder; claims zero server uploads, preview body & extract attachments | Check MS-OXTNEF completeness, compressed RTF (`LZFu`), embedded calendar/contacts, ZIP download, HTML remote-image blocking |
| 4 | Winmaildat.de | `winmaildat.de` *(exact path `TODO-VERIFY`)* | Drag & drop `winmail.dat`, individual or ZIP download | Verify server upload vs client-side, privacy policy, HTML sandboxing |
| 5 | CoolUtils | `coolutils.com` *(exact path `TODO-VERIFY`)* | Online `winmail.dat` drag-and-drop viewer | Verify upload vs client-side, upsell banners, nested formats |
| 6 | Winmail Viewer | `winmailviewer.com` *(exact path `TODO-VERIFY`)* | Browser TNEF reader + desktop/Mac guides | Verify upload vs client-side, compressed RTF, filename sanitization |
| 7 | Auth-Email | `auth-email.com` *(exact path `TODO-VERIFY`)* | Claims client-side winmail.dat opener & extractor | Verify actual features, zero network traffic, large files, HTML sandbox |
| 8 | SafePaper | `safepaper.app` *(exact path `TODO-VERIFY`)* | Claims local browser extractor for winmail.dat, `.eml`, `.msg`, `.mbox`, ZIP download | Inspect UI clarity, RTF/iCal/vCard extraction, filename sanitization, bundle weight |
| 9 | Google Play apps | `play.google.com` *(summary linked `google.com`)* | Mobile Android viewer apps | Requires install, ads/permissions; users searching "opener" often want instant browser tool |
| 10 | *(Slot open)* | — | — | Confirm exact #10 live Google SERP URL |

**Opportunities / what competitors commonly miss:**
- **Verifiable zero-upload proof** vs incumbents like `winmaildat.com` (20-min server storage + ad cookies).
- Strict **HTML iframe sandboxing** blocking both scripts and remote tracking pixels (major email security gap in naive viewers).
- **Filename sanitization** (preventing path traversal/Windows reserved names inside ZIPs).
- Full handling of **compressed RTF (`LZFu`/`MELA`)**, **embedded calendar/contact data**, and **honest signature check (`0x223E9F78`)** guiding non-TNEF `.dat` files to `/dat-file-opener/`.

---

### 1.6 `how to open winmail dat` (URL: `/how-to-open-winmail-dat/`)

- **Search intent & SERP consensus:** Dominant page type = **Informational how-to guide** covering web tool + Windows + Mac + iPhone + Android + Gmail + sender Outlook fix. Aligned with `Article` guide page type.

| # | Site / Source | Confirmed URL / Path | What search summary reports it does | Likely gaps / what to inspect (`TODO-VERIFY`) |
|---|---|---|---|---|
| 1 | SuperOps | `superops.com` *(exact path `TODO-VERIFY`)* | Explains Outlook RTF/TNEF cause & how to open / prevent | Verify freshness for New Outlook vs Classic Outlook |
| 2 | wikiHow | `wikihow.com` *(exact path `TODO-VERIFY`)* | Illustrated step-by-step guide | Generic stock-style UX; often recommends upload sites or outdated apps |
| 3 | Winmaildat.com | `https://www.winmaildat.com/` | Tool + brief instructions (server upload) | Lacks neutral privacy warning about uploading attachments |
| 4 | Dave Birss | `https://davebirss.com/winmaildat/` | Client-side tool page | Thin cross-platform walkthrough (Windows/Mac/iOS/Android/Gmail) |
| 5 | Winmail Viewer | `winmailviewer.com` *(exact path `TODO-VERIFY`)* | Mac/desktop opening instructions + Microsoft/TNEF overview | Check bias toward paid desktop app |
| 6 | Microsoft Store | `apps.microsoft.com` *(summary linked `microsoft.com`)* | Winmail.dat Explorer app listing | Single-platform install only |
| 7 | Apple App Store | `apps.apple.com` *(summary linked `apple.com`)* | Letter Opener / iOS viewers | Paid/freemium app focus, no browser option |
| 8 | Google Play | `play.google.com` *(summary linked `google.com`)* | Winmail.dat Opener & Reader apps | Android-only, ads/permissions |
| 9 | YouTube | `youtube.com` *(exact path `TODO-VERIFY`)* | Video walkthroughs | Not skimmable text/tables; may demo upload tools |
| 10 | Microsoft Support | `support.microsoft.com` *(exact path `TODO-VERIFY`)* | Official explanation of Outlook message formats & preventing TNEF | Sender-side fix focused; does not offer a recipient browser extractor |

**Opportunities / what competitors commonly miss:**
- Clear **privacy comparison** (browser local vs server upload vs installed app).
- Current **exact product+version** steps with real screenshots (and **New Outlook vs Classic Outlook** distinction for sender-side fix).
- Explains `winmail.dat` vs `ATT0001.dat` and links cleanly to our platform programmatic guides + browser opener.

---

### 1.7 `eml viewer` (URL: `/eml-viewer/`) — **Volume validation gate pending**

- **Spec note (`BUILD_SPEC.md` line 31):** `open eml file online (validate volume first)`. Exact Keyword Planner volume bucket is **not yet supplied**.
- **Search intent & SERP consensus:** Dominant page type = **Interactive browser viewer** (increasingly privacy/client-side positioned, alongside dev/header debuggers). Aligned with Tool page type.

| # | Site / Source | Confirmed URL / Path | What search summary reports it does | Likely gaps / what to inspect (`TODO-VERIFY`) |
|---|---|---|---|---|
| 1 | SafePaper | `safepaper.app` *(exact path `TODO-VERIFY`)* | Claims client-side `.eml`, `.emlx`, `.msg`, `.mbox` reader | Inspect nested `winmail.dat` handling, HTML remote-image blocking, size limits |
| 2 | CoolUtils | `coolutils.com` *(exact path `TODO-VERIFY`)* | Online EML reader (headers, attachments) | Check server upload vs local processing, upsells |
| 3 | Zoho Toolkit | `zoho.com` *(exact path `TODO-VERIFY`)* | Free online EML viewer (brand trust) | Verify server upload vs local processing, privacy policy for email bodies |
| 4 | GroupDocs | `groupdocs.app` *(exact path `TODO-VERIFY`)* | Cloud upload EML viewer / print-to-PDF | Privacy risk (uploads full emails to cloud) |
| 5 | FreeFileViewers | `freefileviewers.com` *(exact path `TODO-VERIFY`)* | General upload viewer | Privacy risk; ads; generic UI |
| 6 | EMLReader | `emlreader.com` *(exact path `TODO-VERIFY`)* | Dedicated EML viewer (sender, body, attachments) | Check client-side execution, HTML sandbox, nested TNEF |
| 7 | EMLTool | `emltool.com` *(exact path `TODO-VERIFY`)* | Dedicated EML viewer | Check client-side execution, nested TNEF, RFC 2231 filenames |
| 8 | EmailShot | `emailshot.io` *(exact path `TODO-VERIFY`)* | Client-side EML/MSG viewer + SPF/DKIM/DMARC check | Check mobile UX, nested `winmail.dat`, HTML remote pixel blocking |
| 9 | Hexamail | `hexamail.com` *(exact path `TODO-VERIFY`)* | Client-side MIME part decoder, header/body preview | Verify UI polish, attachment ZIP download, nested TNEF |
| 10 | Mailisk / Courier / MailParse | `mailisk.com`, `courier.com`, `mailparse.dev` *(paths `TODO-VERIFY`)* | Dev-focused client-side EML debuggers | Developer/auth-debug UI rather than plain-language recipient UI; check nested `winmail.dat` |

*(Also surfaced in keyword-context search: `letteropener.app`, `emlviewer.net`, `mailstore.com`, `pcdots.com`, `nucleustechnologies.com`.)*

**Opportunities / what competitors commonly miss:**
- Seamless handling of **nested `winmail.dat` attachments inside `.eml`** (reusing our TNEF worker).
- Strict **sandboxed HTML + blocked remote images/tracking pixels** + **zero server upload**.
- Plain-language UI for everyday users (not only email-deliverability engineers).

---

### 1.8 `open dat file online` (URL: `/dat-file-opener/`)

- **Search intent & SERP consensus:** **Fragmented / multi-intent**! Users searching `.dat` have one of at least 3 different files: (a) Outlook `winmail.dat` / `ATT0001.dat`, (b) plain-text/CSV/log/config `.dat` or generic binary game/app data, or (c) legacy VCD MPEG video `.dat`. Aligned with an **honest detector + TNEF + safe text preview tool**.

| # | Site / Source | Confirmed URL / Path | What search summary reports it does | Likely gaps / what to inspect (`TODO-VERIFY`) |
|---|---|---|---|---|
| 1 | DAT File Viewer | `datfileviewer.com` *(exact path `TODO-VERIFY`)* | Claims local browser drag & drop: text, CSV/TSV table, hex view | Inspect TNEF/`winmail.dat` decoding, honest limits for proprietary binary `.dat`, mobile UX |
| 2 | FILExt | `filext.com` *(exact path `TODO-VERIFY`)* | Online file viewer (claims sandbox) + extension encyclopedia | Check upload vs client-side, ad density, clarity |
| 3 | FileHelper | `filehelper.com` *(exact path `TODO-VERIFY`)* | Browser utility emphasizing video `.dat` (VCD) inspection/conversion | Doesn't specialize in TNEF email attachments; verify privacy |
| 4 | FileProInfo | `fileproinfo.com` *(exact path `TODO-VERIFY`)* | Generic multi-extension `.dat` viewer/converter pages | Often template-heavy / ad-heavy; verify whether real decoding exists |
| 5 | Winmaildat.com | `https://www.winmaildat.com/` | Handles `winmail.dat` / `ATT0001.dat` (server upload) | Fails/confuses users with non-TNEF `.dat` files; uploads files |
| 6 | Winmaildat.de | `winmaildat.de` *(exact path `TODO-VERIFY`)* | Handles `winmail.dat` (TNEF only) | Doesn't inspect generic text/binary `.dat` files |
| 7 | Winmail Viewer | `winmailviewer.com` *(exact path `TODO-VERIFY`)* | TNEF reader only | Same single-type limitation |
| 8 | GroupDocs | `groupdocs.app` *(exact path `TODO-VERIFY`)* | Generic document viewer (cloud upload) | Upload privacy risk; cannot decode proprietary binary `.dat` |
| 9 | Aspose | `aspose.app` *(exact path `TODO-VERIFY`)* | Specialized (e.g. GIS `.dat` viewer) | Niche format only |
| 10 | HexEd.it *(hex inspection alternative)* | `hexed.it` *(named in search summary; path `TODO-VERIFY`)* | Client-side raw hex editor | Intimidating for non-technical users; doesn't decode TNEF or plain-language explain `.dat` |

**Opportunities / what competitors commonly miss:**
- **Radical honesty**: inspect file magic bytes locally, automatically decode TNEF (reusing `/winmail-dat-opener/`), preview UTF-8/plain text safely, show bounded hex bytes for unknown binary files, and explain plainly that proprietary `.dat` files depend on the program that created them — zero misleading "we convert every .dat!" claims.

---

## 2. Official Specification & Product Documentation Checks

| Topic | Source / Standard | Verified Facts from Search | Status / Remaining `TODO-VERIFY` |
|---|---|---|---|
| **vCard 4.0** | [RFC 6350](https://datatracker.ietf.org/doc/html/rfc6350) | Official IETF vCard Format Specification; obsoletes RFC 2426; strict UTF-8; space/tab continuation folding | Verify exact escaping matrix for `N`, `ADR`, `FN`, `NOTE` during Phase 2 tests |
| **vCard 3.0** | [RFC 2426](https://datatracker.ietf.org/doc/html/rfc2426) | Older vCard MIME Directory Profile (obsoleted by RFC 6350, still de facto default across Apple/Google compatibility) | Confirm line-folding octet rules (75 octets) against full RFC text in Phase 2 |
| **vCard 2.1** | versit / IMC 1996 *(not an IETF RFC; archived via `loc.gov`)* | Supports `ENCODING=QUOTED-PRINTABLE` with trailing `=` soft line breaks and `=0D=0A` embedded newlines | `TODO-VERIFY` archival spec PDF/text directly for edge cases |
| **Internet Message (`.eml`)** | [RFC 5322](https://datatracker.ietf.org/doc/html/rfc5322) | Supersedes RFC 2822 and RFC 822; defines email header/body syntax | Verified link; test malformed headers in Phase 2 |
| **MIME & Encodings** | [RFC 2045](https://datatracker.ietf.org/doc/html/rfc2045), [RFC 2047](https://datatracker.ietf.org/doc/html/rfc2047), [RFC 2231](https://datatracker.ietf.org/doc/html/rfc2231) | Part 1 MIME bodies (`2045`), encoded-words in headers (`2047`), non-ASCII/long MIME parameter values (`2231`) | Verified links |
| **CSV** | [RFC 4180](https://datatracker.ietf.org/doc/html/rfc4180) | Defines `text/csv` syntax and quoting/escaping rules | Verified link |
| **iCalendar** | [RFC 5545](https://datatracker.ietf.org/doc/html/rfc5545) | Defines `.ics` calendar format (supersedes RFC 2445), relevant to embedded TNEF invites | Verified link |
| **TNEF (`winmail.dat`)** | Microsoft `[MS-OXTNEF]` (`learn.microsoft.com`) | 4-byte little-endian magic signature `0x223E9F78` (`78 9F 3E 22`), followed by TLV attributes and checksums | `TODO-VERIFY` exact attribute ID table and checksum validation edge cases against full MS-OXTNEF PDF |
| **Compressed RTF** | Microsoft `[MS-OXRTFCP]` / `[MS-OXCMSG]` (`learn.microsoft.com`) | `PidTagRtfCompressed` 16-byte header (`COMPSIZE`, `RAWSIZE`, `COMPTYPE`, `CRC`); `COMPTYPE` magic `0x75465A4C` (`LZFu`, compressed) or `0x414C454D` (`MELA`, uncompressed) | `TODO-VERIFY` exact LZFu preload dictionary bytes during Phase 2 |
| **Genomics VCF** | GA4GH SAMtools/BCFtools spec (`github.io` / spec) | Begins with `##fileformat=VCFv4.x` (e.g. `4.2`–`4.5`), followed by `#CHROM POS ID REF ALT QUAL FILTER INFO...` | Reject any upload starting with `##fileformat=VCF` with clear unsupported message |
| **CSV / Formula Injection** | OWASP (`owasp.org`) | Dangerous cell prefixes include `=`, `+`, `-`, `@`, `\t` (`0x09`), `\r` (`0x0D`), `\n` (`0x0A`), and full-width variants (`＝`, `＋`, `－`, `＠`). Quote all cells and escape internal `"` as `""`. | `TODO-VERIFY` spreadsheet re-import behavior for allowlisted `+` phone numbers (see Conflict C-01) |
| **Google Contacts (web & Android)** | Google Support (`support.google.com`) | Web exports Google CSV, Outlook CSV, or vCard; web imports CSV or `.vcf`. Android Contacts imports `.vcf` (`Organize`/`Fix & manage` → `Import from file`) and exports `.vcf` (`Settings` → `Export` → `Export to .VCF file`). Android cannot directly import CSV without syncing via web. | `TODO-VERIFY` exact current Google CSV header list (e.g. `First Name` vs `Given Name`, `Phone 1 - Value`, `E-mail 1 - Value`) from a live export |
| **iCloud & iPhone Contacts** | Apple Support (`support.apple.com`) | Official limits: **50,000** cards max, **256 KB** max contact card/vCard/group, **224 KB** max photo, **48 MB** total card text, **200 MB** total photos; photo formats JPEG, BMP, PNG, GIF. `iCloud.com/contacts` supports Export/Import vCard. macOS Contacts defaults to exporting vCard 3.0. | `TODO-VERIFY` current iOS / iCloud.com UI labels and vCard 2.1 vs 3.0 vs 4.0 field retention |
| **Outlook (Classic vs New)** | Microsoft Support (`support.microsoft.com`) | Classic uses Import/Export wizard (CSV + single vCard; multi-vCard workaround via Windows Contacts folder → CSV). **New Outlook for Windows** uses **CSV (UTF-8)** for bulk import/export and lacks streamlined native bulk `.vcf` import (workaround: Windows Contacts folder → CSV). Standard sample headers include `First Name`, `E-mail Address`, `Mobile Phone`. | `TODO-VERIFY` exact current Classic & New Outlook CSV header rows and whether New Outlook recently added bulk `.vcf` import |
| **Outlook `winmail.dat` cause & sender fix** | Microsoft Support (`support.microsoft.com`) | Caused by Outlook/Exchange Rich Text (TNEF). Classic Outlook fix: `File → Options → Mail` (Compose messages + Internet recipients → Convert to HTML/Plain Text) and per-contact email internet format override. | `TODO-VERIFY` New Outlook for Windows equivalent setting path |
| **WordPress current stable** | `wordpress.org/download/` | **WordPress 7.2** (released December 8, 2026) | `TODO-VERIFY` plugin & `@wordpress/env` compatibility in Phase 3 |
| **Rank Math Free vs PRO schema** | `rankmath.com` | Free includes `SoftwareApplication` preset and automatic `BreadcrumbList`; PRO gates Schema Templates, unlimited multiple schemas per page, and the visual Custom Schema Builder | Confirm using `rank_math/json_ld` filter to emit `WebApplication` cleanly on Free without duplicates (Conflict C-03) |
