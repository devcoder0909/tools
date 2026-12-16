import { describe, it, expect } from 'vitest';
import { getAllTools, getToolBySlug, getAllFormats, getIndexableTools } from '../../src/registry';

describe('Registry Loader (Focused High-Volume Core)', () => {
  it('loads all 30 flagship high-volume tools from tools.yaml', () => {
    const tools = getAllTools();
    expect(tools.length).toBe(30);
    expect(tools.some((t) => t.slug === 'heic-to-jpg')).toBe(true);
    expect(tools.some((t) => t.slug === 'avif-to-jpg')).toBe(true);
    expect(tools.some((t) => t.slug === 'shopify-image-resizer')).toBe(true);
    expect(tools.some((t) => t.slug === '3000x3000-image-converter')).toBe(true);
    expect(tools.some((t) => t.slug === 'bulk-image-reducer')).toBe(true);
    expect(tools.some((t) => t.slug === '2x2-to-4x6-photo-converter')).toBe(true);
    expect(tools.some((t) => t.slug === 'increase-image-size-kb')).toBe(true);
    expect(tools.some((t) => t.slug === 'us-passport-photo-maker')).toBe(true);
    expect(tools.some((t) => t.slug === 'prorated-rent-calculator')).toBe(true);
    expect(tools.some((t) => t.slug === 'tip-calculator-before-tax')).toBe(true);
    expect(tools.some((t) => t.slug === 'jfif-to-jpg')).toBe(true);
    expect(tools.some((t) => t.slug === 'word-counter')).toBe(true);
    expect(tools.some((t) => t.slug === 'gta-6-pc-specs-calculator')).toBe(false);
  });

  it('correctly filters indexable reviewed flagship tools and excludes retired bloat', () => {
    const indexable = getIndexableTools();
    expect(indexable.length).toBe(30);
    expect(indexable.every((tool) => tool.indexable && tool.reviewed && !!tool.last_reviewed)).toBe(true);

    for (const slug of [
      'heic-to-jpg',
      'image-compressor',
      'compress-image-to-50kb',
      'merge-pdf',
      'percentage-calculator',
      'tip-calculator',
      'bmi-calculator',
      'loan-calculator',
      'json-formatter',
      'qr-code-generator',
    ]) {
      const found = indexable.find((t) => t.slug === slug);
      expect(found, `Expected flagship tool ${slug}`).toBeDefined();
      expect(found?.indexable).toBe(true);
    }
  });

  it('loads core format hubs cleanly without diluted WebP/AVIF hubs', () => {
    const formats = getAllFormats();
    expect(formats.length).toBeGreaterThanOrEqual(9);
    const jpg = formats.find((f) => f.id === 'jpg');
    expect(jpg?.name).toBe('JPEG / JPG');
    expect(jpg?.hub).toBe(true);
    expect(formats.find((f) => f.id === 'webp')?.indexable).toBe(false);
    expect(formats.find((f) => f.id === 'avif')?.indexable).toBe(false);
  });

  it('finds flagship tool by slug', () => {
    const tool = getToolBySlug('heic-to-jpg');
    expect(tool).toBeDefined();
    expect(tool?.kind).toBe('converter');
    expect(tool?.from).toBe('heic');
    expect(tool?.to).toBe('jpg');
  });
});
