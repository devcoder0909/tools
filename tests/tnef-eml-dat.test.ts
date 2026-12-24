import { unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import {
  createZipFromAttachments,
  decompressRtf,
  hasTnefSignature,
  inspectDatBytes,
  inspectUntrustedHtml,
  parseEmlBytes,
  parseNestedTnef,
  parseTnefBytes,
  sanitizeFilename
} from '../src/parsers/index.ts';
import {
  buildLzfuRtfPayload,
  buildMelaRtfPayload,
  buildSyntheticEml,
  buildSyntheticTnef
} from './fixtures/binary-builders.ts';

describe('TNEF / RTF / EML / DAT parsers', () => {
  it('validates TNEF signature and rejects non-TNEF bytes honestly', () => {
    const bad = new TextEncoder().encode('not a tnef file');
    expect(hasTnefSignature(bad)).toBe(false);
    const parsed = parseTnefBytes(bad);
    expect(parsed.validSignature).toBe(false);
    expect(parsed.issues.some((i) => i.code === 'INVALID_TNEF_SIGNATURE')).toBe(true);
  });

  it('decompresses MELA and LZFu compressed RTF using the [MS-OXRTFCP] 207-byte initial dictionary', () => {
    const mela = decompressRtf(buildMelaRtfPayload('{\\rtf1\\ansi Hello MELA \\b world\\b0\\par}'));
    expect(mela.magic).toBe('MELA');
    expect(mela.compressed).toBe(false);
    expect(mela.plainFallback).toContain('Hello MELA world');

    const lzfu = decompressRtf(buildLzfuRtfPayload('\\ansi Hello LZFu\\par}'));
    expect(lzfu.magic).toBe('LZFu');
    expect(lzfu.compressed).toBe(true);
    expect(lzfu.rawRtf).toBe('{\\rtf1\\ansi Hello LZFu\\par}');
    expect(lzfu.plainFallback).toContain('Hello LZFu');
  });

  it('parses synthetic winmail.dat extracting metadata, HTML/RTF bodies, sanitised attachments, vCard, and iCal', () => {
    const tnefBytes = buildSyntheticTnef();
    const res = parseTnefBytes(tnefBytes);

    expect(res.validSignature).toBe(true);
    expect(res.subject).toBe('Quarterly Update');
    expect(res.from).toBe('sender@example.test');
    expect(res.messageClass).toBe('IPM.Note');
    expect(res.sentDate).toBe('2026-12-25T09:30:00Z');
    expect(res.bodyRtf?.magic).toBe('LZFu');
    expect(res.bodyHtml).toContain('Hello from TNEF');
    expect(res.bodyPlain).toBe('Hello from TNEF');

    const htmlFlags = inspectUntrustedHtml(res.bodyHtml ?? '');
    expect(htmlFlags.hasScripts).toBe(true);
    expect(htmlFlags.hasRemoteResources).toBe(true);

    expect(res.attachments).toHaveLength(3);
    expect(res.attachments[0]!.sanitisedName).toBe('evil_report_.txt');
    expect(res.issues.some((i) => i.code === 'UNSAFE_FILENAME_SANITIZED')).toBe(true);

    expect(res.embeddedContacts).toHaveLength(1);
    expect(res.embeddedContacts[0]!.formattedName).toBe('Alice Example');
    expect(res.embeddedEvents).toHaveLength(1);
    expect(res.embeddedEvents[0]!.summary).toBe('Project Review');

    const zip = unzipSync(createZipFromAttachments(res.attachments));
    expect(Object.keys(zip).sort()).toEqual(['alice.vcf', 'evil_report_.txt', 'meeting.ics']);
  });

  it('reports checksum mismatch warnings without crashing', () => {
    const badChecksum = buildSyntheticTnef({ corruptChecksum: true });
    const res = parseTnefBytes(badChecksum);
    expect(res.validSignature).toBe(true);
    expect(res.issues.some((i) => i.code === 'TNEF_CHECKSUM_MISMATCH')).toBe(true);
  });

  it('parses multipart EML with RFC 2047 subject, RFC 2231 filename, inline CID, untrusted HTML flags, and nested winmail.dat', () => {
    const emlBytes = buildSyntheticEml();
    const res = parseEmlBytes(emlBytes, { fileName: 'sample.eml' });

    expect(res.from).toBe('Priya Sharma <priya@example.test>');
    expect(res.to).toHaveLength(2);
    expect(res.subject).toBe('रिपोर्ट — Test 🚀');
    expect(res.bodyPlain).toContain('Please see the attached report ✅');
    expect(res.bodyHtml).toContain('cid:logo1');
    expect(inspectUntrustedHtml(res.bodyHtml ?? '').hasScripts).toBe(true);
    expect(inspectUntrustedHtml(res.bodyHtml ?? '').hasRemoteResources).toBe(true);
    expect(Object.keys(res.inlineImages)).toEqual(['logo1']);

    expect(res.attachments).toHaveLength(2);
    expect(res.attachments[0]!.sanitisedName).toBe('रिपोर्ट-notes.txt');

    expect(res.nestedTnefParts).toHaveLength(1);
    expect(res.nestedTnefParts[0]!.sanitisedName).toBe('winmail.dat');
    const nested = parseNestedTnef(res.nestedTnefParts[0]!);
    expect(nested.validSignature).toBe(true);
    expect(nested.subject).toBe('Quarterly Update');
    expect(nested.attachments).toHaveLength(3);
  });

  it('detects DAT files honestly by magic bytes, plain text, or unknown binary with hex preview', () => {
    const tnef = inspectDatBytes(buildSyntheticTnef(), { fileName: 'ATT0001.dat' });
    expect(tnef.detectedKind).toBe('tnef');
    expect(tnef.tnef?.validSignature).toBe(true);

    const pdf = inspectDatBytes(new TextEncoder().encode('%PDF-1.7 dummy'), { fileName: 'file.dat' });
    expect(pdf.detectedKind).toBe('pdf');

    const png = inspectDatBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]), { fileName: 'img.dat' });
    expect(png.detectedKind).toBe('png');

    const vcf = inspectDatBytes(new TextEncoder().encode('BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Test\r\nEND:VCARD'), { fileName: 'c.dat' });
    expect(vcf.detectedKind).toBe('vcf');

    const gvcf = inspectDatBytes(new TextEncoder().encode('##fileformat=VCFv4.2\n#CHROM\tPOS'), { fileName: 'dna.dat' });
    expect(gvcf.detectedKind).toBe('genomics_vcf');

    const plain = inspectDatBytes(new TextEncoder().encode('setting=true\nport=8080\n'), { fileName: 'config.dat' });
    expect(plain.detectedKind).toBe('plain_text');
    expect(plain.previewText).toContain('setting=true');

    const bin = inspectDatBytes(new Uint8Array([0xde, 0xad, 0xbe, 0xef, 0x00, 0x01, 0x02, 0x03]), { fileName: 'game.dat' });
    expect(bin.detectedKind).toBe('unknown_binary');
    expect(bin.honestNote).toContain('depend on the program that created it');
    expect(bin.hexPreview).toContain('DE AD BE EF');
  });

  it('reports empty EML and truncated winmail.dat files as clear errors', () => {
    const emptyEml = parseEmlBytes(new Uint8Array(0), { fileName: 'empty.eml' });
    expect(emptyEml.issues.some((i) => i.severity === 'error')).toBe(true);

    const truncatedTnef = parseTnefBytes(new Uint8Array([0x78, 0x9f, 0x3e, 0x22, 0x01, 0x02]));
    expect(truncatedTnef.issues.some((i) => i.severity === 'error' && i.code === 'TNEF_TRUNCATED')).toBe(true);
  });

  it('sanitises Windows reserved names, traversal paths, and bidi override chars', () => {
    expect(sanitizeFilename('..\\..\\Windows\\System32\\CON.txt').name).toBe('_CON.txt');
    expect(sanitizeFilename('invoice\u202Egpj.exe').name).not.toContain('\u202E');
    expect(sanitizeFilename('../../..').name).toBe('attachment.bin');
  });
});
