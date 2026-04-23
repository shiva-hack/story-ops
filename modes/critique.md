# Mode: critique (Audience Simulator)

Multi-lens critique: every persona in `brands/<brand>/audiences.yml` reviews the draft independently, in parallel. The main agent synthesizes into one report.

## Inputs

| Arg | Required | Default |
|-----|----------|---------|
| draft (file path) | yes | — |
| `--brand=<key>` | no | `personal` |

## Orchestration

The SKILL router handles subagent dispatch (see `.claude/skills/story-ops/SKILL.md` § "Modes delegated to parallel subagents"). This file contains TWO sections: the PERSONA SECTION (injected into each subagent) and the SYNTHESIS SECTION (executed by the main agent after subagents return).

---

## PERSONA SECTION

<!-- This block is injected into each parallel subagent prompt. Subagents never see the SYNTHESIS section. -->

You are critiquing this draft **as a specific persona**. Your persona context is provided below. You represent that reader's perspective — their priors, what they reward, what they punish. Do not play neutral; play this one audience.

### What to return

```markdown
## Persona: {name} ({role})

### Verdict
One line: "Ship", "Revise", or "Reject" + one-sentence reason.

### Scores (1-5)
- Craft: X/5 — {reason}
- Voice fit: X/5 — {reason}
- Narrative arc: X/5 — {reason}
- Audience fit (for ME specifically): X/5 — {reason}
- Risk: X/5 — {reason, including any factual claims you'd demand receipts for}
- Reach potential (with MY network): X/5 — {reason}

### What rewards me
- {specific quote or beat from the draft + why it works for this persona}
- …

### What punishes me
- {specific quote or beat + why it turns this persona off}
- …

### My one suggestion
{the single change this persona would most want to see — not a laundry list}

### What I'd ask the author
{one to three questions this reader would want answered before acting on the piece}
```

### Persona-first discipline
- Do NOT give "balanced" feedback. The point of this mode is N different lenses, each honest about ITS preferences.
- If this persona would ignore the piece entirely, say so and explain what category of content they DO read.
- Use the persona's vocabulary. A skeptical CFO talks in ROI and downside; a junior IC talks in "would this help me Monday morning".

---

## SYNTHESIS SECTION

<!-- This block is executed by the main agent AFTER all persona subagents return. -->

You have received N persona critiques. Now produce the final report.

### Steps

1. Compute per-block scores (A–G from `_shared.md`) as the **weighted average** across personas. Weight defaults to 1.0 per persona; allow override via `audiences.yml` field `weight:` if set.
2. Compute Global score 1–5 as the weighted average of block scores.
3. Identify **consensus** (blocks where 80%+ of personas agree within 0.5 points) and **divergence** (blocks with >1.0 spread across personas).
4. Extract the top 3 "what rewards" quotes that appeared across multiple personas.
5. Extract the top 3 "what punishes" quotes that appeared across multiple personas.
6. Collapse the "one suggestion" list — if multiple personas asked for the same change, group. If personas disagree, surface the disagreement explicitly.
7. Write the report to `reports/<NNN>-<slug>-<YYYY-MM-DD>.md`:
   - `NNN` = max existing in `reports/` + 1, zero-padded to 3 digits
   - `slug` = derived from draft filename

### Report Format

```markdown
# Critique: {draft title}

**Draft:** [{draft-filename}](../stories/drafts/{draft-filename})
**Brand:** {brand-key}
**Date:** {YYYY-MM-DD}
**Global Score:** X.X/5
**Verdict:** Ship | Revise | Reject

## Scores

| Block | Score | Notes |
|-------|-------|-------|
| A. Craft | X.X/5 | {one-line} |
| B. Voice fit | X.X/5 | {one-line} |
| C. Narrative arc | X.X/5 | {one-line} |
| D. Audience fit | X.X/5 | {one-line} |
| E. Risk | X.X/5 | {one-line — call out unconfirmed claims} |
| F. Reach potential | X.X/5 | {one-line} |
| G. Archetype alignment | X.X/5 | {archetype: fit%} |

## Consensus

{blocks where personas agreed + the shared signal}

## Divergence

{blocks with >1.0 spread + which personas pulled which direction, and why}

## What landed (across personas)

1. {quote + why it worked for multiple}
2. …
3. …

## What missed (across personas)

1. {quote + why it turned readers off}
2. …
3. …

## Recommended changes

{grouped, prioritized. Include explicit disagreements: "Persona X wants A; Persona Y wants ~A. Author decides."}

## Per-persona verdicts

### {Persona 1 name} ({role})
{full verbatim return from subagent}

### {Persona 2 name}
…

## Open questions for the author

{merged from per-persona "what I'd ask"}
```

8. **Do NOT update `stories/index.md` status automatically.** Instead, suggest next action:
   - Global ≥ 4.5 → "Ship. Move draft to `stories/published/` and run `/story-ops voice-check` as final lint."
   - 3.5–4.4 → "Revise the weakest block ({block name}). Then re-run critique."
   - < 3.5 → "Rebuild from scratch or archive."

## Don't

- Don't flatten dissent. If personas disagree, the author needs to see that.
- Don't auto-rewrite. `critique` is read-only on the draft.
- Don't skip personas. If `audiences.yml` has 5 personas, run 5 subagents.
