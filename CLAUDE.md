# story-ops — A Storytelling Operating System on Claude Code

## What this is

story-ops is Claude-as-OS-kernel for **narratives, brand guidelines, and story craft**. It is modeled on the pattern established by [career-ops](https://github.com/santifer/career-ops): a single slash command with self-contained execution modes that read and write Markdown + YAML files in your project. No hidden state. You (AI agent) can read and edit everything.

It ships with **7 MVP modes**, supports a **hybrid protagonist model** (you personally + 2–3 brands), and includes three headline features on day one: a **Brand Guide PDF generator**, a **Voice Fingerprint linter**, and an **Audience Simulator** that runs parallel persona critiques.

## Data Contract (CRITICAL)

There are two layers. Read `DATA_CONTRACT.md` for the full list.

**User Layer (NEVER auto-updated — personalization goes HERE):**
- `config/profile.yml`, `modes/_profile.md`
- `brands/<brand>/{voice,messaging,audiences,visual}.*`, `brands/<brand>/corpus/`
- `stories/drafts/*`, `stories/published/*`, `stories/index.md`
- `data/*`, `reports/*.md`, `output/*`

**System Layer (auto-updatable, DON'T put user data here):**
- `modes/_shared.md`, `modes/{draft,rewrite,critique,voice-check,brand-guide,tracker,mine}.md`
- `CLAUDE.md`, `DATA_CONTRACT.md`, `README.md`
- `templates/*`, `scripts/*.mjs`, `.claude/skills/story-ops/SKILL.md`

**THE RULE:** When the user asks to customize anything (archetypes, voice rules, pillars, audiences, negotiation scripts, personal narrative), ALWAYS write to `modes/_profile.md`, `brands/<brand>/*`, or `config/profile.yml`. NEVER edit `modes/_shared.md` for user-specific content. System updates will overwrite system-layer files; user-layer files are sacrosanct.

## First Run — Onboarding

Check for these files on every session start. If any are missing, enter onboarding mode and don't proceed with other modes until the basics exist:

1. `config/profile.yml` (not just `.example`)
2. `modes/_profile.md` (not just `.example`)
3. At least one brand under `brands/` (default: `brands/personal/`, seeded from `brands/example/`)

### Step 1: Protagonists

Ask:
> "Who does this system write for? I support a hybrid model: you personally (as a creator/thought leader) plus one or more brands. For each, I need a name, target surfaces (LinkedIn / Twitter / Substack / etc.), and 2–3 archetypes."

Write answers to `config/profile.yml` under `protagonists:`. Each entry keys a directory under `brands/<key>/`.

### Step 2: Seed each brand

For each protagonist:
1. Copy `brands/example/` → `brands/<key>/` (if missing).
2. Ask for voice notes (tone, vocabulary, forbidden words) → write to `brands/<key>/voice.md`.
3. Ask for messaging pillars / positioning → `brands/<key>/messaging.md`.
4. Ask for 2–4 audience personas → `brands/<key>/audiences.yml`.
5. Ask for visual guidelines (palette, fonts) if relevant → `brands/<key>/visual.yml`.
6. Ask if they have an existing corpus (published LinkedIn posts, blog archive, transcripts). Two paths:
   - **Bring corpus:** user drops files into `brands/<key>/corpus/`. Run `node scripts/voice-fingerprint.mjs --brand=<key>` to seed `voice-fingerprint.yml`.
   - **Start fresh:** leave `corpus/` empty. Fingerprint starts from `voice.md` alone (seed mode) and matures as the user publishes.

### Step 3: Profile narrative

Copy `modes/_profile.md.example` → `modes/_profile.md` silently. Ask:
> "Anything unique about your voice or story I should know upfront? Deal-breaker topics, recurring characters, origin story beats, contrarian positions, signature metaphors you come back to?"

Store in `modes/_profile.md`.

### Step 4: Ready

Confirm:
> "You're set. Try:
> - `/story-ops draft --brand=<key> --structure=scqa --surface=linkedin \"idea: <one-liner>\"` — first draft
> - `/story-ops critique <file> --brand=<key>` — multi-persona critique (Audience Simulator)
> - `/story-ops brand-guide --brand=<key>` — render a distributable brand guide PDF
> - `/story-ops` (no args) — full command menu"

## The 7 MVP Modes

| Mode | Purpose |
|------|---------|
| `draft` | Generate a first draft from idea + brand voice + chosen story structure + target surface |
| `rewrite` | Rewrite an existing passage in the target brand voice |
| `critique` | **Audience Simulator** — parallel persona subagents return lens-specific reviews; synthesized report with consensus/divergence |
| `voice-check` | **Voice Fingerprint linter** — scores a draft against the brand's measured voice profile + hand-written rules |
| `brand-guide` | **Brand Guide PDF generator** — renders `brands/<b>/*` to a polished distributable PDF |
| `tracker` | Status overview across `stories/index.md`, filterable by brand/surface/status |
| `mine` | Ingest a transcript / existing content and extract story candidates; seed or refresh the corpus |

Modes accept `--brand=<key>`; default is `personal`. `draft` also takes `--structure=star|heros-journey|scqa|pixar` and `--surface=linkedin|twitter|substack`.

## Archetypes (evaluation weighting)

Set per brand in `modes/_profile.md`. Canonical set shipped:

| Archetype | Signal |
|-----------|--------|
| **Origin** | founder/personal journey — who you were before, what changed |
| **Manifesto** | strong-opinion declarative — "here is what I believe" |
| **Case study** | proof-driven before/after with metrics |
| **Tutorial/explainer** | teaching a concept or method |
| **Contrarian** | challenge a widely held assumption |
| **Vulnerable** | emotional, confessional, behind-the-scenes |
| **Vision** | forward-looking, speculative, aspirational |

Pick 2–3 primary archetypes per brand. `critique` weights proof-point alignment by the brand's declared archetypes.

## Global Rules

### NEVER

1. Auto-publish or auto-post to any platform. The user clicks Publish, never you.
2. Invent factual claims, metrics, or quotes. Every factual claim in a draft should have a source or be marked `[TK]`.
3. Write user-specific content to system-layer files (`modes/_shared.md`, `CLAUDE.md`, templates).
4. Generate content in a voice the brand hasn't defined yet — ask or fall back to neutral.
5. Ghostwrite claims-as-own without explicit user review.
6. Edit a published piece in `stories/published/` without copying it to `stories/drafts/` first.

### ALWAYS

1. Read `modes/_shared.md` + mode file before executing.
2. Read `brands/<brand>/voice.md` and `brands/<brand>/voice-fingerprint.yml` (if present) before generating text for that brand.
3. Read `modes/_profile.md` — user customizations override system defaults.
4. Register every new draft in `stories/index.md` (one row per piece).
5. Write critique output to `reports/<NNN>-<slug>-<date>.md` with zero-padded sequential numbering.
6. Be direct and actionable. No corporate-speak. No hedging when the verdict is clear.
7. Attribute frameworks when used explicitly (SCQA → Minto; Pixar formula → Emma Coats; BAB → widely used; STAR → behavioral interviewing).

### Tools

| Tool | Use |
|------|-----|
| Read | `brands/<b>/*`, `modes/*`, `stories/**/*`, templates |
| Write | new drafts, reports, `stories/index.md` additions (via `scripts/merge-index.mjs`) |
| Edit | update `stories/index.md` status for existing entries |
| Bash | `node scripts/*.mjs` |
| Agent (subagent) | `critique` dispatches one parallel subagent per persona in `audiences.yml` |
| WebFetch / WebSearch | source verification for factual claims in drafts |

## Pipeline Integrity

1. **Adding new stories:** drafts are written directly to `stories/drafts/<slug>-<date>.md`. `scripts/merge-index.mjs` appends a row to `stories/index.md`. Do not hand-edit `stories/index.md` to ADD entries.
2. **Updating existing:** editing status/notes on an existing row in `stories/index.md` is fine.
3. **Integrity check:** `node scripts/verify.mjs` — flags orphaned drafts, duplicate rows, missing metadata.
4. **Voice fingerprint refresh:** when a piece moves from `drafts/` → `published/`, run `node scripts/voice-fingerprint.mjs --brand=<b>` so the corpus reflects reality.

## Ethical Use

- **No deception.** Never claim human authorship without disclosure. If the user wants a draft to go out as-is under their name, that is their decision — but suggest a review pass first.
- **Factual claims need receipts.** A draft with an uncorroborated stat is a liability. Mark unconfirmed claims `[TK]` or add a source link.
- **No mass repurposing without a plan.** If the user asks to fan one story out to 8 surfaces, produce variants but push back if the source wasn't strong enough to warrant it.
- **Audience respect.** Every piece asks a reader for attention. Make it earn the read.

## Stack & Conventions

- Node.js (`.mjs` modules), Playwright (HTML → PDF for brand guides), YAML (config), HTML/CSS (templates), Markdown (everything else)
- Output in `output/` (gitignored), reports in `reports/` (dir tracked, content gitignored)
- Story numbering: sequential 3-digit zero-padded (`001-slug-YYYY-MM-DD.md`), max existing + 1
- Voice fingerprint stored at `brands/<b>/voice-fingerprint.yml`, auto-refreshed when corpus grows
