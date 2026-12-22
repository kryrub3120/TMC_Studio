import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const read = (file: string) => readFileSync(resolve(here, file), 'utf8');
const count = (source: string, needle: string) => source.split(needle).length - 1;

// Minimal touch-target counts for coarse pointers (44 px targets, audit #251).
const RIGHT_INSPECTOR_MIN_H_11 = 7;
const PRIMITIVES_MIN_H_11 = 1;

describe('inspector touch targets (@media(pointer:coarse))', () => {
  it('RightInspector hides the mouse-only resize handle on coarse pointers', () => {
    const source = read('RightInspector.tsx');
    const resizeHandle = source.match(/className="[^"]*cursor-col-resize[^"]*"/);
    expect(resizeHandle).not.toBeNull();
    expect(resizeHandle?.[0]).toContain('[@media(pointer:coarse)]:hidden');
  });

  it('RightInspector grows tabs and panel buttons to 44 px on coarse pointers', () => {
    const source = read('RightInspector.tsx');
    expect(count(source, '[@media(pointer:coarse)]:min-h-11')).toBeGreaterThanOrEqual(
      RIGHT_INSPECTOR_MIN_H_11,
    );
  });

  it('RightInspector grows group lock/eye icon buttons to 44 × 44 px on coarse pointers', () => {
    const source = read('RightInspector.tsx');
    const lockButton = source.match(/onToggleGroupLock\?\.\(group\.id\)[^>]*className="([^"]+)"/);
    const visibilityButton = source.match(/onToggleGroupVisibility\?\.\(group\.id\)[^>]*className="([^"]+)"/);
    expect(lockButton).not.toBeNull();
    expect(visibilityButton).not.toBeNull();
    for (const match of [lockButton, visibilityButton]) {
      expect(match?.[1]).toContain('[@media(pointer:coarse)]:min-h-11');
      expect(match?.[1]).toContain('[@media(pointer:coarse)]:min-w-11');
    }
  });

  it('RightInspector grows object filter buttons to 44 px on coarse pointers', () => {
    const source = read('RightInspector.tsx');
    const filterButton = source.match(/onClick=\{\(\) => setFilter\(f\)\}[\s\S]{0,200}?className=\{`([^`]+)`\}/);
    expect(filterButton).not.toBeNull();
    expect(filterButton?.[1]).toContain('[@media(pointer:coarse)]:min-h-11');
  });

  it('RightInspector grows quick actions, default buttons, layers and object rows on coarse pointers', () => {
    const source = read('RightInspector.tsx');
    const checks: [string, RegExp][] = [
      ['set-as-default', /data-testid=\{testId\}[\s\S]{0,200}?className="([^"]+)"/],
      ['quick action', /data-tool=\{item\.action\}[\s\S]{0,200}?className="([^"]+)"/],
      ['command palette', /onAction\?\.\('open-palette'\)[\s\S]{0,200}?className="([^"]+)"/],
      ['multi-select labels', /onUpdateSelectedElements\?\.\(\{ showLabel: true \}\)[\s\S]{0,200}?className="([^"]+)"/],
      ['arrow quick actions', /startHead: 'arrow', endHead: 'arrow'[\s\S]{0,200}?className="([^"]+)"/],
      ['layer row', /onClick=\{\(\) => onToggle\?\.\(layer\.key\)\}[\s\S]{0,200}?className=\{`([^`]+)`\}/],
      ['object row', /onClick=\{\(\) => onSelectElement\?\.\(el\.id\)\}[\s\S]{0,200}?className=\{`([^`]+)`\}/],
    ];
    for (const [name, pattern] of checks) {
      const match = source.match(pattern);
      expect(match, name).not.toBeNull();
      expect(match?.[1], name).toContain('[@media(pointer:coarse)]:min-h-11');
    }
  });

  it('primitives grow segmented control and swatches on coarse pointers (toggle and slider keep their shape)', () => {
    const source = read('primitives.tsx');
    expect(count(source, '[@media(pointer:coarse)]:min-h-11')).toBeGreaterThanOrEqual(
      PRIMITIVES_MIN_H_11,
    );
    expect(source).toContain('[@media(pointer:coarse)]:h-11');
  });
});
