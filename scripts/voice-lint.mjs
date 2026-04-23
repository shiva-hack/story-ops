#!/usr/bin/env node

/**
 * voice-lint.mjs — Score a draft against a brand's voice fingerprint + rules.
 *
 * Usage:
 *   node scripts/voice-lint.mjs <target.md> --brand=<key>
 *
 * Outputs a JSON report to stdout. The /story-ops voice-check mode presents
 * it in human-readable form.
 */

import yaml from 'js-yaml';
import { readFile, access } from 'fs/promises';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

function parseArgs() {
  const args = { brand: 'personal', target: null };
  for (const a of process.argv.slice(2)) {
    if (a.startsWith('--brand=')) args.brand = a.split('=')[1];
    else if (!args.target) args.target = a;
  }
  if (!args.target) { console.error('Usage: node voice-lint.mjs <target> --brand=<key>'); process.exit(1); }
  return args;
}

async function exists(p) { try { await access(p); return true; } catch { return false; } }

function stripMarkdown(text) {
  return text
    .replace(/^---\n[\s\S]*?\n---\n?/, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`[^`]*`/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/[*_~]/g, '')
    .replace(/^>\s*/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .trim();
}

function splitSentences(text) {
  return text.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+(?=[A-Z"'\(])/).map(s => s.trim()).filter(Boolean);
}

function tokenizeWords(text) { return text.toLowerCase().match(/[a-z][a-z'-]*/g) || []; }

function countSyllables(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const cleaned = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const matches = cleaned.match(/[aeiouy]{1,2}/g);
  return matches ? matches.length : 1;
}

function fleschKincaidGrade(sentences, words) {
  if (sentences.length === 0 || words.length === 0) return null;
  const syllables = words.reduce((sum, w) => sum + countSyllables(w), 0);
  return Number((0.39 * (words.length / sentences.length) + 11.8 * (syllables / words.length) - 15.59).toFixed(1));
}

function passiveRatio(sentences) {
  if (sentences.length === 0) return 0;
  const re = /\b(was|were|is|are|been|being|be|am)\s+(\w+ed|\w+en|written|taken|given|seen|made|done|said|built)\b/i;
  let p = 0; for (const s of sentences) if (re.test(s)) p++;
  return Number((p / sentences.length).toFixed(3));
}

function pronounMix(words) {
  let i = 0, we = 0, you = 0, total = 0;
  for (const w of words) {
    if (w === 'i') { i++; total++; }
    else if (['we', 'us', 'our', 'ours'].includes(w)) { we++; total++; }
    else if (['you', 'your', 'yours'].includes(w)) { you++; total++; }
  }
  if (!total) return { i: 0, we: 0, you: 0 };
  return { i: i / total, we: we / total, you: you / total };
}

function extractListSection(md, heading) {
  if (!md) return [];
  const re = new RegExp(`^#+\\s*${heading}\\s*\\n([\\s\\S]*?)(?=\\n#+\\s|$)`, 'im');
  const m = md.match(re);
  if (!m) return [];
  return m[1].split('\n').map(l => l.replace(/^[-*]\s*/, '').trim()).filter(Boolean);
}

async function main() {
  const { brand, target } = parseArgs();
  const brandDir = resolve(ROOT, 'brands', brand);
  if (!(await exists(brandDir))) {
    console.error(JSON.stringify({ error: `Brand not found: ${brand}` }));
    process.exit(1);
  }

  const targetPath = resolve(target);
  if (!(await exists(targetPath))) {
    console.error(JSON.stringify({ error: `Target file not found: ${target}` }));
    process.exit(1);
  }

  const voiceMd = (await exists(resolve(brandDir, 'voice.md'))) ? await readFile(resolve(brandDir, 'voice.md'), 'utf-8') : '';
  const fpPath = resolve(brandDir, 'voice-fingerprint.yml');
  const fp = (await exists(fpPath)) ? yaml.load(await readFile(fpPath, 'utf-8')) : null;

  const rawTarget = await readFile(targetPath, 'utf-8');
  const cleanedTarget = stripMarkdown(rawTarget);
  const sentences = splitSentences(cleanedTarget);
  const words = tokenizeWords(cleanedTarget);

  const draftStats = {
    word_count: words.length,
    sentence_count: sentences.length,
    avg_sentence_length: sentences.length ? Number((words.length / sentences.length).toFixed(1)) : 0,
    reading_level: fleschKincaidGrade(sentences, words),
    passive_ratio: passiveRatio(sentences),
    pronoun_mix: pronounMix(words),
  };

  const flags = [];

  // Forbidden-words check (rule-based)
  const forbidden = extractListSection(voiceMd, 'Forbidden.*words?|Banned.*words?');
  const targetLower = cleanedTarget.toLowerCase();
  const forbiddenHits = [];
  for (const f of forbidden) {
    const word = f.toLowerCase().replace(/[`'"]/g, '').trim();
    if (!word) continue;
    const re = new RegExp(`\\b${word.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}\\b`, 'g');
    const matches = [...targetLower.matchAll(re)];
    if (matches.length) forbiddenHits.push({ word, count: matches.length });
  }
  if (forbiddenHits.length) flags.push({ type: 'forbidden_words', items: forbiddenHits });

  // Required phrases check
  const required = extractListSection(voiceMd, 'Required.*phrases?|Signature moves?');
  const requiredMissing = required.filter(r => {
    const phrase = r.toLowerCase().replace(/[`'"]/g, '').trim();
    return phrase && !targetLower.includes(phrase);
  });
  if (required.length && requiredMissing.length) flags.push({ type: 'required_missing', items: requiredMissing });

  // Statistical checks (only if fingerprint is measured, not seed)
  const statistical = [];
  if (fp && !fp.seed_mode) {
    const dsl = draftStats.avg_sentence_length;
    const bsl = fp.avg_sentence_length;
    const sigma = Math.max(fp.sentence_length_std || 0, 1);
    if (Math.abs(dsl - bsl) > 1.5 * sigma) {
      statistical.push({ metric: 'avg_sentence_length', draft: dsl, brand: bsl, sigma, note: `draft is ${Math.abs(dsl - bsl).toFixed(1)} words off brand avg (±${sigma.toFixed(1)})` });
    }
    if (draftStats.reading_level !== null && fp.reading_level !== null && Math.abs(draftStats.reading_level - fp.reading_level) > 2) {
      statistical.push({ metric: 'reading_level', draft: draftStats.reading_level, brand: fp.reading_level, note: `>2 grade levels off` });
    }
    if (draftStats.passive_ratio - (fp.passive_ratio || 0) > 0.1) {
      statistical.push({ metric: 'passive_ratio', draft: draftStats.passive_ratio, brand: fp.passive_ratio, note: `draft uses more passive voice than brand` });
    }
  }
  if (statistical.length) flags.push({ type: 'statistical', items: statistical });

  const overall = flags.length === 0 ? 'pass' : (forbiddenHits.length > 0 || statistical.length > 2 ? 'fail' : 'revise');

  const report = {
    target: targetPath.replace(ROOT + '/', ''),
    brand,
    fingerprint_state: fp ? (fp.seed_mode ? 'seed' : `measured from ${fp.corpus_count} pieces`) : 'missing',
    overall,
    draft: draftStats,
    brand_baseline: fp ? {
      avg_sentence_length: fp.avg_sentence_length,
      reading_level: fp.reading_level,
      passive_ratio: fp.passive_ratio,
      pronoun_mix: fp.pronoun_mix,
    } : null,
    flags,
  };

  console.log(JSON.stringify(report, null, 2));
}

main().catch(err => { console.error(JSON.stringify({ error: err.message })); process.exit(1); });
