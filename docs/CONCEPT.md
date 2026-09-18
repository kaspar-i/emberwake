# EMBERWAKE — Game Concept (v2, post-critique)

> **A frozen gray world. One dying coal. Feed it, and watch color and life bleed back
> into the world around your fire — until you bring back the dawn.**

Single-player, browser-based, 2D Canvas game. Free, one-sitting, shareable. Renamed from
"Emberfall" (v1 collided with shipped titles *Sun Is Dead* / *The Long Dark*). The pitch now
leads with the one genuinely distinctive, screenshottable idea: **the world recolors as you
progress.**

This v2 folds in all four critics (see CRITICS.md). The headline change: **we ship a complete,
polished Act I that climaxes in the "First Dawn" in ~15–20 minutes**, with every system built
data-driven so later acts are content, not new engines.

---

## 1. The player fantasy (one legible line)
Keep one fire alive against the cold, and watch the dead gray world *wake up* — color, life,
warmth — in a growing circle around you, until you bring back the dawn.

Warmth = life, safety, currency, and progress, as **one** resource (no hunger/thirst/temp stack —
the genre's most-hated friction, cut). But warmth is expressed in **two clearly separated UI
channels** so it never becomes an unreadable single bar (Critic 4):
- **Ambient glow / radius** — the mood + your safe zone, felt not read.
- **Fuel reserve gauge** — an explicit, always-legible arc with a hard low-fuel pulse. This is
  the death-clock the player must always be able to read at a glance.

## 2. Core verbs (satisfying on click #1, still engaging on click #500)
- **Gather** — *click a node → it auto-harvests* with juicy particles + a chunk-pop + WebAudio
  SFX (trackpad-friendly; hold is an optional accelerator; `E` on keyboard). Fast and juicy early.
- **Tend the Hearth** — feed fuel to grow warmth; the glow expands, gray becomes color inside it.
- **Fight for the radius (night)** — the manual night verb (see §4). The core action that keeps
  the player's hands on the game once gathering is automated.

Everything else trickles in one mechanic at a time, diegetically (§7).

## 3. The addiction engine (three fused loops + one share hook)
| Loop | Source | Emberwake form |
|------|--------|----------------|
| Session-shaped day/night | Stardew | Day ~3–4 min: gather/build/thaw/explore. Night: the tug-of-war. Dawn: autosave + a visible next-goal + progress you can *see* (more color). |
| Tiered ladder gated by tactics | Terraria/Valheim | Fire tiers **Ember→Torch→Campfire→Hearth**(Act I climax). Each grows radius + unlocks craftables + reveals more world. Act bosses gated on **the right tool/tactic**, not fuel totals (Critic 1). |
| Systemic director | RimWorld | "The Dark" scheduler swings **specific player decisions** (defend↔expand, spend↔hoard) and varies the **shape** of each night, so it renews from player choices, not authored novelty. |
| **Share hook (new, Critic 3)** | Wordle/NMS | **First Dawn** → auto-generated before/after share card (canvas snapshot + run stats + seed). **Daily Seed** = date-seeded world = no-backend "come back tomorrow." |

## 4. Night = a tug-of-war for the radius (Critic 1's load-bearing fix)
Not an auto-battle. At dusk the **Dark presses the warmth radius inward**; Hollow wisps drift in
from the edges toward the hearth. The player actively pushes back:
- **Stoke** (spend fuel to surge the radius outward, repelling wisps),
- **Flare** (aim a burst of light in a direction — a cooldown verb, the "aim" of the game),
- **Ward** (place a crafted light-totem that holds a sector),
- **Rally** (pull a Kindled Warden to a threatened side).
Lose ground and the radius shrinks (you lose outer nodes/structures for the night); hold or push
and you keep them. Survive to dawn. **The contested radius is the whole game made visible** — a
territory you fight for, not a meter you watch.

## 5. The Kindled (the differentiator — automation that *relocates* agency, not removes it)
Frozen animals stand as **ice-statues**. Spend warmth to **thaw** one → a **Kindled** companion
bonded to your hearth. Critic-1 rules that keep them from deleting the game:
- **They consume fuel to work and only operate inside the radius** → automation is a *trade*
  (fuel for time), a live decision, not free labor.
- **Hard cap of 3–4 active Kindled**; the mid-game verb becomes *assigning/re-tasking* them.
- Each **changes how you play**, not just numbers. Act I ships **two** types:
  - **Gatherer** — auto-harvests the nearest node in radius (compounding progress dopamine).
  - **Warden** — fights at night on the side you Rally it to.
  (Stoker/Pathfinder etc. are later-act content, only if the movement substrate proves out.)

## 6. Cutting the hated friction (research §6 + Critic 1)
- No thirst. No starvation death. One resource: fuel/warmth (thematic, not a chore).
- Food = timed **buff** (bigger radius / faster gather / slower burn), never a death-clock.
- No "punching trees": early gather is fast; Gatherers automate it right as it could get old.
- **Death teaches, never erases:** if the hearth is overwhelmed you're dragged back at dawn,
  losing only *carried* (not *stored*) resources — a bad night, not deleted hours. Upgrades persist.

## 7. Onboarding — the first 5 minutes are the whole first impression
Diegetic, one mechanic at a time, spoken by **the Last Flame** (§ STORY), skippable:
1. `0:00` — one ember, tiny warm circle in a gray world. Prompt: **"Gather deadwood."**
2. `0:30` — **"Feed me."** Radius grows; the first patch of gray turns to color. Cause→effect: the
   whole game in miniature, in 40 seconds.
3. `1:30` — dusk warning: **"The Dark comes. Stoke the fire to hold it back."** First tug-of-war,
   gentle.
4. `3:00` — dawn; a nearby ice-statue glints: **"Something is frozen out there."** Thaw → first
   Kindled. The "one more day" hook fires.
Prompts are contextual, capped (one line per event), never narrate what was just seen.

## 8. Progress you can SEE — multi-channel (Critic 4 accessibility fix)
Progress is never hue alone. As the radius reaches an area and as tiers rise, the world gains,
together: **color returns, brightness/contrast rise, saturation climbs, AND elements change** —
bare trees grow leaves, ice-statues become animated companions, fog lifts, ash gives way to grass.
A **colorblind mode** leans on the brightness/element channels. HUD text contrast is verified
against the ashen background. This is the signature look *and* the marketing asset — so the
**thumbnail/first frame shows the warm color payoff**, not the gray start (Critic 3).

## 9. Modern UI = modern UX behavior in a diegetic in-world style (resolves the v1 contradiction)
"Modern/realistic UI" is interpreted as **behavior**: clarity, glanceability, progressive
disclosure, responsive, keyboard+pointer, 200ms-readable critical stat. **Rendered** in-world:
widgets look **made of ember-light and ash** (warm glass, light-drawn arcs, matching iconography),
not a SaaS dashboard on painterly art. Rules:
- Fuel gauge: explicit arc hugging the hearth, clear fill + low-fuel pulse (the one always-visible fact).
- Time-of-day: a sun/moon arc.
- **Craft panel shows what's buildable now AND the next locked tier greyed with missing
  ingredients** ("Ward — need 2 more deadwood") — one tier of look-ahead so progression is visible.
- One-key access to Kindled roster + build menu; tooltips everywhere; no ARK-style clutter.

## 10. Story, in one line here (full arc in STORY.md)
Framing: *"You are the last one who can keep the fire. Bring back the dawn."* A diegetic guide
(the Last Flame) teaches and reacts. Optional **memory-embers** seed a mystery whose horror is
that warming them — the coziest optional ritual — is itself the crime (Critic 4). Story **never
blocks** the sandbox. Act I lands a complete emotional arc: waking → first fire → first Kindled →
first mystery hint → **First Dawn** triumph, with a thread pulling toward the deeper acts.

---

## 11. Scope — what actually ships (the deliverable)
**Act I "The First Nights," complete and polished, in one sitting:**
- Full core loop: gather → tend → grow radius → recolor → night tug-of-war → dawn → autosave.
- Cached radial lighting; coarse tile grid; versioned save with fallback.
- Fire tiers Ember→Torch→Campfire→Hearth; ~4–6 in-game days to the **First Dawn** climax.
- 2 Kindled types (Gatherer, Warden); the director v1 (night intensity + anti-flatline gifts +
  decision-swinging events); one Act-I threat escalation culminating in a first "Warden of the
  Cold" pressure night that gates the Dawn on a tactic (build + place Wards + Rally), not a total.
- Diegetic onboarding + the Last Flame; a few memory-ember hints; the **First Dawn** bloom.
- **Share card + Daily Seed** mode. Settings: colorblind mode, mute, reset.
- Clean modern-diegetic HUD; responsive; keyboard+pointer.

**Explicitly deferred (content on the same systems, later): ** Acts II–V, procedural multi-region
world, more Kindled roles, the full boss roster, the memory-ember vignette-art overlay, the
three-ending finale and its knowledge gates, weather/blizzard full-screen systems, the Codex tree.
Documented so future work is additive, per the T0/T1 prime directive.
