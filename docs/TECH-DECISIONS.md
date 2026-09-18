# Technical Decisions (ADR summary)

**Tier: T0 with light T1 polish.** Solo author, worst failure = an afternoon, no user
data held, no regulator, discardable-to-months lifetime. Prime directive: the simplest
setup that meets all requirements. Every dependency below must be bought by a requirement.

## Decisions

| Decision | Choice | Pressure that buys it |
|----------|--------|-----------------------|
| Platform | Browser, single-player | Requirement: "run in browser", "liked by many" = zero-install reach |
| Rendering | HTML5 Canvas 2D | Requirement: addictive gameplay, not fidelity; 2D ships far faster than 3D and runs everywhere |
| Language | Vanilla JavaScript (ES modules) | No framework earns its keep for a single-canvas game; React/Vue would be pure ceremony |
| Build step | **None** — static ES modules | Simplest deploy; GitHub Pages serves modules over HTTPS natively |
| Persistence | `localStorage` (JSON saves) | No accounts, no backend, no PII → no database, no server bought |
| Hosting | GitHub Pages via Actions | Free, static, matches "put in GitHub"; workflow scope available |
| Audio | WebAudio API, procedural SFX | Avoids asset-licensing + repo bloat; no binary asset pipeline needed |
| Art | Procedural + CSS/Canvas drawn | No art budget; keeps repo tiny and license-clean |
| Testing | Manual + in-browser smoke, a few pure-logic unit checks | T0 floor: verify the core loop works; no heavy suite bought |

## Explicitly NOT used (and why)
- **No framework (React/Vue/Svelte):** one canvas, no component tree. Ceremony without a requirement.
- **No bundler (Vite/Webpack):** native ES modules cover it; a build step is unbought complexity.
- **No 3D engine (Three.js/Phaser):** Phaser is tempting but a heavy dep; a small hand-rolled
  loop keeps full control and a tiny footprint. Reconsider (§7 upgrade) only if scope explodes.
- **No backend/DB/auth:** single-player, local saves. Adding any would violate the prime directive.

## ADRs added after the feasibility critique (Critic 2)

**ADR-1 — Lighting = cached radial-gradient overlay, NO occlusion/shadows.** The mood is carried by
gradient falloff on a darkness layer punched out via `destination-out` on an offscreen canvas.
Radial-gradient objects are cached and rebuilt only on radius change (per-frame recreation is a GC
killer). Cap ~8 real lights; everything else is cheap additive glow sprites. True 2D shadow-casting
(visibility polygons/raycasting) is explicitly OUT — it's the rabbit hole that eats the budget.

**ADR-2 — The world has a coarse tile grid under the art, regardless of art style.** Pathfinding for
Kindled/Hollow is grid-based with a throttled, cached path budget (recompute a few paths per frame,
reuse results). Act I Gatherers use a cheap "nearest node in radius + straight-line" heuristic;
full grid A* arrives only when combat pursuit needs it. Renders free-form; navigates on a grid.

**ADR-3 — Saves are seed + mutation dictionaries, versioned, defensive.** Never dump live object
graphs. Save = world seed + explicit mutation categories (harvested nodes, thawed statues, built
structures) + Kindled state + director state + story flags + tier + time + carried/stored inventory.
A `saveVersion` integer and a `migrate(old)` switchboard exist from commit one. Every read/write is
wrapped in try/catch; a parse/shape failure falls back to a clean state with a notice (never a white
screen). One backup slot (`emberwake.save.bak`) is written before each overwrite. Autosave throttled.

### Runtime rules (browser gotchas, from Critic 2)
- **Fixed-timestep sim decoupled from render**; interpolate on draw. Target **30fps** (33ms budget);
  60 is a bonus. Lighting composite is the swing factor — keep it cached.
- **Clamp max frame delta** (~100ms) so a backgrounded tab doesn't fast-forward the world on refocus.
  Cozy game → pause on `visibilitychange`.
- **Audio starts on a user gesture** (`AudioContext` is suspended until then) — resume on the title
  "Begin" click.
- **Pointer events** for gather (mouse+touch+pen); canvas gets `tabindex` for keyboard; `preventDefault`
  page scroll/space; handle focus loss (no stuck keys).
- **Hi-DPI:** scale the backing store by `devicePixelRatio`; handle `resize` without recreating the context.
- **GitHub Pages:** relative asset/module paths only (served under `/repo/`); paths are case-sensitive
  (Windows dev hides this); no SharedArrayBuffer (no SAB-threaded workers).
- Particles: hard cap + object pooling, no per-particle allocation. Profile the **night** frame.

## Structure
```
ember-fall/
  index.html          # entry, canvas, UI shell
  src/                # ES modules: engine, systems, content, ui
  assets/             # (procedural — minimal)
  docs/               # concept, story, decisions, critics
  .github/workflows/  # Pages deploy
```
