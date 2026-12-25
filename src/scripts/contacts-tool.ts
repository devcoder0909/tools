import { contactsToTable, EXPORT_PRESETS, rowsToContacts } from '../parsers/mapping.ts';
import type {
  CanonicalFieldKey,
  ColumnMapping,
  ContactRecord,
  ConversionIssue,
  CsvDelimiter,
  ExportPresetProfile,
  ParsedTabularFile,
  VCardVersion,
  WorkerResponse
} from '../parsers/types.ts';

type ToolMode = 'csv-to-vcf' | 'excel-to-vcf' | 'vcf-to-csv' | 'vcf-to-excel';

const FIELD_OPTIONS: readonly { value: CanonicalFieldKey | ''; label: string }[] = [
  { value: '', label: 'Skip this column' },
  { value: 'formattedName', label: 'Full name' },
  { value: 'givenName', label: 'First name' },
  { value: 'additionalName', label: 'Middle name' },
  { value: 'familyName', label: 'Last name' },
  { value: 'prefix', label: 'Title prefix' },
  { value: 'suffix', label: 'Name suffix' },
  { value: 'nickname', label: 'Nickname' },
  { value: 'phone', label: 'Phone' },
  { value: 'email', label: 'Email' },
  { value: 'organization', label: 'Company' },
  { value: 'title', label: 'Job title' },
  { value: 'role', label: 'Role' },
  { value: 'addressStreet', label: 'Street' },
  { value: 'addressExtended', label: 'Address line 2' },
  { value: 'addressPoBox', label: 'PO box' },
  { value: 'addressLocality', label: 'City' },
  { value: 'addressRegion', label: 'State / region' },
  { value: 'addressPostalCode', label: 'Postal code' },
  { value: 'addressCountry', label: 'Country' },
  { value: 'addressFull', label: 'Full address' },
  { value: 'url', label: 'Website' },
  { value: 'birthday', label: 'Birthday' },
  { value: 'anniversary', label: 'Anniversary' },
  { value: 'notes', label: 'Notes' },
  { value: 'categories', label: 'Groups / tags' }
];

const FIELD_LABEL_MAP = new Map<string, string>(
  FIELD_OPTIONS.filter((o) => o.value !== '').map((o) => [o.value, o.label])
);

const PHONE_TYPES: readonly [string, string][] = [
  ['CELL', 'Mobile'],
  ['WORK', 'Work'],
  ['HOME', 'Home'],
  ['FAX', 'Fax'],
  ['OTHER', 'Other']
];

const EMAIL_TYPES: readonly [string, string][] = [
  ['HOME', 'Home'],
  ['WORK', 'Work'],
  ['INTERNET', 'Other']
];

const SCI_NOTATION_RE = /^[+-]?\d+(?:\.\d+)?[eE]\+\d+$/;

const SAMPLE_CSV = `First Name,Last Name,Mobile Phone,Work Phone,Email,Organization,City,Postal Code,Country,Notes
Priya,Sharma,+91 98765 43210,0044123456,priya@example.test,"Arya Tech",New Delhi,110001,India,Sample contact (dummy data)
ସୁମନ,ପଟ୍ଟନାୟକ,+919437012345,,suman@example.test,ଓଡ଼ିଆ ସଫ୍ଟ,ଭୁବନେଶ୍ୱର,751001,India,Odia script test
أحمد,علي,+971 50 123 4567,,ahmed@example.test,شركة النور,دبي,00000,UAE,Arabic RTL test
李,明,+86 138 0013 8000,,liming@example.test,星辰科技,北京,100000,China,Chinese test
Emma,O'Brien,+1 (555) 234-5678,,emma@example.test,"North, West & Co.",Boston,02108,USA,Leading zero ZIP test
`;

const SAMPLE_VCF = [
  'BEGIN:VCARD',
  'VERSION:3.0',
  'N:Sharma;Priya;;;',
  'FN:Priya Sharma',
  'ORG:Arya Tech',
  'TEL;TYPE=CELL:+91 98765 43210',
  'EMAIL;TYPE=HOME:priya@example.test',
  'ADR;TYPE=HOME:;;12 MG Road;New Delhi;;110001;India',
  'NOTE:Sample dummy contact with Hindi नमस्ते',
  'END:VCARD',
  'BEGIN:VCARD',
  'VERSION:3.0',
  'N:O\'Brien;Emma;;;',
  'FN:Emma O\'Brien',
  'ORG:North\\, West & Co.',
  'TEL;TYPE=CELL:+1 (555) 234-5678',
  'TEL;TYPE=WORK:0044123456',
  'EMAIL;TYPE=WORK:emma@example.test',
  'ADR;TYPE=WORK:;;100 Elm St;Boston;MA;02108;USA',
  'NOTE:Leading zero ZIP and + phone test',
  'END:VCARD',
  'BEGIN:VCARD',
  'VERSION:2.1',
  'N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:=E0=AC=AA=E0=AC=9F=E0=AD=8D=E0=AC=9F=E0=AC=A8=E0=AC=BE=E0=AD=9F=E0=AC=95;=E0=AC=B8=E0=AD=81=E0=AC=AE=E0=AC=A8;;;',
  'FN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:=E0=AC=B8=E0=AD=81=E0=AC=AE=E0=AC=A8 =E0=AC=AA=E0=AC=9F=E0=AD=8D=E0=AC=9F=E0=AC=A8=E0=AC=BE=E0=AD=9F=E0=AC=95',
  'TEL;CELL:+919437012345',
  'EMAIL;INTERNET:suman@example.test',
  'END:VCARD'
].join('\r\n') + '\r\n';

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs?: Record<string, string>,
  text?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  }
  if (text !== undefined) node.textContent = text;
  return node;
}

function clear(node: Element): void {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function plural(n: number, singular: string, pluralForm = `${singular}s`): string {
  return `${n.toLocaleString()} ${n === 1 ? singular : pluralForm}`;
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function stripExt(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(0, dot) : name;
}

function friendlyTypeLabel(field: CanonicalFieldKey, typeLabel?: string): string {
  const base = FIELD_LABEL_MAP.get(field) ?? field;
  if (field === 'phone') {
    const match = PHONE_TYPES.find(([code]) => code === (typeLabel ?? 'CELL'));
    return `${base} · ${match?.[1] ?? 'Mobile'}`;
  }
  if (field === 'email') {
    const match = EMAIL_TYPES.find(([code]) => code === (typeLabel ?? 'HOME'));
    return `${base} · ${match?.[1] ?? 'Home'}`;
  }
  return base;
}

function friendlyErrorMessage(raw: string): { text: string; linkHref?: string; linkLabel?: string } {
  const lower = raw.toLowerCase();
  if (lower.includes('doesn\'t look like an') && lower.includes('xlsx')) {
    return {
      text: 'This file is not a valid Excel (.xlsx) workbook. If it is an older .xls file or a CSV renamed to .xlsx, open it in Excel or LibreOffice, choose File → Save As → Excel Workbook (.xlsx), and try again.'
    };
  }
  if (lower.includes('##fileformat=vcf') || lower.includes('genomics')) {
    return {
      text: 'This is a genetics/DNA data file (Variant Call Format), not a contact card. ZixTool only converts contact .vcf (vCard) files. Export contacts from Google Contacts, iCloud, or your phone as a .vcf file instead.'
    };
  }
  if (lower.includes('no vcard') || lower.includes('begin:vcard')) {
    return {
      text: 'No contacts were found inside this file. Make sure it is a contact .vcf export. If it is actually a spreadsheet or CSV file, open it in CSV to VCF instead.',
      linkHref: '/csv-to-vcf/',
      linkLabel: 'Open CSV to VCF converter'
    };
  }
  if (lower.includes('.xls')) {
    return { text: raw };
  }
  if (lower.includes('exceeds') && lower.includes('limit')) {
    return {
      text: `${raw} Split the file into smaller batches (under 25 MB and 10,000 contacts per file) in Excel or a text editor, then convert each batch.`
    };
  }
  return {
    text: `${raw} Check that the file opens normally in Excel, Google Sheets, or your contacts app, save a fresh copy, and try again.`
  };
}

function friendlyIssueMessage(issue: ConversionIssue): string {
  const msg = issue.message;
  if (issue.code === 'SCIENTIFIC_NOTATION') {
    return `${msg} Fix this column in Excel by formatting it as Text and re-entering the full number before converting.`;
  }
  if (issue.code === 'INVALID_ENCODING_FALLBACK') {
    return 'Some characters did not match standard UTF-8, so we opened the file as Windows text. If names look wrong, open Advanced options and switch Text encoding.';
  }
  return msg;
}

export function mountContactsTool(root: HTMLElement, initialFile?: File): void {
  if (root.dataset.mounted === 'true') {
    if (initialFile) {
      root.dispatchEvent(new CustomEvent('zixtool:load-file', { detail: initialFile }));
    }
    return;
  }
  root.dataset.mounted = 'true';

  const mode = root.dataset.toolMode as ToolMode;
  const isToVcf = mode === 'csv-to-vcf' || mode === 'excel-to-vcf';
  const defaultExportFmt: 'csv' | 'xlsx' = mode === 'vcf-to-excel' ? 'xlsx' : 'csv';

  const worker = new Worker(new URL('../workers/contacts-worker.ts', import.meta.url), {
    type: 'module'
  });

  let jobCounter = 0;
  let activeJobId: string | null = null;
  let lastFileBytes: ArrayBuffer | null = null;
  let lastFileName = 'contacts';

  // Tabular -> vCard state
  let tabular: ParsedTabularFile | null = null;
  let mappings: ColumnMapping[] = [];
  let rowCursor = 0;
  let selectedVersion: VCardVersion = '3.0';
  let encodingOverride = '';
  let delimiterOverride: CsvDelimiter | '' = '';
  let sheetOverride = '';

  // vCard -> Tabular state
  let contacts: ContactRecord[] = [];
  let vcardIssues: ConversionIssue[] = [];
  let selectedPreset: ExportPresetProfile['id'] = 'generic';
  let selectedColIndices = new Set<number>(EXPORT_PRESETS.generic.columns.map((_, i) => i));
  let exportFormat: 'csv' | 'xlsx' = defaultExportFmt;

  // Post-download confirmation state
  let lastDownload: { fileName: string; count: number; format: 'vcf' | 'csv' | 'xlsx' | 'zip'; neutralized: number } | null = null;
  let removeDuplicates = false;
  let keepEmptyRows = false;

  const dropzone = root.querySelector<HTMLElement>('[data-dropzone]')!;
  const fileInput = root.querySelector<HTMLInputElement>('[data-file-input]')!;
  const sampleBtn = root.querySelector<HTMLButtonElement>('[data-sample-btn]')!;
  const workspace = root.querySelector<HTMLElement>('[data-workspace]')!;
  const statusRegion = root.querySelector<HTMLElement>('[data-status]')!;
  const errorBox = root.querySelector<HTMLElement>('[data-error-box]')!;
  const progressBox = root.querySelector<HTMLElement>('[data-progress-box]')!;
  const progressFill = root.querySelector<HTMLElement>('[data-progress-fill]')!;
  const progressLabel = root.querySelector<HTMLElement>('[data-progress-label]')!;
  const cancelBtn = root.querySelector<HTMLButtonElement>('[data-cancel-btn]')!;
  const stepper = root.querySelector<HTMLElement>('[data-stepper]');

  function setStep(activeStep: 1 | 2 | 3): void {
    if (!stepper) return;
    stepper.querySelectorAll<HTMLElement>('.step-item').forEach((item) => {
      const n = Number(item.dataset.step);
      if (n < activeStep) item.dataset.state = 'done';
      else if (n === activeStep) item.dataset.state = 'active';
      else item.dataset.state = 'todo';
    });
  }

  function announce(msg: string): void {
    statusRegion.textContent = msg;
  }

  function showError(rawMsg: string): void {
    const info = friendlyErrorMessage(rawMsg);
    clear(errorBox);
    errorBox.hidden = false;
    errorBox.append(el('span', {}, info.text));
    if (info.linkHref && info.linkLabel) {
      errorBox.append(el('span', {}, ' '));
      errorBox.append(el('a', { href: info.linkHref }, info.linkLabel));
    }
    setStep(1);
    announce(info.text);
  }

  function clearError(): void {
    errorBox.hidden = true;
    clear(errorBox);
  }

  function showProgress(label: string, current: number, total: number): void {
    progressBox.hidden = false;
    progressLabel.textContent = label;
    const pct = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 50;
    progressFill.style.width = `${pct}%`;
  }

  function hideProgress(): void {
    progressBox.hidden = true;
    progressFill.style.width = '0%';
  }

  function nextJobId(): string {
    jobCounter++;
    return `job-${jobCounter}`;
  }

  function sendDownload(buffer: ArrayBuffer, mime: string, fileName: string): void {
    const blob = new Blob([buffer], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  worker.addEventListener('message', (event: MessageEvent<WorkerResponse>) => {
    const msg = event.data;
    if (msg.jobId !== activeJobId) return;

    if (msg.type === 'progress' && msg.progress) {
      showProgress(
        `Working on ${msg.progress.current.toLocaleString()} of ${msg.progress.total.toLocaleString()}...`,
        msg.progress.current,
        msg.progress.total
      );
      return;
    }

    hideProgress();
    activeJobId = null;

    if (msg.type === 'cancelled') {
      announce('Cancelled.');
      return;
    }

    if (msg.type === 'error') {
      showError(msg.error ?? 'Could not read this file.');
      return;
    }

    if (msg.type === 'result' && msg.data) {
      const data = msg.data as Record<string, unknown>;
      if (data.kind === 'tabular') {
        tabular = data.tabular as ParsedTabularFile;
        mappings = data.mappings as ColumnMapping[];
        rowCursor = 0;
        lastDownload = null;
        removeDuplicates = false;
        keepEmptyRows = false;

        const fatal = tabular.issues.find((i) => i.severity === 'error');
        if (fatal) {
          workspace.hidden = true;
          dropzone.hidden = false;
          showError(fatal.message);
          return;
        }
        if (tabular.rows.length === 0) {
          workspace.hidden = true;
          dropzone.hidden = false;
          clear(errorBox);
          errorBox.hidden = false;
          errorBox.textContent =
            'This file is empty or has no contact rows. Open it in Excel or Google Sheets, make sure row 1 has column headings and your contacts start on row 2, save it again, and retry.';
          setStep(1);
          announce('This file is empty or has no contact rows.');
          return;
        }

        clearError();
        dropzone.hidden = true;
        workspace.hidden = false;
        setStep(2);
        renderTabularWorkspace();
        announce(`Loaded ${plural(tabular.rows.length, 'contact')} from ${tabular.fileName}.`);
      } else if (data.kind === 'vcard') {
        contacts = data.contacts as ContactRecord[];
        vcardIssues = data.issues as ConversionIssue[];
        lastDownload = null;

        const fatal = vcardIssues.find((i) => i.severity === 'error');
        if (fatal) {
          workspace.hidden = true;
          dropzone.hidden = false;
          showError(fatal.message);
          return;
        }
        if (contacts.length === 0) {
          workspace.hidden = true;
          dropzone.hidden = false;
          showError('No vCard contacts (BEGIN:VCARD) were found in this file.');
          return;
        }

        clearError();
        dropzone.hidden = true;
        workspace.hidden = false;
        setStep(2);
        renderVCardWorkspace();
        announce(`Loaded ${plural(contacts.length, 'contact')} from ${lastFileName}.`);
      } else if (data.kind === 'download') {
        const fileName = data.fileName as string;
        const count = data.count as number;
        const neutralized = (data.neutralizedCount as number | undefined) ?? 0;
        sendDownload(data.buffer as ArrayBuffer, data.mime as string, fileName);

        const lower = fileName.toLowerCase();
        const fmt = lower.endsWith('.zip') ? 'zip' : lower.endsWith('.xlsx') ? 'xlsx' : lower.endsWith('.csv') ? 'csv' : 'vcf';
        lastDownload = { fileName, count, format: fmt, neutralized };
        setStep(3);
        if (isToVcf) renderTabularWorkspace();
        else renderVCardWorkspace();
        const extra = neutralized > 0 ? ` ${plural(neutralized, 'formula-like cell')} made safe for spreadsheets.` : '';
        announce(`Downloaded ${fileName} (${plural(count, 'contact')}).${extra}`);
      }
    }
  });

  function startParseBytes(fileName: string, buffer: ArrayBuffer): void {
    clearError();
    lastDownload = null;
    lastFileName = fileName;
    lastFileBytes = buffer.slice(0);
    const jobId = nextJobId();
    activeJobId = jobId;
    showProgress(`Reading ${fileName}...`, 0, 1);

    const copy = buffer.slice(0);
    if (isToVcf) {
      worker.postMessage(
        {
          jobId,
          action: 'parse',
          payload: {
            kind: 'parse-tabular',
            fileName,
            buffer: copy,
            encoding: encodingOverride || undefined,
            delimiter: delimiterOverride || undefined,
            sheet: sheetOverride || undefined
          }
        },
        [copy]
      );
    } else {
      worker.postMessage(
        {
          jobId,
          action: 'parse',
          payload: {
            kind: 'parse-vcard',
            fileName,
            buffer: copy,
            encoding: encodingOverride || undefined
          }
        },
        [copy]
      );
    }
  }

  async function handleFile(file: File): Promise<void> {
    if (file.size === 0) {
      workspace.hidden = true;
      dropzone.hidden = false;
      clear(errorBox);
      errorBox.hidden = false;
      errorBox.textContent =
        'This file is empty (0 bytes). Save or export it again from your contacts app or spreadsheet, check that it is not empty, and retry.';
      setStep(1);
      announce('This file is empty.');
      return;
    }
    encodingOverride = '';
    delimiterOverride = '';
    sheetOverride = '';
    const buffer = await file.arrayBuffer();
    startParseBytes(file.name, buffer);
  }

  function loadSample(): void {
    encodingOverride = '';
    delimiterOverride = '';
    sheetOverride = '';
    if (isToVcf) {
      const encoded = new TextEncoder().encode(SAMPLE_CSV);
      startParseBytes('sample-contacts.csv', encoded.buffer.slice(encoded.byteOffset, encoded.byteOffset + encoded.byteLength));
    } else {
      const encoded = new TextEncoder().encode(SAMPLE_VCF);
      startParseBytes('sample-contacts.vcf', encoded.buffer.slice(encoded.byteOffset, encoded.byteOffset + encoded.byteLength));
    }
  }

  function resetTool(): void {
    if (activeJobId) {
      worker.postMessage({ jobId: activeJobId, action: 'cancel' });
      activeJobId = null;
    }
    hideProgress();
    clearError();
    lastDownload = null;
    removeDuplicates = false;
    keepEmptyRows = false;
    tabular = null;
    contacts = [];
    mappings = [];
    lastFileBytes = null;
    fileInput.value = '';
    workspace.hidden = true;
    dropzone.hidden = false;
    setStep(1);
    clear(workspace);
    announce('Cleared. Ready for a new file.');
  }

  function reparseIfLoaded(): void {
    if (!lastFileBytes) return;
    startParseBytes(lastFileName, lastFileBytes);
  }

  function renderPostDownloadPanel(): HTMLElement | null {
    if (!lastDownload) return null;
    const box = el('div', { class: 'post-dl-box', role: 'status' });
    const extra =
      lastDownload.neutralized > 0
        ? ` ${plural(lastDownload.neutralized, 'cell')} starting with a spreadsheet formula character were made safe.`
        : '';
    box.append(
      el('h3', {}, `Saved ${lastDownload.fileName} (${plural(lastDownload.count, 'contact')})`),
      el('p', {}, `Your file was created right in this browser and nothing was uploaded.${extra}`)
    );

    if (lastDownload.format === 'vcf') {
      box.append(el('p', {}, 'Where to import this .vcf file:'));
      const ul = el('ul');
      const gLi = el('li');
      gLi.append(el('strong', {}, 'Google Contacts (web): '), el('span', {}, 'Go to contacts.google.com → Import → Select file → choose your .vcf file.'));
      const aLi = el('li');
      aLi.append(el('strong', {}, 'Android Contacts: '), el('span', {}, 'Open the Contacts app → Fix & manage (or Organize) → Import from file → pick your account and .vcf file.'));
      const ipLi = el('li');
      ipLi.append(el('strong', {}, 'iPhone (Mail or Messages): '), el('span', {}, 'Email or send the .vcf file to yourself, tap the attachment, and choose Add Contacts.'));
      const icLi = el('li');
      icLi.append(el('strong', {}, 'iPhone bulk import (iCloud web): '), el('span', {}, 'Sign in at iCloud.com/contacts → actions/settings menu → Import vCard (limits: 256 KB per card, 50,000 cards total).'));
      ul.append(gLi, aLi, ipLi, icLi);
      box.append(ul);

      const note = el('p', { class: 'tool-limits' });
      note.append(
        el('span', {}, 'New Outlook bulk .vcf steps are not listed here until verified against current app versions. '),
        el('a', { href: '/vcard-compatibility/' }, 'See compatibility table')
      );
      box.append(note);
    } else if (lastDownload.format === 'zip') {
      box.append(
        el('p', { class: 'tool-limits' }, 'Unzip this archive first if your contacts app asks for individual .vcf files.')
      );
    } else {
      box.append(el('p', {}, 'Next steps (verified):'));
      const ul = el('ul');
      if (lastDownload.format === 'xlsx') {
        ul.append(el('li', {}, 'Open directly in Excel or Google Sheets. Phone numbers and leading zeros are saved as text.'));
      } else {
        ul.append(el('li', {}, 'To keep leading zeros in Excel, use Data → From Text/CSV and choose UTF-8 instead of double-clicking the file.'));
      }
      ul.append(el('li', {}, 'Google Contacts (web) imports CSV files; check column names in the preview before importing.'));
      ul.append(el('li', {}, 'New Outlook for Windows uses UTF-8 CSV for bulk contact import (exact column header list still being verified).'));
      box.append(ul);
    }

    return box;
  }

  function buildEffectiveTabular(base: ParsedTabularFile, basePreview: ReturnType<typeof rowsToContacts>): ParsedTabularFile {
    const dupSet = removeDuplicates ? new Set(basePreview.duplicateIndices) : new Set<number>();
    const combined: { rowNum: number; cells: string[] }[] = [];

    for (let i = 0; i < base.rows.length; i++) {
      if (dupSet.has(i)) continue;
      combined.push({
        rowNum: base.rowNumbers?.[i] ?? i + 2,
        cells: base.rows[i]!
      });
    }

    if (keepEmptyRows && base.emptyRowNumbers && base.emptyRowNumbers.length > 0) {
      for (const rowNum of base.emptyRowNumbers) {
        combined.push({
          rowNum,
          cells: Array.from({ length: base.headers.length }, () => '')
        });
      }
      combined.sort((a, b) => a.rowNum - b.rowNum);
    }

    return {
      ...base,
      rows: combined.map((entry) => entry.cells),
      rowNumbers: combined.map((entry) => entry.rowNum)
    };
  }

  function renderTabularWorkspace(): void {
    if (!tabular) return;
    clear(workspace);

    const basePreview = rowsToContacts(tabular, mappings);
    const effectiveTabular = buildEffectiveTabular(tabular, basePreview);
    const preview = removeDuplicates || keepEmptyRows ? rowsToContacts(effectiveTabular, mappings) : basePreview;
    if (rowCursor >= effectiveTabular.rows.length) {
      rowCursor = Math.max(0, effectiveTabular.rows.length - 1);
    }
    const activeRow = effectiveTabular.rows[rowCursor] ?? [];
    const mappedCount = mappings.filter((m) => m.targetField !== null).length;
    const isSpreadsheet = tabular.format === 'xlsx' || tabular.format === 'xls';
    const emptyRows = tabular.emptyRowNumbers ?? [];
    const dupIndices = basePreview.duplicateIndices;

    // 1. Compact file summary bar
    const bar = el('div', { class: 'tool-bar' });
    const meta = el('div', { class: 'tool-meta' }, `${tabular.fileName} `);
    const metaDetails = [plural(effectiveTabular.rows.length, 'contact'), formatBytes(tabular.byteLength)];
    if (removeDuplicates && dupIndices.length > 0) metaDetails.push(`${plural(dupIndices.length, 'duplicate')} removed`);
    meta.append(el('span', {}, `(${metaDetails.join(' · ')})`));
    const changeBtn = el('button', { type: 'button', class: 'btn' }, 'Choose another file');
    changeBtn.addEventListener('click', resetTool);
    bar.append(meta, changeBtn);
    workspace.append(bar);

    // Multi-sheet selector stays visible if workbook has >1 sheet.
    if (isSpreadsheet && tabular.sheetNames && tabular.sheetNames.length > 1) {
      const sheetRow = el('div', { class: 'control-row' });
      const sheetWrap = el('div', { class: 'field' });
      const sheetId = `${mode}-sheet`;
      sheetWrap.append(el('label', { for: sheetId }, 'Sheet'));
      const sheetSel = el('select', { id: sheetId });
      for (const name of tabular.sheetNames) {
        const opt = el('option', { value: name }, name);
        if (name === tabular.selectedSheet) opt.selected = true;
        sheetSel.append(opt);
      }
      sheetSel.addEventListener('change', () => {
        sheetOverride = sheetSel.value;
        reparseIfLoaded();
      });
      sheetWrap.append(sheetSel);
      sheetRow.append(sheetWrap);
      workspace.append(sheetRow);
    }

    // 2. Collapsed Advanced options (encoding, separator, vCard version)
    const adv = el('details', { class: 'advanced-panel' });
    const advSummaryParts = isSpreadsheet
      ? [`${tabular.format.toUpperCase()} workbook`, `vCard ${selectedVersion}`]
      : [tabular.detectedEncoding.toUpperCase(), delimiterLabel(tabular.detectedDelimiter), `vCard ${selectedVersion}`];
    adv.append(el('summary', {}, `Advanced options (${advSummaryParts.join(' · ')})`));

    const controls = el('div', { class: 'control-row' });
    if (!isSpreadsheet) {
      const encWrap = el('div', { class: 'field' });
      const encId = `${mode}-enc`;
      encWrap.append(el('label', { for: encId }, 'Text encoding'));
      const encSel = el('select', { id: encId });
      for (const [val, label] of [
        ['', `Auto (${tabular.detectedEncoding.toUpperCase()})`],
        ['utf-8', 'UTF-8 (recommended)'],
        ['utf-16le', 'UTF-16'],
        ['windows-1252', 'Windows text (1252)']
      ] as const) {
        const opt = el('option', { value: val }, label);
        if (val === encodingOverride) opt.selected = true;
        encSel.append(opt);
      }
      encSel.addEventListener('change', () => {
        encodingOverride = encSel.value;
        reparseIfLoaded();
      });
      encWrap.append(encSel);

      const delimWrap = el('div', { class: 'field' });
      const delimId = `${mode}-delim`;
      delimWrap.append(el('label', { for: delimId }, 'Column separator'));
      const delimSel = el('select', { id: delimId });
      for (const [val, label] of [
        ['', `Auto (${delimiterLabel(tabular.detectedDelimiter)})`],
        [',', 'Comma (,)'],
        [';', 'Semicolon (;)'],
        ['\t', 'Tab'],
        ['|', 'Pipe (|)']
      ] as const) {
        const opt = el('option', { value: val }, label);
        if (val === delimiterOverride) opt.selected = true;
        delimSel.append(opt);
      }
      delimSel.addEventListener('change', () => {
        delimiterOverride = delimSel.value as CsvDelimiter | '';
        reparseIfLoaded();
      });
      delimWrap.append(delimSel);
      controls.append(encWrap, delimWrap);
    }

    const verWrap = el('div', { class: 'field' });
    const verId = `${mode}-vcard-ver`;
    verWrap.append(el('label', { for: verId }, 'Contact card format'));
    const verSel = el('select', { id: verId });
    for (const [val, label] of [
      ['3.0', 'vCard 3.0 (works almost everywhere)'],
      ['4.0', 'vCard 4.0 (newer standard)'],
      ['2.1', 'vCard 2.1 (older phones)']
    ] as const) {
      const opt = el('option', { value: val }, label);
      if (val === selectedVersion) opt.selected = true;
      verSel.append(opt);
    }
    verSel.addEventListener('change', () => {
      selectedVersion = verSel.value as VCardVersion;
      renderTabularWorkspace();
    });
    verWrap.append(verSel);
    controls.append(verWrap);
    adv.append(controls);
    workspace.append(adv);

    // 3. Signature live field-mapping view (Step 2)
    const sciWarnings = preview.issues.filter((i) => i.code === 'SCIENTIFIC_NOTATION');
    const sciRowsByCol = new Map<number, Set<number>>();
    for (const w of sciWarnings) {
      if (w.columnIndex !== undefined && w.rowIndex !== null) {
        const set = sciRowsByCol.get(w.columnIndex) ?? new Set<number>();
        set.add(w.rowIndex);
        sciRowsByCol.set(w.columnIndex, set);
      }
    }

    const mapHead = el('div', { class: 'mapping-head' });
    mapHead.append(el('p', { class: 'mapping-title' }, 'Check how columns match contact fields'));
    const statParts = [`${mappedCount} of ${mappings.length} matched`];
    if (preview.duplicateIndices.length > 0) statParts.push(plural(preview.duplicateIndices.length, 'duplicate'));
    if (preview.issues.length > 0) statParts.push(plural(preview.issues.length, 'warning'));
    mapHead.append(el('span', { class: 'mapping-stats' }, statParts.join(' · ')));
    workspace.append(mapHead);

    const mapList = el('div', { class: 'mapping-list' });
    mappings.forEach((m, idx) => {
      const rawVal = activeRow[m.sourceIndex] ?? '';
      const badRows = Array.from(sciRowsByCol.get(m.sourceIndex) ?? []).sort((a, b) => a - b);
      const rowIsBad = SCI_NOTATION_RE.test(rawVal.trim());
      const status = !m.targetField ? 'ignored' : rowIsBad ? 'warn' : 'mapped';

      const row = el('div', { class: 'mapping-row', 'data-status': status });

      const src = el('div');
      src.append(el('div', { class: 'col-source-name' }, m.sourceHeader));
      src.append(el('div', { class: 'col-source-sample' }, rawVal || '(empty)'));

      const conn = el('div', { class: 'mapping-connector', 'aria-hidden': 'true' });
      conn.append(el('div', { class: 'connector-line' }));

      const ctrls = el('div', { class: 'mapping-controls' });
      const fieldSel = el('select', { 'aria-label': `Match column ${m.sourceHeader} to contact field` });
      for (const optDef of FIELD_OPTIONS) {
        const opt = el('option', { value: optDef.value }, optDef.label);
        if ((m.targetField ?? '') === optDef.value) opt.selected = true;
        fieldSel.append(opt);
      }
      fieldSel.addEventListener('change', () => {
        const nextField = (fieldSel.value || null) as CanonicalFieldKey | null;
        mappings[idx] = {
          ...m,
          targetField: nextField,
          slotIndex: nextField ? Math.max(1, m.slotIndex || 1) : 0,
          autoDetected: false,
          confidence: nextField ? 'high' : 'none'
        };
        renderTabularWorkspace();
      });
      ctrls.append(fieldSel);

      if (m.targetField === 'phone' || m.targetField === 'email') {
        const typeSel = el('select', { 'aria-label': `Label for ${m.sourceHeader}` });
        const list = m.targetField === 'phone' ? PHONE_TYPES : EMAIL_TYPES;
        for (const [code, label] of list) {
          const opt = el('option', { value: code }, label);
          if ((m.typeLabel ?? list[0]![0]) === code) opt.selected = true;
          typeSel.append(opt);
        }
        typeSel.addEventListener('change', () => {
          mappings[idx] = { ...mappings[idx]!, typeLabel: typeSel.value };
          renderTabularWorkspace();
        });
        ctrls.append(typeSel);
      }

      const prev = el('div');
      if (m.targetField) {
        const plainLabel = friendlyTypeLabel(m.targetField, m.typeLabel);
        let noteSuffix = '';
        if (rowIsBad) {
          noteSuffix = ' — rounded number';
        } else if (badRows.length > 0) {
          noteSuffix = ` — check row ${badRows.slice(0, 3).join(', ')}`;
        }
        prev.append(el('div', { class: 'mapping-preview-label' }, `${plainLabel}${noteSuffix}`));
        prev.append(el('div', { class: 'mapping-preview-val' }, rawVal || '—'));
      } else {
        prev.append(el('div', { class: 'mapping-preview-label' }, 'Skipped'));
      }

      row.append(src, conn, ctrls, prev);
      mapList.append(row);
    });
    workspace.append(mapList);

    if (effectiveTabular.rows.length > 1) {
      const pager = el('div', { class: 'pager-row' });
      const prevBtn = el('button', { type: 'button', class: 'btn' }, 'Previous contact');
      prevBtn.disabled = rowCursor <= 0;
      prevBtn.addEventListener('click', () => {
        rowCursor = Math.max(0, rowCursor - 1);
        renderTabularWorkspace();
      });
      const info = el('span', {}, `Previewing ${(rowCursor + 1).toLocaleString()} of ${effectiveTabular.rows.length.toLocaleString()}`);
      const totalRows = effectiveTabular.rows.length;
      const nextBtn = el('button', { type: 'button', class: 'btn' }, 'Next contact');
      nextBtn.disabled = rowCursor >= totalRows - 1;
      nextBtn.addEventListener('click', () => {
        rowCursor = Math.min(totalRows - 1, rowCursor + 1);
        renderTabularWorkspace();
      });
      pager.append(prevBtn, info, nextBtn);
      workspace.append(pager);
    }

    // Clean up rows panel (duplicates + empty rows with preview & undo)
    if (dupIndices.length > 0 || emptyRows.length > 0) {
      const cleanup = el('div', { class: 'cleanup-box' });
      cleanup.append(el('p', { class: 'mapping-title' }, 'Clean up rows'));

      if (dupIndices.length > 0) {
        const dupRow = el('div', { class: 'cleanup-item' });
        const dupInfo = el('div', { class: 'cleanup-info' });
        if (removeDuplicates) {
          dupInfo.append(el('p', {}, `Removed ${plural(dupIndices.length, 'duplicate contact')} from the preview and download.`));
          const undoDup = el('button', { type: 'button', class: 'btn btn-sm' }, 'Undo duplicate removal');
          undoDup.addEventListener('click', () => {
            removeDuplicates = false;
            renderTabularWorkspace();
            announce(`Restored ${plural(dupIndices.length, 'duplicate contact')}.`);
          });
          dupRow.append(dupInfo, undoDup);
        } else {
          dupInfo.append(el('p', {}, `Found ${plural(dupIndices.length, 'duplicate contact')} (same phone number or email).`));
          const ul = el('ul', { class: 'cleanup-list' });
          for (const idx of dupIndices.slice(0, 8)) {
            const c = basePreview.contacts[idx];
            if (!c) continue;
            const detail = c.phones[0]?.value ?? c.emails[0]?.value ?? '';
            const dupNote = c.issues.find((i) => i.code === 'DUPLICATE_CONTACT')?.message ?? 'Possible duplicate';
            ul.append(el('li', {}, `Row ${c.sourceRow}: ${c.formattedName || '(no name)'}${detail ? ` (${detail})` : ''} — ${dupNote}`));
          }
          if (dupIndices.length > 8) {
            ul.append(el('li', {}, `...and ${dupIndices.length - 8} more.`));
          }
          dupInfo.append(ul);
          const rmDup = el('button', { type: 'button', class: 'btn btn-sm' }, `Remove ${plural(dupIndices.length, 'duplicate')}`);
          rmDup.addEventListener('click', () => {
            removeDuplicates = true;
            rowCursor = 0;
            renderTabularWorkspace();
            announce(`Removed ${plural(dupIndices.length, 'duplicate contact')}. Use Undo to restore.`);
          });
          dupRow.append(dupInfo, rmDup);
        }
        cleanup.append(dupRow);
      }

      if (emptyRows.length > 0) {
        const empRow = el('div', { class: 'cleanup-item' });
        const empInfo = el('div', { class: 'cleanup-info' });
        const previewNums = emptyRows.slice(0, 10).join(', ') + (emptyRows.length > 10 ? ', ...' : '');
        const rowWord = emptyRows.length === 1 ? 'row' : 'rows';
        if (keepEmptyRows) {
          empInfo.append(el('p', {}, `Keeping ${plural(emptyRows.length, 'empty row')} (${rowWord} ${previewNums}) in the preview and download.`));
          const rmEmp = el('button', { type: 'button', class: 'btn btn-sm' }, `Remove ${plural(emptyRows.length, 'empty row')}`);
          rmEmp.addEventListener('click', () => {
            keepEmptyRows = false;
            renderTabularWorkspace();
            announce(`Removed ${plural(emptyRows.length, 'empty row')}.`);
          });
          empRow.append(empInfo, rmEmp);
        } else {
          empInfo.append(el('p', {}, `Removed ${plural(emptyRows.length, 'empty row')} (${rowWord} ${previewNums}) so blank contact cards are not created.`));
          const undoEmp = el('button', { type: 'button', class: 'btn btn-sm' }, 'Undo empty-row removal');
          undoEmp.addEventListener('click', () => {
            keepEmptyRows = true;
            renderTabularWorkspace();
            announce(`Restored ${plural(emptyRows.length, 'empty row')}.`);
          });
          empRow.append(empInfo, undoEmp);
        }
        cleanup.append(empRow);
      }

      workspace.append(cleanup);
    }

    appendIssuesPanel(workspace, preview.issues);

    // 4. Download actions (Step 3)
    const actions = el('div', { class: 'action-footer' });
    const baseName = stripExt(effectiveTabular.fileName) || 'contacts';
    const dlSingle = el('button', { type: 'button', class: 'btn btn-primary' }, `Download ${baseName}.vcf`);
    dlSingle.disabled = mappedCount === 0 || effectiveTabular.rows.length === 0;
    dlSingle.addEventListener('click', () => triggerVCardExport('single', baseName, effectiveTabular));

    const dlZip = el('button', { type: 'button', class: 'btn' }, `Download ZIP (${plural(effectiveTabular.rows.length, 'card')})`);
    dlZip.disabled = mappedCount === 0 || effectiveTabular.rows.length === 0;
    dlZip.addEventListener('click', () => triggerVCardExport('zip', baseName, effectiveTabular));

    actions.append(dlSingle, dlZip);
    workspace.append(actions);

    const postDl = renderPostDownloadPanel();
    if (postDl) workspace.append(postDl);
  }

  function triggerVCardExport(exportMode: 'single' | 'zip', baseName: string, targetTabular: ParsedTabularFile): void {
    const jobId = nextJobId();
    activeJobId = jobId;
    showProgress(exportMode === 'zip' ? 'Packing ZIP file...' : 'Building contact file...', 0, 1);
    worker.postMessage({
      jobId,
      action: 'convert',
      payload: {
        kind: 'export-vcard',
        tabular: targetTabular,
        mappings,
        version: selectedVersion,
        mode: exportMode,
        baseName
      }
    });
  }

  function renderVCardWorkspace(): void {
    clear(workspace);
    const presetObj = EXPORT_PRESETS[selectedPreset];
    const activeColumns = presetObj.columns.filter((_, i) => selectedColIndices.has(i));
    const tablePreview = contactsToTable(contacts.slice(0, 5), activeColumns);

    // 1. Compact file summary bar
    const bar = el('div', { class: 'tool-bar' });
    const meta = el('div', { class: 'tool-meta' }, `${lastFileName} `);
    meta.append(el('span', {}, `(${plural(contacts.length, 'contact')})`));
    const changeBtn = el('button', { type: 'button', class: 'btn' }, 'Choose another file');
    changeBtn.addEventListener('click', resetTool);
    bar.append(meta, changeBtn);
    workspace.append(bar);

    // 2. Collapsed Advanced options (preset + 23 column checkboxes + format)
    const adv = el('details', { class: 'advanced-panel' });
    adv.append(
      el(
        'summary',
        {},
        `Advanced options (${activeColumns.length} of ${presetObj.columns.length} columns · ${exportFormat.toUpperCase()})`
      )
    );

    const controls = el('div', { class: 'control-row' });
    const presetWrap = el('div', { class: 'field' });
    const presetId = `${mode}-preset`;
    presetWrap.append(el('label', { for: presetId }, 'Column layout'));
    const presetSel = el('select', { id: presetId });
    for (const p of Object.values(EXPORT_PRESETS)) {
      const opt = el('option', { value: p.id }, p.label);
      if (p.id === selectedPreset) opt.selected = true;
      presetSel.append(opt);
    }
    presetSel.addEventListener('change', () => {
      selectedPreset = presetSel.value as ExportPresetProfile['id'];
      selectedColIndices = new Set(EXPORT_PRESETS[selectedPreset].columns.map((_, i) => i));
      renderVCardWorkspace();
    });
    presetWrap.append(presetSel);

    const fmtWrap = el('div', { class: 'field' });
    const fmtId = `${mode}-fmt`;
    fmtWrap.append(el('label', { for: fmtId }, 'Save as'));
    const fmtSel = el('select', { id: fmtId });
    for (const [val, label] of [
      ['csv', 'CSV (.csv)'],
      ['xlsx', 'Excel (.xlsx — keeps leading zeros)']
    ] as const) {
      const opt = el('option', { value: val }, label);
      if (val === exportFormat) opt.selected = true;
      fmtSel.append(opt);
    }
    fmtSel.addEventListener('change', () => {
      exportFormat = fmtSel.value as 'csv' | 'xlsx';
      renderVCardWorkspace();
    });
    fmtWrap.append(fmtSel);
    controls.append(presetWrap, fmtWrap);
    adv.append(controls);

    if (presetObj.status === 'TODO-VERIFY') {
      adv.append(
        el(
          'p',
          { class: 'notice' },
          'These column names still need a fresh check against the latest app export. Look at the preview table below before importing.'
        )
      );
    }

    const picker = el('div', { class: 'picker-grid' });
    presetObj.columns.forEach((col, i) => {
      const lbl = el('label', { class: 'picker-item' });
      const cb = el('input', { type: 'checkbox' });
      cb.checked = selectedColIndices.has(i);
      cb.addEventListener('change', () => {
        if (cb.checked) selectedColIndices.add(i);
        else selectedColIndices.delete(i);
        renderVCardWorkspace();
      });
      lbl.append(cb, el('span', {}, col.header));
      picker.append(lbl);
    });
    adv.append(picker);
    workspace.append(adv);

    // 3. Preview table (first 5 rows, clean and right above Download)
    const previewWrap = el('div', { class: 'preview-wrap' });
    previewWrap.append(
      el(
        'p',
        { class: 'mapping-title' },
        `Preview (first ${Math.min(5, contacts.length)} of ${plural(contacts.length, 'contact')})`
      )
    );
    const scroll = el('div', { class: 'table-scroll' });
    const table = el('table');
    const thead = el('thead');
    const hrow = el('tr');
    for (const h of tablePreview.headers) hrow.append(el('th', {}, h));
    thead.append(hrow);
    const tbody = el('tbody');
    for (const row of tablePreview.rows) {
      const tr = el('tr');
      for (const cell of row) tr.append(el('td', {}, cell));
      tbody.append(tr);
    }
    table.append(thead, tbody);
    scroll.append(table);
    previewWrap.append(scroll);
    workspace.append(previewWrap);

    appendIssuesPanel(workspace, [...vcardIssues, ...tablePreview.issues]);

    // 4. Download actions (Step 3)
    const actions = el('div', { class: 'action-footer' });
    const baseName = stripExt(lastFileName) || 'contacts';
    const dlPrimary = el(
      'button',
      { type: 'button', class: 'btn btn-primary' },
      exportFormat === 'xlsx' ? `Download ${baseName}.xlsx` : `Download ${baseName}.csv`
    );
    dlPrimary.disabled = activeColumns.length === 0;
    dlPrimary.addEventListener('click', () => triggerTableExport(activeColumns, exportFormat, baseName));

    const altFmt: 'csv' | 'xlsx' = exportFormat === 'xlsx' ? 'csv' : 'xlsx';
    const dlAlt = el(
      'button',
      { type: 'button', class: 'btn' },
      altFmt === 'xlsx' ? 'Also save as Excel (.xlsx)' : 'Also save as CSV (.csv)'
    );
    dlAlt.disabled = activeColumns.length === 0;
    dlAlt.addEventListener('click', () => triggerTableExport(activeColumns, altFmt, baseName));

    actions.append(dlPrimary, dlAlt);
    workspace.append(actions);

    const postDl = renderPostDownloadPanel();
    if (postDl) workspace.append(postDl);
  }

  function triggerTableExport(
    customColumns: ExportPresetProfile['columns'],
    format: 'csv' | 'xlsx',
    baseName: string
  ): void {
    const jobId = nextJobId();
    activeJobId = jobId;
    showProgress(`Building .${format} file...`, 0, 1);
    worker.postMessage({
      jobId,
      action: 'convert',
      payload: {
        kind: 'export-table',
        contacts,
        preset: selectedPreset,
        customColumns,
        format,
        baseName
      }
    });
  }

  function appendIssuesPanel(parent: HTMLElement, issues: readonly ConversionIssue[]): void {
    if (issues.length === 0) return;
    const details = el('details', { class: 'issues-panel' });
    const summary = el('summary', {}, `${plural(issues.length, 'warning')} to check before importing`);
    const list = el('ul', { class: 'issues-list' });
    for (const issue of issues.slice(0, 25)) {
      const prefix = issue.rowIndex !== null ? `Row ${issue.rowIndex}: ` : '';
      list.append(el('li', {}, `${prefix}${friendlyIssueMessage(issue)}`));
    }
    if (issues.length > 25) {
      list.append(el('li', {}, `...and ${issues.length - 25} more.`));
    }
    details.append(summary, list);
    parent.append(details);
  }

  function delimiterLabel(d: CsvDelimiter): string {
    if (d === '\t') return 'Tab';
    if (d === ';') return 'Semicolon';
    if (d === '|') return 'Pipe';
    return 'Comma';
  }

  root.addEventListener('zixtool:load-file', (e) => {
    const file = (e as CustomEvent<File>).detail;
    if (file) void handleFile(file);
  });

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (file) void handleFile(file);
  });

  sampleBtn.addEventListener('click', loadSample);

  cancelBtn.addEventListener('click', () => {
    if (activeJobId) {
      worker.postMessage({ jobId: activeJobId, action: 'cancel' });
    }
  });

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.setAttribute('data-drag', 'true');
  });
  dropzone.addEventListener('dragleave', () => {
    dropzone.setAttribute('data-drag', 'false');
  });
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.setAttribute('data-drag', 'false');
    const file = e.dataTransfer?.files?.[0];
    if (file) void handleFile(file);
  });

  if (initialFile) {
    void handleFile(initialFile);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll<HTMLElement>('[data-contacts-tool]').forEach((node) => mountContactsTool(node));
});
