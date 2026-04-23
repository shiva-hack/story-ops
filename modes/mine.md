# Mode: mine

Ingest existing content (podcast/Zoom transcript, LinkedIn export, Substack archive, Notion dump, voice-memo transcription) and extract story candidates. Also the entry point for seeding the brand's corpus from scratch or growing it over time.

## Inputs

| Arg | Required | Default |
|-----|----------|---------|
| source (file path OR pasted text OR directory) | yes | — |
| `--brand=<key>` | no | `personal` |
| `--mode=candidates|corpus|both` | no | `both` |

## Two paths — both supported

### Path A: Bring corpus (user has existing published work)
The user has LinkedIn posts, blog archive, tweets, transcripts etc. Goal: get them into `brands/<brand>/corpus/` so the Voice Fingerprint can be measured.

### Path B: Start fresh and mature
The user has no existing archive. They drop in a meandering transcript or voice-memo and want story candidates extracted. The corpus grows piece-by-piece as they publish.

**One mode serves both.** Detect which path by whether `brands/<brand>/corpus/` is empty.

## Steps

1. **Load context:** `modes/_shared.md`, `brands/<brand>/voice.md`, `brands/<brand>/messaging.md`, `modes/_profile.md`.

2. **Read the source:**
   - File path → read the file
   - Directory → read all `.md`, `.txt`, `.html`, `.json` inside (cap at 50 files; warn if more)
   - Pasted text → use directly

3. **If `--mode=corpus` or `both`:**
   - Normalize each source into a plain markdown file: strip HTML, remove platform chrome (LinkedIn's "…see more" etc.), preserve publication date if available.
   - Write to `brands/<brand>/corpus/<slug>-<YYYY-MM-DD>.md`
   - Skip duplicates (hash-based dedup)
   - After ingest, run `node scripts/voice-fingerprint.mjs --brand=<brand>` to refresh the fingerprint.

4. **If `--mode=candidates` or `both`:**
   - Scan the source for story candidates. A candidate is a self-contained beat: problem solved, lesson learned, strong opinion, moment of change, contrarian take, concrete case.
   - For each candidate, extract:
     ```markdown
     ### Candidate: {short title}
     **Source:** {file or timestamp}
     **Quote:**
     > {verbatim from source}
     **Why this could be a story:** {one-line}
     **Suggested archetype:** {origin | manifesto | case-study | tutorial | contrarian | vulnerable | vision}
     **Suggested structure:** {star | heros-journey | scqa | pixar}
     **Suggested surface:** {linkedin | twitter | substack}
     ```
   - Append all candidates to `data/pipeline.md` under a dated heading.
   - Rank candidates — mark top 3 with ⭐ based on: archetype fit, specificity (named tools/people/metrics beat vague), emotional charge, recency.

5. **Report back to the user:**
   ```
   Mined: {source}
   Added to corpus: {N files} → fingerprint refreshed ({new avg sentence length}, {reading level})
   Story candidates extracted: {M} (top 3 starred in data/pipeline.md)

   Next: /story-ops draft "<candidate title>" --brand=<brand>
   ```

## Don't

- Don't include raw source files in `brands/<brand>/corpus/` without normalization. Strip platform chrome.
- Don't promote candidates to `stories/drafts/` automatically. That's `draft` mode.
- Don't over-extract. A 90-minute transcript rarely has more than 5–8 genuine candidates. Quality over quantity.
- Don't publish. This mode never writes to any platform.
