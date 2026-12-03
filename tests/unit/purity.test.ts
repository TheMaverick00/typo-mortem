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
const curriculumSources = import.meta.glob<string>('/src/curriculum/**/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const storageSources = import.meta.glob<string>('/src/storage/**/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const uiSources = import.meta.glob<string>('/src/ui/**/*.{ts,tsx}', {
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

/** Curriculum and storage code reach the engine and the coach only through their index files. */
const engineCoachIndexOnly: Rule = {
  name: 'deep engine or coach import',
  pattern: /\b(?:from|import)\s*\(?\s*['"](?:\.\.\/)+(?:engine|coach)\/(?!index(?:\.ts)?['"])[^'"]*['"]/,
};

/** Storage code reaches the curriculum only through src/curriculum/index.ts. */
const curriculumIndexOnly: Rule = {
  name: 'deep curriculum import',
  pattern: /\b(?:from|import)\s*\(?\s*['"](?:\.\.\/)+curriculum\/(?!index(?:\.ts)?['"])[^'"]*['"]/,
};

/** Only the localStorage adapter may touch localStorage. */
const noLocalStorage: Rule = { name: 'localStorage outside the adapter', pattern: /\blocalStorage\b/ };
const LOCAL_STORAGE_ADAPTER = '/src/storage/localStorageAdapter.ts';

/** UI code reaches the engine, coach, curriculum and storage only through their index files. */
const layerIndexOnly: Rule = {
  name: 'deep layer import',
  pattern:
    /\b(?:from|import)\s*\(?\s*['"](?:\.\.\/)+(?:engine|coach|curriculum|storage)\/(?!index(?:\.ts)?['"])[^'"]*['"]/,
};

const uiRules: readonly Rule[] = [layerIndexOnly, noLocalStorage];

function curriculumRules(): readonly Rule[] {
  return [...forbidden, engineCoachIndexOnly, noLocalStorage];
}

function storageRules(path: string): readonly Rule[] {
  const rules = [...forbidden, engineCoachIndexOnly, curriculumIndexOnly];
  return path === LOCAL_STORAGE_ADAPTER ? rules : [...rules, noLocalStorage];
}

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
    expect(Object.keys(curriculumSources).length).toBeGreaterThan(0);
    expect(Object.keys(storageSources).length).toBeGreaterThan(0);
    expect(Object.keys(uiSources).length).toBeGreaterThan(0);
    expect(Object.keys(uiSources).some((p) => p.endsWith('.tsx'))).toBe(true);
  });

  it.each(Object.entries(uiSources))('%s uses only index imports and no localStorage', (_path, source) => {
    expect(violations(source, uiRules)).toEqual([]);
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

  it.each(Object.entries(curriculumSources))(
    '%s has no React, DOM clock, randomness, deep import or localStorage',
    (_path, source) => {
      expect(violations(source, curriculumRules())).toEqual([]);
    },
  );

  it.each(Object.entries(storageSources))(
    '%s has no React, DOM clock, randomness, deep import or stray localStorage',
    (path, source) => {
      expect(violations(source, storageRules(path))).toEqual([]);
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

describe('curriculum and storage rule fixtures', () => {
  it.each([
    "import { generateDrill } from '../coach/drill';",
    'import type { Result } from "../engine/types";',
    "const m = import('../coach/keyHistory');",
  ])('flags a deep engine or coach import: %s', (source) => {
    expect(violations(source, [engineCoachIndexOnly])).toEqual(['deep engine or coach import']);
  });

  it.each([
    "import { generateDrill } from '../coach';",
    "import type { Result } from '../engine/index';",
    "import { x } from './coachHelpers';",
  ])('allows an engine or coach index import: %s', (source) => {
    expect(violations(source, [engineCoachIndexOnly])).toEqual([]);
  });

  it('flags a deep curriculum import and allows the index', () => {
    expect(violations("import { STAGES } from '../curriculum/stages';", [curriculumIndexOnly])).toEqual([
      'deep curriculum import',
    ]);
    expect(violations("import { STAGES } from '../curriculum';", [curriculumIndexOnly])).toEqual([]);
  });

  it('flags localStorage in code outside the adapter, but not in comments', () => {
    expect(violations("const v = localStorage.getItem('k');", [noLocalStorage])).toEqual([
      'localStorage outside the adapter',
    ]);
    expect(violations('// never call localStorage here', [noLocalStorage])).toEqual([]);
  });

  it.each([
    "import { buildAutopsy } from '../coach/autopsy';",
    "import { decodeProgress } from '../storage/codec';",
    "import { STAGES } from '../curriculum/stages';",
    'import type { Session } from "../engine/types";',
  ])('flags a deep layer import in the UI: %s', (source) => {
    expect(violations(source, uiRules)).toEqual(['deep layer import']);
  });

  it.each([
    "import { buildAutopsy } from '../coach';",
    "import { loadProgress } from '../storage';",
    "import { STAGES } from '../curriculum/index';",
    "import { keyFor } from './keyboardLayout';",
  ])('allows an index or local import in the UI: %s', (source) => {
    expect(violations(source, uiRules)).toEqual([]);
  });

  it('flags localStorage in UI code', () => {
    expect(violations('localStorage.setItem("k", "v");', uiRules)).toEqual(['localStorage outside the adapter']);
  });

  it('allows localStorage only in the adapter file', () => {
    expect(storageRules(LOCAL_STORAGE_ADAPTER)).not.toContain(noLocalStorage);
    expect(storageRules('/src/storage/progressStore.ts')).toContain(noLocalStorage);
    expect(curriculumRules()).toContain(noLocalStorage);
  });
});
