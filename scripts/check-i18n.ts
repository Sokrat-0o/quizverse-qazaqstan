import fs from 'node:fs';
import path from 'node:path';
import { kk } from '../src/i18n/locales/kk';
import { ru } from '../src/i18n/locales/ru';
import { en } from '../src/i18n/locales/en';

const CYRILLIC_RE = /[А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІі]/;

function checkDictParity(): string[] {
  const errors: string[] = [];
  const kkKeys = Object.keys(kk).sort();
  const locales = [
    { name: 'kk', dict: kk as Record<string, string> },
    { name: 'ru', dict: ru as Record<string, string> },
    { name: 'en', dict: en as Record<string, string> },
  ];

  for (const { name, dict } of locales) {
    const keys = Object.keys(dict).sort();

    for (const k of kkKeys) {
      if (!(k in dict)) {
        errors.push(`[${name}] Missing key: "${k}"`);
      } else if (typeof dict[k] !== 'string' || dict[k].trim().length === 0) {
        errors.push(`[${name}] Empty value for key: "${k}"`);
      }
    }

    for (const k of keys) {
      if (!(k in kk)) {
        errors.push(`[${name}] Extra key not in kk: "${k}"`);
      }
    }

    // Placeholder parity ({count}, {title}, etc.)
    if (name !== 'kk') {
      const kkMap = kk as Record<string, string>;
      for (const k of kkKeys) {
        if (!(k in dict)) continue;
        const srcVars = [...(kkMap[k].matchAll(/\{([a-zA-Z0-9_]+)\}/g))].map((m) => m[1]).sort().join(',');
        const dstVars = [...(dict[k].matchAll(/\{([a-zA-Z0-9_]+)\}/g))].map((m) => m[1]).sort().join(',');
        if (srcVars !== dstVars) {
          errors.push(`[${name}] Placeholder mismatch for "${k}": kk={${srcVars}} vs ${name}={${dstVars}}`);
        }
      }
    }
  }

  // Ensure Kazakh-specific letters exist in kk dictionary
  const kkBlob = Object.values(kk).join('');
  for (const ch of 'әғқңөұүһі') {
    if (!kkBlob.includes(ch)) {
      errors.push(`[kk] Expected Kazakh glyph "${ch}" missing from dictionary`);
    }
  }

  return errors;
}

function collectFiles(target: string): string[] {
  const full = path.resolve(target);
  if (!fs.existsSync(full)) return [];
  const stat = fs.statSync(full);
  if (stat.isFile()) return [full];
  const out: string[] = [];
  for (const entry of fs.readdirSync(full)) {
    const child = path.join(full, entry);
    const childStat = fs.statSync(child);
    if (childStat.isDirectory()) {
      out.push(...collectFiles(child));
    } else if (/\.(ts|tsx)$/.test(entry) && !entry.endsWith('.test.ts')) {
      out.push(child);
    }
  }
  return out;
}

function stripComments(line: string): string {
  // Remove single-line // comments (outside http(s)://) and inline /* ... */ comments
  let cleaned = line.replace(/\/\*.*?\*\//g, '');
  const idx = cleaned.indexOf('//');
  if (idx !== -1 && cleaned.slice(Math.max(0, idx - 6), idx).endsWith('http:') === false && cleaned.slice(Math.max(0, idx - 7), idx).endsWith('https:') === false) {
    cleaned = cleaned.slice(0, idx);
  }
  return cleaned;
}

function checkHardcodedStrings(): string[] {
  const errors: string[] = [];
  const targets = [
    'src/App.tsx',
    'src/components',
    'src/utils',
    'src/game',
    'server.ts',
  ];

  const files = targets.flatMap(collectFiles);
  for (const file of files) {
    const rel = path.relative(process.cwd(), file);
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    let inBlockComment = false;
    for (let i = 0; i < lines.length; i++) {
      let line = lines[i];
      if (inBlockComment) {
        const end = line.indexOf('*/');
        if (end === -1) continue;
        line = line.slice(end + 2);
        inBlockComment = false;
      }
      if (line.includes('/*') && !line.includes('*/')) {
        line = line.slice(0, line.indexOf('/*'));
        inBlockComment = true;
      }
      const codeOnly = stripComments(line);
      if (CYRILLIC_RE.test(codeOnly)) {
        errors.push(`[hardcoded] ${rel}:${i + 1}: ${codeOnly.trim()}`);
      }
    }
  }

  return errors;
}

const parityErrors = checkDictParity();
const hardcodedErrors = checkHardcodedStrings();
const allErrors = [...parityErrors, ...hardcodedErrors];

if (allErrors.length > 0) {
  console.error(`i18n check FAILED (${allErrors.length} issues):`);
  for (const err of allErrors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `i18n check PASSED: ${Object.keys(kk).length} keys in parity across kk/ru/en, 0 empty values, 0 placeholder mismatches, 0 hardcoded UI strings.`,
);
