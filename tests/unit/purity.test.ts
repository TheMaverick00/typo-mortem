import { describe, expect, it } from 'vitest';

// Pure-module sources as raw text. Vite resolves the globs at transform time.
const engineSources = import.meta.glob<string>('/src/engine/**/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const coachSources = import.meta.glob<string>('/src/coach/**/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
});

type Rule = { readonly name: string; readonly pattern: RegExp };

const forbidden: readonly Rule[] = [
  { name: 'react import', pattern: /\bfrom\s*['"]react(?:-dom)?(?:\/[^'"]*)?['"]/ },
  { name: 'react side-effect import', pattern: /\bimport\s*['"]react(?:-dom)?(?:\/[^'"]*)?['"]/ },
  { name: 'react dynamic import', pattern: /\bimport\s*\(\s*['"]react(?:-dom)?(?:\/[^'"]*)?['"]/ },
  { name: 'react require', pattern: /\brequire\s*\(\s*['"]react(?:-dom)?(?:\/[^'"]*)?['"]/ },
  { name: 'Date.now', pattern: /\bDate\s*\.\s*now\b/ },
  { name: 'new Date', pattern: /\bnew\s+Date\b/ },
  { name: 'performance.now', pattern: /\bperformance\s*\.\s*now\b/ },
  { name: 'Math.random', pattern: /\bMath\s*\.\s*random\b/ },
];

/** Coach code reaches the engine only through src/engine/index.ts. */
const coachOnly: readonly Rule[] = [
  {
    name: 'deep engine import',
    pattern: /\b(?:from|import)\s*\(?\s*['"](?:\.\.\/)+engine\/(?!index(?:\.ts)?['"])[^'"]*['"]/,
  },
];

/** Removes block and line comments. A string containing "//" also loses the rest of its line. */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

function violations(source: string, rules: readonly Rule[] = forbidden): string[] {
  const code = stripComments(source);
  return rules.filter(({ pattern }) => pattern.test(code)).map(({ name }) => name);
}

describe('purity scan', () => {
  it('finds engine and coach source files to scan', () => {
    expect(Object.keys(engineSources).length).toBeGreaterThan(0);
    expect(Object.keys(coachSources).length).toBeGreaterThan(0);
  });

  it.each(Object.entries(engineSources))('%s has no React, DOM clock or randomness', (_path, source) => {
    expect(violations(source)).toEqual([]);
  });

  it.each(Object.entries(coachSources))(
    '%s has no React, DOM clock, randomness or deep engine import',
    (_path, source) => {
      expect(violations(source, [...forbidden, ...coachOnly])).toEqual([]);
    },
  );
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

  it.each([
    "import { applyEvent } from '../engine/session';",
    'import type { Session } from "../engine/types";',
    "import { x } from '../../engine/clock';",
    "const m = import('../engine/session');",
  ])('flags a deep engine import: %s', (source) => {
    expect(violations(source, coachOnly)).toEqual(['deep engine import']);
  });

  it.each([
    "import type { Result } from '../engine';",
    "import { createSession } from '../engine/index';",
    "import { x } from './engineHelpers';",
  ])('allows an engine index import: %s', (source) => {
    expect(violations(source, coachOnly)).toEqual([]);
  });
});
