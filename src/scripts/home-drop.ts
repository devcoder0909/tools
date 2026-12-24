type ToolFamily = 'contacts' | 'attachment';

interface RouteMatch {
  path: string;
  label: string;
  family: ToolFamily;
}

const TNEF_BYTES = [0x78, 0x9f, 0x3e, 0x22] as const;

function getExt(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot >= 0 ? name.slice(dot).toLowerCase() : '';
}

function startsWithBytes(head: Uint8Array, expected: readonly number[]): boolean {
  if (head.byteLength < expected.length) return false;
  for (let i = 0; i < expected.length; i++) {
    if (head[i] !== expected[i]) return false;
  }
  return true;
}

function decodeSample(head: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: false }).decode(head);
  } catch {
    return '';
  }
}

function looksLikeEml(text: string): boolean {
  const top = text.slice(0, 2048);
  const hasHeaderEnd = /\r?\n\r?\n/.test(top);
  const hasMailHeaders =
    /^(?:from|to|subject|date|mime-version|received|return-path|message-id):/im.test(top);
  return hasHeaderEnd && hasMailHeaders;
}

async function detectRoute(file: File): Promise<{ match?: RouteMatch; error?: string }> {
  if (file.size === 0) {
    return {
      error:
        'This file is empty (0 bytes), so there is nothing to open. Download or save it again from the original app, check that it has content, and drop it here.'
    };
  }

  const ext = getExt(file.name);
  const headBuf = await file.slice(0, 4096).arrayBuffer();
  const head = new Uint8Array(headBuf);
  const text = decodeSample(head).replace(/^\uFEFF/, '').trimStart();

  // Check signature before trusting extension.
  if (startsWithBytes(head, TNEF_BYTES)) {
    return {
      match: {
        path: '/winmail-dat-opener/',
        label: 'Winmail.dat opener',
        family: 'attachment'
      }
    };
  }

  if (/^##fileformat=VCF/i.test(text)) {
    return {
      error:
        'This is a genetics/DNA data file (Variant Call Format), not a contact card. ZixTool only converts contact .vcf (vCard) files. Export contacts from Google Contacts, iCloud, or your phone as a .vcf file instead.'
    };
  }

  if (/^BEGIN:VCARD/i.test(text) || ext === '.vcf' || ext === '.vcard') {
    return {
      match: {
        path: '/vcf-to-csv/',
        label: 'VCF to CSV converter',
        family: 'contacts'
      }
    };
  }

  if (ext === '.xlsx') {
    return {
      match: {
        path: '/excel-to-vcf/',
        label: 'Excel to VCF converter',
        family: 'contacts'
      }
    };
  }

  if (ext === '.xls') {
    return {
      error:
        'Older .xls Excel files cannot be opened directly here. Open the file in Excel or LibreOffice, choose File → Save As → Excel Workbook (.xlsx), and drop the new .xlsx file.'
    };
  }

  if (ext === '.msg' || ext === '.mbox') {
    return {
      error:
        'Outlook .msg and .mbox email archives are not supported yet. Save the individual message as an .eml file from your email app, then drop it here.'
    };
  }

  if (ext === '.csv' || ext === '.tsv') {
    return {
      match: {
        path: '/csv-to-vcf/',
        label: 'CSV to VCF converter',
        family: 'contacts'
      }
    };
  }

  if (ext === '.eml' || looksLikeEml(text)) {
    return {
      match: {
        path: '/eml-viewer/',
        label: 'EML viewer',
        family: 'attachment'
      }
    };
  }

  if (ext === '.dat') {
    return {
      match: {
        path: '/dat-file-opener/',
        label: 'DAT file opener',
        family: 'attachment'
      }
    };
  }

  if (startsWithBytes(head, [0x25, 0x50, 0x44, 0x46])) {
    return {
      error:
        'This looks like a PDF document. Open it directly in your browser or PDF reader — ZixTool only handles contact files and email attachments.'
    };
  }

  if (
    startsWithBytes(head, [0x89, 0x50, 0x4e, 0x47]) ||
    startsWithBytes(head, [0xff, 0xd8, 0xff]) ||
    startsWithBytes(head, [0x47, 0x49, 0x46, 0x38])
  ) {
    return {
      error:
        'This looks like an image file. Open it in your photos app — ZixTool only handles contact files (CSV, XLSX, VCF) and email attachments (winmail.dat, EML, DAT).'
    };
  }

  const label = ext ? `“${ext}”` : 'this file type';
  return {
    error: `We could not match ${label} to a ZixTool tool. Drop a contact file (.csv, .tsv, .xlsx, .vcf) or email attachment (winmail.dat, .eml, .dat). If this is a spreadsheet saved under another name, rename a copy to .csv or .xlsx and try again.`
  };
}

function updateActiveNav(targetPath: string): void {
  document.querySelectorAll<HTMLAnchorElement>('.site-nav a').forEach((a) => {
    if (a.getAttribute('href') === targetPath) {
      a.setAttribute('aria-current', 'page');
    } else {
      a.removeAttribute('aria-current');
    }
  });
}

function updateCanonical(targetPath: string): void {
  const link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (link) {
    link.href = `https://zixtool.online${targetPath}`;
  }
}

interface HomeSnapshot {
  mainHtml: string;
  title: string;
  canonical: string;
}

function initHomeDrop(): void {
  const dropzone = document.querySelector<HTMLElement>('[data-home-dropzone]');
  const fileInput = document.querySelector<HTMLInputElement>('[data-home-file-input]');
  const errorBox = document.querySelector<HTMLElement>('[data-home-error]');
  const statusBox = document.querySelector<HTMLElement>('[data-home-status]');
  const main = document.querySelector<HTMLElement>('main');
  if (!dropzone || !fileInput || !errorBox || !statusBox || !main) return;

  const homeSnapshot: HomeSnapshot = {
    mainHtml: main.innerHTML,
    title: document.title,
    canonical: document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href ?? 'https://zixtool.online/'
  };

  function showError(msg: string): void {
    statusBox!.hidden = true;
    statusBox!.textContent = '';
    errorBox!.hidden = false;
    errorBox!.textContent = msg;
  }

  function showStatus(msg: string): void {
    errorBox!.hidden = true;
    errorBox!.textContent = '';
    statusBox!.hidden = false;
    statusBox!.textContent = msg;
  }

  async function openToolWithFile(file: File, match: RouteMatch): Promise<void> {
    showStatus(`Detected ${match.label}. Opening it with ${file.name} kept in your browser memory...`);

    // Same-origin GET of static HTML only — file contents stay strictly in JS memory.
    const res = await fetch(match.path, { method: 'GET', credentials: 'same-origin' });
    if (!res.ok) {
      throw new Error(`Could not open ${match.label} right now. Open it directly from the list below and add your file there.`);
    }

    const html = await res.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const nextMain = doc.querySelector('main');
    if (!nextMain) {
      throw new Error(`Could not load ${match.label}. Open it directly from the list below.`);
    }

    // Strip any script tags from fetched HTML; we mount the typed module explicitly below.
    nextMain.querySelectorAll('script').forEach((s) => s.remove());

    main!.innerHTML = nextMain.innerHTML;
    document.title = doc.title || document.title;
    updateCanonical(match.path);
    updateActiveNav(match.path);
    history.pushState({ zixHomeHandoff: true, path: match.path }, '', match.path);
    window.scrollTo({ top: 0 });

    if (match.family === 'contacts') {
      const toolRoot = main!.querySelector<HTMLElement>('[data-contacts-tool]');
      if (!toolRoot) throw new Error('Tool workspace missing.');
      const mod = await import('./contacts-tool.ts');
      mod.mountContactsTool(toolRoot, file);
    } else {
      const toolRoot = main!.querySelector<HTMLElement>('[data-attachment-tool]');
      if (!toolRoot) throw new Error('Tool workspace missing.');
      const mod = await import('./attachment-tool.ts');
      mod.mountAttachmentTool(toolRoot, file);
    }
  }

  async function handlePickedFile(file: File): Promise<void> {
    try {
      const { match, error } = await detectRoute(file);
      if (error || !match) {
        showError(error ?? 'Could not match this file to a tool. Try a CSV, Excel (.xlsx), VCF, winmail.dat, EML, or DAT file.');
        fileInput!.value = '';
        return;
      }
      await openToolWithFile(file, match);
    } catch (err) {
      showError(
        err instanceof Error
          ? err.message
          : 'Could not open the tool automatically. Pick it from the list below and add your file there.'
      );
      fileInput!.value = '';
    }
  }

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (file) void handlePickedFile(file);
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
    if (file) void handlePickedFile(file);
  });

  window.addEventListener('popstate', () => {
    if (location.pathname === '/') {
      main.innerHTML = homeSnapshot.mainHtml;
      document.title = homeSnapshot.title;
      const canon = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (canon) canon.href = homeSnapshot.canonical;
      updateActiveNav('/');
      initHomeDrop();
    } else {
      location.reload();
    }
  }, { once: true });
}

document.addEventListener('DOMContentLoaded', initHomeDrop);
