import { computeTnefChecksum, TNEF_SIGNATURE } from '../../src/parsers/tnef.ts';

function concatBytes(chunks: readonly Uint8Array[]): Uint8Array {
  const total = chunks.reduce((s, c) => s + c.byteLength, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

function u16le(n: number): Uint8Array {
  const b = new Uint8Array(2);
  new DataView(b.buffer).setUint16(0, n, true);
  return b;
}

function u32le(n: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, n, true);
  return b;
}

function pad4(bytes: Uint8Array): Uint8Array {
  const rem = bytes.byteLength % 4;
  if (rem === 0) return bytes;
  const out = new Uint8Array(bytes.byteLength + (4 - rem));
  out.set(bytes, 0);
  return out;
}

function cString(str: string): Uint8Array {
  return new TextEncoder().encode(`${str}\0`);
}

function utf16String(str: string): Uint8Array {
  const s = `${str}\0`;
  const out = new Uint8Array(s.length * 2);
  const view = new DataView(out.buffer);
  for (let i = 0; i < s.length; i++) {
    view.setUint16(i * 2, s.charCodeAt(i), true);
  }
  return out;
}

function tnefAttr(level: number, attrType: number, attrId: number, payload: Uint8Array): Uint8Array {
  const fullId = ((attrType & 0xffff) << 16) | (attrId & 0xffff);
  return concatBytes([
    new Uint8Array([level]),
    u32le(fullId),
    u32le(payload.byteLength),
    payload,
    u16le(computeTnefChecksum(payload))
  ]);
}

function mapiPropUnicode(propId: number, text: string): Uint8Array {
  const strBytes = utf16String(text);
  return concatBytes([u16le(0x001f), u16le(propId), u32le(1), u32le(strBytes.byteLength), pad4(strBytes)]);
}

function mapiPropBinary(propId: number, data: Uint8Array): Uint8Array {
  return concatBytes([u16le(0x0102), u16le(propId), u32le(1), u32le(data.byteLength), pad4(data)]);
}

function mapiPropBlock(props: readonly Uint8Array[]): Uint8Array {
  return concatBytes([u32le(props.length), ...props]);
}

/**
 * Builds a minimal MELA (uncompressed) MS-OXRTFCP payload.
 */
export function buildMelaRtfPayload(rawRtf: string): Uint8Array {
  const body = new TextEncoder().encode(rawRtf);
  return concatBytes([u32le(body.byteLength + 12), u32le(body.byteLength), u32le(0x414c454d), u32le(0), body]);
}

/**
 * Builds a minimal LZFu compressed MS-OXRTFCP payload referencing the initial 207-byte dictionary
 * (offset 0, length 6 -> "{\rtf1") followed by literal bytes and end-of-stream marker.
 */
export function buildLzfuRtfPayload(extraBody: string): Uint8Array {
  const literal = new TextEncoder().encode(extraBody);
  const tokens: number[] = [];

  // Control byte 1: bit 0 = 1 (dictionary ref offset 0, len 4+2=6 -> "{\rtf1"), bits 1..7 = literals.
  // Encode all remaining literal bytes with control byte 0x00.
  // Keep reference simple: offset 0, rawLen 6 => b1=0x00, b2=0x04 (len = 4+2 = 6).
  const chunks: number[] = [];
  let flag = 0x01; // bit 0 is reference
  chunks.push(0x00, 0x04); // dict[0..6) = "{\rtf1"
  let writeOffset = 207 + 6;
  let bitIdx = 1;

  for (const b of literal) {
    if (bitIdx === 8) {
      tokens.push(flag, ...chunks);
      chunks.length = 0;
      flag = 0;
      bitIdx = 0;
    }
    chunks.push(b);
    writeOffset = (writeOffset + 1) & 4095;
    bitIdx++;
  }

  // Append end-of-stream marker: reference with dictOffset == current writeOffset.
  if (bitIdx === 8) {
    tokens.push(flag, ...chunks);
    chunks.length = 0;
    flag = 0;
    bitIdx = 0;
  }
  flag |= 1 << bitIdx;
  const eosB1 = (writeOffset >> 4) & 0xff;
  const eosB2 = (writeOffset & 0x0f) << 4;
  chunks.push(eosB1, eosB2);
  tokens.push(flag, ...chunks);

  const compressed = new Uint8Array(tokens);
  const rawSize = 6 + literal.byteLength;
  return concatBytes([u32le(compressed.byteLength + 12), u32le(rawSize), u32le(0x75465a4c), u32le(0), compressed]);
}

/**
 * Builds a spec-valid synthetic MS-OXTNEF (`winmail.dat`) fixture with:
 * - Message subject, sender, date, message class, OEM codepage 65001 (UTF-8)
 * - MAPI HTML body (containing script + remote tracking pixel for sandbox testing)
 * - MAPI compressed RTF body (LZFu)
 * - Attachment 1: malicious path-traversal filename (`../../evil:report?.txt`)
 * - Attachment 2: embedded vCard (`alice.vcf`)
 * - Attachment 3: embedded iCalendar (`meeting.ics`)
 */
export function buildSyntheticTnef(options?: { useMelaRtf?: boolean; corruptChecksum?: boolean }): Uint8Array {
  const header = concatBytes([u32le(TNEF_SIGNATURE), u16le(0x0001)]);

  const dtr = concatBytes([u16le(2026), u16le(12), u16le(25), u16le(9), u16le(30), u16le(0), u16le(5)]);
  const html = '<html><body><p>Hello from TNEF</p><script>alert(1)</script><img src="https://tracker.example/p.gif"></body></html>';
  const rtf = options?.useMelaRtf
    ? buildMelaRtfPayload('{\\rtf1\\ansi Hello MELA \\b world\\b0\\par}')
    : buildLzfuRtfPayload('\\ansi Hello LZFu\\par}');

  const msgProps = mapiPropBlock([
    mapiPropBinary(0x1013, new TextEncoder().encode(html)),
    mapiPropBinary(0x1009, rtf)
  ]);

  const vcardBytes = new TextEncoder().encode(
    'BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Alice Example\r\nTEL;TYPE=CELL:+15551234567\r\nEMAIL:alice@example.test\r\nEND:VCARD\r\n'
  );
  const icsBytes = new TextEncoder().encode(
    'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nSUMMARY:Project Review\r\nDTSTART:20261228T100000Z\r\nDTEND:20261228T110000Z\r\nLOCATION:Room 4\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n'
  );

  const evilAttProps = mapiPropBlock([
    mapiPropUnicode(0x3707, '../../evil:report?.txt'),
    mapiPropUnicode(0x370e, 'text/plain')
  ]);

  const vcfAttProps = mapiPropBlock([
    mapiPropUnicode(0x3707, 'alice.vcf'),
    mapiPropUnicode(0x370e, 'text/vcard')
  ]);

  const icsAttProps = mapiPropBlock([
    mapiPropUnicode(0x3707, 'meeting.ics'),
    mapiPropUnicode(0x370e, 'text/calendar')
  ]);

  const attrs = [
    tnefAttr(0x01, 0x0003, 0x9006, u32le(0x00010000)),
    tnefAttr(0x01, 0x0006, 0x9007, u32le(65001)),
    tnefAttr(0x01, 0x0007, 0x8008, cString('IPM.Note')),
    tnefAttr(0x01, 0x0001, 0x8004, cString('Quarterly Update')),
    tnefAttr(0x01, 0x0006, 0x8000, cString('sender@example.test')),
    tnefAttr(0x01, 0x0003, 0x8005, dtr),
    tnefAttr(0x01, 0x0006, 0x9003, msgProps),

    // Attachment 1 (malicious filename)
    tnefAttr(0x02, 0x0006, 0x9002, new Uint8Array(14)),
    tnefAttr(0x02, 0x0001, 0x8010, cString('evil.txt')),
    tnefAttr(0x02, 0x0006, 0x800f, new TextEncoder().encode('Report contents')),
    tnefAttr(0x02, 0x0006, 0x9005, evilAttProps),

    // Attachment 2 (embedded vCard)
    tnefAttr(0x02, 0x0006, 0x9002, new Uint8Array(14)),
    tnefAttr(0x02, 0x0001, 0x8010, cString('alice.vcf')),
    tnefAttr(0x02, 0x0006, 0x800f, vcardBytes),
    tnefAttr(0x02, 0x0006, 0x9005, vcfAttProps),

    // Attachment 3 (embedded iCalendar)
    tnefAttr(0x02, 0x0006, 0x9002, new Uint8Array(14)),
    tnefAttr(0x02, 0x0001, 0x8010, cString('meeting.ics')),
    tnefAttr(0x02, 0x0006, 0x800f, icsBytes),
    tnefAttr(0x02, 0x0006, 0x9005, icsAttProps)
  ];

  const stream = concatBytes([header, ...attrs]);
  if (options?.corruptChecksum) {
    stream[stream.byteLength - 1] = stream[stream.byteLength - 1]! ^ 0xff;
  }
  return stream;
}

/**
 * Builds a multipart `.eml` fixture with:
 * - RFC 2047 UTF-8 encoded Subject (Hindi + emoji)
 * - Multipart alternative (plain + untrusted HTML referencing inline CID + remote image)
 * - Inline CID PNG image
 * - Attachment with RFC 2231 UTF-8 filename continuation
 * - Nested winmail.dat (MS-TNEF)
 */
export function buildSyntheticEml(): Uint8Array {
  const tnefBytes = buildSyntheticTnef();
  const tnefB64 = Buffer.from(tnefBytes).toString('base64').replace(/(.{76})/g, '$1\r\n');
  const subjectB64 = Buffer.from('रिपोर्ट — Test 🚀', 'utf8').toString('base64');
  const tinyPngB64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

  const eml = [
    `From: =?UTF-8?Q?Priya_Sharma?= <priya@example.test>`,
    `To: Bob Example <bob@example.test>, Carol <carol@example.test>`,
    `Subject: =?UTF-8?B?${subjectB64}?=`,
    `Date: Fri, 25 Dec 2026 09:30:00 +0530`,
    `Message-ID: <fixture-1@zixtool.online>`,
    `MIME-Version: 1.0`,
    `Content-Type: multipart/mixed; boundary="outer-bound"`,
    ``,
    `--outer-bound`,
    `Content-Type: multipart/related; boundary="rel-bound"`,
    ``,
    `--rel-bound`,
    `Content-Type: multipart/alternative; boundary="alt-bound"`,
    ``,
    `--alt-bound`,
    `Content-Type: text/plain; charset="utf-8"`,
    `Content-Transfer-Encoding: quoted-printable`,
    ``,
    `Hello Bob,=0D=0APlease see the attached report =E2=9C=85`,
    ``,
    `--alt-bound`,
    `Content-Type: text/html; charset="utf-8"`,
    `Content-Transfer-Encoding: 7bit`,
    ``,
    `<html><body><p>Hello Bob</p><img src="cid:logo1"><img src="https://evil.example/pixel.png"><script>alert(1)</script></body></html>`,
    ``,
    `--alt-bound--`,
    ``,
    `--rel-bound`,
    `Content-Type: image/png; name="logo.png"`,
    `Content-Disposition: inline; filename="logo.png"`,
    `Content-ID: <logo1>`,
    `Content-Transfer-Encoding: base64`,
    ``,
    tinyPngB64,
    ``,
    `--rel-bound--`,
    ``,
    `--outer-bound`,
    `Content-Type: text/plain; charset="utf-8"`,
    `Content-Disposition: attachment;`,
    ` filename*0*=utf-8''%E0%A4%B0%E0%A4%BF%E0%A4%AA%E0%A5%8B%E0%A4%B0%E0%A5%8D;`,
    ` filename*1*=%E0%A4%9F-notes.txt`,
    `Content-Transfer-Encoding: 7bit`,
    ``,
    `Notes inside UTF-8 RFC 2231 attachment.`,
    ``,
    `--outer-bound`,
    `Content-Type: application/ms-tnef; name="winmail.dat"`,
    `Content-Disposition: attachment; filename="winmail.dat"`,
    `Content-Transfer-Encoding: base64`,
    ``,
    tnefB64,
    ``,
    `--outer-bound--`,
    ``
  ].join('\r\n');

  return new TextEncoder().encode(eml);
}
