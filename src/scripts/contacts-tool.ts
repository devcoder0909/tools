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

const FIELD_OPTIONS: readonly { value: CanonicalFieldKey | ''; label: string; group: string }[] = [
  { value: '', label: 'Do not import', group: '' },
  { value: 'formattedName', label: 'Full name (FN)', group: 'Name' },
  { value: 'givenName', label: 'First name (N)', group: 'Name' },
  { value: 'additionalName', label: 'Middle name (N)', group: 'Name' },
  { value: 'familyName', label: 'Last name (N)', group: 'Name' },
  { value: 'prefix', label: 'Prefix (N)', group: 'Name' },
  { value: 'suffix', label: 'Suffix (N)', group: 'Name' },
  { value: 'nickname', label: 'Nickname', group: 'Name' },
  { value: 'phone', label: 'Phone (TEL)', group: 'Contact' },
  { value: 'email', label: 'Email (EMAIL)', group: 'Contact' },
  { value: 'organization', label: 'Organization (ORG)', group: 'Work' },
  { value: 'title', label: 'Job title (TITLE)', group: 'Work' },
  { value: 'role', label: 'Role (ROLE)', group: 'Work' },
  { value: 'addressStreet', label: 'Street (ADR)', group: 'Address' },
  { value: 'addressExtended', label: 'Address line 2', group: 'Address' },
  { value: 'addressPoBox', label: 'PO box (ADR)', group: 'Address' },
  { value: 'addressLocality', label: 'City (ADR)', group: 'Address' },
  { value: 'addressRegion', label: 'State / region', group: 'Address' },
  { value: 'addressPostalCode', label: 'Postal code', group: 'Address' },
  { value: 'addressCountry', label: 'Country (ADR)', group: 'Address' },
  { value: 'addressFull', label: 'Full address', group: 'Address' },
  { value: 'url', label: 'Website (URL)', group: 'More' },
  { value: 'birthday', label: 'Birthday (BDAY)', group: 'More' },
  { value: 'anniversary', label: 'Anniversary', group: 'More' },
  { value: 'notes', label: 'Notes (NOTE)', group: 'More' },
  { value: 'categories', label: 'Categories', group: 'More' }
];

const PHONE_TYPES = ['CELL', 'WORK', 'HOME', 'FAX', 'OTHER'];
const EMAIL_TYPES = ['HOME', 'WORK', 'INTERNET'];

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

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function stripExt(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(0, dot) : name;
}

function initContactsTool(root: HTMLElement): void {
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

  // Bind DOM refs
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

  function announce(msg: string): void {
    statusRegion.textContent = msg;
  }

  function showError(msg: string): void {
    errorBox.hidden = false;
    errorBox.textContent = msg;
    announce(msg);
  }

  function clearError(): void {
    errorBox.hidden = true;
    errorBox.textContent = '';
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
        `Processing ${msg.progress.current.toLocaleString()} / ${msg.progress.total.toLocaleString()}...`,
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
      showError(msg.error ?? 'Could not process this file.');
      return;
    }

    if (msg.type === 'result' && msg.data) {
      const data = msg.data as Record<string, unknown>;
      if (data.kind === 'tabular') {
        tabular = data.tabular as ParsedTabularFile;
        mappings = data.mappings as ColumnMapping[];
        rowCursor = 0;

        const fatal = tabular.issues.find((i) => i.severity === 'error');
        if (fatal) {
          workspace.hidden = true;
          dropzone.hidden = false;
          showError(fatal.message);
          return;
        }
        clearError();
        dropzone.hidden = true;
        workspace.hidden = false;
        renderTabularWorkspace();
        announce(`Loaded ${tabular.rows.length} contacts from ${tabular.fileName}.`);
      } else if (data.kind === 'vcard') {
        contacts = data.contacts as ContactRecord[];
        vcardIssues = data.issues as ConversionIssue[];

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
          showError('No vCard contacts (BEGIN:VCARD ... END:VCARD) were found in this file.');
          return;
        }
        clearError();
        dropzone.hidden = true;
        workspace.hidden = false;
        renderVCardWorkspace();
        announce(`Loaded ${contacts.length} contacts from ${lastFileName}.`);
      } else if (data.kind === 'download') {
        sendDownload(
          data.buffer as ArrayBuffer,
          data.mime as string,
          data.fileName as string
        );
        const count = data.count as number;
        const neutralized = (data.neutralizedCount as number | undefined) ?? 0;
        const extra = neutralized > 0 ? ` ${neutralized} formula-like cell(s) neutralised.` : '';
        announce(`Downloaded ${data.fileName} (${count} contacts).${extra}`);
      }
    }
  });

  function startParseBytes(fileName: string, buffer: ArrayBuffer): void {
    clearError();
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
    tabular = null;
    contacts = [];
    mappings = [];
    lastFileBytes = null;
    fileInput.value = '';
    workspace.hidden = true;
    dropzone.hidden = false;
    clear(workspace);
    announce('Cleared. Ready for a new file.');
  }

  function reparseIfLoaded(): void {
    if (!lastFileBytes) return;
    startParseBytes(lastFileName, lastFileBytes);
  }

  function renderTabularWorkspace(): void {
    if (!tabular) return;
    clear(workspace);

    const preview = rowsToContacts(tabular, mappings);
    const activeRow = tabular.rows[rowCursor] ?? [];

    // 1. File summary bar
    const bar = el('div', { class: 'tool-bar' });
    const meta = el('div', { class: 'tool-meta' }, `${tabular.fileName} `);
    meta.append(
      el(
        'span',
        {},
        `(${tabular.rows.length.toLocaleString()} contacts · ${formatBytes(tabular.byteLength)} · ${tabular.detectedEncoding}${tabular.format === 'xlsx' ? '' : ` · ${delimiterLabel(tabular.detectedDelimiter)}`})`
      )
    );
    const changeBtn = el('button', { type: 'button', class: 'btn' }, 'Choose another file');
    changeBtn.addEventListener('click', resetTool);
    bar.append(meta, changeBtn);
    workspace.append(bar);

    // 2. Overrides + output version controls
    const controls = el('div', { class: 'control-row' });
    if (tabular.format === 'xlsx' && tabular.sheetNames && tabular.sheetNames.length > 1) {
      const sheetWrap = el('div', { class: 'field' });
      const sheetId = `${mode}-sheet`;
      sheetWrap.append(el('label', { for: sheetId }, 'Worksheet'));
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
      controls.append(sheetWrap);
    } else if (tabular.format !== 'xlsx') {
      const encWrap = el('div', { class: 'field' });
      const encId = `${mode}-enc`;
      encWrap.append(el('label', { for: encId }, 'Encoding'));
      const encSel = el('select', { id: encId });
      for (const [val, label] of [
        ['', `Auto (${tabular.detectedEncoding})`],
        ['utf-8', 'UTF-8'],
        ['utf-16le', 'UTF-16 LE'],
        ['windows-1252', 'Windows-1252']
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
      delimWrap.append(el('label', { for: delimId }, 'Delimiter'));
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
    verWrap.append(el('label', { for: verId }, 'Output vCard version'));
    const verSel = el('select', { id: verId });
    for (const [val, label] of [
      ['3.0', 'vCard 3.0 (recommended)'],
      ['4.0', 'vCard 4.0 (RFC 6350)'],
      ['2.1', 'vCard 2.1 (legacy / Quoted-Printable)']
    ] as const) {
      const opt = el('option', { value: val }, label);
      if (val === selectedVersion) opt.selected = true;
      verSel.append(opt);
    }
    verSel.addEventListener('change', () => {
      selectedVersion = verSel.value as VCardVersion;
    });
    verWrap.append(verSel);
    controls.append(verWrap);
    workspace.append(controls);

    // 3. Signature live field-mapping view
    const mappedCount = mappings.filter((m) => m.targetField !== null).length;
    const sciWarnings = preview.issues.filter((i) => i.code === 'SCIENTIFIC_NOTATION');
    const warnCols = new Set(sciWarnings.map((i) => i.columnIndex).filter((x): x is number => x !== undefined));

    const mapHead = el('div', { class: 'mapping-head' });
    mapHead.append(el('p', { class: 'mapping-title' }, 'Live field mapping'));
    mapHead.append(
      el(
        'span',
        { class: 'mapping-stats' },
        `${mappedCount} of ${mappings.length} columns mapped · ${preview.duplicateIndices.length} duplicate(s) · ${preview.issues.length} notice(s)`
      )
    );
    workspace.append(mapHead);

    const mapList = el('div', { class: 'mapping-list' });
    mappings.forEach((m, idx) => {
      const rawVal = activeRow[m.sourceIndex] ?? '';
      const isWarn = warnCols.has(m.sourceIndex);
      const status = !m.targetField ? 'ignored' : isWarn ? 'warn' : 'mapped';

      const row = el('div', { class: 'mapping-row', 'data-status': status });

      const src = el('div');
      src.append(el('div', { class: 'col-source-name' }, m.sourceHeader));
      src.append(el('div', { class: 'col-source-sample' }, rawVal || '(empty)'));

      const conn = el('div', { class: 'mapping-connector', 'aria-hidden': 'true' });
      conn.append(el('div', { class: 'connector-line' }));

      const ctrls = el('div', { class: 'mapping-controls' });
      const fieldSel = el('select', { 'aria-label': `Map column ${m.sourceHeader} to contact field` });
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
        const typeSel = el('select', { 'aria-label': `Type for ${m.sourceHeader}` });
        const list = m.targetField === 'phone' ? PHONE_TYPES : EMAIL_TYPES;
        for (const t of list) {
          const opt = el('option', { value: t }, t);
          if ((m.typeLabel ?? list[0]) === t) opt.selected = true;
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
        const labelText =
          m.targetField === 'phone'
            ? `TEL;TYPE=${m.typeLabel ?? 'CELL'}`
            : m.targetField === 'email'
              ? `EMAIL;TYPE=${m.typeLabel ?? 'HOME'}`
              : m.targetField;
        prev.append(el('div', { class: 'mapping-preview-label' }, isWarn ? `${labelText} (scientific notation)` : labelText));
        prev.append(el('div', { class: 'mapping-preview-val' }, rawVal || '—'));
      } else {
        prev.append(el('div', { class: 'mapping-preview-label' }, 'Skipped'));
      }

      row.append(src, conn, ctrls, prev);
      mapList.append(row);
    });
    workspace.append(mapList);

    // 4. Pager through contacts
    if (tabular.rows.length > 1) {
      const pager = el('div', { class: 'pager-row' });
      const prevBtn = el('button', { type: 'button', class: 'btn' }, 'Previous row');
      prevBtn.disabled = rowCursor <= 0;
      prevBtn.addEventListener('click', () => {
        rowCursor = Math.max(0, rowCursor - 1);
        renderTabularWorkspace();
      });
      const info = el('span', {}, `Previewing contact ${(rowCursor + 1).toLocaleString()} of ${tabular.rows.length.toLocaleString()}`);
      const totalRows = tabular.rows.length;
      const nextBtn = el('button', { type: 'button', class: 'btn' }, 'Next row');
      nextBtn.disabled = rowCursor >= totalRows - 1;
      nextBtn.addEventListener('click', () => {
        rowCursor = Math.min(totalRows - 1, rowCursor + 1);
        renderTabularWorkspace();
      });
      pager.append(prevBtn, info, nextBtn);
      workspace.append(pager);
    }

    // 5. Issues summary
    appendIssuesPanel(workspace, preview.issues);

    // 6. Download actions
    const actions = el('div', { class: 'action-footer' });
    const baseName = stripExt(tabular.fileName) || 'contacts';
    const dlSingle = el('button', { type: 'button', class: 'btn btn-primary' }, `Download ${baseName}.vcf`);
    dlSingle.disabled = mappedCount === 0;
    dlSingle.addEventListener('click', () => triggerVCardExport('single', baseName));

    const dlZip = el('button', { type: 'button', class: 'btn' }, `Download ZIP (${tabular.rows.length.toLocaleString()} cards)`);
    dlZip.disabled = mappedCount === 0;
    dlZip.addEventListener('click', () => triggerVCardExport('zip', baseName));

    actions.append(dlSingle, dlZip);
    workspace.append(actions);
  }

  function triggerVCardExport(exportMode: 'single' | 'zip', baseName: string): void {
    if (!tabular) return;
    const jobId = nextJobId();
    activeJobId = jobId;
    showProgress(exportMode === 'zip' ? 'Packing ZIP of individual vCards...' : 'Building .vcf file...', 0, 1);
    worker.postMessage({
      jobId,
      action: 'convert',
      payload: {
        kind: 'export-vcard',
        tabular,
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

    // 1. File summary bar
    const bar = el('div', { class: 'tool-bar' });
    const meta = el('div', { class: 'tool-meta' }, `${lastFileName} `);
    meta.append(el('span', {}, `(${contacts.length.toLocaleString()} contacts loaded)`));
    const changeBtn = el('button', { type: 'button', class: 'btn' }, 'Choose another file');
    changeBtn.addEventListener('click', resetTool);
    bar.append(meta, changeBtn);
    workspace.append(bar);

    // 2. Preset & output format controls
    const controls = el('div', { class: 'control-row' });

    const presetWrap = el('div', { class: 'field' });
    const presetId = `${mode}-preset`;
    presetWrap.append(el('label', { for: presetId }, 'Column preset'));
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
    fmtWrap.append(el('label', { for: fmtId }, 'Download format'));
    const fmtSel = el('select', { id: fmtId });
    for (const [val, label] of [
      ['csv', 'CSV (.csv — UTF-8)'],
      ['xlsx', 'Excel (.xlsx — phones kept as text)']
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
    workspace.append(controls);

    if (presetObj.status === 'TODO-VERIFY') {
      const note = el(
        'p',
        { class: 'notice' },
        'These preset headers match documented common names, but live verification against the current app export is pending. Confirm columns in the preview below before importing.'
      );
      workspace.append(note);
    }

    // 3. Column picker
    const mapHead = el('div', { class: 'mapping-head' });
    mapHead.append(el('p', { class: 'mapping-title' }, 'Select columns to export'));
    mapHead.append(el('span', { class: 'mapping-stats' }, `${activeColumns.length} of ${presetObj.columns.length} columns selected`));
    workspace.append(mapHead);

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
    workspace.append(picker);

    // 4. Preview table (first 5 rows)
    const previewWrap = el('div', { class: 'preview-wrap' });
    previewWrap.append(el('p', { class: 'mapping-title' }, `Preview (first ${Math.min(5, contacts.length)} of ${contacts.length.toLocaleString()} contacts)`));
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

    // 5. Issues
    appendIssuesPanel(workspace, [...vcardIssues, ...tablePreview.issues]);

    // 6. Download actions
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
      altFmt === 'xlsx' ? 'Also download as .xlsx' : 'Also download as .csv'
    );
    dlAlt.disabled = activeColumns.length === 0;
    dlAlt.addEventListener('click', () => triggerTableExport(activeColumns, altFmt, baseName));

    actions.append(dlPrimary, dlAlt);
    workspace.append(actions);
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
    const summary = el('summary', {}, `${issues.length} notice(s) to review before importing`);
    const list = el('ul', { class: 'issues-list' });
    for (const issue of issues.slice(0, 25)) {
      const prefix = issue.rowIndex !== null ? `Row ${issue.rowIndex}: ` : '';
      list.append(el('li', {}, `${prefix}${issue.message}`));
    }
    if (issues.length > 25) {
      list.append(el('li', {}, `...and ${issues.length - 25} more notice(s).`));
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

  // Event bindings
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
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll<HTMLElement>('[data-contacts-tool]').forEach(initContactsTool);
});
