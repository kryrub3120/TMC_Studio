import { test, expect } from 'vitest';
import { fileURLToPath } from 'url';
import { readFileSync } from 'fs';

const publicIdentityCSS = readFileSync(fileURLToPath(new URL('../pages/public-identity.css', import.meta.url)), 'utf8');
const siteKitCSS = readFileSync(fileURLToPath(new URL('../../../../packages/site-kit/src/identity.css', import.meta.url)), 'utf8');

const tsxFiles = [
  fileURLToPath(new URL('../pages/LandingPage.tsx', import.meta.url))
].map(path => readFileSync(path, 'utf8'));

test('public-identity.css tmc-display line-height', () => {
  const match = publicIdentityCSS.match(/line-height:\s*([\d.]+)/);
  expect(match?.[1]).toBeDefined();
  expect(Number(match[1])).toBeGreaterThanOrEqual(1.08);
});

test('site-kit kit-display line-height', () => {
  const match = siteKitCSS.match(/line-height:\s*([\d.]+)/);
  expect(match?.[1]).toBeDefined();
  expect(Number(match[1])).toBeGreaterThanOrEqual(1.08);
});

test('tsx files tmc-display classes', () => {
  tsxFiles.forEach(content => {
    expect(content).not.toMatch(/tmc-display.*?leading-\[1\\.0\d\]/);
    expect(content).not.toMatch(/tmc-display.*?leading-none/);
  });
});