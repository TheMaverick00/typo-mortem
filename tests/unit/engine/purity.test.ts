import { describe, expect, it } from 'vitest';

// Engine sources as raw text. Vite resolves the glob at transform time.
const sources = import.meta.glob<string>('/src/engine/**/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const forbidden: ReadonlyArray<{ name: string; pattern: RegExp }> = [
  { name: 'react import', pattern: /\bfrom\s*['"]react(?:-dom)?(?:\/[^'"]*)?['"]/ },
  { name: 'react side-effect import', pattern: /\bimport\s*['"]react(?:-dom)?(?:\/[^'"]*)?['"]/ },
  { name: 'react dynamic import', pattern: /\bimport\s*\(\s*['"]react(?:-dom)?(?:\/[^'"]*)?['"]/ },
  { name: 'react require', pattern: /\brequire\s*\(\s*['"]react(?:-dom)?(?:\/[^'"]*)?['"]/ },
  { name: 'Date.now', pattern: /\bDate\s*\.\s*now\b/ },
  { name: 'new Date', pattern: /\bnew\s+Date\b/ },
  { name: 'performance.now', pattern: /\bperformance\s*\.\s*now\b/ },
  { name: 'Math.random', pattern: /\bMath\s*\.\s*random\b/ },
];

/** Removes block and line comments. A string containing "//" also loses the rest of its line. */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

function violations(source: string): string[] {
  const code = stripComments(source);
  return forbidden.filter(({ pattern }) => pattern.test(code)).map(({ name }) => name);
}

describe('engine purity scan', () => {
  it('finds engine source files to scan', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(0);
  });

  it.each(Object.entries(sources))('%s has no React, DOM clock or randomness', (_path, source) => {
    expect(violations(source)).toEqual([]);
  });
});

describe('violations fixtures', () => {
  it('ignores forbidden names inside line and block comments', () => {
    const source = [
      '// Never call Date.now here.',
      '/* Do not use performance.now or Math.random,',
      '   and never import from "react". */',
      'export const x = 1; // new Date is not allowed',
    ].join('\n');
    expect(violations(source)).toEqual([]);
  });

  it.each([
    ['Date.now', 'export const t = Date.now();'],
    ['new Date', 'export const d = new Date();'],
    ['performance.now', 'export const t = performance.now();'],
    ['Math.random', 'export const r = Math.random();'],
    ['react import', "import { useState } from 'react';"],
    ['react import', 'import { createRoot } from "react-dom/client";'],
    ['react side-effect import', "import 'react';"],
    ['react dynamic import', "const m = import('react');"],
    ['react require', "const r = require('react-dom');"],
  ])('flags %s in code', (name, source) => {
    expect(violations(source)).toContain(name);
  });

  it('does not flag names that only contain a forbidden word', () => {
    const source = "import { x } from './reactive';\nexport const mandate = 1;";
    expect(violations(source)).toEqual([]);
  });
});
