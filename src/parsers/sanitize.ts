/**
 * Security & sanitisation helpers for filenames, spreadsheet formula injection,
 * and plain-text previewing of untrusted HTML bodies.
 */

const WINDOWS_RESERVED = /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\..*)?$/i;

// Strip ASCII control chars, bidi overrides/isolates, and path-unsafe characters.
const UNSAFE_CHARS = /[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069<>:"/\\|?*]+/g;

// Strict international phone format allowed to keep a leading '+' without formula prefixing.
// Contains no letters, quotes, parens-as-function-calls, operators (=, *, /, !, |, &, ^, ~, ;, :).
const SAFE_INTL_PHONE_RE = /^\+[0-9][0-9\s().-]{0,30}$/;

// OWASP CSV Injection triggers (including full-width variants).
const FORMULA_TRIGGER_RE = /^[=+\-@\t\r\n＝＋－＠]/;

// Matches strings Excel has already irreversibly converted into scientific notation (e.g. 9.87654E+11).
const SCIENTIFIC_NOTATION_RE = /^[+-]?\d+(?:\.\d+)?[eE][+-]?\d+$/;

export interface SanitizedFilenameResult {
  name: string;
  changed: boolean;
  warnings: string[];
}

export function sanitizeFilename(rawName: string, fallback = 'attachment.bin'): SanitizedFilenameResult {
  const warnings: string[] = [];
  let name = rawName ?? '';

  // Keep only the basename if any slash or backslash path traversal was included.
  const parts = name.split(/[\\/]+/);
  if (parts.length > 1) {
    warnings.push('Path prefix removed from filename.');
    name = parts[parts.length - 1] ?? '';
  }

  const before = name;
  name = name.replace(UNSAFE_CHARS, '_').trim();
  // Strip leading/trailing dots and spaces (Windows & hidden-file safety).
  name = name.replace(/^[.\s]+|[.\s]+$/g, '');

  if (!name || name === '.' || name === '..') {
    warnings.push('Empty or traversal-only filename replaced with fallback.');
    return { name: fallback, changed: true, warnings };
  }

  // Collapse repeated dots right before extension? Keep internal dots safe except trailing/leading.
  if (name.includes('..')) {
    name = name.replace(/\.{2,}/g, '.');
    warnings.push('Repeated dot sequence collapsed.');
  }

  if (WINDOWS_RESERVED.test(name)) {
    name = `_${name}`;
    warnings.push('Windows reserved filename prefixed with underscore.');
  }

  // Cap filename length to 180 code units while preserving extension.
  if (name.length > 180) {
    const dot = name.lastIndexOf('.');
    if (dot > 0 && name.length - dot <= 16) {
      const ext = name.slice(dot);
      name = `${name.slice(0, 180 - ext.length)}${ext}`;
    } else {
      name = name.slice(0, 180);
    }
    warnings.push('Filename truncated to 180 characters.');
  }

  const changed = name !== rawName || name !== before || warnings.length > 0;
  return { name, changed, warnings };
}

export function deduplicateFilename(name: string, used: Set<string>): string {
  const key = name.toLowerCase();
  if (!used.has(key)) {
    used.add(key);
    return name;
  }

  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : '';

  let counter = 2;
  while (used.has(`${base}-${counter}${ext}`.toLowerCase())) {
    counter++;
  }
  const unique = `${base}-${counter}${ext}`;
  used.add(unique.toLowerCase());
  return unique;
}

export interface FormulaSafeResult {
  value: string;
  neutralized: boolean;
}

/**
 * Neutralise OWASP CSV/spreadsheet formula injection prefixes without corrupting
 * strict international phone numbers such as "+91 98765 43210" or "+1-555-0100".
 *
 * NOTE: Verify spreadsheet re-import behaviour in Phase 2/3 manual checks
 * (Conflict C-01 in docs/phase-1-plan.md).
 */
export function neutralizeSpreadsheetFormula(value: string, options?: { isPhoneField?: boolean }): FormulaSafeResult {
  if (!value || !FORMULA_TRIGGER_RE.test(value)) {
    return { value, neutralized: false };
  }

  // Allowlist strict international phone strings starting with '+'.
  // Guard against function-call patterns like "+SUM(1,2)" by rejecting letters and commas.
  if (
    value.startsWith('+') &&
    SAFE_INTL_PHONE_RE.test(value) &&
    (options?.isPhoneField || /^[+\d\s().-]+$/.test(value))
  ) {
    // Wait: reject balanced parens only if preceded immediately by nothing? Area codes like "+1 (555) 123-4567" have digits only.
    if (!/[a-zA-Z]/.test(value)) {
      return { value, neutralized: false };
    }
  }

  return { value: `'${value}`, neutralized: true };
}

export function looksLikeScientificNotation(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || !SCIENTIFIC_NOTATION_RE.test(trimmed)) return false;
  // Ignore tiny decimals/small exponents unlikely to be corrupted phone/ID numbers.
  const match = /[eE]([+-]?\d+)$/.exec(trimmed);
  if (!match) return false;
  const exp = Number(match[1]);
  return Number.isFinite(exp) && exp >= 6;
}

export function isGenomicsVcfContent(text: string): boolean {
  const clean = text.replace(/^\uFEFF/, '');
  return /^##fileformat=VCF/i.test(clean);
}

/**
 * Generates a safe plain-text fallback from untrusted HTML for environments where
 * a sandboxed iframe is unavailable (never inject returned text as HTML).
 */
export function htmlToPlainText(html: string): string {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<head\b[^>]*>[\s\S]*?<\/head>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*(p|div|li|tr|h[1-6]|blockquote)\s*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, dec: string) => safeFromCodePoint(Number.parseInt(dec, 10)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => safeFromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&amp;/gi, '&')
    .replace(/\r\n?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function safeFromCodePoint(cp: number): string {
  if (!Number.isFinite(cp) || cp < 0 || cp > 0x10ffff) return '';
  return String.fromCodePoint(cp);
}

/**
 * Detects whether raw email HTML contains scripts, active handlers, or remote resource URLs.
 * Used for security warnings & tests; actual visual rendering MUST still use iframe sandbox="".
 */
export function inspectUntrustedHtml(html: string): {
  hasScripts: boolean;
  hasEventHandlers: boolean;
  hasRemoteResources: boolean;
} {
  return {
    hasScripts: /<script\b|javascript:/i.test(html),
    hasEventHandlers: /\bon[a-z]+\s*=/i.test(html),
    hasRemoteResources: /(?:src|href|background)\s*=\s*["']?\s*https?:\/\//i.test(html) || /url\(\s*["']?\s*https?:\/\//i.test(html)
  };
}
