import { computeTnefChecksum, TNEF_SIGNATURE } from '../parsers/tnef.ts';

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

function buildLzfuRtfPayload(extraBody: string): Uint8Array {
  const literal = new TextEncoder().encode(extraBody);
  const tokens: number[] = [];
  const chunks: number[] = [];
  let flag = 0x01; // bit 0 references dict[0..6) = "{\rtf1"
  chunks.push(0x00, 0x04);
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

  if (bitIdx === 8) {
    tokens.push(flag, ...chunks);
    chunks.length = 0;
    flag = 0;
    bitIdx = 0;
  }
  flag |= 1 << bitIdx;
  chunks.push((writeOffset >> 4) & 0xff, (writeOffset & 0x0f) << 4);
  tokens.push(flag, ...chunks);

  const compressed = new Uint8Array(tokens);
  const rawSize = 6 + literal.byteLength;
  return concatBytes([u32le(compressed.byteLength + 12), u32le(rawSize), u32le(0x75465a4c), u32le(0), compressed]);
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  const b64 = typeof btoa === 'function' ? btoa(binary) : Buffer.from(bytes).toString('base64');
  return b64.replace(/(.{76})/g, '$1\r\n');
}

export function buildSampleWinmailDat(): Uint8Array {
  const enc = new TextEncoder();
  const header = concatBytes([u32le(TNEF_SIGNATURE), u16le(0x0001)]);
  const dtr = concatBytes([u16le(2026), u16le(12), u16le(25), u16le(10), u16le(15), u16le(0), u16le(5)]);

  const html = [
    '<!doctype html><html><body>',
    '<h3>Sample Outlook RTF message</h3>',
    '<p>This dummy <strong>winmail.dat</strong> file was decoded locally in your browser.</p>',
    '<p>It includes a text report (with a path prefix stripped for safety), an embedded vCard contact, and a calendar invite.</p>',
    '<img src="https://tracker.invalid/pixel.gif" alt="Blocked remote tracking pixel">',
    '<script>window.__zixtoolXss = true;</script>',
    '</body></html>'
  ].join('');

  const rtf = buildLzfuRtfPayload('\\ansi Sample compressed RTF body from MS-OXRTFCP.\\par}');
  const msgProps = mapiPropBlock([
    mapiPropBinary(0x1013, enc.encode(html)),
    mapiPropBinary(0x1009, rtf)
  ]);

  const reportBytes = enc.encode(
    'ZixTool sample attachment\r\n\r\nDummy quarterly summary:\r\n- Item A: 42\r\n- Item B: 18\r\n\r\nAll data is fictional.\r\n'
  );
  const vcardBytes = enc.encode(
    'BEGIN:VCARD\r\nVERSION:3.0\r\nN:Example;Alice;;;\r\nFN:Alice Example\r\nORG:North Co\r\nTEL;TYPE=CELL:+1 555 010 0199\r\nEMAIL;TYPE=WORK:alice@example.test\r\nEND:VCARD\r\n'
  );
  const icsBytes = enc.encode(
    'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nSUMMARY:Project Review (Dummy)\r\nDTSTART:20261228T100000Z\r\nDTEND:20261228T110000Z\r\nLOCATION:Conference Room B\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n'
  );

  const attrs = [
    tnefAttr(0x01, 0x0003, 0x9006, u32le(0x00010000)),
    tnefAttr(0x01, 0x0006, 0x9007, u32le(65001)),
    tnefAttr(0x01, 0x0007, 0x8008, cString('IPM.Note')),
    tnefAttr(0x01, 0x0001, 0x8004, cString('Sample Quarterly Update')),
    tnefAttr(0x01, 0x0006, 0x8000, cString('sender@example.test')),
    tnefAttr(0x01, 0x0003, 0x8005, dtr),
    tnefAttr(0x01, 0x0006, 0x9003, msgProps),

    // Attachment 1: demonstrates filename path sanitisation
    tnefAttr(0x02, 0x0006, 0x9002, new Uint8Array(14)),
    tnefAttr(0x02, 0x0001, 0x8010, cString('summary.txt')),
    tnefAttr(0x02, 0x0006, 0x800f, reportBytes),
    tnefAttr(0x02, 0x0006, 0x9005, mapiPropBlock([
      mapiPropUnicode(0x3707, '../../quarterly-summary.txt'),
      mapiPropUnicode(0x370e, 'text/plain')
    ])),

    // Attachment 2: embedded vCard contact
    tnefAttr(0x02, 0x0006, 0x9002, new Uint8Array(14)),
    tnefAttr(0x02, 0x0001, 0x8010, cString('alice.vcf')),
    tnefAttr(0x02, 0x0006, 0x800f, vcardBytes),
    tnefAttr(0x02, 0x0006, 0x9005, mapiPropBlock([
      mapiPropUnicode(0x3707, 'alice.vcf'),
      mapiPropUnicode(0x370e, 'text/vcard')
    ])),

    // Attachment 3: embedded iCalendar event
    tnefAttr(0x02, 0x0006, 0x9002, new Uint8Array(14)),
    tnefAttr(0x02, 0x0001, 0x8010, cString('meeting.ics')),
    tnefAttr(0x02, 0x0006, 0x800f, icsBytes),
    tnefAttr(0x02, 0x0006, 0x9005, mapiPropBlock([
      mapiPropUnicode(0x3707, 'meeting.ics'),
      mapiPropUnicode(0x370e, 'text/calendar')
    ]))
  ];

  return concatBytes([header, ...attrs]);
}

export function buildSampleEml(): Uint8Array {
  const tnefB64 = bytesToBase64(buildSampleWinmailDat());
  const enc = new TextEncoder();
  const subjectUtf8 = enc.encode('रिपोर्ट — Sample Email with Attachments');
  const subjectB64 = bytesToBase64(subjectUtf8).replace(/\r\n/g, '');
  // 1x1 blue PNG for safe inline cid: preview
  const tinyPngB64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPj/HwADBwIAMCbHYQAAAABJRU5ErkJggg==';

  const eml = [
    'From: =?UTF-8?Q?Priya_Sharma?= <priya@example.test>',
    'To: Bob Example <bob@example.test>, Carol <carol@example.test>',
    `Subject: =?UTF-8?B?${subjectB64}?=`,
    'Date: Fri, 25 Dec 2026 10:15:00 +0530',
    'Message-ID: <sample-eml-1@zixtool.online>',
    'MIME-Version: 1.0',
    'Content-Type: multipart/mixed; boundary="outer-sample"',
    '',
    '--outer-sample',
    'Content-Type: multipart/related; boundary="rel-sample"',
    '',
    '--rel-sample',
    'Content-Type: multipart/alternative; boundary="alt-sample"',
    '',
    '--alt-sample',
    'Content-Type: text/plain; charset="utf-8"',
    'Content-Transfer-Encoding: quoted-printable',
    '',
    'Hello Bob,=0D=0AHere is a dummy .eml message with a nested winmail.dat attachment.',
    '',
    '--alt-sample',
    'Content-Type: text/html; charset="utf-8"',
    'Content-Transfer-Encoding: 7bit',
    '',
    '<!doctype html><html><body><p><strong>Hello Bob,</strong></p><p>Inline image (safe local data URI): <img src="cid:badge1" width="16" height="16" alt="Inline blue square"></p><p>Remote tracker (blocked): <img src="https://tracker.invalid/pixel.png" alt="Blocked remote image"></p><script>window.__zixtoolXss = true;</script></body></html>',
    '',
    '--alt-sample--',
    '',
    '--rel-sample',
    'Content-Type: image/png; name="badge.png"',
    'Content-Disposition: inline; filename="badge.png"',
    'Content-ID: <badge1>',
    'Content-Transfer-Encoding: base64',
    '',
    tinyPngB64,
    '',
    '--rel-sample--',
    '',
    '--outer-sample',
    'Content-Type: text/plain; charset="utf-8"',
    'Content-Disposition: attachment;',
    ' filename*0*=utf-8\'\'%E0%A4%B0%E0%A4%BF%E0%A4%AA%E0%A5%8B%E0%A4%B0%E0%A5%8D;',
    ' filename*1*=%E0%A4%9F-notes.txt',
    'Content-Transfer-Encoding: 7bit',
    '',
    'Dummy UTF-8 notes file encoded with RFC 2231 filename continuation.',
    '',
    '--outer-sample',
    'Content-Type: application/ms-tnef; name="winmail.dat"',
    'Content-Disposition: attachment; filename="winmail.dat"',
    'Content-Transfer-Encoding: base64',
    '',
    tnefB64,
    '',
    '--outer-sample--',
    ''
  ].join('\r\n');

  return enc.encode(eml);
}

export function buildSampleUnknownDat(): Uint8Array {
  const header = new Uint8Array([
    0x5a, 0x58, 0x44, 0x41, 0x54, 0x01, 0x00, 0x00,
    0xde, 0xad, 0xbe, 0xef, 0x10, 0x20, 0x30, 0x40,
    0x00, 0x04, 0x00, 0x00, 0x44, 0x55, 0x4d, 0x4d,
    0x59, 0x20, 0x42, 0x49, 0x4e, 0x41, 0x52, 0x59,
    0x20, 0x46, 0x49, 0x4c, 0x45, 0x00, 0xff, 0xfe,
    0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08
  ]);
  return header;
}
