import { describe, expect, it } from 'vitest';
import { analyzeSvg, auditAccessibility, buildStructureReport } from './inspect';

const SAMPLE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100" role="img" aria-label="Demo artwork">
  <title>Demo art</title>
  <desc>A sample drawing.</desc>
  <defs><linearGradient id="g"><stop offset="0" stop-color="#000000"/></linearGradient></defs>
  <style>.a { fill: url(#g); }</style>
  <g class="a group">
    <rect id="r" class="a" width="10" height="10"/>
    <rect id="r" class="a" width="20" height="20"/>
    <circle cx="5" cy="5" r="2" style="fill:#ffffff"/>
  </g>
  <image href="https://example.com/photo.png" width="10" height="10"/>
</svg>`;

describe('analyzeSvg', () => {
  it('extracts dimensions, metadata and counts', () => {
    const { analysis, error } = analyzeSvg(SAMPLE);
    expect(error).toBeUndefined();
    expect(analysis).not.toBeNull();
    const a = analysis!;
    expect(a.dimensions.viewBox).toBe('0 0 100 100');
    expect(a.dimensions.hasIntrinsicSize).toBe(true);
    expect(a.elementCount).toBe(11);
    expect(a.hasTitle).toBe(true);
    expect(a.titleText).toBe('Demo art');
    expect(a.hasDesc).toBe(true);
    expect(a.role).toBe('img');
    expect(a.ariaLabel).toBe('Demo artwork');
    expect(a.styleElements).toBe(1);
    expect(a.inlineStyleAttrs).toBe(1);
    expect(a.major.gradients).toBe(1);
    expect(a.major.shapes).toBe(3);
    expect(a.major.groups).toBe(1);
    expect(a.major.images).toBe(1);
    expect(a.maxDepth).toBeGreaterThanOrEqual(3);
  });

  it('lists IDs, duplicates and classes', () => {
    const a = analyzeSvg(SAMPLE).analysis!;
    expect(a.ids.map((entry) => entry.value)).toEqual(expect.arrayContaining(['g', 'r']));
    expect(a.duplicateIds).toEqual(['r']);
    const classA = a.classes.find((entry) => entry.name === 'a');
    expect(classA?.count).toBe(3);
    expect(a.classes.some((entry) => entry.name === 'group')).toBe(true);
  });

  it('finds external references', () => {
    const a = analyzeSvg(SAMPLE).analysis!;
    expect(a.externalRefs).toEqual([
      expect.objectContaining({ element: 'image', value: 'https://example.com/photo.png' }),
    ]);
  });

  it('builds a pruned structure tree', () => {
    const a = analyzeSvg(SAMPLE).analysis!;
    expect(a.tree.map((node) => node.tag)).toEqual([
      'title',
      'desc',
      'defs',
      'style',
      'g',
      'image',
    ]);
    const group = a.tree.find((node) => node.tag === 'g');
    expect(group?.classes).toEqual(['a', 'group']);
    expect(group?.children.map((node) => node.tag)).toEqual(['rect', 'rect', 'circle']);
    expect(group?.children[0]?.id).toBe('r');
    expect(a.treeTruncated).toBe(false);
  });

  it('records sanitized content and removed items', () => {
    const dirty = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" onload="alert(1)">
      <script>alert(2)</script>
      <rect width="10" height="10" onclick="alert(3)"/>
    </svg>`;
    const a = analyzeSvg(dirty).analysis!;
    expect(a.removed.length).toBeGreaterThan(0);
    expect(a.sanitizedSvg).not.toMatch(/script|onload|onclick/i);
    expect(a.sanitizedSvg).toContain('rect');
  });

  it('returns an error for invalid markup', () => {
    const result = analyzeSvg('<svg><g></svg>');
    expect(result.analysis).toBeNull();
    expect(result.error).toBeTruthy();
  });
});

describe('auditAccessibility', () => {
  it('passes a well-formed, labelled SVG', () => {
    const a = analyzeSvg(SAMPLE).analysis!;
    const items = auditAccessibility(a);
    expect(items).toHaveLength(8);
    const byId = new Map(items.map((item) => [item.id, item]));
    expect(byId.get('title')?.status).toBe('pass');
    expect(byId.get('description')?.status).toBe('pass');
    expect(byId.get('viewbox')?.status).toBe('pass');
    expect(byId.get('dimensions')?.status).toBe('pass');
    expect(byId.get('ids')?.status).toBe('fail');
    expect(byId.get('external')?.status).toBe('warn');
    expect(byId.get('role')?.status).toBe('pass');
  });

  it('fails a bare SVG without a title or viewBox', () => {
    const a = analyzeSvg('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><rect width="24" height="24"/></svg>')
      .analysis!;
    const byId = new Map(auditAccessibility(a).map((item) => [item.id, item]));
    expect(byId.get('title')?.status).toBe('fail');
    expect(byId.get('viewbox')?.status).toBe('fail');
    expect(byId.get('description')?.status).toBe('warn');
  });
});

describe('buildStructureReport', () => {
  it('produces valid JSON with the expected fields', () => {
    const a = analyzeSvg(SAMPLE).analysis!;
    const report = buildStructureReport(a);
    const parsed = JSON.parse(report) as Record<string, unknown>;
    expect(parsed.generator).toBe('VectorForge');
    expect(parsed.viewBox).toBe('0 0 100 100');
    expect(parsed.elementCount).toBe(11);
    expect(Array.isArray(parsed.elements)).toBe(true);
    expect(Array.isArray(parsed.tree)).toBe(true);
    expect(report.endsWith('\n')).toBe(true);
  });
});
