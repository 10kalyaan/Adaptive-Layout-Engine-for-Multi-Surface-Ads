# Architecture

This is how the resolver turns one ad and one surface into real
pixel positions.

## 1. Resolution flow

```
Ad Spec + Surface Profile
        |
        v
  normalize()          cuts the safe area off the surface,
        |               gives back a usable box
        v
  pickStrategy()        box width/height ratio picks a layout:
        |               verticalStack, horizontalBand, or grid2x2
        v
  degrade()             loop, runs until the layout fits:
        |
        +--> assignRegions()   role -> region, per element
        |
        +--> sizeAll()         clamp each element's size to its
        |                      role's min/ideal/max, region size,
        |                      and any hard constraints
        |
        +--> fits check        no overlaps? everything in bounds?
        |                      yes -> done. no -> keep going
        |
        +--> shrink, then drop  shrink low-priority elements once,
        |                       then drop the lowest priority one
        |                       and reflow, and repeat
        v
  roundRects()          rounds every rect to whole pixels
        |
        v
  validate()             safety net, throws if something is still
        |                wrong (should not normally happen)
        v
  buildTrace()           turns the decision into a short readable log
        |
        v
  { rects, trace }
```

`resolve(ad, surface)` in `src/resolver/index.ts` runs this whole
chain and returns `{ rects, trace }`. Both renderers just read
`rects`. Neither one calls `resolve()` themselves or knows about any
of the steps above.

## 2. Layout algorithm, step by step

**Step 1 — normalize.** Every surface has a safe area (a notch, a
home bar, TV overscan). `normalize()` subtracts that from the
surface's width/height and gives back a `UsableBox` — the actual
space content can go in.

**Step 2 — pick a strategy, from the box's shape, not its name.**
`pickStrategy()` looks only at `box.width / box.height`:

- ratio > 2.5 → `horizontalBand` (wide, like a TV lower third)
- ratio < 0.85 → `verticalStack` (tall, like a phone)
- anything else → `grid2x2` (roughly square, like a kiosk)

This is on purpose. A lookup table keyed by surface name (`if
surface === 'mobilePortrait' use verticalStack`) would only work for
surfaces the code already knows about. Picking from the box's actual
shape means a brand new surface, never seen before, still gets a
sensible layout. This is proven directly — see Generalization proof
below.

**Step 3 — role → region.** Each ad element has a `role` (`hero`,
`primary`, `secondary`, `action`, `branding`). `assignRegions()` just
looks up the region with that same name from the shapes above and
gives it to the element.

**Step 4 — sizing.** `sizeAll()` clamps each element's height to its
role's min/ideal/max numbers (from `prefs.ts`), then to the region it
landed in, then runs it through any constraints (see below). Width
just fills the region.

**Step 5 — degrade, if it doesn't fit.** `degrade()` is a loop:

1. Lay everything out (steps 2–4 above).
2. Check `fits()` — no overlaps, everything in bounds. If yes, done.
3. If not, and this is the first time it failed, shrink every
   priority > 1 element down to its floor (the bigger of its role's
   min and any constraint floor), once. Check `fits()` again.
4. Still no? Drop the single lowest-priority element (priority 1
   elements are never touched), and go back to step 1 to lay
   everything out again with one fewer element.
5. If there is nothing left with priority > 1 to drop, and it still
   doesn't fit, throw a clear error naming the surface size. This is
   the one real failure case in the whole pipeline.

Priority 1 means most important — the ad's headline and hero photo
are both priority 1, so they're never shrunk or dropped. The logo
(priority 3) goes first if anything has to give.

**Step 6 — validate as a safety net, not error handling.**
`validate()` runs the exact same overlap/bounds check `degrade()`
already used to decide it was done, one more time, and throws if
anything is wrong. It's not meant to ever actually fire —
`degrade()` already guarantees a fitting layout by the time it
returns. It exists so that if some future change breaks that
guarantee, the bug is loud and obvious (a thrown error naming the
exact element) instead of a silently broken layout. It found a real
bug this way — see the bug story below.

## 3. TypeScript design

**`AdElement` is a discriminated union**, not one big type with
optional fields:

```ts
type AdElement = TextElement | ImageElement | ButtonElement
```

Each variant is tagged by its own `type` field (`'text'`, `'image'`,
`'button'`). This means TypeScript already knows a `TextElement` has
`content` and no `src`, so code that checks `element.type === 'text'`
gets `element.content` for free, correctly typed, no casting.

**`Region` is a fixed string union** (`'hero' | 'primary' |
'secondary' | 'action' | 'branding'`), and `AdElementRole` is the
exact same five strings. If an ad spec ever wrote `role: 'sponsor'`,
that's a **compile-time** error — TypeScript rejects it before the
code even runs. This was checked directly, not assumed: a test file
assigning an invalid role fails `tsc` with a clear "not assignable"
error.

What TypeScript can't catch, and what stays a runtime check instead:
an *unhandled surface shape* — there is no type-level way to prove
every possible width/height ratio maps to a real strategy. That's
why `pickStrategy()` has a real runtime `if/else` chain (with
`grid2x2` as the catch-all), not a type-level switch.

**`Strategy` is just a function type:**

```ts
type Strategy = (box: UsableBox, activeRoles?: Region[]) => Record<Region, Rect>
```

Any function matching that shape counts as a strategy. Adding a
fourth layout later means writing one more function, not touching
`pickStrategy()`'s existing branches (beyond adding a new `if`).

**The `Constraint` interface splits check from fix:**

```ts
type Constraint = {
  name: string
  check(rect, element, surface): boolean
  enforce(rect, element, surface): Rect
}
```

`check()` only answers yes/no. `enforce()` only runs if `check()`
said no. This split means a constraint can be tested for detection
and correction separately, and the runner (`applyConstraints()`) can
skip the fix step entirely when nothing's wrong.

## 4. Constraint system

Two real constraints exist today, both in `constraints.ts`:

- **`minTapTarget`** — if the surface sets a minimum tap size and the
  element is the action/button role, its height must be at least
  that big.
- **`minTextSize`** — if the surface sets a minimum readable text
  size and the element is text, its height must be at least that
  big.

Both are plain objects matching the `Constraint` shape above, run
through a shared loop (`applyConstraints()`) that checks each one in
order and fixes whichever ones fail. Adding a new constraint later —
say, a contrast check — means writing one more object and adding it
to the list. No other code needs to change.

This is what makes accessibility a first-class part of the layout
math, not an afterthought bolted on top. It's not just a claim —
it's demonstrable in the actual numbers: on Square Kiosk
(`minTapTarget: 60`), the CTA button's own role prefers 44px, and its
region would normally allow anywhere up to 56px. The constraint
overrides both of those and forces it to exactly 60px. Both the
role's own preference and the region's own bound lose to the
accessibility floor. That's a real, checked case in
`sizing.test.ts` and visible directly in `npm run checkpoint`'s
output for Square Kiosk.

## 5. Generalization proof

Two pieces of concrete evidence back the claim that this resolver
works on surfaces it was never written for, not just the ones it was
tested against by hand.

**The unseen surface.** `src/surfaces.unseen.ts` defines
`unseenSurface` — a 600×1000 print-to-digital QR panel, written early
and never referenced by `strategies.ts`, `sizing.ts`, `degrade.ts`,
or any other resolver file. `npm run unseen-check` runs `resolve()`
against it and prints the result. It resolves correctly, picks
`verticalStack` from its ratio, and passes every check — with zero
code changes made for it. `src/resolver/index.test.ts` also asserts
this automatically, as a real test, not just a console print.

**The 25-surface random sweep.** `index.test.ts` also runs `resolve()`
against 25 hand-picked width/height pairs, spanning 100px to 2000px,
with `minTapTarget`/`minTextSize` toggled on for some of them. Every
one is asserted to pass `fits()`. These are fixed numbers, not
`Math.random()`, so a failure is always the same failure, every time
— reproducible, not flaky.

This sweep is also what found a real bug — see below.

## 6. A real bug story

**The sub-pixel rounding bug.** The 25-surface random sweep found 3
failing surfaces: 250×250, 1750×500, and 777×333. All three threw
inside `resolve()`, from `validate()`, saying an element was "out of
bounds" — on ordinary, unremarkable surface sizes, not edge cases.

The cause was diagnosed with exact numbers, not guessed. On 250×250,
the `logo` element's true (pre-rounding) rect was
`{ x: 0, y: 236.5, width: 250, height: 13.5 }`. Its true bottom edge
is `236.5 + 13.5 = 250.0` exactly — sitting right on the box's edge,
which is in bounds. But `roundRects()` was rounding `y` and `height`
**separately**: `Math.round(236.5) = 237` and `Math.round(13.5) = 14`
(JavaScript rounds `.5` up), giving `237 + 14 = 251` — one pixel past
a box that is only 250 tall. Two independent roundings, both rounding
up, compounded into a real overshoot.

The fix: round the *edges*, not the width/height fields on their
own.

```ts
const left = Math.round(rect.x)
const right = Math.round(rect.x + rect.width)
width = right - left   // not Math.round(rect.width)
```

This guarantees two rects whose true edges touch exactly still touch
exactly after rounding — the width is always whatever's left between
the two already-rounded edges, so there's nothing left to compound.
After the fix, all 25 random surfaces (including the 3 that used to
fail) pass, and the fix is pinned down with a regression test using
those exact numbers, plus a synthetic test for two rects that
genuinely touch at `x: 50.0`.

**An earlier bug, briefly.** While building `degrade()`, a cramped
surface (`compactBanner`, 300×140) produced a `branding` region with
a **negative height** (`-3`, since three stacked rows plus their gaps
added up to slightly more than the box's height). The bounds check at
the time only compared `y + height <= box.height` — and a negative
height makes that number *smaller*, so it slipped through as
"in bounds" even though the layout was clearly broken. The fix was
adding an explicit `rect.height >= 0` (and the same for width) to the
bounds check, which is what makes the drop logic on `compactBanner`
actually reachable and testable today.

## 7. Limitations

See the README's "Known limitations" section for the full, current
list — text wrapping not being height-aware, the local flex pass only
running in `horizontalBand`, the shrink pass running once per
resolve rather than once per drop, the missing `ContrastAwareBranding`
constraint, Canvas having no animated transitions, and SafeArea/
NoOverlap being enforced outside the `Constraint` object system. All
of it is deliberate and known, not accidental.
