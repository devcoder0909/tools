export const LIMITS = {
  MAX_CONTACT_FILE_BYTES: 25 * 1024 * 1024, // 25 MB
  MAX_CONTACTS: 10_000,
  MAX_ATTACHMENT_FILE_BYTES: 50 * 1024 * 1024, // 50 MB
  MAX_TNEF_NESTING_DEPTH: 3,
  MAX_HEX_PREVIEW_BYTES: 512,
  MAX_TEXT_PREVIEW_CHARS: 20_000
} as const;

export type IssueSeverity = 'error' | 'warning' | 'info';

export type IssueCode =
  | 'GENOMICS_VCF_DETECTED'
  | 'SIZE_LIMIT_EXCEEDED'
  | 'ROW_LIMIT_EXCEEDED'
  | 'INVALID_TNEF_SIGNATURE'
  | 'TNEF_CHECKSUM_MISMATCH'
  | 'TNEF_TRUNCATED'
  | 'RTF_DECOMPRESS_ERROR'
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
  | 'CANCELLED'
  | 'EMPTY_FILE'
  | 'MALFORMED_ROW';

export interface ConversionIssue {
  rowIndex: number | null;
  columnIndex?: number;
  severity: IssueSeverity;
  code: IssueCode;
  message: string;
}

export interface ProgressInfo {
  phase: string;
  current: number;
  total: number;
}

export interface ParseOptions {
  signal?: AbortSignal;
  onProgress?: (info: ProgressInfo) => void;
  maxBytes?: number;
  maxContacts?: number;
}

export interface TypedValue {
  value: string;
  types: string[];
  pref?: number;
  warnings: IssueCode[];
}

export interface PostalAddress {
  poBox: string;
  extended: string;
  street: string;
  locality: string;
  region: string;
  postalCode: string;
  country: string;
  types: string[];
}

export interface PhotoMeta {
  present: boolean;
  mimeType?: string;
  byteLength: number;
  inlineHandling: 'kept-in-vcard' | 'skipped-in-table';
}

export interface ContactRecord {
  id: string;
  sourceRow: number;
  formattedName: string;
  nameParts: {
    family: string;
    given: string;
    additional: string;
    prefix: string;
    suffix: string;
  };
  nickname?: string;
  organization?: string;
  title?: string;
  role?: string;
  phones: TypedValue[];
  emails: TypedValue[];
  addresses: PostalAddress[];
  urls: TypedValue[];
  birthday?: string;
  anniversary?: string;
  notes?: string;
  categories: string[];
  photoMeta?: PhotoMeta;
  rawVersion?: VCardVersion;
  unsupportedProperties: string[];
  issues: ConversionIssue[];
}

export type VCardVersion = '2.1' | '3.0' | '4.0';

export type CsvDelimiter = ',' | ';' | '\t' | '|';

export interface ParsedTabularFile {
  format: 'csv' | 'tsv' | 'xlsx' | 'xls';
  fileName: string;
  byteLength: number;
  detectedEncoding: string;
  encodingOverridden: boolean;
  detectedDelimiter: CsvDelimiter;
  delimiterOverridden: boolean;
  sheetNames?: string[];
  selectedSheet?: string;
  headers: string[];
  rows: string[][];
  rowNumbers?: number[];
  emptyRowNumbers?: number[];
  issues: ConversionIssue[];
}

export type CanonicalFieldKey =
  | 'formattedName'
  | 'givenName'
  | 'familyName'
  | 'additionalName'
  | 'prefix'
  | 'suffix'
  | 'nickname'
  | 'organization'
  | 'title'
  | 'role'
  | 'phone'
  | 'email'
  | 'addressStreet'
  | 'addressExtended'
  | 'addressPoBox'
  | 'addressLocality'
  | 'addressRegion'
  | 'addressPostalCode'
  | 'addressCountry'
  | 'addressFull'
  | 'url'
  | 'birthday'
  | 'anniversary'
  | 'notes'
  | 'categories';

export interface ColumnMapping {
  sourceIndex: number;
  sourceHeader: string;
  targetField: CanonicalFieldKey | null;
  slotIndex: number;
  typeLabel?: string;
  autoDetected: boolean;
  confidence: 'high' | 'medium' | 'none';
}

export interface ExportPresetColumn {
  header: string;
  field: CanonicalFieldKey;
  slot: number;
  typeLabel?: string;
}

export interface ExportPresetProfile {
  id: 'generic' | 'google-contacts' | 'outlook-csv';
  label: string;
  verifiedVersion: string;
  verifiedDate: string;
  status: 'verified' | 'TODO-VERIFY';
  encoding: 'utf-8' | 'utf-8-bom';
  columns: ExportPresetColumn[];
}

export interface SafeAttachment {
  id: string;
  sanitisedName: string;
  originalName: string;
  mimeType: string;
  byteLength: number;
  data: Uint8Array;
  contentId?: string;
  isInline?: boolean;
  isTnef: boolean;
  isVcard: boolean;
  isIcal: boolean;
  warnings: string[];
}

export interface EmbeddedCalendarEvent {
  summary?: string;
  dtStart?: string;
  dtEnd?: string;
  location?: string;
  rawIcs: string;
}

export interface TnefRtfBody {
  compressed: boolean;
  magic: 'LZFu' | 'MELA' | 'unknown';
  rawRtf?: string;
  plainFallback?: string;
}

export interface TnefContainer {
  validSignature: boolean;
  tnefVersion?: number;
  oemCodepage?: number;
  messageClass?: string;
  subject?: string;
  from?: string;
  recipients: string[];
  sentDate?: string;
  bodyPlain?: string;
  /** Untrusted HTML. Render ONLY inside a sandboxed iframe with scripts & remote content blocked. */
  bodyHtml?: string;
  bodyRtf?: TnefRtfBody;
  attachments: SafeAttachment[];
  embeddedContacts: ContactRecord[];
  embeddedEvents: EmbeddedCalendarEvent[];
  skippedAttributes: string[];
  issues: ConversionIssue[];
}

export interface EmailHeader {
  name: string;
  value: string;
}

export interface ParsedEmail {
  fileName: string;
  byteLength: number;
  headers: EmailHeader[];
  from?: string;
  to: string[];
  cc: string[];
  bcc: string[];
  replyTo?: string;
  subject?: string;
  date?: string;
  messageId?: string;
  bodyPlain?: string;
  /** Untrusted HTML. Render ONLY inside a sandboxed iframe with scripts & remote content blocked. */
  bodyHtml?: string;
  inlineImages: Record<string, SafeAttachment>;
  attachments: SafeAttachment[];
  nestedTnefParts: SafeAttachment[];
  issues: ConversionIssue[];
}

export type DatDetectedKind =
  | 'tnef'
  | 'eml'
  | 'vcf'
  | 'genomics_vcf'
  | 'ics'
  | 'pdf'
  | 'zip'
  | 'gzip'
  | 'png'
  | 'jpeg'
  | 'gif'
  | 'sqlite'
  | 'plain_text'
  | 'unknown_binary';

export interface DatInspectionResult {
  fileName: string;
  byteLength: number;
  detectedKind: DatDetectedKind;
  signatureHex: string;
  previewText?: string;
  hexPreview: string;
  honestNote: string;
  tnef?: TnefContainer;
  issues: ConversionIssue[];
}

export interface WorkerRequest {
  jobId: string;
  action: 'parse' | 'convert' | 'inspect' | 'cancel';
  payload?: unknown;
  options?: Record<string, unknown>;
}

export interface WorkerResponse<T = unknown> {
  jobId: string;
  type: 'progress' | 'result' | 'error' | 'cancelled';
  progress?: ProgressInfo;
  data?: T;
  error?: string;
}

export function checkAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new ParserAbortError();
  }
}

export class ParserAbortError extends Error {
  readonly code = 'CANCELLED' as const;
  constructor(message = 'Operation cancelled by user.') {
    super(message);
    this.name = 'ParserAbortError';
  }
}
