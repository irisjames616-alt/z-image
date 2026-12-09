# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-12-09 · Maker chose build: Fix the single TypeScript error that blocks `next build`: `components/native/PricingPage.tsx(92,71): error TS2304: Cannot find name 'title'`. The variable `titl — why: This is a straightforward code defect: an undefined variable reference in PricingPage.tsx line 92 blocks type-checking and therefore the entire build. The plan, copy, design, and pricing contract are all correct and consistent — only the co (from run_cf55f967-013)

## Open issues
- 2026-12-09 · Build blocked by TS2304 undefined `title` in PricingPage.tsx line 92 — engineer left an unresolved variable reference that prevented type-check and deploy. — why: next build failed at TypeScript step; single error, code-level, no plan/design/copy issue. (from run_cf55f967-013)

## Lessons
_(none yet)_
