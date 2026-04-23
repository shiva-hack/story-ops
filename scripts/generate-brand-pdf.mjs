#!/usr/bin/env node

/**
 * generate-brand-pdf.mjs — Render a brand guide to PDF via Playwright.
 *
 * Usage:
 *   node scripts/generate-brand-pdf.mjs --brand=<key> [--format=a4|letter]
 *
 * Reads brands/<key>/{voice.md, messaging.md, audiences.yml, visual.yml, voice-fingerprint.yml}.
 * Merges into templates/brand-guide.html (handlebars) and renders with Chromium headless.
 * Output: output/brand-guide-<key>-<YYYY-MM-DD>.pdf
 */

import { chromium } from 'playwright';
import Handlebars from 'handlebars';
import yaml from 'js-yaml';
import { marked } from 'marked';
import { readFile, writeFile, access } from 'fs/promises';
import { mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

function parseArgs() {
  const args = { brand: 'personal', format: 'a4' };
  for (const a of process.argv.slice(2)) {
    if (a.startsWith('--brand=')) args.brand = a.split('=')[1];
    else if (a.startsWith('--format=')) args.format = a.split('=')[1].toLowerCase();
  }
  if (!['a4', 'letter'].includes(args.format)) {
    console.error(`Invalid format "${args.format}". Use a4 or letter.`);
    process.exit(1);
  }
  return args;
}

async function exists(path) {
  try { await access(path); return true; } catch { return false; }
}

async function readIfExists(path) {
  if (await exists(path)) return readFile(path, 'utf-8');
  return null;
}

function parseFrontmatterOrPlain(content) {
  if (!content) return { meta: {}, body: '' };
  const fm = content.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (fm) return { meta: yaml.load(fm[1]) || {}, body: fm[2] };
  return { meta: {}, body: content };
}

function extractListSection(md, heading) {
  if (!md) return [];
  const re = new RegExp(`^#+\\s*${heading}\\s*\\n([\\s\\S]*?)(?=\\n#+\\s|$)`, 'im');
  const m = md.match(re);
  if (!m) return [];
  return m[1]
    .split('\n')
    .map(l => l.replace(/^[-*]\s*/, '').trim())
    .filter(Boolean);
}

function shortGitSha(cwd) {
  try {
    return execSync('git rev-parse --short HEAD', { cwd, stdio: ['ignore', 'pipe', 'ignore'] })
      .toString().trim();
  } catch { return 'unversioned'; }
}

async function loadBrand(brandKey) {
  const brandDir = resolve(ROOT, 'brands', brandKey);
  if (!(await exists(brandDir))) {
    console.error(`Brand directory not found: ${brandDir}`);
    console.error(`Seed it by copying brands/example/ → brands/${brandKey}/`);
    process.exit(1);
  }

  const voiceMd = await readIfExists(resolve(brandDir, 'voice.md'));
  const messagingMd = await readIfExists(resolve(brandDir, 'messaging.md'));
  const audiencesRaw = await readIfExists(resolve(brandDir, 'audiences.yml'));
  const visualRaw = await readIfExists(resolve(brandDir, 'visual.yml'));
  const fingerprintRaw = await readIfExists(resolve(brandDir, 'voice-fingerprint.yml'));

  if (!voiceMd || !messagingMd) {
    console.error(`brands/${brandKey}/voice.md and messaging.md are required. Fill them in first.`);
    process.exit(1);
  }

  const voice = parseFrontmatterOrPlain(voiceMd);
  const messaging = parseFrontmatterOrPlain(messagingMd);
  const audiences = audiencesRaw ? (yaml.load(audiencesRaw) || {}) : {};
  const visual = visualRaw ? (yaml.load(visualRaw) || {}) : {};
  const fingerprint = fingerprintRaw ? (yaml.load(fingerprintRaw) || {}) : null;

  return {
    voice_source: voiceMd,
    messaging_source: messagingMd,
    voice, messaging, audiences, visual, fingerprint
  };
}

function buildContext(brandKey, data, format) {
  const v = data.voice;
  const m = data.messaging;
  const a = data.audiences || {};
  const vis = data.visual || {};
  const fp = data.fingerprint;

  const audienceList = (a.personas || []).map(p => ({
    name: p.name || 'Persona',
    role: p.role || '',
    priors: p.priors || '',
    rewards: p.rewards || [],
    punishes: p.punishes || [],
  }));

  const palette = (vis.palette || []).map(c => ({
    name: c.name || c.hex,
    hex: c.hex || '#000000',
  }));

  const dodont = [];
  const doItems = extractListSection(data.voice_source, 'Do');
  const dontItems = extractListSection(data.voice_source, "Don't|Dont");
  const pairs = Math.max(doItems.length, dontItems.length);
  for (let i = 0; i < pairs; i++) {
    dodont.push({
      do_rule: doItems[i] || '—',
      dont_rule: dontItems[i] || '—',
      do_example: '',
      dont_example: '',
    });
  }

  const pillars = (m.meta.pillars || []).map(p => ({
    title: p.title || p.name || '',
    description: p.description || '',
  }));

  return {
    brand_name: v.meta.brand_name || m.meta.brand_name || brandKey,
    brand_tagline: v.meta.tagline || m.meta.tagline || '',
    format,
    accent_color: vis.accent || '#111111',
    generated_at: new Date().toISOString().slice(0, 10),
    version_hash: shortGitSha(ROOT),
    voice_summary: v.meta.summary || '',
    voice_tone_html: marked.parse(v.body || ''),
    voice_forbidden: v.meta.forbidden_words || extractListSection(data.voice_source, 'Forbidden.*words?'),
    voice_required: v.meta.required_phrases || extractListSection(data.voice_source, 'Required.*phrases|Signature moves?'),
    voice_fingerprint_present: !!fp,
    fingerprint: fp ? {
      avg_sentence_length: (fp.avg_sentence_length ?? '—'),
      reading_level: (fp.reading_level ?? '—'),
      passive_ratio_pct: Math.round((fp.passive_ratio ?? 0) * 100),
      pronoun_i: Math.round((fp.pronoun_mix?.i ?? 0) * 100),
      pronoun_we: Math.round((fp.pronoun_mix?.we ?? 0) * 100),
      pronoun_you: Math.round((fp.pronoun_mix?.you ?? 0) * 100),
      corpus_count: fp.corpus_count ?? 0,
      generated_at: fp.generated_at ?? '—',
    } : {},
    messaging_positioning: m.meta.positioning || '',
    pillars,
    elevator_short: m.meta.elevator_short || '',
    elevator_medium: m.meta.elevator_medium || '',
    elevator_long: m.meta.elevator_long || '',
    audiences: audienceList,
    palette,
    typography: vis.typography || { display: 'Space Grotesk', body: 'DM Sans' },
    logo_rules: vis.logo_rules || null,
    logo_rules_html: vis.logo_rules ? marked.parse(vis.logo_rules) : '',
    dodont,
  };
}

async function render(templatePath, context) {
  const tpl = await readFile(templatePath, 'utf-8');
  const compiled = Handlebars.compile(tpl, { noEscape: false });
  return compiled(context);
}

async function main() {
  const { brand, format } = parseArgs();
  const data = await loadBrand(brand);
  const context = buildContext(brand, data, format);

  const templatePath = resolve(ROOT, 'templates', 'brand-guide.html');
  const html = await render(templatePath, context);

  mkdirSync(resolve(ROOT, 'output'), { recursive: true });
  const outBase = `brand-guide-${brand}-${context.generated_at}`;
  const htmlOut = resolve(ROOT, 'output', `${outBase}.html`);
  const pdfOut = resolve(ROOT, 'output', `${outBase}.pdf`);

  await writeFile(htmlOut, html);

  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready).catch(() => {});
    const buffer = await page.pdf({
      format: format === 'letter' ? 'Letter' : 'A4',
      printBackground: true,
      margin: { top: '0', right: '0', bottom: '0', left: '0' },
      preferCSSPageSize: true,
    });
    await writeFile(pdfOut, buffer);
    const pages = (buffer.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
    console.log(`✅ Brand guide rendered`);
    console.log(`   HTML: ${htmlOut}`);
    console.log(`   PDF:  ${pdfOut}`);
    console.log(`   Pages: ${pages}  Size: ${(buffer.length / 1024).toFixed(1)} KB`);
  } finally {
    await browser.close();
  }
}

main().catch(err => { console.error('❌', err.message); process.exit(1); });
