# Surface: Substack / long-form blog

## Constraints

- **Length:** 800–2500 words is the sweet spot for essays. Newsletters can run longer (3000–5000) but require a stronger lead.
- **Format:** markdown with subheadings. Readers scan before they read — subheads must carry the argument on their own.
- **Opening:** the first 2–3 sentences have to earn the full read. Substack's email preview cuts at ~200 chars; the sender line + first line are the entire sell.
- **Images:** at least one. Even a screenshot. Pure wall-of-text Substacks have higher bounce.

## Structure

```markdown
# Title (sharp, specific, < 10 words)

Subtitle optional but recommended — one line that says what the reader gets

Opening 2-3 sentences — the "lead". Sells the full read. Don't waste it on throat-clearing.

## First subhead (argument advances)

Body paragraphs. Mix short and medium. Avoid 5-line walls.

Pull quote occasionally:

> One sharp sentence in its own block, for emphasis and scannability.

## Second subhead

More body. Use specific examples, named tools, real numbers.

### Optional sub-subhead for longer pieces

## Takeaway / What to do with this

The reader finishes with ONE thing to do, think, or decide. Don't summarize — land.

---

*Optional: "If you liked this, here's more like it: [link to prior post]"*
*Optional: "Subscribe for more on X"*
```

## Do

- Use subheads to carry the argument. A reader who only reads your subheads should get the shape of the piece.
- Mix paragraph lengths (short. medium. longer with context. short again.)
- At least one concrete example per major section
- Name your frameworks when you use them
- Pull quotes for punchy sentences you want to land

## Don't

- Don't bury the lead. The first 2-3 sentences are the entire sales pitch.
- Don't start every section with "So..." or "Now..."
- Don't over-subhead. Three subheads for a 1200-word piece is plenty.
- Don't end with a weak question ("What do you think?"). End with a claim.

## Character budget

- Title: < 60 chars
- Subtitle: < 100 chars
- Opening lead: < 300 chars (fits email preview)
- Total: 800–2500 words for essays, 2500–5000 for newsletters

## Lint

When `/story-ops voice-check` runs on a substack-surface draft, it additionally checks:
- Word count in range (flag <700 or >4000 with notice)
- Title < 60 chars
- Lead < 300 chars
- Subhead count (1 per ~400 words)
- Presence of at least one image OR pull quote
