import { describe, expect, it } from 'vitest';
import { formatOutputFileName, injectJpeg300DpiAndPad, parseSkuCsv } from '../../src/utils/image-pack-math';

describe('image-pack-math', () => {
  it('parses two-column SKU CSV cleanly while skipping header row', () => {
    const csv = [
      'original_filename,new_sku',
      '"IMG_0012.JPG",PROD-BLUE-01',
      'sneaker.png, SHOE-RED-09 ',
    ].join('\n');

    expect(parseSkuCsv(csv)).toEqual({
      'img_0012.jpg': 'PROD-BLUE-01',
      'sneaker.png': 'SHOE-RED-09',
    });
  });

  it('formats output filenames with {SKU}-{INDEX}, CSV overrides, and clean extensions', () => {
    expect(
      formatOutputFileName({
        pattern: '{SKU}-{INDEX}',
        originalName: 'chair-photo.png',
        index: 7,
        ext: 'webp',
      })
    ).toBe('SKU-007.webp');

    expect(
      formatOutputFileName({
        pattern: '{SKU}-{INDEX}',
        skuOverride: 'OAK-CHAIR-2048',
        originalName: 'chair-photo.png',
        index: 7,
        ext: 'webp',
      })
    ).toBe('OAK-CHAIR-2048.webp');
  });

  it('sets JFIF 300 DPI and pads valid COM markers cleanly before EOI to hit minimum KB', () => {
    // Minimal synthetic JFIF JPEG stream: SOI + JFIF APP0 (16 bytes) + EOI
    const sample = new Uint8Array([
      0xff, 0xd8,
      0xff, 0xe0, 0x00, 0x10,
      0x4a, 0x46, 0x49, 0x46, 0x00,
      0x01, 0x01, 0x00, 0x00, 0x48, 0x00, 0x48, 0x00, 0x00,
      0xff, 0xd9,
    ]);

    const padded = injectJpeg300DpiAndPad({
      jpegBytes: sample,
      inject300Dpi: true,
      targetMinBytes: 51200,
    });

    expect(padded.length).toBeGreaterThanOrEqual(51200);
    // JFIF units & 300 DPI (0x012C)
    expect(padded[13]).toBe(1);
    expect((padded[14] << 8) | padded[15]).toBe(300);
    expect((padded[16] << 8) | padded[17]).toBe(300);
    // Valid JPEG COM marker inserted before final EOI
    expect(padded[20]).toBe(0xff);
    expect(padded[21]).toBe(0xfe);
    expect(padded[padded.length - 2]).toBe(0xff);
    expect(padded[padded.length - 1]).toBe(0xd9);
  });
});
