// Every number that shapes the game, apart from the levels (levels.js). Data only, no logic.

export const VERSION = '3.1';

/* ------------------------------------------------------------------- time */

export const DAY = 75;             // seconds
export const LAST_CALL = 8;        // nobody new arrives this many seconds before sunset
export const NIGHT = 4.2;          // how long the summary between two days stays

/** The light of a day, as shares of its length: when the gold of the morning is gone, when the sky turns orange,
    and when the first lamp goes on. Then how much small life there is; `cars` is the time between two of them. */
export const LIGHT = { morning: 0.2, sunset: 0.66, lamps: 0.74, butterflies: 7, birds: 4, fireflies: 34, cars: [5, 13] };

/** The level from which each part of the game appears, counted across all states. */
export const FEATURES = {
  upgrade: 2, staff: 2, signs: 2, powers: 2, surprises: 2, board: 3, gear: 3, skills: 6, wages: 6, patience: 6, answers: 6, posters: 6, lots: 7, mood: 8,
  boat: 11, weather: 11, news: 12, prices: 12, contracts: 13,
};

/* ------------------------------------------------------------------ staff */

export const MAX_STAFF = 6;
export const SKILLS = {
  field:   { name: 'Field',   info: 'Picking and fishing', good: 'Good at picking', icon: 'farmer' },
  kitchen: { name: 'Kitchen', info: 'Kitchens and animals', good: 'Good in the kitchen', icon: 'pan' },
  shop:    { name: 'Shop',    info: 'Shelves and register', good: 'Good with shoppers', icon: 'basket' },
};
/** Which skill each kind of job uses. */
export const JOB_SKILL = { field: 'field', machine: 'kitchen', stock: 'shop', till: 'shop', boat: 'field', tractor: 'field', angler: 'field' };

/** Every trait has a good side and a price. */
export const TRAITS = {
  learner: { name: 'Fast learner', info: 'Learns twice as fast, asks for raises sooner', wage: 1 },
  owl:     { name: 'Night owl',    info: 'Slow in the morning, quick later', wage: 0.95 },
  animals: { name: 'Animal lover', info: 'Great with animals, a bit bored elsewhere', wage: 1 },
  chatty:  { name: 'Chatty',       info: 'Shoppers wait longer, the line moves slower', wage: 0.95 },
  clumsy:  { name: 'Clumsy',       info: 'Drops things now and then, but works for less', wage: 0.7 },
  strong:  { name: 'Strong',       info: 'Carries 3 more, walks slower', wage: 1.05 },
  steady:  { name: 'Steady',       info: 'Never gets tired, learns slowly', wage: 1.05 },
  sunny:   { name: 'Cheerful',     info: 'Lifts the whole team, costs more', wage: 1.18 },
};
export const NAMES = ['Ana', 'Ben', 'Cleo', 'Dev', 'Elif', 'Finn', 'Gia', 'Hugo', 'Ines', 'Jamal', 'Kira', 'Leo', 'Mina', 'Nico', 'Olga', 'Pablo', 'Quinn', 'Rosa', 'Sami', 'Tess', 'Uma', 'Vik', 'Wren', 'Ximena', 'Yusuf', 'Zoe',
  'Arjun', 'Bea', 'Caleb', 'Dina', 'Emre', 'Freya', 'Goran', 'Hana', 'Ivo', 'June', 'Kofi', 'Lena', 'Marco', 'Nadia', 'Otis', 'Priya', 'Rafi', 'Signe', 'Theo', 'Vera'];

export const STAFF = {
  /** What a worker with these stars is worth per day: base + best * a + others * b. */
  wage: { base: 4, best: 12, other: 3 },
  pace: [0.5, 0.17],      // speed at no stars, and what each star adds
  load: [2, 1.1],         // items per trip, in the same way
  focus: 1.2,             // a worker with a fixed job knows the way
  growth: 0.2,            // stars per fully busy day at two stars
  raiseAt: 1.12,          // asks once worth this much more than the wage
  talent: [2.1, 0.06],    // skill of applicants at first, and what each level adds
};
/** Four ranks for everybody, reached by working. `days` counts whole days of real work. Each rank keeps the bonuses before it. */
export const RANKS = [
  { name: 'Beginner', days: 0,    info: 'Still learning the job' },
  { name: 'Trained',  days: 1.6,  info: 'Carries 1 more' },
  { name: 'Expert',   days: 5,    info: 'Now and then brings one extra' },
  { name: 'Master',   days: 11,   info: 'Works 6% faster' },
];
export const RANK = { carry: 1, extra: 0.1, pace: 1.06 };
/** Mood changes, out of 100. */
export const MOOD = { yes: 16, no: -7, later: 7, goodJob: 5, badJob: -5, dayOff: 26, tired: -6, unpaid: -14, leaves: 14 };

/* ------------------------------------------------------- building upgrades */

/** Three levels per building. At each level the player picks one of two options. */
const o = (id, name, cost) => ({ id, name, cost });
const PLANTS = o('more', 'More plants', 1), GROWTH = o('fast', 'Better soil', 0.9), TASTY = o('quality', 'Finer seeds', 1.1);
const OVEN = (n) => o('more', n, 1.05), THRIFT = o('thrift', 'Careful recipe', 0.85), FINE = o('quality', 'Secret recipe', 1.1);
const HOUSE = (a, b) => [[OVEN(a), THRIFT], [OVEN(b), FINE], [THRIFT, FINE]];
export const UPGRADES = {
  field: { cost: 70, levels: [[PLANTS, GROWTH], [GROWTH, TASTY], [PLANTS, TASTY]] },
  house: { cost: 85, levels: HOUSE('Second oven', 'Third oven') },
  cow: { cost: 85, levels: [
    [o('more', 'Another cow', 1.05), o('thrift', 'Better barn', 0.85)],
    [o('more', 'Another cow', 1.05), o('quality', 'Fresh clover', 1.1)],
    [o('thrift', 'Better barn', 0.85), o('quality', 'Fresh clover', 1.1)]] },
  dock: { cost: 90, levels: [
    [o('engine', 'Faster engine', 1.05), o('hull', 'Strong hull', 0.9)],
    [o('engine', 'Faster engine', 1.05), o('quality', 'Fresh bait', 1.1)],
    [o('hull', 'Strong hull', 0.9), o('quality', 'Fresh bait', 1.1)]] },
  shelf: { cost: 40, levels: [
    [o('space', 'Bigger shelf', 0.9), o('display', 'Pretty display', 1.1)],
    [o('space', 'Bigger shelf', 0.9), o('sign', 'Big sign', 1)],
    [o('display', 'Pretty display', 1.1), o('sign', 'Big sign', 1)]] },
  till: { cost: 70, levels: [
    [o('scan', 'Quick scanner', 1), o('tips', 'Tip jar', 1.1)],
    [o('scan', 'Quick scanner', 1), o('sweets', 'Free sweets', 0.8)],
    [o('sweets', 'Free sweets', 0.8), o('tips', 'Tip jar', 1.1)]] },
};
/** What the options do, in numbers. */
export const EFFECT = { quality: 0.15, recipe: 0.05, display: 0.06, sign: 0.4, thrift: 0.35, shelf: 10, space: 8, oven: [1, 2, 2.8], grow: 1.35, engine: 0.82, hull: 0.45, scan: 0.7, tips: 0.05 };
export const LEVEL_COST = [1, 1.8, 3];

/** The player's own upgrades: cheap and small. */
export const PERSONAL = {
  carry:   { name: 'Bigger basket', info: 'Carry 2 more',      icon: 'basket', cost: [20, 45, 90, 160] },
  speed:   { name: 'Good boots',    info: 'Walk 8% faster',    icon: 'boots',  cost: [20, 45, 90, 160] },
  harvest: { name: 'Quick hands',   info: 'Pick 20% faster',   icon: 'hand',   cost: [20, 45, 90, 160] },
};

/** Gifts from Rose's truck. They work in every state from then on. */
export const GIFTS = {
  oven:   { name: 'Rose\'s oven mitts', info: 'All kitchens are 20% faster', icon: 'pan', v: 1.2 },
  bell:   { name: 'The old shop bell',  info: 'Shoppers wait 35% longer', icon: 'clock', v: 1.35 },
  boots:  { name: 'Lucky boots',        info: 'Workers walk 15% faster', icon: 'boots', v: 1.15 },
  seeds:  { name: 'Heirloom seeds',     info: 'Everything grows 25% faster', icon: 'wheat', v: 1.25 },
  basket: { name: 'Woven baskets',      info: 'Workers carry 2 more', icon: 'basket', v: 2 },
  horn:   { name: 'The truck horn',     info: '12% more shoppers', icon: 'truck', v: 1.12 },
};

/* --------------------------------------------------------------- machines */

/** Bought once, for the whole journey. `needs` says where they fit: fields or a boat.
    `plants` is how many a pass picks, `speed` how fast the tractor drives, `fish` the share a net adds to the catch. */
export const GEAR = {
  tractor: { needs: 'fields', name: 'Tractor', icon: 'tractor', levels: [
    { name: 'Little tractor',   cost: 320,  plants: 8,  speed: 185, info: 'Harvests 8 plants at once instead of 1' },
    { name: 'Farm tractor',     cost: 1300, plants: 12, speed: 235, info: 'Harvests 12 plants at once instead of 8. Its trailer drives to the shelves' },
    { name: 'Harvest champion', cost: 3200, plants: 16, speed: 300, info: 'Harvests 16 plants at once instead of 12, and drives much faster' },
  ] },
  nets: { needs: 'boat', name: 'Fishing net', icon: 'net', levels: [
    { name: 'Good net',  cost: 600,  fish: 0.3, info: 'Catches 13 fish instead of 10' },
    { name: 'Wide net',  cost: 1600, fish: 0.6, info: 'Catches 16 fish instead of 13' },
    { name: 'Giant net', cost: 3400, fish: 1,   info: 'Catches 20 fish instead of 16' },
  ] },
};

/* ----------------------------------------------------------------- market */

export const MARKET = {
  base: 15, perShelf: 9,  // shoppers on a day of normal length
  patience: 17,           // seconds at an empty shelf
  hidden: 14,             // the same, before patience is part of the game
  crowd: 3,               // at most this many people wait at one empty shelf
  inside: 40,
};
export const PRICES = [
  { name: 'Low',     mult: 0.8,  want: 1.45, refuse: 0,    extra: 0.3 },
  { name: 'Normal',  mult: 1,    want: 1,    refuse: 0.02, extra: 0 },
  { name: 'High',    mult: 1.25, want: 0.95, refuse: 0.27, extra: -0.05 },
  { name: 'Premium', mult: 1.5,  want: 0.9,  refuse: 0.58, extra: -0.1 },
];
/** How much more people accept when the news or the weather makes them want something. */
export const CRAVE = { refuse: 0.4, boost: 2.4, crowd: 1.1, pay: 1.3 };
/** Crates bought in when something is missing: how many, and their share of the price. Ordered a day ahead they cost less. */
export const CRATES = { n: 10, cost: 0.8, ahead: 0.25, news: 30 };
export const POSTERS = { crowd: 1.35, cost: 0.16 };
export const SELL_BACK = 0.5;

/* ------------------------------------------------- powers and surprises */

/** The two special powers. `days` is how much of a day's sales fills the button. */
export const POWERS = {
  harvest: { name: 'Big Harvest', icon: 'wheat', days: 0.75, time: 1.7, each: 2 },                 // `each` is how much every plant gives
  express: { name: 'Express Checkout', icon: 'cash', days: 0.65, time: 4, tip: 0.05, most: 0.6 },  // each person in line tips more than the one before
};
/** How much both buttons fill up when a step of the goal is reached. */
export const STEP_CHARGE = 0.35;
/** `at` is when a surprise may come, `end` how long before sunset none begins, `crop` how long a plant glows. */
export const SURPRISE = { kinds: ['bus', 'crop', 'merchant'], at: [21, 40], end: 16, crop: 22, deal: 24 };
/** `kids` on board: at least, and more for each shelf. `good` is the share to serve for the bonus. */
export const BUS = { time: 36, kids: [7, 2], good: 0.7 };
export const MERCHANT_DEAL = { most: 12, pay: 1.3 };
/** The golden crop, by state. */
export const PRIZE = [15, 45, 70];

/* ------------------------------------------------------------------- bank */

export const BANK = { share: [0.3, 0.42], fee: 0.1, keep: 30, tries: 3 };

/** Rose's catalog. Pure fun, nobody needs any of it. `where` says which places a thing can have.
    A rare one is not in the catalog: only Barnaby the merchant sells it, for `cost`. */
export const TOYS = {
  dog:       { name: 'A dog',            cost: 250,  where: 'floor',  info: 'Runs to the shoppers and says hello' },
  cat:       { name: 'A sleepy cat',     cost: 180,  where: 'cat',    info: 'Sleeps all day. Nobody may wake it' },
  hats:      { name: 'Hats for all',     cost: 160,  where: 'hats',   info: 'You and your team wear the same hat' },
  paint:     { name: 'Truck paint',      cost: 200,  where: 'paint',  info: 'A new color for Rose\'s truck' },
  lights:    { name: 'String lights',    cost: 420,  where: 'lights', info: 'They glow brighter in the evening' },
  fountain:  { name: 'A fountain',       cost: 750,  where: 'floor',  info: 'Shoppers love to stop here' },
  fireworks: { name: 'Fireworks',        cost: 950,  where: 'sky',    info: 'Rockets every day at closing time' },
  balloon:   { name: 'Hot air balloon',  cost: 1400, where: 'sky',    info: 'Floats high above the farm' },
  pinwheels: { name: 'Pinwheels',        cost: 120,  where: 'sky',    info: 'They spin in every wind', rare: true },
  goose:     { name: 'The golden goose', cost: 480,  where: 'floor',  info: 'It shines, but it lays no eggs', rare: true },
};

/** A finished farm sends a small part of its usual day to the travel fund while the player is somewhere else.
    `rank` is what each rank of the manager adds, `days` how many of the last days count, `most` the largest postcard. */
export const KEEP = { share: 0.1, rank: 0.03, days: 3, most: 160 };
/** What a second and a third star put into Rose's travel fund, for each state. */
export const STAR_FUND = [[30, 50], [60, 90], [90, 140]];

/* ---------------------------------------------------------- Texas: the land */

/** Buildings that make nothing themselves but change how the farm earns. */
export const PERKS = {
  billboard: { name: 'Billboard',  icon: 'news',   cost: 260, info: '30% more shoppers', down: 'You need more goods', crowd: 1.3 },
  windmill:  { name: 'Windmill',   icon: 'mill',   cost: 280, info: 'Kitchens and animals are 40% faster', down: 'They need more corn', speed: 1.4 },
  bunkhouse: { name: 'Bunkhouse',  icon: 'zzz',    cost: 240, info: 'Room for 2 more workers, and wages are 20% lower', down: 'Only helps a big team', staff: 2, wages: 0.8 },
  ponies:    { name: 'Pony ring',  icon: 'pony',   cost: 300, info: 'Each shopper pays $3 more and waits 30% longer', down: 'Sells no goods', tip: 3, patience: 1.3 },
};

/* ------------------------------------------------------- Florida: the sea */

/** The boat sails again and again, so these are numbers for one trip. `calm`, `wind` and `storm` say
    what share of the catch comes home. `price` is what bigger fish add to the price that day. */
export const TRIPS = {
  near: { name: 'Near the shore', info: 'Few fish, always safe',      fish: 9,  time: 14, fuel: 0,  calm: 1, wind: 1,   storm: 0.85, price: 0 },
  reef: { name: 'The reef',       info: 'More fish, some waves',      fish: 14, time: 18, fuel: 8,  calm: 1, wind: 0.9, storm: 0.35, price: 0.12 },
  deep: { name: 'The deep sea',   info: 'The best catch, if no storm comes', fish: 18, time: 20, fuel: 18, calm: 1, wind: 0.55, storm: 0.06, price: 0.3 },
};
export const BOAT_REST = 3;        // seconds at the pier between two trips
/** The angler on the pier: seconds between two bites, and how many fish go to the crate at once. */
export const ANGLER = { wait: [3.4, 5.4], bag: 4 };
/** Fresh fish: the share the crew carries to the shelf (less when a grill needs it at the dock), and how many more shoppers and fish lovers each fish brings that day. */
export const LANDING = { crew: 0.8, grill: 0.3, crowd: 0.004, most: 0.25, want: 0.03 };
export const CATCH_SKILL = [0.7, 0.11];     // share of the catch at no stars, and what each star adds
/** `chance` is the chance of a storm at sea. */
export const WEATHER = {
  calm:  { name: 'Sunny and calm', icon: 'sun',   sea: 'calm',  chance: 0.05, crowd: 1,    types: [] },
  hot:   { name: 'Very hot',       icon: 'sun',   sea: 'calm',  chance: 0.1,  crowd: 1.1,  types: ['juice', 'orange', 'lime'] },
  wind:  { name: 'Windy',          icon: 'wind',  sea: 'wind',  chance: 0.25, crowd: 0.95, types: [] },
  rain:  { name: 'Rain',           icon: 'rain',  sea: 'wind',  chance: 0.35, crowd: 0.8,  types: ['grill'] },
  storm: { name: 'Storm',          icon: 'storm', sea: 'storm', chance: 0.85, crowd: 0.65, types: ['grill'] },
};
export const WEATHER_BAG = ['calm', 'hot', 'wind', 'calm', 'storm', 'hot', 'wind', 'rain', 'calm', 'storm'];
export const HAND_FISH = { wait: [1.1, 2.6], dip: 1.1, n: 2, rare: 0.16 };
/** Rare catches. The whole collection is worth a prize for the travel fund. */
export const FINDS = {
  goldfish: { name: 'Golden fish', info: 'Lucky for the travel fund', prize: 40 },
  bottle:   { name: 'Message in a bottle', info: 'A few words from Rose' },
  boot:     { name: 'Old boot', info: 'Somebody walks home on one foot' },
  starfish: { name: 'Starfish', info: 'A star that likes water' },
  pearl:    { name: 'Pearl', info: 'It shines like the moon' },
  key:      { name: 'Rusty key', info: 'What does it open?' },
};
export const COLLECTION = 300;

/* --------------------------------------------------------------- contracts */

export const CONTRACT = { offers: 3, fine: 0.25, pay: [1.4, 2], days: [1, 3], size: 0.55 };
