import { inspectUntrustedHtml } from '../parsers/sanitize.ts';
import type {
  DatInspectionResult,
  ParsedEmail,
  SafeAttachment,
  TnefContainer,
  WorkerResponse
} from '../parsers/types.ts';

type AttachmentMode = 'winmail-dat-opener' | 'eml-viewer' | 'dat-file-opener';

const SAFE_INLINE_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp']);

interface ViewEntry {
  kind: 'tnef' | 'eml' | 'dat';
  fileName: string;
  byteLength: number;
  tnef?: TnefContainer;
  eml?: ParsedEmail;
  dat?: DatInspectionResult;
  activeTab: string;
  bodyFormat: 'html' | 'plain' | 'rtf';
}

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

function bytesToDataUri(bytes: Uint8Array, mime: string): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return `data:${mime};base64,${btoa(binary)}`;
}

function friendlyDatLabel(kind: string): string {
  const labels: Record<string, string> = {
    tnef: 'Outlook email attachment',
    plain_text: 'Plain text file',
    vcf: 'Contact card file (.vcf)',
    ics: 'Calendar invite (.ics)',
    eml: 'Email message (.eml)',
    genomics_vcf: 'DNA/genetics file (not supported)',
    pdf: 'PDF document',
    png: 'PNG image',
    jpeg: 'JPEG image',
    gif: 'GIF image',
    zip: 'ZIP archive',
    gzip: 'GZIP archive',
    sqlite: 'SQLite database',
    unknown_binary: 'Unknown file type'
  };
  return labels[kind] ?? kind.replace(/_/g, ' ');
}

function friendlyAttachmentError(raw: string): { text: string; linkHref?: string; linkLabel?: string } {
  const lower = raw.toLowerCase();
  if (lower.includes('magic signature') || lower.includes('not a valid winmail.dat')) {
    return {
      text: 'This file is not an Outlook winmail.dat attachment (it does not start with the Outlook header). Check what kind of file it really is with the DAT file opener.',
      linkHref: '/dat-file-opener/',
      linkLabel: 'Open DAT file opener'
    };
  }
  if (lower.includes('empty')) {
    return {
      text: 'This file is empty (0 bytes), so there is nothing to show. Download or save it again from your email app and check that its size is above 0 bytes.'
    };
  }
  if (lower.includes('cut off') || lower.includes('incomplete') || lower.includes('truncated')) {
    return {
      text: `${raw} Email apps sometimes cut off attachments when forwarding messages.`
    };
  }
  if (lower.includes('exceeds') && lower.includes('limit')) {
    return {
      text: `${raw} Larger files cannot be opened safely in a browser tab (limit: 50 MB). Try a desktop viewer on your computer instead.`
    };
  }
  return {
    text: `${raw} Try downloading the attachment again from your email app and opening it here.`
  };
}

/**
 * Sanitises untrusted email HTML using an inert DOMParser document, then wraps it with a
 * strict meta CSP. Output is ALWAYS placed inside <iframe sandbox="" referrerpolicy="no-referrer">.
 */
function buildSandboxedSrcdoc(
  rawHtml: string,
  inlineImages: Record<string, SafeAttachment>
): { srcdoc: string; blockedRemoteCount: number; strippedActiveCount: number } {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');
  let blockedRemoteCount = 0;
  let strippedActiveCount = 0;

  for (const selector of ['script', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'base', 'link', 'form', 'meta']) {
    const found = doc.querySelectorAll(selector);
    strippedActiveCount += found.length;
    found.forEach((n) => n.remove());
  }

  const cidLookup = new Map<string, SafeAttachment>();
  for (const [k, att] of Object.entries(inlineImages)) {
    const cleanKey = k.replace(/^<|>$/g, '').toLowerCase();
    if (SAFE_INLINE_IMAGE_MIMES.has(att.mimeType.toLowerCase())) {
      cidLookup.set(cleanKey, att);
    }
  }

  // Replace blocked remote <img> tags with plain text note so users do not see broken icons.
  doc.querySelectorAll('img').forEach((img) => {
    const src = (img.getAttribute('src') ?? '').trim();
    if (/^(https?:)?\/\//i.test(src)) {
      blockedRemoteCount++;
      const note = doc.createElement('span');
      note.textContent = '[Image blocked for privacy]';
      img.replaceWith(note);
    }
  });

  doc.querySelectorAll('*').forEach((node) => {
    for (const attr of Array.from(node.attributes)) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim();

      if (name.startsWith('on')) {
        node.removeAttribute(attr.name);
        strippedActiveCount++;
        continue;
      }

      if (name === 'style') {
        node.removeAttribute(attr.name);
        continue;
      }

      if (name === 'src' || name === 'poster' || name === 'background' || name === 'srcset') {
        if (/^cid:/i.test(val)) {
          const cidKey = val.slice(4).replace(/^<|>$/g, '').toLowerCase();
          const att = cidLookup.get(cidKey);
          if (att) {
            node.setAttribute(attr.name, bytesToDataUri(att.data, att.mimeType.toLowerCase()));
          } else {
            node.removeAttribute(attr.name);
          }
        } else if (/^data:image\/(png|jpeg|gif|webp);base64,/i.test(val)) {
          // Keep safe raster data URIs.
        } else if (/^(https?:)?\/\//i.test(val)) {
          node.removeAttribute(attr.name);
          blockedRemoteCount++;
        } else {
          node.removeAttribute(attr.name);
        }
        continue;
      }

      if ((name === 'href' || name === 'xlink:href' || name === 'action') && /^\s*(javascript|vbscript|data):/i.test(val)) {
        node.removeAttribute(attr.name);
        strippedActiveCount++;
      } else if (name === 'href') {
        node.setAttribute('rel', 'noopener noreferrer');
        node.setAttribute('target', '_blank');
      }
    }
  });

  doc.querySelectorAll('style').forEach((n) => n.remove());

  const metaCsp =
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; font-src \'none\'; media-src \'none\'; object-src \'none\'; base-uri \'none\'; form-action \'none\'">';
  const bodyHtml = doc.body ? doc.body.innerHTML : '';
  const srcdoc = `<!doctype html><html lang="en"><head><meta charset="utf-8">${metaCsp}<title>Email preview</title></head><body>${bodyHtml}</body></html>`;
  return { srcdoc, blockedRemoteCount, strippedActiveCount };
}

export function mountAttachmentTool(root: HTMLElement, initialFile?: File): void {
  if (root.dataset.mounted === 'true') {
    if (initialFile) {
      root.dispatchEvent(new CustomEvent('zixtool:load-file', { detail: initialFile }));
    }
    return;
  }
  root.dataset.mounted = 'true';

  const mode = root.dataset.toolMode as AttachmentMode;
  const worker = new Worker(new URL('../workers/attachment-worker.ts', import.meta.url), {
    type: 'module'
  });

  let jobCounter = 0;
  let activeJobId: string | null = null;
  let pushNested = false;
  let lastSavedNote: string | null = null;
  const viewStack: ViewEntry[] = [];

  const dropzone = root.querySelector<HTMLElement>('[data-dropzone]')!;
  const fileInput = root.querySelector<HTMLInputElement>('[data-file-input]')!;
  const sampleBtn = root.querySelector<HTMLButtonElement>('[data-sample-btn]')!;
  const workspace = root.querySelector<HTMLElement>('[data-workspace]')!;
  const statusRegion = root.querySelector<HTMLElement>('[data-status]')!;
  const errorBox = root.querySelector<HTMLElement>('[data-error-box]')!;
  const progressBox = root.querySelector<HTMLElement>('[data-progress-box]')!;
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
    const info = friendlyAttachmentError(rawMsg);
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

  function showProgress(label: string): void {
    progressBox.hidden = false;
    progressLabel.textContent = label;
  }

  function hideProgress(): void {
    progressBox.hidden = true;
  }

  function nextJobId(): string {
    jobCounter++;
    return `att-job-${jobCounter}`;
  }

  function downloadBytes(data: Uint8Array | ArrayBuffer, mime: string, fileName: string, count = 1): void {
    const buf =
      data instanceof ArrayBuffer
        ? data
        : data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
    const blob = new Blob([buf as ArrayBuffer], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    lastSavedNote = `Saved ${fileName} (${plural(count, 'file')}). Check unfamiliar attachments before opening them on your device.`;
    setStep(3);
    renderCurrent();
    announce(`Saved ${fileName}.`);
  }

  function resetTool(): void {
    if (activeJobId) {
      worker.postMessage({ jobId: activeJobId, action: 'cancel' });
      activeJobId = null;
    }
    pushNested = false;
    lastSavedNote = null;
    viewStack.length = 0;
    fileInput.value = '';
    hideProgress();
    clearError();
    workspace.hidden = true;
    dropzone.hidden = false;
    setStep(1);
    clear(workspace);
    announce('Cleared. Ready for a new file.');
  }

  function defaultBodyFormat(html?: string, plain?: string, rtf?: string): 'html' | 'plain' | 'rtf' {
    if (html) return 'html';
    if (plain) return 'plain';
    if (rtf) return 'rtf';
    return 'plain';
  }

  worker.addEventListener('message', (event: MessageEvent<WorkerResponse>) => {
    const msg = event.data;
    if (msg.jobId !== activeJobId) return;

    hideProgress();
    activeJobId = null;

    if (msg.type === 'cancelled') {
      pushNested = false;
      announce('Cancelled.');
      return;
    }

    if (msg.type === 'error') {
      pushNested = false;
      showError(msg.error ?? 'Could not read this file.');
      return;
    }

    if (msg.type === 'result' && msg.data) {
      const data = msg.data as Record<string, unknown>;
      if (data.kind === 'download') {
        downloadBytes(
          data.buffer as ArrayBuffer,
          data.mime as string,
          data.fileName as string,
          data.count as number
        );
        return;
      }

      const fileName = data.fileName as string;
      const byteLength = data.byteLength as number;
      let entry: ViewEntry;

      if (data.kind === 'tnef') {
        const tnef = data.tnef as TnefContainer;
        const fatal = tnef.issues.find((i) => i.severity === 'error');
        if (fatal) {
          pushNested = false;
          showError(fatal.message);
          return;
        }
        entry = {
          kind: 'tnef',
          fileName,
          byteLength,
          tnef,
          activeTab: 'body',
          bodyFormat: defaultBodyFormat(tnef.bodyHtml, tnef.bodyPlain, tnef.bodyRtf?.rawRtf)
        };
      } else if (data.kind === 'eml') {
        const eml = data.eml as ParsedEmail;
        const fatal = eml.issues.find((i) => i.severity === 'error');
        if (fatal) {
          pushNested = false;
          showError(fatal.message);
          return;
        }
        entry = {
          kind: 'eml',
          fileName,
          byteLength,
          eml,
          activeTab: 'body',
          bodyFormat: defaultBodyFormat(eml.bodyHtml, eml.bodyPlain)
        };
      } else {
        const dat = data.dat as DatInspectionResult;
        entry = {
          kind: 'dat',
          fileName,
          byteLength,
          dat,
          activeTab: dat.tnef?.validSignature ? 'body' : 'details',
          bodyFormat: defaultBodyFormat(dat.tnef?.bodyHtml, dat.tnef?.bodyPlain, dat.tnef?.bodyRtf?.rawRtf)
        };
      }

      if (!pushNested) viewStack.length = 0;
      pushNested = false;
      lastSavedNote = null;
      viewStack.push(entry);

      clearError();
      dropzone.hidden = true;
      workspace.hidden = false;
      setStep(2);
      renderCurrent();
      announce(`Opened ${fileName}.`);
    }
  });

  function startFile(fileName: string, buffer: ArrayBuffer, asNestedTnef = false): void {
    clearError();
    if (buffer.byteLength === 0) {
      showError('This file is empty.');
      return;
    }
    pushNested = asNestedTnef;
    const jobId = nextJobId();
    activeJobId = jobId;
    showProgress(`Reading ${fileName}...`);

    const copy = buffer.slice(0);
    const kind = asNestedTnef
      ? 'parse-tnef'
      : mode === 'winmail-dat-opener'
        ? 'parse-tnef'
        : mode === 'eml-viewer'
          ? 'parse-eml'
          : 'inspect-dat';

    worker.postMessage({ jobId, action: 'inspect', payload: { kind, fileName, buffer: copy } }, [copy]);
  }

  async function handleFile(file: File): Promise<void> {
    const buffer = await file.arrayBuffer();
    startFile(file.name, buffer, false);
  }

  function loadSample(): void {
    clearError();
    pushNested = false;
    const jobId = nextJobId();
    activeJobId = jobId;
    showProgress('Loading sample file...');
    worker.postMessage({ jobId, action: 'inspect', payload: { kind: 'load-sample', mode } });
  }

  function renderCurrent(): void {
    const entry = viewStack[viewStack.length - 1];
    if (!entry) return;
    clear(workspace);

    const tnefObj = entry.kind === 'tnef' ? entry.tnef : entry.kind === 'dat' ? entry.dat?.tnef : undefined;
    const emlObj = entry.kind === 'eml' ? entry.eml : undefined;
    const datObj = entry.kind === 'dat' ? entry.dat : undefined;

    const verdictStatus =
      tnefObj?.validSignature || emlObj || datObj?.detectedKind === 'plain_text' || datObj?.detectedKind === 'vcf' || datObj?.detectedKind === 'ics' || datObj?.detectedKind === 'eml'
        ? 'ok'
        : 'warn';

    const bar = el('div', { class: 'tool-bar' });
    const left = el('div', { class: 'verdict-group' });
    if (viewStack.length > 1) {
      const backBtn = el('button', { type: 'button', class: 'btn' }, 'Back to email');
      backBtn.addEventListener('click', () => {
        viewStack.pop();
        lastSavedNote = null;
        renderCurrent();
      });
      left.append(backBtn);
    }

    const badgeText = tnefObj?.validSignature
      ? 'Outlook attachment'
      : emlObj
        ? 'Email ready'
        : datObj
          ? friendlyDatLabel(datObj.detectedKind)
          : 'Ready';

    left.append(el('span', { class: verdictStatus === 'ok' ? 'verdict-badge verdict-ok' : 'verdict-badge verdict-warn' }, badgeText));
    const fileLabel = el('span', { class: 'tool-meta' }, `${entry.fileName} `);
    fileLabel.append(el('span', {}, `(${formatBytes(entry.byteLength)})`));
    left.append(fileLabel);

    const resetBtn = el('button', { type: 'button', class: 'btn' }, 'Open another file');
    resetBtn.addEventListener('click', resetTool);
    bar.append(left, resetBtn);
    workspace.append(bar);

    // Honest banner for non-Outlook .dat files
    if (datObj && !datObj.tnef?.validSignature) {
      const cls = datObj.detectedKind === 'genomics_vcf' ? 'notice notice-error' : datObj.detectedKind === 'unknown_binary' ? 'notice' : 'notice notice-ok';
      workspace.append(el('p', { class: cls }, datObj.honestNote));
      if (datObj.detectedKind === 'vcf') {
        const linkRow = el('p', { class: 'hint-row' });
        linkRow.append(el('a', { href: '/vcf-to-csv/' }, 'Open this contact file in VCF to CSV'));
        workspace.append(linkRow);
      } else if (datObj.detectedKind === 'eml') {
        const linkRow = el('p', { class: 'hint-row' });
        linkRow.append(el('a', { href: '/eml-viewer/' }, 'Open this message in EML viewer'));
        workspace.append(linkRow);
      }
    }

    // Plain human-readable metadata only (technical fields moved to Details tab)
    const metaRows: [string, string][] = [];
    if (tnefObj) {
      if (tnefObj.subject) metaRows.push(['Subject', tnefObj.subject]);
      if (tnefObj.from) metaRows.push(['From', tnefObj.from]);
      if (tnefObj.recipients.length > 0) metaRows.push(['To', tnefObj.recipients.join(', ')]);
      if (tnefObj.sentDate) metaRows.push(['Date', tnefObj.sentDate]);
    } else if (emlObj) {
      if (emlObj.subject) metaRows.push(['Subject', emlObj.subject]);
      if (emlObj.from) metaRows.push(['From', emlObj.from]);
      if (emlObj.to.length > 0) metaRows.push(['To', emlObj.to.join(', ')]);
      if (emlObj.cc.length > 0) metaRows.push(['Cc', emlObj.cc.join(', ')]);
      if (emlObj.replyTo) metaRows.push(['Reply to', emlObj.replyTo]);
      if (emlObj.date) metaRows.push(['Date', emlObj.date]);
    } else if (datObj) {
      metaRows.push(['File size', formatBytes(datObj.byteLength)]);
    }

    if (metaRows.length > 0) {
      const dl = el('dl', { class: 'kv-list' });
      for (const [k, v] of metaRows) {
        dl.append(el('dt', {}, k), el('dd', {}, v));
      }
      workspace.append(dl);
    }

    const attachments = tnefObj?.attachments ?? emlObj?.attachments ?? [];
    const embeddedCount = (tnefObj?.embeddedContacts.length ?? 0) + (tnefObj?.embeddedEvents.length ?? 0);

    const tabs: { id: string; label: string }[] = [];
    if (tnefObj || emlObj) {
      tabs.push({ id: 'body', label: 'Message' });
      tabs.push({ id: 'attachments', label: `Attachments (${attachments.length})` });
    }
    if (embeddedCount > 0) {
      tabs.push({ id: 'embedded', label: `Contacts / Invites (${embeddedCount})` });
    }
    tabs.push({ id: 'details', label: datObj && !tnefObj ? 'Preview' : 'Details' });

    if (!tabs.some((t) => t.id === entry.activeTab)) {
      entry.activeTab = tabs[0]!.id;
    }

    const tabBar = el('div', { class: 'tab-bar', role: 'tablist', 'aria-label': 'File sections' });
    const tabButtons: HTMLButtonElement[] = [];
    const panelId = `${mode}-tabpanel`;

    for (let idx = 0; idx < tabs.length; idx++) {
      const t = tabs[idx]!;
      const isSelected = entry.activeTab === t.id;
      const tabId = `${mode}-tab-${t.id}`;
      const btn = el(
        'button',
        {
          id: tabId,
          type: 'button',
          role: 'tab',
          class: 'tab-btn',
          'aria-selected': String(isSelected),
          'aria-controls': panelId,
          tabindex: isSelected ? '0' : '-1'
        },
        t.label
      );
      btn.addEventListener('click', () => {
        entry.activeTab = t.id;
        renderCurrent();
        workspace.querySelector<HTMLButtonElement>(`#${tabId}`)?.focus();
      });
      btn.addEventListener('keydown', (e) => {
        let nextIdx = -1;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = tabs.length - 1;
        if (nextIdx >= 0) {
          e.preventDefault();
          const targetTab = tabs[nextIdx]!;
          entry.activeTab = targetTab.id;
          renderCurrent();
          workspace.querySelector<HTMLButtonElement>(`#${mode}-tab-${targetTab.id}`)?.focus();
        }
      });
      tabButtons.push(btn);
      tabBar.append(btn);
    }
    workspace.append(tabBar);

    const panel = el('div', {
      id: panelId,
      class: 'tab-panel',
      role: 'tabpanel',
      'aria-labelledby': `${mode}-tab-${entry.activeTab}`,
      tabindex: '0'
    });

    if (entry.activeTab === 'body' && (tnefObj || emlObj)) {
      renderBodyTab(panel, entry, tnefObj, emlObj);
    } else if (entry.activeTab === 'attachments') {
      renderAttachmentsTab(panel, entry, attachments);
    } else if (entry.activeTab === 'embedded' && tnefObj) {
      renderEmbeddedTab(panel, tnefObj);
    } else {
      renderDetailsTab(panel, tnefObj, emlObj, datObj);
    }

    workspace.append(panel);

    if (lastSavedNote) {
      const box = el('div', { class: 'post-dl-box', role: 'status' });
      box.append(el('p', {}, lastSavedNote));
      workspace.append(box);
    }

    const issues = tnefObj?.issues ?? emlObj?.issues ?? datObj?.issues ?? [];
    if (issues.length > 0) {
      const details = el('details', { class: 'issues-panel' });
      details.append(el('summary', {}, `${plural(issues.length, 'note')} about this file`));
      const ul = el('ul', { class: 'issues-list' });
      for (const issue of issues) {
        ul.append(el('li', {}, issue.message));
      }
      details.append(ul);
      workspace.append(details);
    }
  }

  function renderBodyTab(
    panel: HTMLElement,
    entry: ViewEntry,
    tnefObj?: TnefContainer,
    emlObj?: ParsedEmail
  ): void {
    const html = tnefObj?.bodyHtml ?? emlObj?.bodyHtml;
    const plain = tnefObj?.bodyPlain ?? emlObj?.bodyPlain;
    const rtf = tnefObj?.bodyRtf;

    const formats: { id: 'html' | 'plain' | 'rtf'; label: string }[] = [];
    if (html) formats.push({ id: 'html', label: 'Formatted message (safe view)' });
    if (plain) formats.push({ id: 'plain', label: 'Plain text' });
    if (rtf?.rawRtf) formats.push({ id: 'rtf', label: 'Formatted text (RTF)' });

    if (formats.length === 0) {
      panel.append(el('p', { class: 'tool-limits' }, 'No message text was stored inside this file. Check the Attachments tab to see included files.'));
      return;
    }

    if (!formats.some((f) => f.id === entry.bodyFormat)) {
      entry.bodyFormat = formats[0]!.id;
    }

    if (formats.length > 1) {
      const row = el('div', { class: 'format-row' });
      for (const f of formats) {
        const btn = el(
          'button',
          {
            type: 'button',
            class: entry.bodyFormat === f.id ? 'btn btn-primary btn-sm' : 'btn btn-sm'
          },
          f.label
        );
        btn.addEventListener('click', () => {
          entry.bodyFormat = f.id;
          renderCurrent();
        });
        row.append(btn);
      }
      panel.append(row);
    }

    if (entry.bodyFormat === 'html' && html) {
      const rawFlags = inspectUntrustedHtml(html);
      const inlineImages = emlObj?.inlineImages ?? {};
      const { srcdoc, blockedRemoteCount, strippedActiveCount } = buildSandboxedSrcdoc(html, inlineImages);

      const notes: string[] = ['Safe view: scripts and internet images are blocked.'];
      if (rawFlags.hasScripts || rawFlags.hasEventHandlers || strippedActiveCount > 0) {
        notes.push(`Removed ${plural(strippedActiveCount, 'unsafe item')}.`);
      }
      if (rawFlags.hasRemoteResources || blockedRemoteCount > 0) {
        notes.push(`Blocked ${plural(blockedRemoteCount, 'external image')}.`);
      }

      panel.append(el('p', { class: 'notice' }, notes.join(' ')));
      const iframe = el('iframe', {
        class: 'sandbox-frame',
        sandbox: '',
        referrerpolicy: 'no-referrer',
        title: 'Safe email preview'
      });
      iframe.srcdoc = srcdoc;
      panel.append(iframe);
      return;
    }

    if (entry.bodyFormat === 'plain' && plain) {
      panel.append(el('pre', { class: 'code-preview' }, plain));
      return;
    }

    if (entry.bodyFormat === 'rtf' && rtf) {
      if (rtf.plainFallback) {
        panel.append(el('p', { class: 'mapping-preview-label' }, 'Plain text read from this Outlook message:'));
        panel.append(el('pre', { class: 'code-preview' }, rtf.plainFallback));
      }
      if (rtf.rawRtf) {
        const rawDet = el('details', { class: 'advanced-panel' });
        rawDet.append(el('summary', {}, 'Advanced: show raw RTF formatting'));
        rawDet.append(el('pre', { class: 'code-preview' }, rtf.rawRtf));
        panel.append(rawDet);
      }
    }
  }

  function renderAttachmentsTab(
    panel: HTMLElement,
    entry: ViewEntry,
    attachments: readonly SafeAttachment[]
  ): void {
    if (attachments.length === 0) {
      panel.append(el('p', { class: 'tool-limits' }, 'No attached files were found inside this message.'));
      return;
    }

    const scroll = el('div', { class: 'table-scroll' });
    const table = el('table');
    const thead = el('thead');
    const hrow = el('tr');
    for (const h of ['File name', 'Type', 'Size', 'Save']) {
      hrow.append(el('th', {}, h));
    }
    thead.append(hrow);

    const tbody = el('tbody');
    for (const att of attachments) {
      const tr = el('tr');
      const nameTd = el('td');
      nameTd.append(el('strong', {}, att.sanitisedName));
      if (att.originalName !== att.sanitisedName) {
        nameTd.append(el('div', { class: 'mapping-preview-label' }, `Renamed for safety from: ${att.originalName}`));
      }
      if (att.warnings.length > 0) {
        nameTd.append(el('div', { class: 'tag-soon' }, att.warnings.join(' ')));
      }

      const typeTd = el('td', {}, att.isTnef ? 'Outlook attachment (winmail.dat)' : att.mimeType);
      const sizeTd = el('td', {}, formatBytes(att.byteLength));
      const actTd = el('td');
      const actGroup = el('div', { class: 'inline-actions' });

      if (att.isTnef) {
        const inspectBtn = el('button', { type: 'button', class: 'btn btn-primary btn-sm' }, 'Open');
        inspectBtn.addEventListener('click', () => {
          const buf = att.data.buffer.slice(att.data.byteOffset, att.data.byteOffset + att.data.byteLength) as ArrayBuffer;
          startFile(att.sanitisedName, buf, true);
        });
        actGroup.append(inspectBtn);
      }

      const dlBtn = el('button', { type: 'button', class: att.isTnef ? 'btn btn-sm' : 'btn btn-primary btn-sm' }, 'Save');
      dlBtn.addEventListener('click', () => {
        downloadBytes(att.data, att.mimeType, att.sanitisedName, 1);
      });
      actGroup.append(dlBtn);
      actTd.append(actGroup);

      tr.append(nameTd, typeTd, sizeTd, actTd);
      tbody.append(tr);
    }

    table.append(thead, tbody);
    scroll.append(table);
    panel.append(scroll);

    const actions = el('div', { class: 'action-footer' });
    const zipBtn = el('button', { type: 'button', class: 'btn btn-primary' }, `Save all as ZIP (${plural(attachments.length, 'file')})`);
    zipBtn.addEventListener('click', () => {
      const jobId = nextJobId();
      activeJobId = jobId;
      showProgress('Creating ZIP file...');
      const zipName = `${stripExt(entry.fileName) || 'attachments'}-files.zip`;
      worker.postMessage({
        jobId,
        action: 'convert',
        payload: { kind: 'zip-attachments', attachments, zipName }
      });
    });
    actions.append(zipBtn);
    panel.append(actions);
  }

  function renderEmbeddedTab(panel: HTMLElement, tnefObj: TnefContainer): void {
    if (tnefObj.embeddedContacts.length > 0) {
      panel.append(el('h3', { class: 'subhead' }, 'Contacts inside this file'));
      const scroll = el('div', { class: 'table-scroll' });
      const table = el('table');
      const thead = el('thead');
      const hr = el('tr');
      for (const h of ['Name', 'Company', 'Phone', 'Email']) hr.append(el('th', {}, h));
      thead.append(hr);
      const tbody = el('tbody');
      for (const c of tnefObj.embeddedContacts) {
        const tr = el('tr');
        tr.append(
          el('td', {}, c.formattedName),
          el('td', {}, c.organization ?? ''),
          el('td', {}, c.phones.map((p) => p.value).join(', ')),
          el('td', {}, c.emails.map((e) => e.value).join(', '))
        );
        tbody.append(tr);
      }
      table.append(thead, tbody);
      scroll.append(table);
      panel.append(scroll);
    }

    if (tnefObj.embeddedEvents.length > 0) {
      panel.append(el('h3', { class: 'subhead' }, 'Calendar invites inside this file'));
      const scroll = el('div', { class: 'table-scroll' });
      const table = el('table');
      const thead = el('thead');
      const hr = el('tr');
      for (const h of ['Event', 'Starts', 'Ends', 'Location']) hr.append(el('th', {}, h));
      thead.append(hr);
      const tbody = el('tbody');
      for (const ev of tnefObj.embeddedEvents) {
        const tr = el('tr');
        tr.append(
          el('td', {}, ev.summary ?? ''),
          el('td', {}, ev.dtStart ?? ''),
          el('td', {}, ev.dtEnd ?? ''),
          el('td', {}, ev.location ?? '')
        );
        tbody.append(tr);
      }
      table.append(thead, tbody);
      scroll.append(table);
      panel.append(scroll);
    }
  }

  function renderDetailsTab(
    panel: HTMLElement,
    tnefObj?: TnefContainer,
    emlObj?: ParsedEmail,
    datObj?: DatInspectionResult
  ): void {
    if (datObj?.previewText) {
      panel.append(el('h3', { class: 'subhead' }, 'Text preview'));
      panel.append(el('pre', { class: 'code-preview' }, datObj.previewText));
    }

    if (emlObj && emlObj.headers.length > 0) {
      const adv = el('details', { class: 'advanced-panel' });
      adv.append(el('summary', {}, `Technical details (${plural(emlObj.headers.length, 'header')})`));
      const scroll = el('div', { class: 'table-scroll' });
      const table = el('table');
      const tbody = el('tbody');
      for (const h of emlObj.headers) {
        const tr = el('tr');
        tr.append(el('th', {}, h.name), el('td', {}, h.value));
        tbody.append(tr);
      }
      table.append(tbody);
      scroll.append(table);
      adv.append(scroll);
      panel.append(adv);
    }

    if (datObj) {
      if (!datObj.previewText) {
        panel.append(
          el(
            'p',
            { class: 'tool-limits' },
            'This file does not contain readable plain text. Open Technical details below if you want to inspect the start of the file.'
          )
        );
      }
      const adv = el('details', { class: 'advanced-panel' });
      adv.append(el('summary', {}, 'Technical details (file start bytes)'));
      const dl = el('dl', { class: 'kv-list' });
      dl.append(el('dt', {}, 'Opening bytes'), el('dd', {}, datObj.signatureHex || '(empty)'));
      adv.append(dl);
      adv.append(el('pre', { class: 'code-preview' }, datObj.hexPreview || '(empty file)'));
      panel.append(adv);
    }

    if (tnefObj) {
      const adv = el('details', { class: 'advanced-panel' });
      adv.append(el('summary', {}, 'Technical details'));
      const dl = el('dl', { class: 'kv-list' });
      dl.append(el('dt', {}, 'Header check'), el('dd', {}, 'Outlook TNEF signature matched (0x223E9F78)'));
      if (tnefObj.messageClass) dl.append(el('dt', {}, 'Message type'), el('dd', {}, tnefObj.messageClass));
      if (tnefObj.oemCodepage) dl.append(el('dt', {}, 'Text encoding ID'), el('dd', {}, String(tnefObj.oemCodepage)));
      const skipped = tnefObj.skippedAttributes.length > 0 ? tnefObj.skippedAttributes.join(', ') : 'None';
      dl.append(el('dt', {}, 'Skipped fields'), el('dd', {}, skipped));
      adv.append(dl);
      panel.append(adv);
    }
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
  document.querySelectorAll<HTMLElement>('[data-attachment-tool]').forEach((node) => mountAttachmentTool(node));
});
