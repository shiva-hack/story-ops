# Mode: tracker

Read-only status overview across all stories.

## Inputs

None required. Optional filters can be passed as natural language (e.g., "show me drafts for brand-a", "only LinkedIn pieces from this month", "show rejected drafts").

## Steps

1. **Read** `stories/index.md`. If it doesn't exist, tell the user "No stories yet. Try `/story-ops draft <idea> --brand=<key>` to create your first one."
2. **Parse** the markdown table.
3. **Apply filters** if the user phrased any.
4. **Summarize** the state:

```
story-ops tracker — {today}

Total stories: N
  drafts:     X
  revised:    Y
  published:  Z
  archived:   W

By brand:
  personal:   N1 ({pub} published, {draft} drafts)
  brand-a:    N2 ({pub} published, {draft} drafts)

By surface:
  linkedin:   A
  twitter:    B
  substack:   C

This week:
  Published: {list with titles + links}
  Drafts started: {list}

Needs attention:
  Drafts older than 14 days (stuck): {list}
  Drafts with critique score < 3.5 (rebuild/archive): {list}
  Drafts with critique score 3.5-4.4 (revise weakest block): {list}
  Drafts with [TK] receipts still unconfirmed: {list}

Recent critiques:
  {list of last 5 reports with link + score + verdict}
```

5. **Suggest** one concrete next action based on state (e.g., "Oldest stuck draft is X from 2026-04-07 — want to revisit or archive?").

## Don't

- Don't modify `stories/index.md` in this mode. It's read-only.
- Don't fabricate. If the index is thin, the report is thin.
- Don't treat `status: draft` as failure. Stuck ≠ bad; sometimes things need to rest.
