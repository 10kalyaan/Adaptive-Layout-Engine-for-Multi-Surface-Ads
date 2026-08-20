# Adaptive Layout Engine

This project takes one ad (a photo, a headline, a price, a logo, a
button) and lays it out on different screen shapes. A phone screen, a
TV lower third, a square kiosk, a small banner. The same ad, five
different shapes, no manual layout work per shape.

It also has two renderers (plain DOM and Canvas) that both draw the
exact same numbers, to prove the layout math does not care how the
pixels get painted.

## Setup

Built and tested on Node 22. Should work on any recent Node 20+.

```
npm install
```

Run the demo app:

```
npm run dev
```

Type-check and build for production:

```
npm run build
```

Run the test suite:

```
npm run test
```

Print a table of every surface, with overlap/bounds checks and the
trace log, straight to the console (no browser needed):

```
npm run checkpoint
```

Run the ad against a surface the resolver code has never seen, to
check it still works with zero code changes:

```
npm run unseen-check
```

## How to run the demo

1. Run `npm run dev` and open the URL it prints (usually
   `http://localhost:5173`).
2. On the left, pick a surface. The ad on the right re-lays itself
   out for that surface.
3. Flip the DOM / Canvas toggle. Same numbers, two different
   renderers.
4. Read the trace panel below the toggle. It's a plain log of what
   the resolver decided: which layout strategy it picked, and which
   elements (if any) got dropped and why.

Broadcast Lower Third (1920×250) and Square Kiosk (1080×1080) are
bigger than the panel, so the demo shows them scaled down to fit —
the resolver still computes their real full-size numbers underneath,
the scaling is just a display thing. A caption under the ad shows
the real pixel size when this is happening.

## Features

- **Three layout strategies.** `verticalStack` for tall surfaces,
  `horizontalBand` for wide surfaces, `grid2x2` for everything else.
  Which one runs is picked from the surface's width/height ratio, not
  a name lookup — so a surface the code has never seen still gets a
  sensible layout.
- **Priority-based degradation.** If the ad does not fit, the
  resolver shrinks low-priority elements first, then drops them one
  at a time (lowest priority first) until it fits, or gives up with a
  clear error if even the most important elements don't fit.
- **Pluggable constraints.** Rules like "buttons must be at least
  44px tall to tap" or "text must be at least 32px on a screen viewed
  from far away" are small objects, not if-statements buried in the
  sizing code. Adding a new rule means adding a new object, not
  editing existing logic.
- **A small local flex pass.** In `horizontalBand`, the headline and
  price share one column. Instead of a fixed 60/40 split, a small
  `distribute()` function gives each one only the space it actually
  needs, similar to how CSS flexbox works.
- **Two renderers, one resolver.** `ResolvedAd` (real DOM elements)
  and `ResolvedAdCanvas` (a `<canvas>`) both take the exact same
  `{ ad, rects, surface }` props. Neither one makes any layout
  decisions — they just draw what the resolver already decided.
- **A resolution trace.** Every call to `resolve()` returns a short,
  readable log of what it decided and why, not just the final
  numbers.

## AI tools disclosure

I used Claude, through Claude Code, as a coding partner for this
project. I'm not yet fully fluent in TypeScript, so I leaned on it to
turn my design decisions into clean, properly-typed code — but I
stayed in charge of the actual engineering. I planned the project
phase by phase, defined what each part of the resolver was
responsible for before any code was written, and reviewed every
step's output before moving on to the next.

That review process is where three real bugs got caught — not by the
AI, but by me testing the output and pushing back on it:

- A negative-height bounds bug, found while stress-testing the
  degradation logic on a cramped surface. A shrinking region could go
  negative and slip past the existing bounds check undetected.
- A sub-pixel rounding bug, found by running the resolver against a
  batch of random surface sizes. Rounding an element's position and
  width independently could push it a pixel outside its box on
  certain dimensions.
- An inconsistency between the two renderers, where the DOM version
  wrapped overflowing text but the Canvas version silently cut it
  off. Same input, two different behaviors.

In each case I diagnosed what was actually going wrong, decided on
the fix, and directed Claude to implement it.

So the short version: the architecture, the algorithm design, and the
testing strategy were mine. Claude wrote a lot of the TypeScript that
carries them out.

## Known limitations

- **Text wraps but is not height-aware.** Long text wraps to fit the
  width of its box, but if it needs more lines than the box is tall,
  it visually spills past the bottom. This is on purpose — see the
  wrapping fix history — but it means a box's height is not a hard
  ceiling for text today.
- **Two elements can't share one role.** If a spec ever had two
  elements with the same role (two logos, say), the second one would
  silently overwrite the first in `regions.ts`. This is a known TODO.
  It never comes up with the current 5-role ad, since every element
  has a different role, but it would need solving before a spec could
  repeat a role.
- **The local flex pass only runs in one place.** `distribute()`
  currently only runs in `horizontalBand`'s shared column.
  `verticalStack` and `grid2x2` still use fixed percentage shares, not
  `distribute()`.
- **The shrink pass runs once per resolve, not once per drop.** After
  the first shrink attempt, later drop/reflow cycles do not try
  shrinking again, even though the layout has changed by then.
- **No `ContrastAwareBranding` constraint.** The optional
  accessibility bonus (checking that branding text has enough
  contrast against what's behind it) was not built. The two
  constraints that do exist (`minTapTarget`, `minTextSize`) are real
  and tested.
- **Canvas has no animated transitions.** The DOM renderer smoothly
  animates elements moving/resizing between surfaces, using plain CSS
  transitions. Canvas has no such built-in feature — animating it
  would mean manually interpolating every rect across
  `requestAnimationFrame` frames by hand. That's real extra work, so
  it was left out of scope. Canvas just repaints instantly.
- **SafeArea and NoOverlap are enforced, but not as `Constraint`
  objects.** They're real, and both are enforced — SafeArea inside
  `normalize.ts`, NoOverlap inside `validate.ts` — but neither fits
  the per-element `check(rect, element, surface)` shape the
  `Constraint` objects use. SafeArea is about the whole surface, not
  one element. NoOverlap is about a pair of rects, not one.

## Time spent

Roughly 3 days total, across scaffolding and setup, building the
resolver core (the strategies, sizing, degradation, constraints), the
two renderers and the demo UI, and a final polish/testing/bug-fixing
pass.
