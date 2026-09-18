<div align="center">

# 🔥 EMBERWAKE

**A frozen gray world. One dying coal. Feed it — and watch color and life
bleed back into the world around your fire, until you bring back the dawn.**

A single-player, browser-based 2D survival game. No install, no backend, no account.
Runs entirely in your browser and saves locally.

[**▶ Play it**](#) · Built with vanilla JavaScript + HTML5 Canvas · zero dependencies

</div>

---

## The pitch

The world went out. You wake in the ash holding the last warm coal, and a tired voice
in the fire asks one thing: *keep it alive.* Gather fuel, grow your fire tier by tier
(Ember → Torch → Campfire → **Hearth**), thaw frozen animals into companions, and hold
the **night tug-of-war** as the dark presses your circle of warmth inward. Survive to the
Hearth, hold the Long Night, and trigger the **First Dawn** — the moment the gray world
blooms into full color. Then share your run.

Every design choice traces back to what makes the genre's giants (Terraria, Valheim,
Stardew, RimWorld, Palworld, Subnautica) loved — and away from what makes survival games
tedious. See [`docs/`](docs/) for the full concept, story, four adversarial critiques, and
the technical decisions.

## How to play

| Input | Action |
|-------|--------|
| **WASD / Arrows**, or **click-drag / touch-drag** | Move around your fire |
| **Click / E** (or tap) | Gather deadwood & emberstone; thaw a frozen friend; warm a memory-ember |
| **F** (or the Feed button) | Feed wood to the fire — the warm circle grows and color returns |
| **Space** (or the Stoke button) | At night, surge the light to push back the dark |
| **Click / tap** (at night) | Flare a burst of light to burn away the Hollow |
| **Right-click** | Rally a Warden companion to a spot |
| **B** | Build wards, warm meals, and upgrade your fire |
| **Esc** | Menu / pause |

**Goal:** reach the **Hearth** and hold the **Long Night** to bring back the **First Dawn**.
Try **Today's World** (a daily seed) for a shared once-a-day challenge.

## What makes it tick

- **Warmth is one unified resource** — no hunger/thirst/temperature meter stack (the genre's
  most-hated friction). Split into two clear channels: an ambient glow (mood) and an explicit
  fuel gauge (the death-clock you can always read).
- **Night is a tug-of-war**, not an auto-battle — the dark pushes your radius inward and you
  fight to hold the ground you can see.
- **The Kindled** — thaw frozen animals into companions that gather or fight. Automation that
  *relocates* your agency (a fuel-for-time trade), never deletes it.
- **A systemic "Dark" director** varies the *shape* of each night so the sandbox never goes flat.
- **Progress you can see** — the world recolors as you push back the dark, on multiple visual
  channels (color, brightness, growing leaves) so it reads for colorblind players too.
- **A story woven through, fully optional** — a diegetic guide, and memory-embers that hide a
  quiet, uneasy truth for those who look.

## Run locally

No build step. Serve the folder over HTTP (ES modules need `http://`, not `file://`):

```bash
python -m http.server 8322
```

Then open `http://localhost:8322`.

## Tech

Vanilla JS (ES modules), HTML5 Canvas 2D, WebAudio (procedural — no audio files),
`localStorage` saves (versioned, with a backup slot). No framework, no bundler, no backend —
the simplest setup that meets the requirements. Architecture and rationale in
[`docs/TECH-DECISIONS.md`](docs/TECH-DECISIONS.md).

## Project docs

- [`docs/CONCEPT.md`](docs/CONCEPT.md) — the game design
- [`docs/STORY.md`](docs/STORY.md) — the narrative & endings
- [`docs/CRITICS.md`](docs/CRITICS.md) — four adversarial critiques and what changed
- [`docs/TECH-DECISIONS.md`](docs/TECH-DECISIONS.md) — architecture ADRs

## License

MIT — see [`LICENSE`](LICENSE).

<div align="center"><sub>Keep the fire, or the fire keeps nothing.</sub></div>
