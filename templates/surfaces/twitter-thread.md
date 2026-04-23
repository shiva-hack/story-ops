# Surface: Twitter/X thread

## Constraints

- **Tweet length:** 280 characters per tweet (free account). X Premium allows longer but threads still read better with tight tweets.
- **Thread length:** 4–12 tweets. Under 4, just post one tweet. Over 12 and engagement cliff-drops — write a Substack and link it.
- **The first tweet:** is the hook. If it doesn't earn the thread, the rest is never read.
- **The last tweet:** is the CTA. Follow, retweet, or link to more.

## Structure

```
1/ HOOK (standalone — must work without the rest of the thread)
   - Numbered list: "5 things I learned..."
   - Contrarian: "Most people think X. Here's why they're wrong."
   - Story hook: "Three weeks ago I broke production. Here's what happened."
   - Stakes hook: "This cost me $40k. Don't do what I did."

2/ CONTEXT
   Set up the idea. Why this matters, who should care.

3/ through N-1/ PAYOFF
   One beat per tweet.
   Each tweet must stand alone enough that a screenshot-lifter gets value.
   Avoid "continued →" cliffhangers — every tweet earns a read.

N/ CTA (optional)
   - "Follow @you for more on X"
   - "Full essay here: {link}"
   - "What would you add?"
```

## Do

- Front-load value. Tweet 2 should deliver substance, not just context.
- Use line breaks within a tweet for scannability.
- Keep threads mono-topic. Tangents kill threads.
- Screenshot-proof each tweet — assume someone will lift it standalone.
- Reply-bumped continuity: reply to your own tweet, don't branch.

## Don't

- Don't use "1/ " when you haven't decided what N is. Write the whole thread first, then number.
- Don't cliffhanger every tweet ("...wait until you see tweet 5"). Cheap.
- Don't over-thread — 20 tweets is a blog post.
- Don't hashtag in Twitter threads (unusual, reads spammy on X).

## Lint

When `/story-ops voice-check` runs on a twitter-surface draft, it additionally checks:
- Each tweet ≤ 280 chars
- Tweet 1 works standalone (no "thread below" required)
- Total tweet count 4–12
- No hashtags (unless voice.md says otherwise)
