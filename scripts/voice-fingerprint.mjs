#!/usr/bin/env node

/**
 * voice-fingerprint.mjs — Measure a brand's voice from its corpus.
 *
 * Usage:
 *   node scripts/voice-fingerprint.mjs --brand=<key>
 *
 * Reads brands/<key>/corpus/*.{md,txt} (plus voice.md for hand-written rules)
 * and emits brands/<key>/voice-fingerprint.yml with measured features.
 *
 * If corpus is empty: runs in seed mode — fingerprint is derived from voice.md
 * alone and flagged so the linter can skip statistical checks.
 */

import yaml from 'js-yaml';
import { readFile, readdir, writeFile, access, stat } from 'fs/promises';
import { resolve, dirname, extname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

function parseArgs() {
  const args = { brand: 'personal' };
  for (const a of process.argv.slice(2)) {
    if (a.startsWith('--brand=')) args.brand = a.split('=')[1];
  }
  return args;
}

async function exists(p) { try { await access(p); return true; } catch { return false; } }

function stripMarkdown(text) {
  return text
    .replace(/^---\n[\s\S]*?\n---\n?/, '')             // frontmatter
    .replace(/```[\s\S]*?```/g, '')                    // code blocks
    .replace(/`[^`]*`/g, '')                           // inline code
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')              // images
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')           // links → anchor text
    .replace(/^#+\s*/gm, '')                           // heading markers
    .replace(/[*_~]/g, '')                             // emphasis markers
    .replace(/^>\s*/gm, '')                            // blockquote markers
    .replace(/^\s*[-*+]\s+/gm, '')                     // list bullets
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function splitSentences(text) {
  const cleaned = text.replace(/\s+/g, ' ');
  return cleaned
    .split(/(?<=[.!?])\s+(?=[A-Z"'\(])/)
    .map(s => s.trim())
    .filter(s => s.length > 0);
}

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

function tokenizeWords(text) {
  return text.toLowerCase().match(/[a-z][a-z'-]*/g) || [];
}

function passiveRatio(sentences) {
  if (sentences.length === 0) return 0;
  const re = /\b(was|were|is|are|been|being|be|am)\s+(\w+ed|\w+en|written|taken|given|seen|made|done|said|built|run|told|put|shown|known|understood|borne|cut|hit|set|let|bid|cost|read|broadcast|chosen|spoken|woken|driven|forgotten|frozen|ridden|risen|thrown|torn|worn|drawn)\b/i;
  let passive = 0;
  for (const s of sentences) if (re.test(s)) passive++;
  return Number((passive / sentences.length).toFixed(3));
}

function pronounMix(words) {
  let i = 0, we = 0, you = 0, total = 0;
  for (const w of words) {
    if (w === 'i') { i++; total++; }
    else if (['we', 'us', 'our', 'ours'].includes(w)) { we++; total++; }
    else if (['you', 'your', 'yours'].includes(w)) { you++; total++; }
  }
  if (total === 0) return { i: 0, we: 0, you: 0 };
  return {
    i: Number((i / total).toFixed(3)),
    we: Number((we / total).toFixed(3)),
    you: Number((you / total).toFixed(3)),
  };
}

function deviceFrequency(sentences, fullText) {
  const perSentence = (n) => sentences.length > 0 ? Number((n / sentences.length).toFixed(3)) : 0;
  const questionCount = sentences.filter(s => s.endsWith('?')).length;
  const listMatches = (fullText.match(/^\s*[-*+]\s/gm) || []).length;
  const emDashCount = (fullText.match(/[—–-]{1,2}/g) || []).length;
  const parenCount = (fullText.match(/\([^)]+\)/g) || []).length;
  return {
    questions_per_sentence: perSentence(questionCount),
    list_items_per_100_sentences: sentences.length > 0 ? Math.round((listMatches / sentences.length) * 100) : 0,
    em_dashes_per_sentence: perSentence(emDashCount),
    parentheticals_per_sentence: perSentence(parenCount),
  };
}

function topNGrams(text, n = 3, topK = 20) {
  const words = tokenizeWords(text);
  const grams = new Map();
  for (let i = 0; i <= words.length - n; i++) {
    const g = words.slice(i, i + n).join(' ');
    grams.set(g, (grams.get(g) || 0) + 1);
  }
  return [...grams.entries()]
    .filter(([_, c]) => c > 1)
    .sort((a, b) => b[1] - a[1])
    .slice(0, topK)
    .map(([g, c]) => ({ gram: g, count: c }));
}

function sentenceLengthStats(sentences) {
  if (sentences.length === 0) return { avg: 0, std: 0, distribution: {} };
  const lengths = sentences.map(s => (s.match(/\b[\w'-]+\b/g) || []).length);
  const avg = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  const variance = lengths.reduce((a, b) => a + (b - avg) ** 2, 0) / lengths.length;
  const std = Math.sqrt(variance);
  const distribution = {
    short_lt_10: lengths.filter(l => l < 10).length,
    medium_10_20: lengths.filter(l => l >= 10 && l <= 20).length,
    long_gt_20: lengths.filter(l => l > 20).length,
  };
  const total = lengths.length;
  return {
    avg: Number(avg.toFixed(1)),
    std: Number(std.toFixed(1)),
    distribution: {
      short_lt_10_pct: Number((distribution.short_lt_10 / total).toFixed(3)),
      medium_10_20_pct: Number((distribution.medium_10_20 / total).toFixed(3)),
      long_gt_20_pct: Number((distribution.long_gt_20 / total).toFixed(3)),
    },
  };
}

async function readCorpus(corpusDir) {
  if (!(await exists(corpusDir))) return [];
  const entries = await readdir(corpusDir);
  const files = [];
  for (const e of entries) {
    const p = resolve(corpusDir, e);
    const st = await stat(p);
    if (st.isFile() && ['.md', '.txt'].includes(extname(e).toLowerCase())) {
      files.push(p);
    }
  }
  return files;
}

async function main() {
  const { brand } = parseArgs();
  const brandDir = resolve(ROOT, 'brands', brand);
  if (!(await exists(brandDir))) {
    console.error(`Brand not found: ${brandDir}`);
    process.exit(1);
  }

  const corpusDir = resolve(brandDir, 'corpus');
  const voicePath = resolve(brandDir, 'voice.md');
  const outPath = resolve(brandDir, 'voice-fingerprint.yml');

  const files = await readCorpus(corpusDir);
  const seedMode = files.length === 0;

  let fullText = '';
  if (seedMode) {
    if (await exists(voicePath)) {
      fullText = stripMarkdown(await readFile(voicePath, 'utf-8'));
    }
  } else {
    const texts = [];
    for (const f of files) {
      const raw = await readFile(f, 'utf-8');
      texts.push(stripMarkdown(raw));
    }
    fullText = texts.join('\n\n');
  }

  const sentences = splitSentences(fullText);
  const words = tokenizeWords(fullText);
  const slStats = sentenceLengthStats(sentences);
  const fk = fleschKincaidGrade(sentences, words);
  const passive = passiveRatio(sentences);
  const pronouns = pronounMix(words);
  const devices = deviceFrequency(sentences, fullText);
  const ngrams = seedMode ? [] : topNGrams(fullText, 3, 20);

  const fingerprint = {
    brand,
    generated_at: new Date().toISOString(),
    seed_mode: seedMode,
    corpus_count: files.length,
    corpus_files: files.map(f => f.replace(ROOT + '/', '')),
    word_count: words.length,
    sentence_count: sentences.length,
    avg_sentence_length: slStats.avg,
    sentence_length_std: slStats.std,
    sentence_length_distribution: slStats.distribution,
    reading_level: fk,
    passive_ratio: passive,
    pronoun_mix: pronouns,
    device_frequency: devices,
    top_trigrams: ngrams,
  };

  await writeFile(outPath, yaml.dump(fingerprint, { lineWidth: 120 }));

  console.log(`✅ Voice fingerprint ${seedMode ? '(SEED MODE — corpus empty)' : ''} written to:`);
  console.log(`   ${outPath}`);
  console.log(`   corpus=${files.length} words=${words.length} sentences=${sentences.length}`);
  console.log(`   avg_sentence_length=${slStats.avg} reading_level=${fk} passive=${(passive * 100).toFixed(1)}%`);
}

main().catch(err => { console.error('❌', err.message); process.exit(1); });
