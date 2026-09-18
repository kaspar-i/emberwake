# The Four Critics — Synthesis & What Changed

Four adversarial critics reviewed the v1 concept/story. **All four returned "amend, not
rewrite"**: the systems are sound; the fixes are concentrated. This file records their
verdicts and the exact changes folded into v2.

## Verdicts
| Critic | Lens | Verdict | The one thing they'd change |
|--------|------|---------|------------------------------|
| 1 | Design & fun | Amend (load-bearing) | Make the warmth **radius a contested territory** the player fights for at night; automation trades fuel-for-time, never deletes the core verb |
| 2 | Feasibility & scope | Amend | Add 3 ADRs (lighting, tile grid, save versioning); build the vertical slice; "content not code" must be *earned* with a data schema |
| 3 | Market & appeal | Amend positioning | **Rename** (collides with *Sun Is Dead* / *The Long Dark*); lead with **color returning**; engineer a shareable **First Dawn** + **daily seed**; scope to one sitting |
| 4 | Story & UX | Amend | Make **memory-embers the crime** (complicity); **split mood-glow from an explicit fuel gauge**; multi-channel (colorblind) progress |

## Changes folded into v2 (traceable to critics)

### Core loop (Critic 1)
- **Night is a tug-of-war, not an auto-battle.** The Dark actively pushes the warmth radius
  *inward*; the player actively pushes back with manual verbs (stoke, aim a light-flare,
  place a ward, pull a Kindled to the front). No fully auto-resolved nights.
- **Automation trades a resource, not labor.** Kindled Gatherers consume fuel to work and only
  inside the radius → constant "expand vs. feed helpers vs. stockpile" decision. **Hard cap 3–4
  active Kindled.** Assigning/re-tasking Kindled becomes the mid-game verb.
- **Bosses gated on capability/tactic**, not fuel accumulation (kills the grind-wall/dead-zone).
- **Director forces specific decisions** (defend↔expand, spend↔hoard, explore↔fortify) and
  varies the *shape* of nights (blizzard consolidation, one-directional tide, go-out-into-dark),
  not hand-authored content drip.

### Feasibility (Critic 2) — see TECH-DECISIONS ADRs 1–3
- Lighting = cached radial-gradient overlay, **no occlusion/shadows**.
- World has a **coarse tile grid** under the art for pathfinding.
- Saves = **seed + mutation dictionaries + `saveVersion` + migrate() + try/catch fallback + 1 backup slot**.
- Fixed-timestep sim decoupled from render; **30fps target**; clamp rAF delta; audio-on-gesture;
  pointer events; hi-DPI; **relative paths** for Pages.

### Market (Critic 3)
- **Renamed `Emberfall` → `EMBERWAKE`** (no "Sun"/"Dark" collision; evokes the world waking to color).
- Pitch leads with **color/life returning** and **one warm resource**, not "the sun is dead."
- **First Dawn** = an early, spectacular grayscale→color bloom at the end of a tight ~15–20 min
  Act I, wrapped in a **one-click shareable card** (before/after + run stats + seed).
- **Daily Seed** mode (seed = date) = the no-backend "come back tomorrow" hook.
- Product framing: **completion + share**, not DAU. Act I is a *complete, finishable* game.

### Story & UX (Critic 4)
- **Memory-embers are the crime:** warming one (the coziest optional ritual) feeds a stolen life
  to the coal you carry — the twist *indicts the player* instead of being narrated.
- **Dramatic irony:** player can suspect by end of Act II; the Last Flame's confession comes
  later and is a *release*, not the reveal.
- **Endings knowledge-gated, not grind-gated**; none labeled "true"; the Dawn ending *costs your
  Kindled bonds* (they become the new sun's fuel) — a real price.
- **Last Flame gets a hard line-budget and decays into diegetic silence** (withdrawal = character).
- **Warmth split into two channels:** ambient glow (mood) + an explicit, always-legible **fuel
  reserve gauge** with a hard low-fuel pulse/alert (the "died without knowing why" fix).
- **Click-to-gather auto-completes** (trackpad-friendly), hold optional, keyboard `E` too.
- **Craft panel shows locked next-tier items greyed with missing ingredients** ("need 2 more deadwood").
- **Progress is multi-channel** (color + brightness + added elements: bare trees grow leaves,
  statues animate, fog lifts) + a **colorblind mode**; HUD contrast verified.
- **"Modern UI" reinterpreted** as modern UX *behavior* (clarity, glanceability, progressive
  disclosure, responsive) rendered in a **diegetic in-world style** (widgets made of ember-light
  and ash), not a SaaS dashboard stapled onto painterly art.
- Dropped the false claim that a word-skipper gets the *complete* experience; the rule is now
  story **never blocks** the sandbox, but the world's transformation rewards engagement.
