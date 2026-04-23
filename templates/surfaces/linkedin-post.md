# Surface: LinkedIn post

## Constraints

- **Length:** 1300–3000 characters works best. Under 1300 reads thin; over 3000 is auto-truncated with "…see more" and most readers don't expand.
- **The fold:** the first ~210 characters show before "…see more". Everything that earns the click lives in those first 3 lines.
- **Line breaks:** on LinkedIn, one sentence per paragraph is normal. Dense paragraphs look like a wall and die.
- **No external links in body:** LinkedIn suppresses reach on posts with external URLs in the body. If a link is essential, put it in the first comment.

## Structure

```
HOOK — line 1 (under 70 characters, earns the click)

CONTEXT — line 2-3 (under 140 total chars by end of line 3 — this is everything above the fold)

---fold---

BODY — one sentence per paragraph
    Each paragraph develops the idea one beat at a time.
    White space is part of the message.
    Use the structure from story-structures/ (SCQA, Pixar, STAR, etc.)

TAKEAWAY — the reader should finish with one clear thing to do/think/feel.

CTA (optional) — a question or prompt. Don't force it if the takeaway is already complete.

Hashtags (3-5 max, at the end, relevant): #aistuff #productops #whatever
```

## Do

- Strong specific hook (names, numbers, contrarian claim)
- One idea per post
- Short sentences
- Specifics — name the tool, the metric, the person
- A clean fold — the first 210 chars must work on their own
- Reply to comments in the first 2 hours post-publish

## Don't

- Don't start with "In today's fast-paced world..."
- Don't bury the payoff below "…see more"
- Don't include URLs in the post body (put in comment 1)
- Don't over-hashtag (5 max; 3 is better)
- Don't end with hollow engagement-bait ("Agree? 👇")
- Don't use the rocket / fire / 100 emojis unless the brand's voice.md says to

## Character budget

LinkedIn auto-truncates at ~1300 chars on desktop, ~600 on mobile without "see more". Target your fold (line 1-3) to work standalone within ~210 characters. Aim for total length 1300–3000.

## Lint

When `/story-ops voice-check` runs on a LinkedIn-surface draft, it additionally checks:
- Total char count (flag <1000 and >3500)
- Fold-worthy hook (first line <100 chars)
- Line-break density (avg sentence per paragraph < 2)
- No URLs in body
