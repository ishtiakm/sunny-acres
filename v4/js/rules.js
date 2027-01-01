// Every number that shapes the game, apart from the levels (levels.js). Data only, no logic.

export const VERSION = '4.8';

/* ------------------------------------------------------------------- time */

/** How long a full market is open, in seconds. */
export const MARKET_TIME = 240;
/** The market grows with the farm: by its number, and by how many different goods are on sale. The longer time counts. */
export const GROWING = { market: [90, 150, 200], goods: { 1: 90, 2: 90, 3: 160 } };
/** The fair, the rodeo and the festival are one long evening market. */
export const FAIR_TIME = 360;
/** The short day of the older versions. Speeds are still measured with it: shoppers, ranks, skills, powers. */
export const UNIT = 75;
/** Two busy times in every market: [when, how strong, how long]. Between them only a few people are in the shop. */
export const RUSH = { base: 0.45, peaks: [[0.3, 1.05, 0.09], [0.66, 1.05, 0.09]] };
/** Rose's word gets around: how many shoppers come at first, and what brings more of them. */
export const CROWD = { start: 0.62, word: [0, 0.04, 0.07, 0.1], building: 0.02, upgrade: 0.004, built: 0.02, most: 0.95 };
/** The quiet end of a market: `time` seconds, but never more than this `part` of a short one. Nobody new arrives `before` it begins. */
export const QUIET = { time: 20, part: 0.15, before: 6 };
/** What used to bring more shoppers now also makes them happier. A thing with "crowd: 0.1" brings `come` of it as more shoppers,
    and it fills their baskets, their tips and their patience by these shares of it. */
export const HAPPY = { come: 0.4, basket: 0.6, tip: 0.1, wait: 0.4 };

/** The light of a day, as shares of its length: when the gold of the morning is gone, when the sky turns orange,
    and when the first lamp goes on. Then how much small life there is; `cars` is the time between two of them. */
export const LIGHT = { morning: 0.2, sunset: 0.66, lamps: 0.785, butterflies: 7, birds: 4, fireflies: 34, cars: [5, 13] };


/* ------------------------------------------------------------------ staff */

/** How many can work here: `start` with two goods, one more for every further good up to `most`, and one more
    for every step of Rose's house. Whoever already has more keeps them, up to `saved` in an old save. */
export const TEAM = { start: 3, goods: 2, most: 9, ever: 13, saved: 34 };
export const SKILLS = {
  field:   { name: 'Field',   info: 'Picking and fishing', good: 'Good at picking', icon: 'farmer' },
  kitchen: { name: 'Kitchen', info: 'Kitchens and animals', good: 'Good in the kitchen', icon: 'pan' },
  shop:    { name: 'Shop',    info: 'Shelves, register and tables', good: 'Good with shoppers', icon: 'basket' },
};
/** Which skill each kind of job uses. */
export const JOB_SKILL = { field: 'field', machine: 'kitchen', stock: 'shop', till: 'shop', boat: 'field', tractor: 'field', angler: 'field', waiter: 'shop', cook: 'kitchen' };

/** Every trait has a good side and a price. */
export const TRAITS = {
  learner: { name: 'Fast learner', info: 'Learns twice as fast, asks for raises sooner', wage: 1 },
  owl:     { name: 'Night owl',    info: 'Carries 1 less in the morning, 2 more later', wage: 0.95 },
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
  walk: [155, 170],        // how fast they walk, for everybody and for good. Nothing makes it faster than `quick`
  slow: 130, quick: 180,
  load: [4, 1.5],         // items per trip at no stars, and what each star adds
  tower: 6, crate: 10,    // up to `tower` pieces in the arms, then a crate, and from `crate` on a small cart
  least: 3,               // they start to walk for this many pieces, or when a shelf is nearly empty
  rest: [0.4, 0.8],           // seconds after every delivery. A fixed job needs only the first
  busy: 0.8,             // at most this share of the team has something to fetch at the same time
  extra: 0.015,           // chance of one extra piece for each star
  tip: 0.01,              // what each star of the person at the register adds to the tip
  growth: 0.2,            // stars per fully busy day at two stars
  raiseAt: 1.12,          // asks once worth this much more than the wage
  talent: [2.1, 0.06],    // skill of applicants at first, and what each level adds
};
/** Four ranks for everybody, reached by working. `days` counts whole days of real work. Each rank keeps the bonuses before it. */
export const RANKS = [
  { name: 'Beginner', days: 0,    info: 'Still learning the job' },
  { name: 'Trained',  days: 1.6,  info: 'Carries 1 more' },
  { name: 'Expert',   days: 5,    info: 'Now and then brings one extra' },
  { name: 'Master',   days: 11,   info: 'Brings one extra twice as often' },
];
export const RANK = { carry: 1, extra: 0.08 };
/** Mood changes, out of 100. */
export const MOOD = { yes: 16, no: -7, later: 7, goodJob: 5, badJob: -5, dayOff: 26, tired: -6, unpaid: -14, leaves: 14 };

/* ------------------------------------------------------- building upgrades */

/** Three levels per building. The first one is fixed, after that the player picks one of two options.
    `old` ones are not offered any more, but farms from version 4.0 may have them. */
const o = (id, name, cost) => ({ id, name, cost }), was = (x) => ({ ...x, old: true });
const PLANTS = o('more', 'More plants', 1), GROWTH = o('fast', 'Better soil', 0.9), TASTY = o('quality', 'Finer seeds', 1.1);
const OVEN = (n) => o('more', n, 1.05), THRIFT = o('thrift', 'Careful recipe', 0.85), FINE = o('quality', 'Secret recipe', 1.1);
const HOUSE = (a, b) => [[OVEN(a), was(THRIFT)], [OVEN(b), FINE], [THRIFT, FINE]];
export const UPGRADES = {
  field: { cost: 70, levels: [[PLANTS, was(GROWTH)], [GROWTH, TASTY], [PLANTS, TASTY]] },
  house: { cost: 85, levels: HOUSE('Second oven', 'Third oven') },
  cow: { cost: 85, levels: [
    [o('more', 'Another cow', 1.05), was(o('thrift', 'Better barn', 0.85))],
    [o('more', 'Another cow', 1.05), o('quality', 'Fresh clover', 1.1)],
    [o('thrift', 'Better barn', 0.85), o('quality', 'Fresh clover', 1.1)]] },
  coop: { cost: 70, levels: [
    [o('more', 'Two more hens', 1.05)],
    [o('more', 'Two more hens', 1.05), o('quality', 'Golden corn', 1.1)],
    [o('thrift', 'Cozy nests', 0.85), o('quality', 'Golden corn', 1.1)]] },
  // Florida. These work like a field, only the words and the pictures are different.
  pond: { cost: 70, levels: [[o('more', 'More fish', 1)], [o('fast', 'Fresh water', 1.1), o('quality', 'Finer food', 1.1)], [o('more', 'More fish', 1), o('quality', 'Finer food', 1.1)]] },
  shallow: { cost: 75, levels: [[o('more', 'More shrimp', 1)], [o('fast', 'Fresh water', 1.1), o('quality', 'Finer food', 1.1)], [o('more', 'More shrimp', 1), o('quality', 'Finer food', 1.1)]] },
  traps: { cost: 100, levels: [[o('more', 'A second row of traps', 1)], [o('fast', 'Better bait', 1.1), o('quality', 'Bigger crabs', 1.1)], [o('more', 'More traps', 1), o('quality', 'Bigger crabs', 1.1)]] },
  grove: { cost: 80, levels: [[o('more', 'More palms', 1)], [o('fast', 'Sea grass in the sand', 1.1), o('quality', 'Sweeter coconuts', 1.1)], [o('more', 'More palms', 1), o('quality', 'Sweeter coconuts', 1.1)]] },
  dock: { cost: 380, levels: [[o('engine', 'Faster engine', 1)], [o('engine', 'Faster engine', 1), o('bait', 'Better bait', 1)], [o('engine', 'Faster engine', 1), o('bait', 'Better bait', 1)]] },
  ice: { cost: 260, levels: [[o('room', 'Bigger ice house', 1)]] },
  // The restaurant.
  table: { cost: 240, levels: [[o('seats', 'Four seats', 1)], [o('shade', 'A sunshade', 1), o('candles', 'Candles', 1.1)]] },
  store: { cost: 300, levels: [[o('room', 'Longer shelves', 1)], [o('room', 'A second floor', 1.4)]] },
  kitchen: { cost: 130, levels: HOUSE('Second oven', 'Third oven') },
  pass: { cost: 1500, levels: [[o('pass', 'A bigger counter', 1)]] },
  drinks: { cost: 420, levels: [[o('more', 'Faster machine', 1)], [o('more', 'A second tap', 1)]] },
  platter: { cost: 0, levels: [] },
  shelf: { cost: 40, levels: [
    [o('space', 'Bigger shelf', 0.9), was(o('display', 'Pretty display', 1.1))],
    [o('space', 'Bigger shelf', 0.9), o('sign', 'Big sign', 1)],
    [o('display', 'Pretty display', 1.1), o('sign', 'Big sign', 1)]] },
  till: { cost: 70, levels: [
    [o('scan', 'Quick scanner', 1), was(o('tips', 'Tip jar', 1.1))],
    [o('twin', 'One more register', 1.1), o('sweets', 'Free sweets', 0.8), was(o('scan', 'Quick scanner', 1))],
    [o('twin', 'One more register', 1.1), o('tips', 'Tip jar', 1.1), was(o('sweets', 'Free sweets', 0.8))]] },
};
/** What the options do, in numbers. */
export const EFFECT = { quality: 0.2, recipe: 0.05, display: 0.1, sign: 0.4, more: 0.3, thrift: 0.35, shelf: 10, space: 8, oven: [1, 2, 2.8], grow: 1.35, engine: 0.82, bait: 0.2, scan: 0.7, tips: 0.05 };
/** What the first, second and third step cost. `SAME_COST` is for what stayed as it was in 4.6: the register, tables, the counter
    and the storehouse, and for a step that somebody had begun to pay for before 4.7. */
export const LEVEL_COST = [1, 2.1, 3.8];
export const SAME_COST = [1, 1.8, 3];
/** Goods that come later sell for more, so their steps cost more, too. */
export const LATER = { apple: 1.5, coconut: 1.7, spice: 1.7, pie: 1.6, cake: 1.6, rgrill: 2, shack: 2, crabhouse: 2 };
/** The stand of a product grows with its field or kitchen. These are its steps. */
export const STAND = ['space', 'sign', 'display'];
/** Building. From a price of `big` on it takes `time` seconds, with a fence, scaffolding and a ribbon; an improvement takes `step` seconds. */
export const BUILD = { big: 400, time: 8, step: 1.5 };
/** Messages in the middle of the screen: seconds between two of them, and after how many seconds an old one is not worth saying. */
export const SAY = { gap: 3, old: 20 };
/** A helper costs this much, and more for each one who is already there. */
export const HIRE = [40, 30];

/** The restaurant. `tip`: the most for quick service, all of it up to `quick`
    seconds and nothing after `slow`. `candles` come on top. `hand` and `dishes`: seconds that guests wait, `shade` makes it longer.
    `eat` is dinner, `coins` how long money lies on a table, `swap` when a waiter offers something else, `drinks` how many tables want one.
    `hold`: plates of each kitchen on the counter, `tray`: plates that a waiter carries, each before and after the bigger counter.
    `cycle`: seconds a visit takes, so that the tables are well filled; `day` says how busy it is over a market, most of all at sunset.
    No new guests come in the `last` seconds, up to `line` groups wait `queue` seconds.
    `walk`: how fast guests go; `read`: they look at the menu first; `ask`: never more tables than this want something at the same
    moment; `bill`: the bill stays on the table this long; `treat`: how often a happy table orders something on top.
    `fill`: this part of many tables is taken at most. `help`: after so many seconds another waiter may help in somebody's zone.
    `rest` and `cook`: the breath a waiter and a cook take after every job.
    The restaurant has one waiter for every two tables and up to `cooks` cooks, `most` in all. `fee`: what the first person costs
    to hire, and how much more each further one.
    `cart`: goods that the manager's cart carries from the market to the storehouse, and `drive` how fast it goes.
    `busy`: guests keep away while one pair of hands has this many tables waiting; `praise`: how much a well served table adds
    to the number of groups that come at the same time. */
export const REST = { tip: 0.4, quick: 30, slow: 95, candles: 0.1, hand: 60, dishes: 100, shade: 1.4, walk: [116, 140], read: 1.5, eat: 15, bill: 1, coins: 40, swap: 20, drinks: 0.85,
  hold: [6, 14], tray: [6, 10], cycle: 51, day: [[0, 0.55], [0.3, 0.6], [0.5, 0.8], [0.68, 1.5], [1, 1.5]], last: 36, line: 3, queue: 70, fill: 0.7, ask: 2,
  most: 8, cooks: 3, fee: [250, 200], cart: 24, drive: 230, busy: 3, praise: 0.5, treat: 0.75, help: 8, rest: 0.25, cook: 1.2 };
/** What a happy table orders on top while it eats: part of the bill, and how often. */
export const TREATS = { dessert: { say: 'Dessert!', part: 0.4, often: 3 }, drink: { say: 'One more drink!', part: 0.3, often: 3 }, round: { say: 'A round for the table!', part: 0.6, often: 2 } };

/** The storehouse between the market and the restaurant. `cap`: how many of each kind it holds, before and after its two improvements.
    The market can feed both when `each` of every kind came in, all markets together. The board counts, and a tick stays.
    A new table can be bought when `groups` groups went home happy from the last one.
    `team`: places for more helpers in the market. */
export const STORE = { cap: [14, 26, 40], each: 10, groups: 3, team: 2 };
/** Who runs the market while the player is at the restaurant. The wage is counted like all others. */
export const MANAGER = { name: 'Marisol', wage: 40 };

/** The player's own upgrades: cheap and small. */
export const PERSONAL = {
  carry:   { name: 'Bigger basket', info: 'Carry 2 more',      icon: 'basket', cost: [20, 80, 240, 480] },
  speed:   { name: 'Good boots',    info: 'Walk 8% faster',    icon: 'boots',  cost: [20, 80, 240, 480] },
  harvest: { name: 'Quick hands',   info: 'Pick 20% faster',   icon: 'hand',   cost: [20, 80, 240, 480] },
};

/** Gifts from Rose's truck. They work in every state from then on. */
export const GIFTS = {
  oven:   { name: 'Rose\'s oven mitts', info: 'All kitchens are 20% faster', icon: 'pan', v: 1.2 },
  bell:   { name: 'The old shop bell',  info: 'Shoppers wait 35% longer', icon: 'clock', v: 1.35 },
  boots:  { name: 'Lucky boots',        info: 'Workers carry 1 more', icon: 'boots', v: 1.15 },
  seeds:  { name: 'Heirloom seeds',     info: 'Everything grows 25% faster', icon: 'wheat', v: 1.25 },
  basket: { name: 'Woven baskets',      info: 'Workers carry 2 more', icon: 'basket', v: 2 },
  horn:   { name: 'The truck horn',     info: '5% more shoppers, and 7% fuller baskets', icon: 'truck', v: 1.12 },
};

/* --------------------------------------------------------------- machines */

/** Bought once, for the whole journey. `needs` says where they fit: fields or a boat.
    `plants` is how many a pass picks, `speed` how fast the tractor drives, `fish` the share a net adds to the catch. */
export const GEAR = {
  tractor: { needs: 'fields', name: 'Tractor', icon: 'tractor', levels: [
    { name: 'Little tractor',   cost: 480,  plants: 8,  speed: 185, info: 'Harvests 8 plants at once instead of 1' },
    { name: 'Farm tractor',     cost: 1300, plants: 12, speed: 235, info: 'Harvests 12 plants at once instead of 8. Its trailer drives to the shelves' },
    { name: 'Harvest champion', cost: 3200, plants: 16, speed: 300, info: 'Harvests 16 plants at once instead of 12, and drives much faster' },
  ] },
  nets: { needs: 'boat', name: 'Fishing net', icon: 'net', levels: [
    { name: 'Good net',  cost: 600,  fish: 0.3, info: 'Every trip of the boat brings home 30% more' },
    { name: 'Wide net',  cost: 1600, fish: 0.6, info: 'Every trip brings home 60% more instead of 30%' },
    { name: 'Giant net', cost: 3400, fish: 1,   info: 'Every trip brings home twice as much' },
  ] },
  sprinkler: { needs: 'fields', name: 'Sprinkler', icon: 'rain', levels: [
    { name: 'Garden sprinkler', cost: 640,  grow: 0.08, info: 'All plants grow 8% faster' },
    { name: 'Rainbow sprinkler', cost: 1200, grow: 0.16, info: 'All plants grow 16% faster instead of 8%' },
  ] },
  milker: { needs: 'cow', name: 'Milking machine', icon: 'milk', levels: [
    { name: 'Milking machine', cost: 520,  speed: 0.15, info: 'Cows give milk 15% faster' },
    { name: 'Milking parlor',  cost: 1500, speed: 0.3,  info: 'Cows give milk 30% faster instead of 15%' },
  ] },
  belt: { needs: 'house', name: 'Conveyor belt', icon: 'basket', levels: [
    { name: 'Conveyor belt', cost: 900,  kitchens: 1, every: 2.4, info: 'Brings the food of one kitchen to its shelf. You choose the kitchen' },
    { name: 'Long belts',    cost: 2600, kitchens: 9, every: 1.7, info: 'Every kitchen can have a belt, and all run faster' },
  ] },
  donkey: { needs: 'pen', name: 'Donkey cart', icon: 'truck', levels: [
    { name: 'Donkey cart', cost: 640,  load: 6,  speed: 128, info: 'A donkey brings goods from fields, kitchens and animals to where they are needed, 6 at a time. You choose which' },
    { name: 'Big cart',    cost: 1700, load: 12, speed: 128, info: 'Carries 12 at a time instead of 6' },
  ] },
  // Brings what the restaurant cooks with, from the fields and the storehouse to its kitchens. It never goes to the market shelves.
  wagon: { needs: 'rest', name: 'Restaurant cart', icon: 'table', levels: [
    { name: 'Restaurant cart',     cost: 1200, load: 8,  speed: 170, info: 'A second donkey brings goods to the restaurant, 8 at a time. You choose which' },
    { name: 'Big restaurant cart', cost: 2800, load: 16, speed: 200, info: 'Carries 16 at a time instead of 8, and is faster' },
  ] },
  skiff: { needs: 'boat', name: 'Second boat', icon: 'boat', levels: [
    { name: 'Second boat', cost: 2200, fish: 6, info: 'Captain Pepe sails it alone and brings 6 fish each trip' },
    { name: 'Second boat, big nets', cost: 3000, fish: 10, info: 'Captain Pepe brings 10 fish each trip instead of 6' },
  ] },
};

/* ----------------------------------------------------------------- market */

export const MARKET = {
  base: 18, perShelf: 7.5, few: 3, more: 1.5,  // shoppers per UNIT: for each of the first `few` goods, and for every one after them
  patience: 17,           // seconds at an empty shelf
  hidden: 14,             // the same, before patience is part of the game
  crowd: 3,               // at most this many people wait at one empty shelf
  inside: { start: 6, goods: 2, each: 2, most: 20, bus: 26 },   // room for shoppers with the first two goods, more for every further one, and with a bus
  bare: 0.3,              // how much people still want what they see is empty
  line: 8,                // with this many in line the next ones look around first
  walk: [155, 170], kid: [160, 176],   // how fast shoppers and children walk
  sale: 1.1,                // seconds for one shopper at the register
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
export const CRATES = { n: 10, cost: 0.8, ahead: 0.25, news: 90 };
export const POSTERS = { crowd: 1.35, cost: 0.16 };
export const SELL_BACK = 0.5;

/* ------------------------------------------------- powers and surprises */

/** The two special powers. `days` is how much of a day's sales fills the button. */
export const POWERS = {
  harvest: { name: 'Big Harvest', icon: 'wheat', days: 0.75, time: 1.7, each: 2 },                 // `each` is how much every plant gives
  express: { name: 'Express Checkout', icon: 'cash', days: 0.65, time: 4, tip: 0.05, most: 0.6 },  // each person in line tips more than the one before
};
/** `at` is when a surprise may come, `end` how long before sunset none begins, `crop` how long a plant glows. */
export const SURPRISE = { kinds: ['bus', 'crop', 'merchant'], first: [30, 50], gap: [55, 85], most: 3, end: 40, crop: 22, deal: 24 };
/** `kids` on board: at least, and more for each shelf. `good` is the share to serve for the bonus. */
export const BUS = { time: 62, kids: [5, 1], good: 0.7 };
export const MERCHANT_DEAL = { most: 12, pay: 1.3 };
/** The golden crop, by state. */
export const PRIZE = [15, 45, 70];
/** Level 1 is done when a farm runs by itself: in one whole market the helpers bring this part of the goods,
    and at most this part of the shoppers leaves because a shelf is empty. */
export const ALONE = { team: 0.75, empty: 0.1 };
/** What Rose puts into the travel fund after the first fair, and after every other one. */
export const FAIR = { prize: 500, again: 60 };
/** Order cars. They come `from` this market on; `first` and `gap` are the seconds before one turns in, `last` how long before sunset
    none comes any more. A car waits `time` seconds, and `each` more for every piece above `small`. `van` is the most a van takes.
    `base`, `goods` and `hands` say how many pieces it wants, `share` how much of what the farm makes in that time.
    `pay` is what it pays on top, `tip` for a car that is full with more than `quick` of its time left. `two` goods bring a second place. */
export const CARS = { from: 2, first: [16, 26], gap: [14, 26], last: 38, time: 75, each: 5, small: 8, van: 15, base: 4, goods: 0.9, hands: 0.4, most: 20, share: 0.22, pay: 0.3, tip: 0.15, quick: 0.5, two: 7 };
/** Rose's challenge book. Every entry counts in every market, and has three stars: `n` is what each one takes.
    `low` means that less is better, `night` that it is decided at sunset. `prize` goes into the travel fund, once, twice
    and three times. `type` and `needs` say what must be on the farm first. The names are in texts.js. */
export const CHALLENGES = [
  { id: 'bread', k: 'sell', type: 'bread', n: [25, 50, 80], prize: 20 },
  { id: 'serve', k: 'serve', n: [40, 80, 120], prize: 20 },
  { id: 'smile', k: 'lost', n: [10, 5, 2], low: true, night: true, served: 40, prize: 30 },
  { id: 'car', k: 'fast', n: [30, 20, 12], low: true, needs: 'cars', prize: 30 },
  { id: 'cars', k: 'cars', n: [2, 3, 5], needs: 'cars', prize: 30 },
  { id: 'kids', k: 'kids', n: [4, 8, 12], needs: 'bus', prize: 20 },
  { id: 'powers', k: 'powers', n: [2, 4, 6], needs: 'harvest', prize: 20 },
  { id: 'tomato', k: 'sell', type: 'tomato', n: [25, 45, 65], prize: 20 },
  { id: 'egg', k: 'sell', type: 'egg', n: [15, 35, 60], prize: 20 },
  { id: 'milk', k: 'sell', type: 'milk', n: [15, 35, 60], prize: 20 },
  { id: 'pizza', k: 'sell', type: 'pizza', n: [12, 30, 50], prize: 30 },
  { id: 'apple', k: 'sell', type: 'apple', n: [20, 45, 70], prize: 30 },
  { id: 'pie', k: 'sell', type: 'pie', n: [10, 25, 45], prize: 40 },
  { id: 'cake', k: 'sell', type: 'cake', n: [10, 25, 40], prize: 40 },
  { id: 'kinds', k: 'kinds', n: [3, 5, 7], prize: 30 },
  { id: 'nine', k: 'nine', state: 'iowa', n: [1, 5, 10], prize: 50, last: true },
  // Florida.
  { id: 'seven', was: 'nine', k: 'nine', state: 'florida', n: [1, 5, 10], prize: 50, last: true },
  { id: 'fish', k: 'sell', type: 'fish', n: [25, 45, 70], prize: 20 },
  { id: 'grill', k: 'sell', type: 'grill', n: [15, 35, 55], prize: 30 },
  { id: 'shrimp', k: 'sell', type: 'shrimp', n: [15, 30, 50], prize: 20 },
  { id: 'coconut', k: 'sell', type: 'coconut', n: [15, 35, 50], prize: 30 },
  { id: 'cshrimp', k: 'sell', type: 'cshrimp', n: [5, 10, 15], prize: 40 },
  { id: 'crab', k: 'sell', type: 'crab', n: [15, 35, 55], prize: 30 },
  { id: 'scrab', k: 'sell', type: 'scrab', n: [5, 10, 15], prize: 40 },
  { id: 'dishes', k: 'dishes', state: 'florida', n: [12, 25, 40], prize: 40 },
  { id: 'landed', k: 'landed', state: 'florida', needs: 'boat', n: [40, 100, 180], prize: 30 },
  { id: 'trips', k: 'trips', state: 'florida', needs: 'boat', n: [4, 7, 10], prize: 30 },
  // The restaurant.
  { id: 'tables', k: 'tables', state: 'florida', needs: 'terrace', n: [5, 10, 16], prize: 30 },
  { id: 'tips', k: 'tips', state: 'florida', needs: 'terrace', n: [40, 200, 500], prize: 30 },
  { id: 'tableFast', k: 'tableFast', state: 'florida', needs: 'terrace', n: [40, 30, 20], low: true, prize: 30 },
  { id: 'guests', k: 'guests', state: 'florida', needs: 'terrace', n: [12, 28, 45], prize: 30 },
  { id: 'plates', k: 'plates', state: 'florida', needs: 'terrace', n: [15, 40, 75], prize: 40 },
  { id: 'cooler', k: 'sell', type: 'cooler', needs: 'drinks', n: [6, 15, 28], prize: 30 },
  { id: 'platter', k: 'sell', type: 'platter', needs: 'platter', n: [2, 5, 8], prize: 50 },
  { id: 'tablesFull', k: 'tablesFull', state: 'florida', needs: 'terrace', n: [2, 6, 10], prize: 40 },
  { id: 'hungry', k: 'hungry', state: 'florida', needs: 'terrace', n: [3, 1, 0], low: true, night: true, tables: 8, prize: 40 },
  { id: 'evening', k: 'tablePay', state: 'florida', needs: 'terrace', n: [300, 1200, 3000], prize: 40 },
  { id: 'tickets', k: 'tickets', n: [50, 200, 400], needs: 'rides', prize: 40 },
  { id: 'earn', k: 'earn', n: [500, 1500, 4000], prize: 40 },
];

/* ------------------------------------------------------------------- bank */

/** A loan is a share of what one market brings. `price` is what she earns with it, `fee` is for a missed day. */
export const BANK = { first: 0.2, later: 0.5, price: 0.1, fee: 0.05, markets: 2, tries: 4 };

/** Rose's catalog. Every thing has one clear effect: `patience`, `crowd` or `tip`, and `grow` for the fields.
    A big ride also sells tickets for `ticket` dollars and needs the fair entrance. Colors and styles are just for fun.
    `where` says which places a thing can have.
    A rare one is not in the catalog: only Barnaby the merchant sells it, for `cost`. */
export const TOYS = {
  // Animals
  dog:       { name: 'A dog',            cost: 250,  where: 'floor',  group: 'Animals', patience: 0.1, info: 'Plays all over the farm and greets every shopper' },
  cat:       { name: 'A sleepy cat',     cost: 180,  where: 'cat',    group: 'Animals', patience: 0.05, info: 'Naps, stretches and goes for a little walk' },
  parrot:    { name: 'A parrot',         cost: 340,  where: 'cat',    group: 'Animals', patience: 0.1, info: 'Says "Hello!" to people and flies a round' },
  pony:      { name: 'A pony',           cost: 680,  where: 'floor',  group: 'Animals', patience: 0.1, info: 'Trots around and gives children a ride' },
  goose:     { name: 'The golden goose', cost: 480,  where: 'floor',  group: 'Animals', patience: 0.1, info: 'Leaves its stand to waddle around and honk', rare: true },
  pond:      { name: 'A pond with ducks', cost: 1300, where: 'big',   group: 'Animals', patience: 0.2, info: 'A family of ducks swims and dives' },
  beehive:   { name: 'A beehive',        cost: 160,  where: 'small',  group: 'Garden', grow: 0.05, info: 'The bees fly to your flowers and back' },
  butterfly: { name: 'Butterfly garden', cost: 260,  where: 'small',  group: 'Animals', patience: 0.1, info: 'A cloud of butterflies dances over it' },
  // Rides and shows
  ferris:    { name: 'A Ferris wheel',   cost: 4200, where: 'big',    group: 'Rides and shows', crowd: 0.1, ticket: 4, info: 'It turns all day and glows at night' },
  carousel:  { name: 'A carousel',       cost: 3000, where: 'big',    group: 'Rides and shows', crowd: 0.1, ticket: 3, info: 'Painted ponies go round and round' },
  train:     { name: 'A little train',   cost: 3600, where: 'big',    group: 'Rides and shows', crowd: 0.1, ticket: 3, info: 'Puffs around in a circle, full of children' },
  stage:     { name: 'A stage with a band', cost: 2400, where: 'big', group: 'Rides and shows', crowd: 0.1, ticket: 2, info: 'Three musicians play all day' },
  balloon:   { name: 'Hot air balloon',  cost: 1400, where: 'sky',    group: 'Rides and shows', crowd: 0.1, ticket: 4, info: 'Takes off and flies across the whole farm' },
  fireworks: { name: 'Fireworks',        cost: 950,  where: 'sky',    group: 'Rides and shows', crowd: 0.06, info: 'Rockets every day at closing time' },
  trampoline: { name: 'A trampoline',    cost: 520,  where: 'small',  group: 'Rides and shows', crowd: 0.06, info: 'Two children jump higher and higher' },
  bubbles:   { name: 'Bubble machine',   cost: 240,  where: 'any',    group: 'Rides and shows', crowd: 0.06, info: 'Bubbles drift over the farm' },
  popcorn:   { name: 'Popcorn cart',     cost: 380,  where: 'any',    group: 'Rides and shows', crowd: 0.06, info: 'Pop! Something to nibble while waiting' },
  kite:      { name: 'A kite',           cost: 140,  where: 'small',  group: 'Rides and shows', crowd: 0.03, info: 'People see it from far away' },
  // Garden
  fountain:  { name: 'A fountain',       cost: 750,  where: 'floor',  group: 'Garden', tip: 0.04, info: 'Every sale makes it splash higher' },
  bench:     { name: 'Benches',          cost: 90,   where: 'any',    group: 'Garden', patience: 0.05, info: 'Somebody is always having a rest here' },
  picnic:    { name: 'Picnic tables',    cost: 130,  where: 'small',  group: 'Garden', patience: 0.05, info: 'A family has lunch from your shop' },
  tree:      { name: 'A cherry tree',    cost: 110,  where: 'small',  group: 'Garden', tip: 0.02, info: 'Pink petals fall all day' },
  sunflower: { name: 'Sunflowers',       cost: 100,  where: 'small',  group: 'Garden', tip: 0.02, info: 'They turn their heads to look at you' },
  scarecrow: { name: 'Dancing scarecrow', cost: 170, where: 'small',  group: 'Garden', tip: 0.02, info: 'Dances when nobody expects it' },
  pinwheels: { name: 'Pinwheels',        cost: 120,  where: 'sky',    group: 'Garden', tip: 0.02, info: 'They spin in every wind', rare: true },
  lights:    { name: 'String lights',    cost: 420,  where: 'lights', group: 'Garden', tip: 0.04, info: 'They glow brighter in the evening' },
  // Colors and styles: they change what is already there.
  hats:      { name: 'Hats for all',     cost: 60,  where: 'hats',   group: 'Colors and styles', info: 'You and your team wear the same hat' },
  outfits:   { name: 'Team outfits',     cost: 90,  where: 'outfits', group: 'Colors and styles', info: 'Everybody in the same shirt and apron' },
  paint:     { name: 'Truck paint',      cost: 80,  where: 'paint',  group: 'Colors and styles', info: 'A new color for Rose\'s truck' },
  horn:      { name: 'Truck horn',       cost: 40,   where: 'horn',   group: 'Colors and styles', info: 'Plays a tune every morning and when you tap the truck' },
  roofs:     { name: 'Roof tiles',       cost: 120,  where: 'roofs',  group: 'Colors and styles', info: 'A new color for the roofs of your kitchens' },
  signs:     { name: 'Farm sign',        cost: 100,  where: 'signs',  group: 'Colors and styles', info: 'A bright sign with running lights at the road' },
  fences:    { name: 'Fences',           cost: 110,  where: 'fences', group: 'Colors and styles', info: 'A new color for the fence around your farm' },
  paths:     { name: 'Paths',            cost: 150,  where: 'paths',  group: 'Colors and styles', info: 'Paved ways for your shoppers' },
};
/** All things from the catalog together never help more than this. */
export const CHARM = { crowd: 0.5, patience: 1, tip: 0.25, grow: 0.25 };
/** The seconds between two tickets of one big ride. */
export const TICKETS = [4.5, 6.5];
/** Rose's farmhouse grows in four steps. Each one has a bed for one more worker, and everybody carries `HOME_LOAD` more. */
export const HOME_LOAD = 1;
export const HOMES = [
  { name: 'Cottage',      cost: 700,  info: 'A small home across the road, with your first photo on the wall' },
  { name: 'Family house', cost: 1800, info: 'A second room, a porch and a chimney' },
  { name: 'Farmhouse',    cost: 3800, info: 'Two floors and a white fence' },
  { name: 'Big house',    cost: 7000, info: 'A tower, a garden and roses everywhere' },
];
/** Gifts to the town, three in every state. They stand along the road and bring happy visitors: `crowd` each. */
export const TOWN = {
  crowd: 0.08,
  iowa: { school: { name: 'New school roof', cost: 1600, info: 'No more buckets in the classroom' }, playground: { name: 'Playground', cost: 2200, info: 'A slide and a swing for every child' }, park: { name: 'Village park', cost: 3000, info: 'A bandstand under old trees' } },
  texas: { tower: { name: 'Water tower', cost: 2000, info: 'Fresh water for the whole town' }, library: { name: 'Library', cost: 2600, info: 'Books, and a cool place to read' }, arena: { name: 'Pony club', cost: 3400, info: 'Children learn to ride' } },
  florida: { lighthouse: { name: 'Lighthouse', cost: 2600, info: 'It shows the boats the way home' }, turtles: { name: 'Turtle rescue', cost: 3200, info: 'Turtles get well here' }, golf: { name: 'Mini golf', cost: 3800, info: 'Nine holes and a windmill' } },
};

/** While the player is in Florida, the farm in Iowa sends a small part of its usual market to the travel fund.
    `days` is how many of the last markets count, `most` the largest postcard. */
export const KEEP = { share: 0.06, days: 3, most: 300 };

/* ---------------------------------------------------------- Texas: the land */

/** Buildings that make nothing themselves but change how the farm earns. */
export const PERKS = {
  sign:      { name: 'Roadside sign', icon: 'news', crowd: 0.15 },
  billboard: { name: 'Billboard',  icon: 'news',   cost: 260, info: '30% more shoppers', down: 'You need more goods', crowd: 1.3 },
  windmill:  { name: 'Windmill',   icon: 'mill',   cost: 280, info: 'Kitchens and animals are 40% faster', down: 'They need more corn', speed: 1.4 },
  bunkhouse: { name: 'Bunkhouse',  icon: 'zzz',    cost: 240, info: 'Room for 2 more workers, and wages are 20% lower', down: 'Only helps a big team', staff: 2, wages: 0.8 },
  ponies:    { name: 'Pony ring',  icon: 'pony',   cost: 300, info: 'Each shopper pays $3 more and waits 30% longer', down: 'Sells no goods', tip: 3, patience: 1.3 },
};

/* ------------------------------------------------------- Florida: the sea */

/** The boat sails again and again, so these are numbers for one trip: seconds, and what comes home with a captain of three stars.
    Every catch comes home. There are no storms. */
export const TRIPS = {
  near: { name: 'Near the shore', time: 14, catch: { fish: 10 } },
  reef: { name: 'The reef',       time: 21, catch: { fish: 9, shrimp: 9 } },
  deep: { name: 'Deep water',     time: 30, catch: { fish: 16, crab: 14 } },
};
/** What spoils overnight. Without an ice house the neighbors buy it at sunset for this part of its price. */
export const FRESH = ['fish', 'shrimp', 'crab'];
/** Goods that are no longer sold, and what each piece in an old save is paid back with. */
export const RETIRED = { snapper: 14, cshrimp: 24, scrab: 28 };
export const HALF = 0.5;
/** The ice house: how many pieces it holds. */
export const ICE = { small: 60, big: 120 };
export const BOAT_REST = 3;        // seconds at the pier between two trips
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

export const CONTRACT = { offers: 3, fine: 0.25, pay: [1.4, 2], days: [1, 2], size: 0.55 };
