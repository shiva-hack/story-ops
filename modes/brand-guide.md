# Mode: brand-guide

Render the brand's guideline files to a polished distributable PDF.

## Inputs

| Arg | Required | Default |
|-----|----------|---------|
| `--brand=<key>` | no | `personal` |
| `--format=a4|letter` | no | `a4` |

## Steps

1. **Load context:** read all of `brands/<brand>/`:
   - `voice.md` (tone, forbidden words, required phrases)
   - `messaging.md` (pillars, positioning, elevator pitches)
   - `audiences.yml` (personas)
   - `visual.yml` (palette, typography, logo rules) — may be minimal
   - `voice-fingerprint.yml` (optional — if present, include measured voice stats)

2. **Validate** the brand has enough to produce a useful guide:
   - Required: `voice.md` non-empty, `messaging.md` non-empty, at least 1 persona in `audiences.yml`.
   - Warning-not-blocking: `visual.yml` missing → PDF uses default palette/type.

3. **Run the generator:**
   ```bash
   node scripts/generate-brand-pdf.mjs --brand=<brand> --format=<format>
   ```
   This script:
   - Reads all brand files
   - Merges them into `templates/brand-guide.html` (Handlebars-style placeholders)
   - Launches Playwright headless Chromium
   - Renders to `output/brand-guide-<brand>-<YYYY-MM-DD>.pdf`

4. **Confirm & suggest** next step:
   - "Brand guide rendered: `output/brand-guide-<brand>-<YYYY-MM-DD>.pdf` ({pages} pages, {size} KB)"
   - "Share this with collaborators, or regenerate any time your brand files change."

## PDF sections

The generator produces these sections:

1. **Cover** — brand name, tagline, date, version hash (short git SHA of brand files if available).
2. **Voice** — tone description, examples, forbidden words, required phrases.
3. **Voice Fingerprint** (if present) — measured stats: avg sentence length, reading level, pronoun mix, sample n-grams.
4. **Messaging** — pillars, positioning, elevator pitches (short/medium/long).
5. **Audiences** — one page per persona: role, priors, what rewards, what punishes.
6. **Visual** — palette swatches (color chips), typography specimens, logo usage rules.
7. **Do / Don't** — side-by-side examples (from `voice.md`).

## Don't

- Don't auto-push the PDF anywhere.
- Don't render with missing required fields (voice or messaging empty) — ask the user to fill them first.
- Don't embed `voice-fingerprint.yml` in raw form; summarize the measured stats into human-readable rows.
