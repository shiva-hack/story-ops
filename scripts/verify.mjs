#!/usr/bin/env node

/**
 * verify.mjs — Integrity check for story-ops.
 *
 * Usage:
 *   node scripts/verify.mjs
 *
 * Checks:
 *   - stories/drafts/*.md and stories/published/*.md all have frontmatter with required fields
 *   - every file under stories/{drafts,published}/ has a matching row in stories/index.md
 *   - every row in stories/index.md has a matching file
 *   - brands referenced in frontmatter exist under brands/
 *   - voice-fingerprint.yml for each brand is newer than any file in corpus/ (else warn refresh needed)
 */

import yaml from 'js-yaml';
import { readFile, readdir, access, stat } from 'fs/promises';
import { resolve, dirname, basename } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const REQUIRED_FRONTMATTER = ['brand', 'surface', 'structure', 'status'];

async function exists(p) { try { await access(p); return true; } catch { return false; } }

async function lsMd(dir) {
  if (!(await exists(dir))) return [];
  const entries = await readdir(dir);
  return entries.filter(e => e.endsWith('.md') && e !== '.gitkeep').map(e => resolve(dir, e));
}

function parseFrontmatter(content) {
  const m = content.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return null;
  try { return yaml.load(m[1]); } catch { return null; }
}

async function loadIndexRows() {
  const INDEX = resolve(ROOT, 'stories', 'index.md');
  if (!(await exists(INDEX))) return [];
  const raw = await readFile(INDEX, 'utf-8');
  return raw.split('\n')
    .filter(l => l.startsWith('|') && !l.startsWith('| #') && !l.startsWith('|---'))
    .map(l => {
      const cells = l.split('|').slice(1, -1).map(c => c.trim());
      return {
        num: cells[0], date: cells[1], brand: cells[2], surface: cells[3],
        title: cells[4], status: cells[5], score: cells[6], report: cells[7]
      };
    });
}

async function main() {
  const issues = [];
  const info = [];

  // 1. Collect all story files
  const drafts = await lsMd(resolve(ROOT, 'stories', 'drafts'));
  const published = await lsMd(resolve(ROOT, 'stories', 'published'));
  const allFiles = [...drafts, ...published];
  info.push(`story files: ${allFiles.length} (${drafts.length} drafts, ${published.length} published)`);

  // 2. Check frontmatter on each file
  const byNum = new Map();
  for (const f of allFiles) {
    const content = await readFile(f, 'utf-8');
    const fm = parseFrontmatter(content);
    if (!fm) {
      issues.push(`missing frontmatter: ${f.replace(ROOT + '/', '')}`);
      continue;
    }
    for (const req of REQUIRED_FRONTMATTER) {
      if (!fm[req]) issues.push(`${f.replace(ROOT + '/', '')}: missing required field "${req}"`);
    }
    // Extract num from filename NNN-slug-date.md
    const name = basename(f);
    const nm = name.match(/^(\d{3})-/);
    if (!nm) {
      issues.push(`${name}: filename doesn't start with 3-digit number`);
    } else {
      const num = nm[1];
      if (byNum.has(num)) issues.push(`duplicate number ${num}: ${byNum.get(num)} AND ${name}`);
      byNum.set(num, name);
    }
  }

  // 3. Cross-check with index
  const rows = await loadIndexRows();
  info.push(`index rows: ${rows.length}`);
  const indexNums = new Set(rows.map(r => r.num));
  const fileNums = new Set([...byNum.keys()]);
  for (const n of fileNums) if (!indexNums.has(n)) issues.push(`file ${byNum.get(n)} not in stories/index.md`);
  for (const n of indexNums) if (!fileNums.has(n)) issues.push(`index row #${n} has no matching file`);

  // 4. Brand existence check
  const brandsInUse = new Set();
  for (const r of rows) if (r.brand) brandsInUse.add(r.brand);
  for (const b of brandsInUse) {
    const bdir = resolve(ROOT, 'brands', b);
    if (!(await exists(bdir))) issues.push(`brand "${b}" referenced in index but brands/${b}/ does not exist`);
  }

  // 5. Fingerprint freshness
  if (await exists(resolve(ROOT, 'brands'))) {
    const brandDirs = (await readdir(resolve(ROOT, 'brands'))).filter(e => !e.startsWith('.'));
    for (const b of brandDirs) {
      const fpPath = resolve(ROOT, 'brands', b, 'voice-fingerprint.yml');
      const corpusDir = resolve(ROOT, 'brands', b, 'corpus');
      if (!(await exists(fpPath))) continue;
      if (!(await exists(corpusDir))) continue;
      const fpStat = await stat(fpPath);
      const corpusFiles = await lsMd(corpusDir);
      let newer = 0;
      for (const f of corpusFiles) {
        const s = await stat(f);
        if (s.mtimeMs > fpStat.mtimeMs) newer++;
      }
      if (newer > 0) info.push(`${b}: fingerprint is stale — ${newer} corpus files newer than last fingerprint run`);
    }
  }

  // Report
  console.log('story-ops verify');
  console.log('─'.repeat(40));
  for (const i of info) console.log(`ℹ️  ${i}`);
  if (issues.length === 0) {
    console.log('✅ No issues found');
    process.exit(0);
  }
  for (const i of issues) console.log(`❌ ${i}`);
  process.exit(1);
}

main().catch(err => { console.error('❌', err.message); process.exit(1); });
