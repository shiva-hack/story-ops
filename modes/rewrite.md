# Mode: rewrite

Rewrite an existing passage in the target brand voice.

## Inputs

| Arg | Required | Default |
|-----|----------|---------|
| source (file path OR pasted text) | yes | — |
| `--brand=<key>` | no | `personal` |
| `--structure=...` | no | keep original |
| `--surface=...` | no | keep original |

## Steps

1. **Load context:** `modes/_shared.md`, `modes/_profile.md`, `brands/<brand>/voice.md`, `brands/<brand>/messaging.md`, and `brands/<brand>/voice-fingerprint.yml` if it exists.
2. **Read the source.** If it is a file path, read it. If pasted text, use directly.
3. **Detect what to preserve vs change:**
   - Preserve: factual claims, structure (unless `--structure` flag overrides), key examples.
   - Change: word choice, sentence rhythm, forbidden-word instances, passive → active voice, hedging → direct claims.
4. **Rewrite** following `voice.md` rules and targeting fingerprint metrics (avg sentence length, reading level).
5. **If `--surface=` changed**, also rewrap to the new surface constraints (load `templates/surfaces/<surface>.md`).
6. **Save** the rewrite:
   - If source was a file in `stories/drafts/`, create a new version: `<original-stem>-rewrite-<YYYY-MM-DD>.md`
   - If source was a file in `stories/published/`, copy to `stories/drafts/` with rewrite suffix (never edit published in place)
   - If source was pasted text, save to `stories/drafts/<NNN>-<slug>-<YYYY-MM-DD>.md` and register in index via `scripts/merge-index.mjs`

7. **Output a diff summary** to the user:
   - Lines changed
   - Forbidden-word instances removed
   - Specific voice rules applied
   - Any factual claims that got flagged `[TK]` because they couldn't be verified

## Don't

- Don't change factual claims. If something in the source seems wrong, flag it — don't silently rewrite.
- Don't rewrite in `stories/published/` in place.
- Don't lose the author's voice in service of the fingerprint. The fingerprint is a target, not a straitjacket — if a rule-break is intentional, preserve it and note it.
