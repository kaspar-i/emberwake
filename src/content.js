// EMBERWAKE content — all tuning & data. Systems read this; adding content = editing data.
export const VERSION = 'v1.0';
export const SAVE_VERSION = 1;

// --- Core tuning ------------------------------------------------------------
export const TUNE = {
  dayLength: 42,        // seconds of daylight per day
  nightLength: 30,      // seconds of night
  duskWarn: 6,          // seconds of dusk warning before night
  climaxDay: 5,         // reach Hearth & survive this night -> First Dawn
  playerSpeed: 240,     // px/s
  gatherTime: 1.15,     // seconds to auto-harvest a node (base)
  nodeRespawn: 26,      // seconds for a depleted node to regrow (day only)
  kindledCap: 4,
  // Night tug-of-war
  encroachRate: 34,     // px/s the dark pushes the radius inward at intensity 1
  stokeSurge: 90,       // px the radius jumps when you Stoke
  stokeCost: 8,         // fuel per stoke
  stokeCooldown: 0.55,
  flareCooldown: 2.4,
  flareRange: 260,
  flareRadius: 90,
  wispSpeed: 46,
  wispDamage: 6,        // fuel drained when a wisp reaches the hearth
  lightDPS: 34,         // damage a wisp takes per second while inside warm light
};

// --- Resources --------------------------------------------------------------
export const RESOURCES = {
  wood:       { name: 'Deadwood',   emoji: '🪵', color: '#c79a63' },
  emberstone: { name: 'Emberstone', emoji: '🔶', color: '#ff9a4d' },
};

// --- Fire tiers (the progression spine) ------------------------------------
// radius = safe zone; maxFuel = reserve ceiling; burnMul = fuel drain multiplier.
export const TIERS = [
  { id:'ember',    name:'Ember',    emoji:'🔥', radius:118, maxFuel:100, burnMul:1.00, glow:'#ff7a2e' },
  { id:'torch',    name:'Torch',    emoji:'🕯️', radius:165, maxFuel:140, burnMul:0.88, glow:'#ff9040',
    upgrade:{ wood:18 } },
  { id:'campfire', name:'Campfire', emoji:'🏕️', radius:225, maxFuel:190, burnMul:0.76, glow:'#ffab55',
    upgrade:{ wood:42, emberstone:6 } },
  { id:'hearth',   name:'Hearth',   emoji:'🏛️', radius:300, maxFuel:260, burnMul:0.64, glow:'#ffc06a',
    upgrade:{ wood:85, emberstone:16 } },
];

// --- Kindled (companions) ---------------------------------------------------
export const KINDLED = {
  gatherer: { id:'gatherer', name:'Gatherer', emoji:'🦌', job:'Harvests wood nearby',
    thaw:{ fuel:22 }, upkeep:0.45, gatherMul:1.0, moveSpeed:150 },
  warden:   { id:'warden',   name:'Warden',   emoji:'🐺', job:'Fights the Dark at night',
    thaw:{ fuel:30, emberstone:2 }, upkeep:0.6, attackDPS:44, range:64, moveSpeed:185 },
};

// --- Buildables (the craft/build panel) ------------------------------------
// kind: 'upgrade' handled specially (next tier). Others are actions.
export const BUILDABLES = [
  { id:'ward', name:'Light Ward', emoji:'🗼', tag:'Defense',
    desc:'A totem of ember-light. Holds a patch of ground bright through the night.',
    cost:{ wood:14, emberstone:3 }, action:'ward' },
  { id:'broth', name:'Emberbroth', emoji:'🍲', tag:'Buff',
    desc:'A warm meal. Gather 60% faster for a while. Warmth is a gift, not a chore.',
    cost:{ wood:10 }, action:'broth' },
  { id:'beacon', name:'Kindle Beacon', emoji:'✨', tag:'Utility',
    desc:'Reveals nearby frozen friends and emberstone across the dark.',
    cost:{ wood:12 }, action:'reveal' },
];

// --- The Director: per-day night plan + flavor events -----------------------
// intensity scales wisp count & encroachment. 'twist' changes the shape of a night.
export const DAY_PLAN = [
  { day:1, intensity:0.0,  twist:null,      calm:true  }, // taught, no real threat
  { day:2, intensity:0.7,  twist:null                 },
  { day:3, intensity:1.0,  twist:'tide'     }, // wisps favor one direction
  { day:4, intensity:1.25, twist:'blizzard' }, // faster burn + shrink
  { day:5, intensity:1.7,  twist:'warden'   }, // CLIMAX -> First Dawn on survival
];

// Gifts the director sprinkles at dawn to keep it from going flat.
export const DAWN_GIFTS = [
  { id:'cache',  weight:3, text:'The night left something behind — a cache of deadwood.' },
  { id:'statue', weight:3, text:'A new frozen shape glints at the edge of the light.' },
  { id:'ore',    weight:2, text:'Veins of emberstone have surfaced through the frost.' },
];

// --- Story (diegetic guide voice; one line per event, budgeted & decaying) --
export const GUIDE = {
  wake: "So. You woke. Good. I was starting to talk to myself out here.",
  firstGather: "Deadwood. Bring it here — I'm not proud, I'll eat anything.",
  firstFeed: "Ahh. That's better. See how the grey pulls back? That's the world, remembering.",
  duskFirst: "Night comes. Keep me fed and stoked — I'll keep the dark off you.",
  firstDawn: "Morning. We made it. There's a whole frozen world out there... and something frozen nearby.",
  firstStatue: "Something's frozen out there. Warm it. No one should stay cold. Not anymore.",
  firstKindled: "Look at that. You're not alone now. Neither am I.",
  tierTorch: "Brighter. The circle grows. Keep going — this is how it comes back.",
  tierCampfire: "A real fire now. I'd almost forgotten the sound of it.",
  tierHearth: "A Hearth. The old Keepers built these... before. Tonight will be the hard one. Hold, and you'll see.",
  memoryFirst: "...you felt that? The warmth in it? That was someone. Don't — don't ask me yet.",
  lowFuel: "I'm going out. Feed me — quickly.",
  wardPlaced: "Clever. Light doesn't have to come from just me.",
  climaxDusk: "This is the long night. Whatever comes, keep the circle. I've got more to tell you at dawn.",
};

// Optional memory-ember fragments (the mystery; warming one = the crime, revealed later).
export const MEMORIES = [
  "A street at midsummer. Lanterns strung between houses. A child laughing, chasing the light — warm, so warm, and then... held. Kept. Fed to something bright.",
  "Two hands around a cup of tea. A window full of snow that never, ever fell. Someone humming. The hum grows thin, and thinner, and is gone into the fire.",
  "A festival for the Ember. Everyone gave a memory to keep it burning. 'Only a small one,' they said. 'Only the once.' The Ember was always hungry.",
];

export const HOWTO = [
  { k:'WASD / drag', t:'<b>Move</b> around your fire (arrow keys, or click-and-drag / touch-drag).' },
  { k:'Click / E', t:'<b>Gather</b> deadwood and emberstone. Walk up to a frozen friend to <b>thaw</b> them.' },
  { k:'F', t:'<b>Feed</b> the fire the wood you carry — the warm circle grows and colour returns.' },
  { k:'Space', t:'At night, <b>Stoke</b> the fire to surge the light and push back the dark.' },
  { k:'Click (night)', t:'<b>Flare</b> a burst of light toward your cursor to burn away the Hollow.' },
  { k:'B', t:'<b>Build</b> wards, warm meals, and upgrade your fire.' },
  { k:'The goal', t:'Survive to the <b>Hearth</b> and hold the long night — and bring back the <b>First Dawn</b>.' },
];
