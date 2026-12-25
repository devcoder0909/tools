/**
 * Builds minimal valid OLE2 Compound File Binary (CFB) + BIFF8 (.xls, Excel 97-2003)
 * workbooks purely in memory for parser unit tests and browser preview checks.
 */

const SECTOR = 512;
const ENDOFCHAIN = 0xfffffffe;
const FREESECT = 0xffffffff;
const FATSECT = 0xfffffffd;

function u16(n: number): number[] {
  return [n & 0xff, (n >> 8) & 0xff];
}

function u32(n: number): number[] {
  return [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >>> 24) & 0xff];
}

function rec(type: number, payload: number[]): number[] {
  return [...u16(type), ...u16(payload.length), ...payload];
}

function biffShortUnicode(str: string, withHighByteFlag = true): number[] {
  const bytes: number[] = [];
  const isWide = [...str].some((ch) => ch.charCodeAt(0) > 0xff);
  if (isWide) {
    for (let i = 0; i < str.length; i++) {
      bytes.push(...u16(str.charCodeAt(i)));
    }
    return withHighByteFlag ? [str.length, 0x01, ...bytes] : [str.length, ...bytes];
  }
  for (let i = 0; i < str.length; i++) {
    bytes.push(str.charCodeAt(i));
  }
  return withHighByteFlag ? [str.length, 0x00, ...bytes] : [str.length, ...bytes];
}

function biffString16(str: string): number[] {
  const isWide = [...str].some((ch) => ch.charCodeAt(0) > 0xff);
  const out = [...u16(str.length), isWide ? 0x01 : 0x00];
  if (isWide) {
    for (let i = 0; i < str.length; i++) out.push(...u16(str.charCodeAt(i)));
  } else {
    for (let i = 0; i < str.length; i++) out.push(str.charCodeAt(i));
  }
  return out;
}

function encodeSst(strings: string[]): number[] {
  const payload = [...u32(strings.length), ...u32(strings.length)];
  for (const s of strings) {
    payload.push(...biffString16(s));
  }
  return rec(0x00fc, payload); // SST
}

function encodeBof(substreamType: number, version = 0x0600): number[] {
  return rec(0x0809, [
    ...u16(version),
    ...u16(substreamType),
    ...u16(0x0dbb), // rupBuild
    ...u16(0x07cc), // rupYear
    ...u32(0),
    ...u32(0)
  ]);
}

function encodeSheet(rows: readonly (readonly (string | null)[])[], sstIndex: Map<string, number>): number[] {
  const out: number[] = [];
  out.push(...encodeBof(0x0010)); // worksheet substream
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r]!;
    for (let c = 0; c < row.length; c++) {
      const val = row[c];
      if (val === undefined || val === null || val === '') continue;
      const idx = sstIndex.get(val)!;
      out.push(...rec(0x00fd, [...u16(r), ...u16(c), ...u16(0), ...u32(idx)])); // LABELSST
    }
  }
  out.push(...rec(0x000a, [])); // EOF
  return out;
}

export interface SheetSpec {
  name: string;
  rows: (string | null)[][];
}

export interface BuildXlsOptions {
  sheets: SheetSpec[];
  biffVersion?: number;
  encrypted?: boolean;
}

function wrapInOle2(workbookStream: Uint8Array): Uint8Array {
  // Layout: Header (1 sector), FAT (sector 0), Directory (sector 1), Workbook (sectors 2..N).
  const wbSectors = Math.max(1, Math.ceil(workbookStream.byteLength / SECTOR));
  // Ensure Workbook stream >= 4096 bytes so OLE2 readers never route it through MiniFAT.
  const paddedWbSectors = Math.max(8, wbSectors);
  const totalSectors = 2 + paddedWbSectors;

  const out = new Uint8Array((1 + totalSectors) * SECTOR);
  const view = new DataView(out.buffer);

  // Header (512 bytes)
  const sig = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
  out.set(sig, 0);
  view.setUint16(24, 0x003e, true); // minor version
  view.setUint16(26, 0x0003, true); // major version 3 (512-byte sectors)
  view.setUint16(28, 0xfffe, true); // little-endian
  view.setUint16(30, 9, true); // sector shift = 512
  view.setUint16(32, 6, true); // mini sector shift = 64
  view.setUint32(44, 1, true); // 1 FAT sector
  view.setUint32(48, 1, true); // first directory sector = 1
  view.setUint32(56, 4096, true); // mini stream cutoff
  view.setUint32(60, ENDOFCHAIN, true); // no MiniFAT
  view.setUint32(64, 0, true);
  view.setUint32(68, ENDOFCHAIN, true); // no DIFAT
  view.setUint32(72, 0, true);
  // DIFAT[0] = sector 0 (FAT sector), rest FREESECT
  view.setUint32(76, 0, true);
  for (let i = 1; i < 109; i++) view.setUint32(76 + i * 4, FREESECT, true);

  // Sector 0: FAT
  const fatOffset = SECTOR;
  for (let i = 0; i < 128; i++) view.setUint32(fatOffset + i * 4, FREESECT, true);
  view.setUint32(fatOffset + 0 * 4, FATSECT, true);
  view.setUint32(fatOffset + 1 * 4, ENDOFCHAIN, true); // Directory
  for (let i = 0; i < paddedWbSectors; i++) {
    view.setUint32(fatOffset + (2 + i) * 4, i === paddedWbSectors - 1 ? ENDOFCHAIN : 2 + i + 1, true);
  }

  // Sector 1: Directory entries (128 bytes each)
  const dirOffset = 2 * SECTOR;
  const writeName = (entryOff: number, name: string) => {
    for (let i = 0; i < name.length; i++) {
      view.setUint16(entryOff + i * 2, name.charCodeAt(i), true);
    }
    view.setUint16(entryOff + 64, (name.length + 1) * 2, true);
  };

  // Entry 0: Root Entry
  writeName(dirOffset, 'Root Entry');
  out[dirOffset + 66] = 5; // root storage
  out[dirOffset + 67] = 1; // black
  view.setUint32(dirOffset + 68, FREESECT, true);
  view.setUint32(dirOffset + 72, FREESECT, true);
  view.setUint32(dirOffset + 76, 1, true); // child = entry 1
  view.setUint32(dirOffset + 116, ENDOFCHAIN, true);
  view.setUint32(dirOffset + 120, 0, true);

  // Entry 1: Workbook
  const e1 = dirOffset + 128;
  writeName(e1, 'Workbook');
  out[e1 + 66] = 2; // stream
  out[e1 + 67] = 1;
  view.setUint32(e1 + 68, FREESECT, true);
  view.setUint32(e1 + 72, FREESECT, true);
  view.setUint32(e1 + 76, FREESECT, true);
  view.setUint32(e1 + 116, 2, true); // start sector = 2
  view.setUint32(e1 + 120, workbookStream.byteLength, true);

  // Sectors 2..N: Workbook bytes
  out.set(workbookStream, 3 * SECTOR);
  return out;
}

export function buildSyntheticXls(options: BuildXlsOptions): Uint8Array {
  const version = options.biffVersion ?? 0x0600;
  const strings: string[] = [];
  const sstIndex = new Map<string, number>();

  for (const sheet of options.sheets) {
    for (const row of sheet.rows) {
      for (const cell of row) {
        if (cell !== null && cell !== '' && !sstIndex.has(cell)) {
          sstIndex.set(cell, strings.length);
          strings.push(cell);
        }
      }
    }
  }

  const globalsHead: number[] = [];
  globalsHead.push(...encodeBof(0x0005, version)); // workbook globals
  globalsHead.push(...rec(0x0022, [...u16(0)])); // DATE1904 = 0
  if (options.encrypted) {
    globalsHead.push(...rec(0x002f, [...u16(0x0001), ...u16(0x0001), ...u16(0x0001)])); // FILEPASS
  }

  // Reserve BoundSheet placeholders (offset patched after globals size is known).
  const bsOffsets: number[] = [];
  const boundSheetPlaceholder: number[] = [];
  for (const sheet of options.sheets) {
    const nameBytes = biffShortUnicode(sheet.name);
    const payload = [...u32(0), 0x00, 0x00, ...nameBytes];
    bsOffsets.push(globalsHead.length + boundSheetPlaceholder.length + 4);
    boundSheetPlaceholder.push(...rec(0x0085, payload)); // BOUNDSHEET
  }
  globalsHead.push(...boundSheetPlaceholder);
  globalsHead.push(...encodeSst(strings));
  globalsHead.push(...rec(0x000a, [])); // EOF globals

  const sheetBytesList = options.sheets.map((s) => encodeSheet(s.rows, sstIndex));
  let runningOffset = globalsHead.length;
  for (let i = 0; i < sheetBytesList.length; i++) {
    const pos = bsOffsets[i]!;
    const off = u32(runningOffset);
    globalsHead[pos] = off[0]!;
    globalsHead[pos + 1] = off[1]!;
    globalsHead[pos + 2] = off[2]!;
    globalsHead[pos + 3] = off[3]!;
    runningOffset += sheetBytesList[i]!.length;
  }

  const rawWorkbook = new Uint8Array([
    ...globalsHead,
    ...sheetBytesList.flat()
  ]);
  // Ensure Workbook stream size >= 4096 so OLE2 readers use regular FAT sectors (not MiniFAT).
  const fullWorkbook = rawWorkbook.byteLength < 4096 ? new Uint8Array(4096) : rawWorkbook;
  if (fullWorkbook !== rawWorkbook) fullWorkbook.set(rawWorkbook, 0);

  return wrapInOle2(fullWorkbook);
}
