# Data Contract

This document defines which files belong to the **system** (auto-updatable) and which belong to the **user** (never touched by updates).

## User Layer (NEVER auto-updated)

These files contain your personal data, brand identity, and work product. Updates will NEVER modify them. All are gitignored by default; commit them to your own private fork/branch if you want version history.

| Path | Purpose |
|------|---------|
| `config/profile.yml` | Top-level: list of protagonists (you + brands), surfaces, defaults |
| `modes/_profile.md` | Per-protagonist narrative identity, archetypes, signature moves |
| `brands/<brand>/voice.md` | Tone, vocabulary, forbidden words (hand-written rules) |
| `brands/<brand>/messaging.md` | Pillars, positioning, elevator pitches |
| `brands/<brand>/audiences.yml` | Reader personas (consumed by Audience Simulator) |
| `brands/<brand>/visual.yml` | Palette, typography, logo rules (for brand-guide PDF) |
| `brands/<brand>/voice-fingerprint.yml` | Measured voice profile (generated; user-owned) |
| `brands/<brand>/corpus/` | Published artifacts that seed the voice fingerprint |
| `stories/drafts/*` | Work in progress |
| `stories/published/*` | Shipped pieces |
| `stories/index.md` | Tracker across all stories |
| `data/pipeline.md` | Ideas inbox |
| `data/feedback.md` | Reader/reviewer notes |
| `reports/*.md` | Critique outputs |
| `output/*` | Generated PDFs (brand guides, story exports) |

## System Layer (safe to auto-update)

These files contain system logic, prompts, scripts, and templates that improve with each release.

| Path | Purpose |
|------|---------|
| `CLAUDE.md` | Master agent instructions |
| `DATA_CONTRACT.md` | This file |
| `README.md` | Quickstart |
| `.gitignore` | Protects user layer |
| `.claude/skills/story-ops/SKILL.md` | Slash-command router |
| `modes/_shared.md` | Global rules, scoring system, tool config |
| `modes/{draft,rewrite,critique,voice-check,brand-guide,tracker,mine}.md` | Mode prompts |
| `modes/_profile.md.example` | Template for user-layer `_profile.md` |
| `config/profile.yml.example` | Template for user-layer `profile.yml` |
| `templates/story-structures/*.md` | STAR, Hero's Journey, SCQA, Pixar/BAB/Cole references |
| `templates/surfaces/*.md` | LinkedIn, Twitter/X, Substack format specs |
| `templates/brand-guide.html` | Playwright render target |
| `scripts/*.mjs` | Utilities (generate-brand-pdf, voice-fingerprint, voice-lint, merge-index, verify) |
| `brands/example/` | Reference brand (template — safe to re-seed) |
| `package.json` | Deps (Playwright, js-yaml, etc.) |

## The Rule

**If a file is in the User Layer, no update process may read, modify, or delete it.**

**If a file is in the System Layer, it can be safely replaced with the latest version from upstream.**

When in doubt, ask yourself: "Is this file about WHO the user is, or HOW the system works?" WHO → user layer. HOW → system layer.
