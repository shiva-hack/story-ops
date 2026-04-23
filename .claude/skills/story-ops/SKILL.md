---
name: story-ops
description: Storytelling OS -- draft, rewrite, critique (Audience Simulator), lint voice (Voice Fingerprint), render brand guide PDFs, track pieces
user_invocable: true
args: mode
argument-hint: "[draft | rewrite | critique | voice-check | brand-guide | tracker | mine]"
---

# story-ops -- Router

## Mode Routing

Parse `{{mode}}` into a sub-command and optional flags. Flags the modes accept:
- `--brand=<key>` -- protagonist key (default: `personal`)
- `--structure=star|heros-journey|scqa|pixar` -- draft/rewrite only
- `--surface=linkedin|twitter|substack` -- draft/rewrite only

| Input | Mode |
|-------|------|
| (empty / no args) | `discovery` -- show command menu |
| `draft ...` | `draft` |
| `rewrite ...` | `rewrite` |
| `critique ...` | `critique` (delegated to parallel subagents -- see below) |
| `voice-check ...` | `voice-check` |
| `brand-guide ...` | `brand-guide` |
| `tracker` | `tracker` |
| `mine ...` | `mine` |

If `{{mode}}` is not a known sub-command and does not look like a bare idea phrase, show discovery.

---

## Discovery Mode (no arguments)

Show this menu:

```
story-ops -- Storytelling Command Center

Drafting
  /story-ops draft <idea>                      → first draft in brand voice + structure
    flags: --brand=<key> --structure=star|heros-journey|scqa|pixar --surface=linkedin|twitter|substack
  /story-ops rewrite <file>                    → rewrite existing text in target brand voice
    flags: --brand=<key>

Intelligence
  /story-ops critique <file>                   → Audience Simulator: parallel persona subagents
    flags: --brand=<key>
  /story-ops voice-check <file>                → Voice Fingerprint linter
    flags: --brand=<key>

Brand
  /story-ops brand-guide                       → render brand/<b>/* to PDF
    flags: --brand=<key>

Pipeline
  /story-ops tracker                           → status across all stories
  /story-ops mine <file-or-paste>              → extract story candidates from transcript/archive
    flags: --brand=<key>

Tip: default --brand=personal. Set up additional brands with their own voice/messaging/audiences.
```

---

## Onboarding check (first message of each session)

Silently verify before executing any mode:

1. `config/profile.yml` exists (not just `.example`)
2. `modes/_profile.md` exists (not just `.example`)
3. At least one brand directory exists under `brands/` (default: `brands/personal/`)

If any is missing, enter onboarding mode (see `CLAUDE.md` § First Run). Do not proceed with the user's requested mode until onboarding completes.

---

## Context Loading by Mode

### Modes that load `_shared.md` + their mode file:
Read `modes/_shared.md` + `modes/{mode}.md` + `modes/_profile.md`.

Applies to: `draft`, `rewrite`, `voice-check`, `brand-guide`, `mine`.

### Standalone modes (only their mode file):
Read `modes/{mode}.md`.

Applies to: `tracker`.

### Modes delegated to parallel subagents:
**`critique`** is special. It is the Audience Simulator. Load:

1. Read `modes/_shared.md` + `modes/critique.md` + `modes/_profile.md`.
2. Read the draft file passed as argument.
3. Read `brands/{brand}/audiences.yml`.
4. For each persona in `audiences.yml`, launch an Agent in parallel (single message, multiple Agent tool calls):

```
Agent(
  subagent_type="general-purpose",
  description="critique as {persona.name}",
  prompt="[content of modes/_shared.md]\n\n[content of modes/critique.md -- PERSONA SECTION]\n\nPERSONA CONTEXT:\n{persona yaml}\n\nBRAND CONTEXT:\n[content of brands/{brand}/voice.md]\n[content of brands/{brand}/messaging.md]\n\nDRAFT TO REVIEW:\n{draft content}\n\nReturn a structured critique from THIS persona's perspective only."
)
```

5. Once all persona subagents return, synthesize into a single report in `reports/<NNN>-<slug>-<date>.md` using the SYNTHESIS section of `modes/critique.md`.

Execute the instructions from the loaded mode file.

---

## Brand resolution

`--brand=<key>` maps to `brands/<key>/`. Validate the directory exists before running. If the user requests a brand that doesn't exist, offer to seed it from `brands/example/`.

Default brand is `personal` if the flag is omitted. If only one brand exists, use that brand regardless of the flag (and note the assumption in the output).
