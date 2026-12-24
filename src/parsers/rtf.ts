import type { TnefRtfBody } from './types.ts';

/**
 * Microsoft [MS-OXRTFCP] Rich Text Format (RTF) Compression Algorithm decoder.
 * Header (16 bytes, little-endian):
 *   0-3: COMPSIZE (payload length + 12)
 *   4-7: RAWSIZE  (expected uncompressed length)
 *   8-11: COMPTYPE ('LZFu' = 0x75465A4C compressed, 'MELA' = 0x414C454D uncompressed)
 *   12-15: CRC (CRC-32 of compressed payload when LZFu, 0 when MELA)
 */

const COMPTYPE_LZFU = 0x75465a4c;
const COMPTYPE_MELA = 0x414c454d;

// Exact 207-byte initial dictionary from [MS-OXRTFCP] section 2.1.1.1.
const INITIAL_DICT_STR =
  '{\\rtf1\\ansi\\mac\\deff0\\deftab720{\\fonttbl;}{\\f0\\fnil \\froman \\fswiss \\fmodern \\fscript \\fdecor MS Sans SerifSymbolArialTimes New RomanCourier{\\colortbl\\red0\\green0\\blue0\r\n\\par \\pard\\plain\\f0\\fs20\\b\\i\\u\\tab\\tx';

const INITIAL_DICT_BYTES = new TextEncoder().encode(INITIAL_DICT_STR);
const DICT_SIZE = 4096;
const INIT_WRITE_OFFSET = 207;

export function decompressRtf(input: Uint8Array): TnefRtfBody {
  if (input.byteLength < 16) {
    return { compressed: false, magic: 'unknown' };
  }

  const view = new DataView(input.buffer, input.byteOffset, input.byteLength);
  const compSize = view.getUint32(0, true);
  const rawSize = view.getUint32(4, true);
  const compType = view.getUint32(8, true);

  if (compType === COMPTYPE_MELA) {
    const end = Math.min(input.byteLength, 16 + Math.min(compSize >= 12 ? compSize - 12 : input.byteLength - 16, rawSize));
    const slice = input.subarray(16, Math.max(16, end));
    const rawRtf = new TextDecoder('latin1').decode(slice);
    return {
      compressed: false,
      magic: 'MELA',
      rawRtf,
      plainFallback: rtfToPlainText(rawRtf)
    };
  }

  if (compType !== COMPTYPE_LZFU) {
    return { compressed: false, magic: 'unknown' };
  }

  // Cap output allocation to prevent decompression bombs on untrusted files (50 MB max).
  const maxAllowed = 50 * 1024 * 1024;
  if (rawSize > maxAllowed) {
    throw new Error(`Decompressed RTF size (${rawSize} bytes) exceeds safety limit.`);
  }

  const payloadEnd = Math.min(input.byteLength, 4 + compSize);
  let pos = 16;

  const dict = new Uint8Array(DICT_SIZE);
  dict.set(INITIAL_DICT_BYTES, 0);
  let writeOffset = INIT_WRITE_OFFSET;

  const out: number[] = [];

  outer: while (pos < payloadEnd) {
    const controlByte = input[pos++]!;
    for (let bit = 0; bit < 8; bit++) {
      if (pos >= payloadEnd) break outer;

      const isReference = ((controlByte >> bit) & 1) === 1;
      if (!isReference) {
        const b = input[pos++]!;
        out.push(b);
        dict[writeOffset] = b;
        writeOffset = (writeOffset + 1) & (DICT_SIZE - 1);
      } else {
        if (pos + 1 >= payloadEnd) break outer;
        const b1 = input[pos++]!;
        const b2 = input[pos++]!;
        const dictOffset = (b1 << 4) | (b2 >> 4);
        const matchLen = (b2 & 0x0f) + 2;

        // End-of-stream marker: reference offset equals current write cursor.
        if (dictOffset === writeOffset) {
          break outer;
        }

        for (let k = 0; k < matchLen; k++) {
          const readIdx = (dictOffset + k) & (DICT_SIZE - 1);
          const b = dict[readIdx]!;
          out.push(b);
          dict[writeOffset] = b;
          writeOffset = (writeOffset + 1) & (DICT_SIZE - 1);
          if (out.length >= maxAllowed) {
            throw new Error('Decompressed RTF stream exceeded safety limit.');
          }
        }
      }
    }
  }

  // Trim trailing NULs if present and clamp to rawSize if reasonable.
  let outLen = out.length;
  if (rawSize > 0 && rawSize < outLen) outLen = rawSize;
  while (outLen > 0 && out[outLen - 1] === 0) outLen--;

  const rawRtf = new TextDecoder('windows-1252', { fatal: false }).decode(new Uint8Array(out.slice(0, outLen)));
  return {
    compressed: true,
    magic: 'LZFu',
    rawRtf,
    plainFallback: rtfToPlainText(rawRtf)
  };
}

/**
 * Lightweight RTF-to-plain-text extractor for email body previewing.
 * Skips destination groups (fonttbl, colortbl, stylesheet, pict, info, etc.)
 * and handles \par, \line, \tab, \'xx hex escapes, and \uN Unicode escapes.
 */
export function rtfToPlainText(rtf: string): string {
  const skippedDestinations = new Set([
    'fonttbl', 'colortbl', 'stylesheet', 'info', 'pict', 'object',
    'header', 'footer', 'headerl', 'headerr', 'footerl', 'footerr',
    'pnseclvl', 'pntext', 'generator', 'xmlnstbl', 'rsidtbl', 'themedata',
    'colorschememapping', 'latentstyles', 'datastore', 'fldinst', 'nonshppict'
  ]);

  interface GroupState {
    skip: boolean;
    uc: number;
  }

  const stack: GroupState[] = [{ skip: false, uc: 1 }];
  let out = '';
  let i = 0;

  // Handle Outlook \fromhtml1 RTF-encapsulated HTML by noting plain text fallback strips tags later.
  while (i < rtf.length) {
    const ch = rtf[i]!;
    const state = stack[stack.length - 1]!;

    if (ch === '{') {
      const nextState: GroupState = { skip: state.skip, uc: state.uc };
      // Peek destination marker \* or known destination control word.
      if (rtf[i + 1] === '\\' && rtf[i + 2] === '*') {
        nextState.skip = true;
      } else if (rtf[i + 1] === '\\') {
        const m = /^\\([a-zA-Z]+)/.exec(rtf.slice(i + 1, i + 32));
        if (m && skippedDestinations.has(m[1]!.toLowerCase())) {
          nextState.skip = true;
        }
      }
      stack.push(nextState);
      i++;
      continue;
    }

    if (ch === '}') {
      if (stack.length > 1) stack.pop();
      i++;
      continue;
    }

    if (ch === '\r' || ch === '\n') {
      i++;
      continue;
    }

    if (ch === '\\') {
      i++;
      if (i >= rtf.length) break;
      const sym = rtf[i]!;

      if (sym === '\\' || sym === '{' || sym === '}') {
        if (!state.skip) out += sym;
        i++;
        continue;
      }
      if (sym === '~') {
        if (!state.skip) out += ' ';
        i++;
        continue;
      }
      if (sym === '_') {
        if (!state.skip) out += '-';
        i++;
        continue;
      }
      if (sym === '\r' || sym === '\n') {
        if (!state.skip) out += '\n';
        i++;
        continue;
      }
      if (sym === "'") {
        const hex = rtf.slice(i + 1, i + 3);
        if (/^[0-9a-fA-F]{2}$/.test(hex)) {
          if (!state.skip) {
            const byte = Number.parseInt(hex, 16);
            out += new TextDecoder('windows-1252').decode(new Uint8Array([byte]));
          }
          i += 3;
          continue;
        }
      }
      if (sym === '*' || sym === '-') {
        i++;
        continue;
      }

      // Control word: letters + optional signed integer param + optional single space delimiter.
      const m = /^([a-zA-Z]+)(-?\d+)? ?/.exec(rtf.slice(i, i + 40));
      if (m) {
        const word = m[1]!.toLowerCase();
        const param = m[2] !== undefined ? Number.parseInt(m[2], 10) : undefined;
        i += m[0].length;

        if (word === 'uc' && param !== undefined && param >= 0) {
          state.uc = param;
        } else if (word === 'u' && param !== undefined) {
          if (!state.skip) {
            const cp = param < 0 ? param + 65536 : param;
            out += String.fromCharCode(cp);
          }
          // Skip fallback ANSI characters per \ucN.
          for (let s = 0; s < state.uc && i < rtf.length; s++) {
            if (rtf[i] === '\\' && rtf[i + 1] === "'") i += 4;
            else i++;
          }
        } else if (!state.skip) {
          if (word === 'par' || word === 'line') out += '\n';
          else if (word === 'tab') out += '\t';
          else if (word === 'emdash') out += '—';
          else if (word === 'endash') out += '–';
          else if (word === 'lquote') out += '‘';
          else if (word === 'rquote') out += '’';
          else if (word === 'ldblquote') out += '“';
          else if (word === 'rdblquote') out += '”';
        }
        continue;
      }

      i++;
      continue;
    }

    if (!state.skip) {
      out += ch;
    }
    i++;
  }

  return out.replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
