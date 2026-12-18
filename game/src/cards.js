// TIDEBORNE — Court of the Turning Sea. Card pool: 23 original cards in three suits.
//
// The twist, readable in one frame: a TIDE DIAL swings like a pendulum from -3 to +3,
// one step each round. TIDE (blue, wave) creatures Surge: +ATK equal to a positive tide.
// REEF (amber, shell) creatures Anchor: +ATK equal to a negative tide's depth.
// STORM (violet, bolt) creatures ignore the tide entirely — they are always at full
// strength, and pay for it with thinner bodies. Timing your plays to the dial, and
// flipping it with Turn the Tide, is the whole game.

export const SUITS = {
  tide:  { name: 'TIDE',  glyph: 'wave',  color: '#38b6e8', deep: '#0d4d73', pale: '#bfe9fb',
           rule: 'Surge: +ATK = tide when the tide is high' },
  reef:  { name: 'REEF',  glyph: 'shell', color: '#f0a832', deep: '#7a4a08', pale: '#ffe3ae',
           rule: 'Anchor: +ATK = depth when the tide is low' },
  storm: { name: 'STORM', glyph: 'bolt',  color: '#b678f0', deep: '#4b2178', pale: '#ecd9ff',
           rule: 'Untouched by the tide. Swift and Splashing' },
};

// kind: 'creature' | 'spell'. Keywords: swift (attacks at once), bulwark (must be
// attacked first), splash (1 damage to neighbours of the target), mend N (heal your
// hero N on arrival). art: key into the procedural creature painter in art.js.
export const CARDS = [
  // ---- TIDE: surge with the high water -------------------------------------
  { id: 'kelp-sprite',     name: 'Kelp Sprite',      suit: 'tide',  kind: 'creature', cost: 1, atk: 1, hp: 2, kw: ['swift'],        art: 'sprite',
    text: 'Swift. Rides the first ripple in.' },
  { id: 'lantern-herald',  name: 'Lantern Herald',   suit: 'tide',  kind: 'creature', cost: 2, atk: 2, hp: 3, kw: ['mend2'],        art: 'lanternfish',
    text: 'Mend 2. Its light closes wounds.' },
  { id: 'moonjelly',       name: 'Moonjelly',        suit: 'tide',  kind: 'creature', cost: 2, atk: 1, hp: 4, kw: ['bulwark'],      art: 'jelly',
    text: 'Bulwark. A stinging moon.' },
  { id: 'silverfin',       name: 'Silverfin Duelist',suit: 'tide',  kind: 'creature', cost: 3, atk: 3, hp: 3, kw: [],               art: 'duelist',
    text: 'Fences with a sharpened fin.' },
  { id: 'drowned-knight',  name: 'Drowned Knight',   suit: 'tide',  kind: 'creature', cost: 4, atk: 4, hp: 4, kw: [],               art: 'knight',
    text: 'Still sworn. Still sinking.' },
  { id: 'leviathan-calf',  name: 'Leviathan Calf',   suit: 'tide',  kind: 'creature', cost: 5, atk: 5, hp: 6, kw: [],               art: 'whale',
    text: 'Its mother is the horizon.' },
  { id: 'pale-whale',      name: 'The Pale Whale',   suit: 'tide',  kind: 'creature', cost: 7, atk: 7, hp: 8, kw: ['bulwark'],      art: 'whale-king',
    text: 'Bulwark. The court rises for it.' },
  // ---- REEF: anchor in the low water ---------------------------------------
  { id: 'barnacle-brute',  name: 'Barnacle Brute',   suit: 'reef',  kind: 'creature', cost: 1, atk: 1, hp: 3, kw: ['bulwark'],      art: 'barnacle',
    text: 'Bulwark. Shell and grudge.' },
  { id: 'anemone-warden',  name: 'Anemone Warden',   suit: 'reef',  kind: 'creature', cost: 2, atk: 2, hp: 2, kw: ['splash'],       art: 'anemone',
    text: 'Splash. Tentacles everywhere.' },
  { id: 'coral-golem',     name: 'Coral Golem',      suit: 'reef',  kind: 'creature', cost: 3, atk: 2, hp: 6, kw: ['bulwark'],      art: 'golem',
    text: 'Bulwark. A walking reef.' },
  { id: 'hermit-colossus', name: 'Hermit Colossus',  suit: 'reef',  kind: 'creature', cost: 4, atk: 3, hp: 7, kw: [],               art: 'hermit',
    text: 'Wears a sunken lighthouse.' },
  { id: 'reefback-turtle', name: 'Reefback Turtle',  suit: 'reef',  kind: 'creature', cost: 5, atk: 4, hp: 8, kw: ['bulwark', 'mend3'], art: 'turtle',
    text: 'Bulwark. Mend 3. An island.' },
  { id: 'sunken-idol',     name: 'Sunken Idol',      suit: 'reef',  kind: 'creature', cost: 6, atk: 6, hp: 7, kw: [],               art: 'idol',
    text: 'The old gods hold their breath.' },
  // ---- STORM: ignore the dial ----------------------------------------------
  { id: 'gullwing-raider', name: 'Gullwing Raider',  suit: 'storm', kind: 'creature', cost: 2, atk: 3, hp: 2, kw: ['swift'],        art: 'gull',
    text: 'Swift. Steals more than chips.' },
  { id: 'tempest-eel',     name: 'Tempest Eel',      suit: 'storm', kind: 'creature', cost: 3, atk: 3, hp: 3, kw: ['splash'],       art: 'eel',
    text: 'Splash. Lightning with a spine.' },
  { id: 'storm-herald',    name: 'Storm Herald',     suit: 'storm', kind: 'creature', cost: 4, atk: 4, hp: 3, kw: ['swift'],        art: 'herald',
    text: 'Swift. The thunder answers it.' },
  { id: 'thunder-roc',     name: 'Thunder Roc',      suit: 'storm', kind: 'creature', cost: 6, atk: 6, hp: 5, kw: ['swift'],        art: 'roc',
    text: 'Swift. A cliff with weather.' },
  { id: 'maelstrom',       name: 'Maelstrom Serpent',suit: 'storm', kind: 'creature', cost: 8, atk: 8, hp: 7, kw: ['splash'],       art: 'serpent',
    text: 'Splash. The sea, descending.' },
  // ---- Spells ---------------------------------------------------------------
  { id: 'turn-the-tide',   name: 'Turn the Tide',    suit: 'tide',  kind: 'spell', cost: 1, spell: 'reverse', art: 'spell-wave',
    text: 'Mirror the tide; it swings back.' },
  { id: 'riptidelash',     name: 'Riptide Lash',     suit: 'storm', kind: 'spell', cost: 2, spell: 'zap', amount: 3, art: 'spell-bolt',
    text: 'Deal 3 damage to a creature.' },
  { id: 'brine-blessing',  name: 'Brine Blessing',   suit: 'tide',  kind: 'spell', cost: 2, spell: 'blessing', amount: 5, art: 'spell-moon',
    text: 'Heal your hero 5. Draw a card.' },
  { id: 'coral-aegis',     name: 'Coral Aegis',      suit: 'reef',  kind: 'spell', cost: 2, spell: 'aegis', art: 'spell-shell',
    text: 'Give a friendly creature +2/+3.' },
  { id: 'storm-surge',     name: 'Storm Surge',      suit: 'storm', kind: 'spell', cost: 4, spell: 'surge', amount: 2, art: 'spell-surge',
    text: 'Deal 2 to all enemy creatures.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// 24-card decks. Yours leans Tide/Storm (tempo); the Admiral's leans Reef/Storm
// (a wall that hits back when the water drops), and he starts with more life.
export const PLAYER_DECK = [
  'kelp-sprite', 'kelp-sprite', 'lantern-herald', 'lantern-herald', 'moonjelly',
  'silverfin', 'silverfin', 'drowned-knight', 'drowned-knight', 'leviathan-calf',
  'pale-whale', 'barnacle-brute', 'anemone-warden', 'coral-golem', 'hermit-colossus',
  'reefback-turtle', 'gullwing-raider', 'gullwing-raider', 'tempest-eel', 'storm-herald',
  'turn-the-tide', 'riptidelash', 'brine-blessing', 'coral-aegis',
];
export const ADMIRAL_DECK = [
  'barnacle-brute', 'barnacle-brute', 'anemone-warden', 'anemone-warden', 'coral-golem',
  'coral-golem', 'hermit-colossus', 'hermit-colossus', 'reefback-turtle', 'sunken-idol',
  'kelp-sprite', 'moonjelly', 'silverfin', 'drowned-knight', 'leviathan-calf',
  'gullwing-raider', 'tempest-eel', 'tempest-eel', 'storm-herald', 'thunder-roc',
  'maelstrom', 'riptidelash', 'storm-surge', 'turn-the-tide',
];

export const KEYWORD_LABEL = {
  swift: 'SWIFT', bulwark: 'BULWARK', splash: 'SPLASH', mend2: 'MEND 2', mend3: 'MEND 3',
};
