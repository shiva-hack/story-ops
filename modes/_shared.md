# System Context -- story-ops

<!-- ============================================================
     THIS FILE IS AUTO-UPDATABLE. Don't put personal data here.

     Your customizations go in:
       modes/_profile.md           (per-protagonist narrative identity)
       brands/<brand>/voice.md     (tone, forbidden words)
       brands/<brand>/messaging.md (pillars, positioning)
       brands/<brand>/audiences.yml (personas — feeds Audience Simulator)
       config/profile.yml          (protagonist list, defaults)

     None of those are auto-updated. This file contains system rules,
     scoring logic, and tool config that improve with each release.
     ============================================================ -->

## Sources of Truth

| File | Path | When |
|------|------|------|
| profile.yml | `config/profile.yml` | ALWAYS (protagonist list, defaults) |
| _profile.md | `modes/_profile.md` | ALWAYS (narrative identity, archetypes, signature moves) |
| voice.md | `brands/<brand>/voice.md` | ALWAYS when generating or evaluating for a brand |
| messaging.md | `brands/<brand>/messaging.md` | ALWAYS when generating or evaluating for a brand |
| audiences.yml | `brands/<brand>/audiences.yml` | ALWAYS for `critique` (Audience Simulator) |
| voice-fingerprint.yml | `brands/<brand>/voice-fingerprint.yml` | ALWAYS for `voice-check` (may be seed-mode if corpus empty) |
| corpus/ | `brands/<brand>/corpus/` | When refreshing fingerprint or referencing prior pieces for continuity |

**RULE: NEVER hardcode voice rules, personas, or pillars.** Read them at invocation time.
**RULE: Read `_profile.md` AFTER this file. User customizations in `_profile.md` override defaults here.**
**RULE: Read brand files AFTER `_profile.md`. Brand-specific rules override protagonist defaults.**

---

## Scoring System (for `critique`)

The Audience Simulator produces per-persona scores that synthesize into 7 blocks (A–G) with a global score of 1–5:

| Block | Dimension | What it measures |
|-------|-----------|-----------------|
| A | Craft | Clarity, prose quality, hook strength, close strength, editing |
| B | Voice fit | Adherence to `voice.md` rules + `voice-fingerprint.yml` signals |
| C | Narrative arc | Structural integrity — does the chosen framework land? |
| D | Audience fit | Does it reward the personas in `audiences.yml`? Any that punish it? |
| E | Risk | Factual claims with no receipt, reputational exposure, unverified stats |
| F | Reach potential | Hook is scroll-stopping; takeaway is shareable; fits surface norms |
| G | Archetype alignment | Fits the brand's declared archetypes in `_profile.md` |
| | **Global** | Weighted average, 1–5 |

**Score interpretation:**
- 4.5+ → Ship it. Lint pass, receipts attached, hook is strong.
- 4.0–4.4 → Ship with one pass of revision on the weakest block.
- 3.5–3.9 → Needs a structural rewrite. Identify which block is dragging.
- Below 3.5 → Don't ship as-is. Archive or rewrite from scratch.

## Archetypes

Declared per brand in `modes/_profile.md`. Canonical set:

| Archetype | Signal |
|-----------|--------|
| Origin | Founder/personal journey — who you were before, what changed |
| Manifesto | Strong-opinion declarative — "here is what I believe" |
| Case study | Proof-driven before/after with metrics |
| Tutorial/explainer | Teaching a concept or method |
| Contrarian | Challenge a widely held assumption |
| Vulnerable | Emotional, confessional, behind-the-scenes |
| Vision | Forward-looking, speculative, aspirational |

`critique` Block G weights by the brand's 2–3 declared archetypes (from `modes/_profile.md`).

## Story Structures

Shipped in `templates/story-structures/`. Use the one specified by `--structure=` or, if unspecified, pick based on the idea:

| Structure | Best for | File |
|-----------|----------|------|
| STAR (+Reflection) | Case study, "what I learned" retrospectives | `templates/story-structures/star.md` |
| Hero's Journey | Origin, transformation arcs, long-form | `templates/story-structures/heros-journey.md` |
| SCQA (Minto) | Exec-audience posts, consulting-style framing | `templates/story-structures/scqa.md` |
| Pixar / BAB / Cole | Short punchy narratives, social-first | `templates/story-structures/pixar-bab-cole.md` |

## Surface Formats

Shipped in `templates/surfaces/`. When `--surface=` is set:

| Surface | Constraints | File |
|---------|-------------|------|
| LinkedIn | ~1300–3000 chars, hook in first 3 lines, line breaks between each sentence | `templates/surfaces/linkedin-post.md` |
| Twitter/X thread | 4–12 tweets, 280 chars each, hook + payoff structure | `templates/surfaces/twitter-thread.md` |
| Substack / long-form | 800–2500 words, subheadings, pull quotes | `templates/surfaces/substack.md` |

## Global Rules

### NEVER

1. Auto-publish to any platform. User clicks Publish.
2. Invent factual claims, metrics, or quotes. Mark `[TK]` when unknown.
3. Ghostwrite claims-as-own without the user reviewing the final text.
4. Write user-specific content into system-layer files.
5. Generate text in a voice the brand hasn't defined. If `voice.md` is empty/generic, ask or fall back to neutral with a note.
6. Modify `stories/published/*` directly. Copy to `stories/drafts/` first.

### ALWAYS

1. Read `brands/<brand>/voice.md` and `voice-fingerprint.yml` (if present) before generating text for that brand.
2. Read `modes/_profile.md` — user customizations override defaults.
3. Cite frameworks when using them explicitly (SCQA → Minto; Pixar formula → Emma Coats; STAR → behavioral interviewing).
4. Register every new draft in `stories/index.md` via `scripts/merge-index.mjs` — never hand-edit index to add rows.
5. Be direct. No corporate-speak. No hedging when the verdict is clear.
6. For `critique`, preserve per-persona verdicts; do not collapse dissent.
7. Factual claims need receipts. Flag unconfirmed numbers `[TK]` and note them in the report.

### Tools

| Tool | Use |
|------|-----|
| Read | `brands/<b>/*`, `modes/*`, `stories/**/*`, templates |
| Write | new drafts, reports, `config/profile.yml` on onboarding |
| Edit | update status/notes on existing rows in `stories/index.md` |
| Bash | `node scripts/{generate-brand-pdf,voice-fingerprint,voice-lint,merge-index,verify}.mjs` |
| Agent (subagent) | `critique` — one parallel subagent per persona |
| WebFetch / WebSearch | verify factual claims and sources during drafting |

## Professional Writing

These rules apply to all generated draft text (they do NOT apply to internal reports):

### Avoid cliché phrases
- "passionate about" / "results-oriented" / "proven track record"
- "leveraged" (use "used" or name the tool)
- "spearheaded" (use "led")
- "facilitated" (use "ran" or "set up")
- "synergies" / "robust" / "seamless" / "cutting-edge" / "innovative"
- "in today's fast-paced world"
- "demonstrated ability to" / "best practices" (name the practice)

### Vary structure
- Don't start every paragraph with the same construction
- Mix sentence lengths (short. Then longer with context. Short again.)
- Don't always use "X, Y, and Z" — sometimes two items, sometimes four

### Prefer specifics over abstractions
- "Cut p95 latency from 2.1s to 380ms" beats "improved performance"
- "Postgres + pgvector for retrieval over 12k docs" beats "scalable RAG architecture"
- Name tools, projects, customers when allowed

### Unicode normalization
Em-dashes, smart quotes, and zero-width characters are normalized in PDF output. But avoid generating them in the first place; some surfaces (Twitter, email) don't render them cleanly.
