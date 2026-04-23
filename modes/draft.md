# Mode: draft

Generate a first draft from an idea + brand voice + chosen story structure + target surface.

## Inputs

| Arg | Required | Default |
|-----|----------|---------|
| idea (positional) | yes | — |
| `--brand=<key>` | no | `personal` |
| `--structure=star|heros-journey|scqa|pixar` | no | auto-pick based on idea |
| `--surface=linkedin|twitter|substack` | no | pick from brand's `surfaces:` in `config/profile.yml`, else ask |

## Steps

1. **Load context** (already done by SKILL router): `modes/_shared.md`, `modes/_profile.md`, `brands/<brand>/voice.md`, `brands/<brand>/messaging.md`.
2. **Read optional context:** if `brands/<brand>/voice-fingerprint.yml` exists, read it. If `brands/<brand>/corpus/` has prior pieces, skim the 3 most recent to pick up recent stylistic habits.
3. **Pick the structure** if `--structure` is unspecified:
   - Proof-driven idea (I did X, here's the result) → `star`
   - Origin / transformation arc → `heros-journey`
   - Executive audience, problem-framing → `scqa`
   - Short punchy social post → `pixar`

   Load `templates/story-structures/<structure>.md`.

4. **Pick the surface** if `--surface` is unspecified. Load `templates/surfaces/<surface>.md` for length + format rules.

5. **Draft the piece** following the structure template and surface constraints, in the brand's voice. Respect `voice.md` forbidden words. Respect fingerprint targets (avg sentence length, reading level) if present.

6. **Factual claims:** every stat, quote, or named event must be either:
   - Drawn from `brands/<brand>/corpus/` or `modes/_profile.md`
   - Confirmed via WebSearch/WebFetch with the source noted inline or in a receipts section
   - Marked `[TK — confirm: <what to verify>]`

7. **Save the draft** to `stories/drafts/<NNN>-<slug>-<YYYY-MM-DD>.md`:
   - `NNN` = max existing number across `stories/drafts/` + `stories/published/` + 1, zero-padded to 3 digits
   - `slug` = kebab-case of the title (max 6 words)
   - Frontmatter:
     ```yaml
     ---
     brand: <brand-key>
     surface: <surface>
     structure: <structure>
     archetypes: [<primary>, <secondary>]
     status: draft
     ---
     ```

8. **Register in tracker** by running `node scripts/merge-index.mjs --add="<NNN>\t<date>\t<brand>\t<surface>\t<title>\tdraft"`. The script appends to `stories/index.md`.

9. **Output to user:**
   - Print the draft
   - Print the path: `stories/drafts/<NNN>-<slug>-<YYYY-MM-DD>.md`
   - Suggest next step: `/story-ops voice-check <path> --brand=<brand>` then `/story-ops critique <path> --brand=<brand>`

## Output Format

- The draft itself, formatted for the target surface (LinkedIn: line breaks between sentences; Twitter: numbered thread; Substack: markdown with subheads)
- A short receipts block at the end of the draft file (commented out with `<!-- -->`) listing every factual claim and its source or `[TK]` status

## Don't

- Don't publish or pretend to publish.
- Don't write in the brand voice if `voice.md` is empty/stock. Ask the user to fill it, or fall back to neutral and mark the draft `voice: provisional`.
- Don't invent metrics. `[TK]` is better than fiction.
- Don't start the hook with "In today's..." or any banned cliché from `voice.md`.
