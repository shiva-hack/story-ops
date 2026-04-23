#!/usr/bin/env node

/**
 * merge-index.mjs — Append rows to stories/index.md.
 *
 * Usage:
 *   node scripts/merge-index.mjs --add="<num>\t<date>\t<brand>\t<surface>\t<title>\t<status>"
 *   node scripts/merge-index.mjs --verify
 *
 * The index table is:
 *   | # | Date | Brand | Surface | Title | Status | Score | Report |
 */

import { readFile, writeFile, access } from 'fs/promises';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const INDEX = resolve(ROOT, 'stories', 'index.md');

const HEADER = `# Stories Index

| # | Date | Brand | Surface | Title | Status | Score | Report |
|---|------|-------|---------|-------|--------|-------|--------|
`;

async function exists(p) { try { await access(p); return true; } catch { return false; } }

async function ensureIndex() {
  if (!(await exists(INDEX))) {
    await writeFile(INDEX, HEADER);
  }
}

function parseAddArg(raw) {
  // raw is a single --add="a\tb\tc\td\te\tf" string
  const fields = raw.replace(/^--add=/, '').split('\t').map(s => s.trim());
  if (fields.length < 6) {
    throw new Error(`--add expected 6 tab-separated fields: num, date, brand, surface, title, status; got ${fields.length}`);
  }
  const [num, date, brand, surface, title, status, score, report] = fields;
  return { num, date, brand, surface, title, status, score: score || '', report: report || '' };
}

async function append(entry) {
  await ensureIndex();
  const cur = await readFile(INDEX, 'utf-8');
  const row = `| ${entry.num} | ${entry.date} | ${entry.brand} | ${entry.surface} | ${entry.title} | ${entry.status} | ${entry.score} | ${entry.report} |\n`;
  await writeFile(INDEX, cur + row);
  console.log(`✅ Appended #${entry.num} to ${INDEX.replace(ROOT + '/', '')}`);
}

async function verify() {
  if (!(await exists(INDEX))) {
    console.log('No index yet. Run add first or write a draft.');
    return;
  }
  const cur = await readFile(INDEX, 'utf-8');
  const rows = cur.split('\n').filter(l => l.startsWith('|') && !l.startsWith('| #') && !l.startsWith('|---'));
  const ids = new Set();
  const dupes = [];
  for (const r of rows) {
    const cells = r.split('|').slice(1).map(c => c.trim());
    const id = cells[0];
    if (ids.has(id)) dupes.push(id);
    ids.add(id);
  }
  console.log(`Rows: ${rows.length}`);
  console.log(`Unique IDs: ${ids.size}`);
  if (dupes.length) console.log(`⚠️  Duplicate IDs: ${dupes.join(', ')}`);
  else console.log('✅ No duplicates');
}

async function main() {
  const addArg = process.argv.find(a => a.startsWith('--add='));
  const doVerify = process.argv.includes('--verify');
  if (addArg) {
    await append(parseAddArg(addArg));
  } else if (doVerify) {
    await verify();
  } else {
    console.error('Usage: --add="<num>\\t<date>\\t<brand>\\t<surface>\\t<title>\\t<status>[\\t<score>\\t<report>]"   |   --verify');
    process.exit(1);
  }
}

main().catch(err => { console.error('❌', err.message); process.exit(1); });
