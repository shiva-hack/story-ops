# Mode: voice-check (Voice Fingerprint linter)

Score a draft against the brand's measured voice profile + hand-written rules.

## Inputs

| Arg | Required | Default |
|-----|----------|---------|
| target (file path) | yes | — |
| `--brand=<key>` | no | `personal` |

## Steps

1. **Load context:** `modes/_shared.md`, `brands/<brand>/voice.md`.
2. **Check fingerprint state:**
   - If `brands/<brand>/voice-fingerprint.yml` does not exist → run `node scripts/voice-fingerprint.mjs --brand=<brand>` to generate it (from corpus if present, else seed from `voice.md`).
   - If `brands/<brand>/corpus/` has new files since the fingerprint's `generated_at`, offer to refresh: "Corpus has N new files since last fingerprint. Refresh? [y/N]".
3. **Run the lint script:** `node scripts/voice-lint.mjs <target> --brand=<brand>` — returns a JSON report.
4. **Interpret & present** the JSON as a human-readable report.

## Lint dimensions (from `voice-fingerprint.yml`)

| Dimension | Check |
|-----------|-------|
| Avg sentence length | Flag if draft avg is >1.5σ from brand avg |
| Sentence length distribution | Flag if draft has <20% "short" (<10 words) when brand usually has 30%+ |
| Reading level (Flesch-Kincaid) | Flag if >2 grade levels from brand median |
| Forbidden words | Every instance from `voice.md` forbidden list |
| Required phrases / signature metaphors | Flag if the brand signals them in `voice.md` as must-haves and they're absent |
| Passive voice ratio | Flag if >25% passive (unless brand allows it) |
| Pronoun mix (I/we/you) | Flag if ratio diverges from fingerprint |
| N-gram signature overlap | Flag if overlap with corpus is <X% — piece reads as "off-brand" |
| Device frequency (questions, lists, em-dashes, parentheticals) | Flag if draft uses a device the brand rarely uses, or skips one the brand often uses |

## Seed mode

If the fingerprint is seed-mode (corpus empty, derived only from `voice.md`), flag this clearly at the top of the report:

```
⚠️ SEED MODE — voice fingerprint derived from voice.md only.
   Drop published pieces into brands/<brand>/corpus/ and re-run to get measured signals.
```

In seed mode, skip the statistical checks (distribution, n-gram, device freq) and only run the rule-based checks (forbidden words, required phrases, passive ratio).

## Output Format

```markdown
## Voice Check: {filename}

**Brand:** {brand-key}
**Fingerprint state:** {measured from N corpus pieces | seed mode}
**Overall:** ✅ Pass | ⚠️ Revise | ❌ Fail

### Quantitative
- Avg sentence length: {draft} (brand: {avg} ±{σ}) — {pass/flag}
- Reading level: {draft} (brand: {median}) — {pass/flag}
- Passive ratio: {draft}% (brand: {avg}%) — {pass/flag}
- Pronoun mix: I={x}% / we={y}% / you={z}% (brand: I={a}% / we={b}% / you={c}%) — {pass/flag}

### Rule-based
- Forbidden words hit: {list with line numbers}
- Required phrases missing: {list or "none"}

### Signature overlap
- N-gram overlap with corpus: {X}% — {pass/flag}
- Devices used: {questions: N, lists: M, em-dashes: K, parentheticals: L}

### Suggested rewrites
{for each flagged item, offer a concrete rewrite suggestion}
```

## Don't

- Don't auto-rewrite. Output suggestions only.
- Don't block on seed mode — still run the rule-based checks.
- Don't treat fingerprint as law. A deliberate stylistic choice that diverges is fine; surface it so the author can confirm the deviation is intentional.
