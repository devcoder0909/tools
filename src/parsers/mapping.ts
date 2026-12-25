import { looksLikeScientificNotation } from './sanitize.ts';
import type {
  CanonicalFieldKey,
  ColumnMapping,
  ContactRecord,
  ConversionIssue,
  ExportPresetProfile,
  ParsedTabularFile,
  PostalAddress,
  TypedValue
} from './types.ts';

/**
 * Export presets.
 * NOTE: Google Contacts and Outlook header lists are marked TODO-VERIFY until
 * verified against fresh live exports from the current web/desktop apps.
 */
export const EXPORT_PRESETS: Record<ExportPresetProfile['id'], ExportPresetProfile> = {
  generic: {
    id: 'generic',
    label: 'Standard (all common fields)',
    verifiedVersion: 'ZixTool canonical v1',
    verifiedDate: '2026-12-25',
    status: 'verified',
    encoding: 'utf-8-bom',
    columns: [
      { header: 'Full Name', field: 'formattedName', slot: 1 },
      { header: 'First Name', field: 'givenName', slot: 1 },
      { header: 'Middle Name', field: 'additionalName', slot: 1 },
      { header: 'Last Name', field: 'familyName', slot: 1 },
      { header: 'Prefix', field: 'prefix', slot: 1 },
      { header: 'Suffix', field: 'suffix', slot: 1 },
      { header: 'Nickname', field: 'nickname', slot: 1 },
      { header: 'Organization', field: 'organization', slot: 1 },
      { header: 'Job Title', field: 'title', slot: 1 },
      { header: 'Phone 1', field: 'phone', slot: 1, typeLabel: 'CELL' },
      { header: 'Phone 2', field: 'phone', slot: 2, typeLabel: 'WORK' },
      { header: 'Phone 3', field: 'phone', slot: 3, typeLabel: 'HOME' },
      { header: 'Email 1', field: 'email', slot: 1, typeLabel: 'HOME' },
      { header: 'Email 2', field: 'email', slot: 2, typeLabel: 'WORK' },
      { header: 'Street', field: 'addressStreet', slot: 1 },
      { header: 'City', field: 'addressLocality', slot: 1 },
      { header: 'State / Region', field: 'addressRegion', slot: 1 },
      { header: 'Postal Code', field: 'addressPostalCode', slot: 1 },
      { header: 'Country', field: 'addressCountry', slot: 1 },
      { header: 'Website', field: 'url', slot: 1 },
      { header: 'Birthday', field: 'birthday', slot: 1 },
      { header: 'Notes', field: 'notes', slot: 1 },
      { header: 'Categories', field: 'categories', slot: 1 }
    ]
  },
  'google-contacts': {
    id: 'google-contacts',
    label: 'Google Contacts CSV (TODO-VERIFY live headers)',
    verifiedVersion: '',
    verifiedDate: '',
    status: 'TODO-VERIFY',
    encoding: 'utf-8',
    columns: [
      { header: 'First Name', field: 'givenName', slot: 1 },
      { header: 'Middle Name', field: 'additionalName', slot: 1 },
      { header: 'Last Name', field: 'familyName', slot: 1 },
      { header: 'Name Prefix', field: 'prefix', slot: 1 },
      { header: 'Name Suffix', field: 'suffix', slot: 1 },
      { header: 'Nickname', field: 'nickname', slot: 1 },
      { header: 'Organization Name', field: 'organization', slot: 1 },
      { header: 'Organization Title', field: 'title', slot: 1 },
      { header: 'Birthday', field: 'birthday', slot: 1 },
      { header: 'Notes', field: 'notes', slot: 1 },
      { header: 'E-mail 1 - Value', field: 'email', slot: 1 },
      { header: 'E-mail 2 - Value', field: 'email', slot: 2 },
      { header: 'Phone 1 - Value', field: 'phone', slot: 1 },
      { header: 'Phone 2 - Value', field: 'phone', slot: 2 },
      { header: 'Address 1 - Street', field: 'addressStreet', slot: 1 },
      { header: 'Address 1 - City', field: 'addressLocality', slot: 1 },
      { header: 'Address 1 - Region', field: 'addressRegion', slot: 1 },
      { header: 'Address 1 - Postal Code', field: 'addressPostalCode', slot: 1 },
      { header: 'Address 1 - Country', field: 'addressCountry', slot: 1 },
      { header: 'Website 1 - Value', field: 'url', slot: 1 }
    ]
  },
  'outlook-csv': {
    id: 'outlook-csv',
    label: 'Outlook CSV (TODO-VERIFY live headers)',
    verifiedVersion: '',
    verifiedDate: '',
    status: 'TODO-VERIFY',
    encoding: 'utf-8-bom',
    columns: [
      { header: 'First Name', field: 'givenName', slot: 1 },
      { header: 'Middle Name', field: 'additionalName', slot: 1 },
      { header: 'Last Name', field: 'familyName', slot: 1 },
      { header: 'Title', field: 'prefix', slot: 1 },
      { header: 'Suffix', field: 'suffix', slot: 1 },
      { header: 'Company', field: 'organization', slot: 1 },
      { header: 'Job Title', field: 'title', slot: 1 },
      { header: 'Mobile Phone', field: 'phone', slot: 1, typeLabel: 'CELL' },
      { header: 'Business Phone', field: 'phone', slot: 2, typeLabel: 'WORK' },
      { header: 'Home Phone', field: 'phone', slot: 3, typeLabel: 'HOME' },
      { header: 'E-mail Address', field: 'email', slot: 1 },
      { header: 'E-mail 2 Address', field: 'email', slot: 2 },
      { header: 'Home Street', field: 'addressStreet', slot: 1 },
      { header: 'Home City', field: 'addressLocality', slot: 1 },
      { header: 'Home State', field: 'addressRegion', slot: 1 },
      { header: 'Home Postal Code', field: 'addressPostalCode', slot: 1 },
      { header: 'Home Country/Region', field: 'addressCountry', slot: 1 },
      { header: 'Web Page', field: 'url', slot: 1 },
      { header: 'Birthday', field: 'birthday', slot: 1 },
      { header: 'Notes', field: 'notes', slot: 1 },
      { header: 'Categories', field: 'categories', slot: 1 }
    ]
  }
};

interface HeaderRule {
  pattern: RegExp;
  field: CanonicalFieldKey;
  typeLabel?: string;
  confidence: 'high' | 'medium';
}

const HEADER_RULES: readonly HeaderRule[] = [
  { pattern: /^(full[\s_-]*name|display[\s_-]*name|formatted[\s_-]*name|fn|name|contact[\s_-]*name)$/i, field: 'formattedName', confidence: 'high' },
  { pattern: /^(first[\s_-]*name|given[\s_-]*name|fname|first)$/i, field: 'givenName', confidence: 'high' },
  { pattern: /^(last[\s_-]*name|family[\s_-]*name|surname|lname|last)$/i, field: 'familyName', confidence: 'high' },
  { pattern: /^(middle[\s_-]*name|additional[\s_-]*name|mname|middle)$/i, field: 'additionalName', confidence: 'high' },
  { pattern: /^(name[\s_-]*prefix|prefix|honorific[\s_-]*prefix|salutation)$/i, field: 'prefix', confidence: 'high' },
  { pattern: /^(name[\s_-]*suffix|suffix|honorific[\s_-]*suffix)$/i, field: 'suffix', confidence: 'high' },
  { pattern: /^(nick[\s_-]*name)$/i, field: 'nickname', confidence: 'high' },
  { pattern: /^(org|organization|organization[\s_-]*name|company|company[\s_-]*name|employer)$/i, field: 'organization', confidence: 'high' },
  { pattern: /^(job[\s_-]*title|organization[\s_-]*title|position|designation)$/i, field: 'title', confidence: 'high' },
  { pattern: /^(title)$/i, field: 'title', confidence: 'medium' },
  { pattern: /^(role)$/i, field: 'role', confidence: 'high' },

  // Phone columns (ignore Google "Type" label columns so they don't overwrite values)
  { pattern: /phone.*type|type.*phone/i, field: 'notes', confidence: 'none' as 'medium' },
  { pattern: /^(mobile|cell|cell[\s_-]*phone|mobile[\s_-]*phone|mobile[\s_-]*number|whatsapp)(\s*\d+)?$/i, field: 'phone', typeLabel: 'CELL', confidence: 'high' },
  { pattern: /^(work[\s_-]*phone|business[\s_-]*phone|office[\s_-]*phone)(\s*\d+)?$/i, field: 'phone', typeLabel: 'WORK', confidence: 'high' },
  { pattern: /^(home[\s_-]*phone|residence[\s_-]*phone)(\s*\d+)?$/i, field: 'phone', typeLabel: 'HOME', confidence: 'high' },
  { pattern: /^(fax|work[\s_-]*fax|home[\s_-]*fax)(\s*\d+)?$/i, field: 'phone', typeLabel: 'FAX', confidence: 'high' },
  { pattern: /(phone|tel|telephone|mobile|cell|number)\s*(\d+)?\s*(-\s*value)?$/i, field: 'phone', confidence: 'medium' },

  // Email columns
  { pattern: /e-?mail.*type|type.*e-?mail/i, field: 'notes', confidence: 'none' as 'medium' },
  { pattern: /^(work[\s_-]*e-?mail|business[\s_-]*e-?mail)(\s*\d+)?$/i, field: 'email', typeLabel: 'WORK', confidence: 'high' },
  { pattern: /^(home[\s_-]*e-?mail|personal[\s_-]*e-?mail)(\s*\d+)?$/i, field: 'email', typeLabel: 'HOME', confidence: 'high' },
  { pattern: /(e-?mail|email[\s_-]*address)\s*(\d+)?\s*(-\s*value)?$/i, field: 'email', confidence: 'high' },

  // Address columns
  { pattern: /(street|address\s*\d*\s*-\s*street|address\s*line\s*1)/i, field: 'addressStreet', confidence: 'high' },
  { pattern: /(address\s*line\s*2|extended[\s_-]*address|apt|suite)/i, field: 'addressExtended', confidence: 'medium' },
  { pattern: /(po[\s_-]*box|p\.o\.\s*box)/i, field: 'addressPoBox', confidence: 'high' },
  { pattern: /(city|locality|town)/i, field: 'addressLocality', confidence: 'high' },
  { pattern: /(state|province|region)/i, field: 'addressRegion', confidence: 'high' },
  { pattern: /(zip|postal|postcode|pin[\s_-]*code)/i, field: 'addressPostalCode', confidence: 'high' },
  { pattern: /(country)/i, field: 'addressCountry', confidence: 'high' },
  { pattern: /^(address|addr|mailing[\s_-]*address)$/i, field: 'addressFull', confidence: 'medium' },

  // Misc
  { pattern: /^(url|website|web[\s_-]*page|website\s*\d*\s*-\s*value|homepage)$/i, field: 'url', confidence: 'high' },
  { pattern: /^(birthday|birth[\s_-]*date|dob|bday)$/i, field: 'birthday', confidence: 'high' },
  { pattern: /^(anniversary)$/i, field: 'anniversary', confidence: 'high' },
  { pattern: /^(note|notes|comment|comments|memo)$/i, field: 'notes', confidence: 'high' },
  { pattern: /^(categories|category|groups|group|labels|tags)$/i, field: 'categories', confidence: 'high' }
];

export function autoMapColumns(headers: readonly string[]): ColumnMapping[] {
  const slotCounters = new Map<CanonicalFieldKey, number>();

  return headers.map((rawHeader, sourceIndex) => {
    const header = rawHeader.trim();
    if (/e-?mail.*-\s*type|phone.*-\s*type|address.*-\s*type/i.test(header)) {
      return {
        sourceIndex,
        sourceHeader: rawHeader,
        targetField: null,
        slotIndex: 0,
        autoDetected: true,
        confidence: 'none'
      };
    }

    for (const rule of HEADER_RULES) {
      if ((rule.confidence as string) === 'none') continue;
      if (rule.pattern.test(header)) {
        const explicitSlotMatch = /(\d+)/.exec(header);
        const current = (slotCounters.get(rule.field) ?? 0) + 1;
        const slotIndex = explicitSlotMatch ? Number(explicitSlotMatch[1]) : current;
        slotCounters.set(rule.field, Math.max(current, slotIndex));

        return {
          sourceIndex,
          sourceHeader: rawHeader,
          targetField: rule.field,
          slotIndex,
          typeLabel: rule.typeLabel,
          autoDetected: true,
          confidence: rule.confidence
        };
      }
    }

    return {
      sourceIndex,
      sourceHeader: rawHeader,
      targetField: null,
      slotIndex: 0,
      autoDetected: false,
      confidence: 'none'
    };
  });
}

export interface RowsToContactsResult {
  contacts: ContactRecord[];
  issues: ConversionIssue[];
  duplicateIndices: number[];
}

export function rowsToContacts(
  tabular: ParsedTabularFile,
  mappings: readonly ColumnMapping[]
): RowsToContactsResult {
  const contacts: ContactRecord[] = [];
  const issues: ConversionIssue[] = [...tabular.issues];
  const seenKeys = new Map<string, number>();
  const duplicateIndices: number[] = [];

  for (let r = 0; r < tabular.rows.length; r++) {
    const row = tabular.rows[r]!;
    const sourceRow = tabular.rowNumbers?.[r] ?? r + 2;
    const contactIssues: ConversionIssue[] = [];

    const nameParts = { family: '', given: '', additional: '', prefix: '', suffix: '' };
    let formattedName = '';
    let nickname: string | undefined;
    let organization: string | undefined;
    let title: string | undefined;
    let role: string | undefined;
    let birthday: string | undefined;
    let anniversary: string | undefined;
    const notesParts: string[] = [];
    const categories: string[] = [];
    const phonesBySlot = new Map<number, TypedValue>();
    const emailsBySlot = new Map<number, TypedValue>();
    const urlsBySlot = new Map<number, TypedValue>();
    const addrsBySlot = new Map<number, PostalAddress>();

    const getAddr = (slot: number): PostalAddress => {
      let existing = addrsBySlot.get(slot);
      if (!existing) {
        existing = { poBox: '', extended: '', street: '', locality: '', region: '', postalCode: '', country: '', types: ['HOME'] };
        addrsBySlot.set(slot, existing);
      }
      return existing;
    };

    for (const map of mappings) {
      if (!map.targetField) continue;
      const rawVal = row[map.sourceIndex] ?? '';
      const val = rawVal.trim();
      if (!val) continue;

      const slot = Math.max(1, map.slotIndex || 1);

      switch (map.targetField) {
        case 'formattedName': formattedName = val; break;
        case 'givenName': nameParts.given = val; break;
        case 'familyName': nameParts.family = val; break;
        case 'additionalName': nameParts.additional = val; break;
        case 'prefix': nameParts.prefix = val; break;
        case 'suffix': nameParts.suffix = val; break;
        case 'nickname': nickname = val; break;
        case 'organization': organization = val; break;
        case 'title': title = val; break;
        case 'role': role = val; break;
        case 'birthday': birthday = val; break;
        case 'anniversary': anniversary = val; break;
        case 'notes': notesParts.push(val); break;
        case 'categories':
          for (const part of val.split(/[,;]+/)) {
            const c = part.trim();
            if (c) categories.push(c);
          }
          break;
        case 'phone': {
          const warnings: ConversionIssue['code'][] = [];
          if (looksLikeScientificNotation(val)) {
            warnings.push('SCIENTIFIC_NOTATION');
            contactIssues.push({
              rowIndex: sourceRow,
              columnIndex: map.sourceIndex,
              severity: 'warning',
              code: 'SCIENTIFIC_NOTATION',
              message: `Phone number "${val}" is in scientific notation; digits may already be lost.`
            });
          }
          phonesBySlot.set(slot, {
            value: val,
            types: map.typeLabel ? [map.typeLabel] : ['CELL'],
            warnings
          });
          break;
        }
        case 'email':
          emailsBySlot.set(slot, {
            value: val,
            types: map.typeLabel ? [map.typeLabel] : ['HOME'],
            warnings: []
          });
          break;
        case 'url':
          urlsBySlot.set(slot, { value: val, types: [], warnings: [] });
          break;
        case 'addressStreet':
        case 'addressFull':
          getAddr(slot).street = val;
          break;
        case 'addressExtended': getAddr(slot).extended = val; break;
        case 'addressPoBox': getAddr(slot).poBox = val; break;
        case 'addressLocality': getAddr(slot).locality = val; break;
        case 'addressRegion': getAddr(slot).region = val; break;
        case 'addressPostalCode': getAddr(slot).postalCode = val; break;
        case 'addressCountry': getAddr(slot).country = val; break;
      }
    }

    if (!formattedName) {
      formattedName = [nameParts.prefix, nameParts.given, nameParts.additional, nameParts.family, nameParts.suffix]
        .filter(Boolean)
        .join(' ');
    }
    if (!formattedName) {
      formattedName = organization ?? emailsBySlot.values().next().value?.value ?? phonesBySlot.values().next().value?.value ?? '';
      if (!formattedName) {
        contactIssues.push({
          rowIndex: sourceRow,
          severity: 'warning',
          code: 'MISSING_NAME',
          message: `Row ${sourceRow} has no name, organization, email, or phone.`
        });
      }
    }

    const phones = [...phonesBySlot.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]);
    const emails = [...emailsBySlot.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]);
    const urls = [...urlsBySlot.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]);
    const addresses = [...addrsBySlot.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]);

    // Duplicate detection by normalized phone or lowercased email.
    let dupOf: number | undefined;
    for (const p of phones) {
      const key = `tel:${normalizePhoneKey(p.value)}`;
      if (key.length > 6) {
        const prev = seenKeys.get(key);
        if (prev !== undefined) dupOf = prev;
        else seenKeys.set(key, sourceRow);
      }
    }
    for (const e of emails) {
      const key = `email:${e.value.toLowerCase()}`;
      const prev = seenKeys.get(key);
      if (prev !== undefined) dupOf = prev;
      else seenKeys.set(key, sourceRow);
    }

    if (dupOf !== undefined) {
      duplicateIndices.push(contacts.length);
      contactIssues.push({
        rowIndex: sourceRow,
        severity: 'warning',
        code: 'DUPLICATE_CONTACT',
        message: `Possible duplicate of row ${dupOf} (matching phone or email).`
      });
    }

    issues.push(...contactIssues);

    contacts.push({
      id: `contact-${r + 1}`,
      sourceRow,
      formattedName,
      nameParts,
      nickname,
      organization,
      title,
      role,
      phones,
      emails,
      addresses,
      urls,
      birthday,
      anniversary,
      notes: notesParts.length > 0 ? notesParts.join('\n') : undefined,
      categories,
      unsupportedProperties: [],
      issues: contactIssues
    });
  }

  return { contacts, issues, duplicateIndices };
}

function normalizePhoneKey(raw: string): string {
  const hasPlus = raw.trim().startsWith('+');
  const digits = raw.replace(/\D/g, '');
  return hasPlus ? `+${digits}` : digits;
}

export interface ContactsToTableResult {
  headers: string[];
  rows: string[][];
  phoneColumnIndices: Set<number>;
  issues: ConversionIssue[];
}

export function contactsToTable(
  contacts: readonly ContactRecord[],
  presetOrColumns: ExportPresetProfile['id'] | readonly ExportPresetProfile['columns'][number][] = 'generic'
): ContactsToTableResult {
  const columns =
    typeof presetOrColumns === 'string'
      ? EXPORT_PRESETS[presetOrColumns].columns
      : presetOrColumns;

  const headers = columns.map((c) => c.header);
  const phoneColumnIndices = new Set<number>();
  columns.forEach((c, idx) => {
    if (c.field === 'phone') phoneColumnIndices.add(idx);
  });

  const issues: ConversionIssue[] = [];
  let photosSkipped = 0;

  const rows = contacts.map((contact) => {
    if (contact.photoMeta?.present) photosSkipped++;
    return columns.map((col) => extractContactField(contact, col.field, col.slot));
  });

  if (photosSkipped > 0) {
    issues.push({
      rowIndex: null,
      severity: 'info',
      code: 'PHOTO_SKIPPED_IN_TABLE',
      message: `${photosSkipped} contact(s) had embedded photos. Photo bytes were omitted from the spreadsheet export.`
    });
  }

  return { headers, rows, phoneColumnIndices, issues };
}

function extractContactField(contact: ContactRecord, field: CanonicalFieldKey, slot: number): string {
  const idx = Math.max(0, slot - 1);
  switch (field) {
    case 'formattedName': return contact.formattedName;
    case 'givenName': return contact.nameParts.given;
    case 'familyName': return contact.nameParts.family;
    case 'additionalName': return contact.nameParts.additional;
    case 'prefix': return contact.nameParts.prefix;
    case 'suffix': return contact.nameParts.suffix;
    case 'nickname': return contact.nickname ?? '';
    case 'organization': return contact.organization ?? '';
    case 'title': return contact.title ?? '';
    case 'role': return contact.role ?? '';
    case 'phone': return contact.phones[idx]?.value ?? '';
    case 'email': return contact.emails[idx]?.value ?? '';
    case 'url': return contact.urls[idx]?.value ?? '';
    case 'birthday': return contact.birthday ?? '';
    case 'anniversary': return contact.anniversary ?? '';
    case 'notes': return contact.notes ?? '';
    case 'categories': return contact.categories.join(', ');
    case 'addressPoBox': return contact.addresses[idx]?.poBox ?? '';
    case 'addressExtended': return contact.addresses[idx]?.extended ?? '';
    case 'addressStreet': return contact.addresses[idx]?.street ?? '';
    case 'addressLocality': return contact.addresses[idx]?.locality ?? '';
    case 'addressRegion': return contact.addresses[idx]?.region ?? '';
    case 'addressPostalCode': return contact.addresses[idx]?.postalCode ?? '';
    case 'addressCountry': return contact.addresses[idx]?.country ?? '';
    case 'addressFull': {
      const a = contact.addresses[idx];
      if (!a) return '';
      return [a.poBox, a.extended, a.street, a.locality, a.region, a.postalCode, a.country].filter(Boolean).join(', ');
    }
  }
}
