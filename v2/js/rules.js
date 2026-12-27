// Every number that shapes the business side of the game. Data only, no logic.

export const VERSION = '2.0';

/* ------------------------------------------------------------------- time */

export const DAY = 150;            // seconds
export const WEEK = 5;             // days
export const CLOSING = 141;        // nobody new arrives after this
export const FIRST_DUE = 10;       // the first payment falls on the evening of this day

export const DIFFICULTY = {
  cozy:   { name: 'Cozy',   info: 'Small payments. The bank never takes anything.', pay: 0.55, patience: 1.4,  wage: 0.9,  harsh: false },
  normal: { name: 'Normal', info: 'A fair challenge. Plan ahead for every payment.', pay: 1,    patience: 1,    wage: 1,    harsh: true },
  tough:  { name: 'Tough',  info: 'Bigger payments and shoppers in a hurry.',        pay: 1.2,  patience: 0.85, wage: 1.08, harsh: true },
};

/* ------------------------------------------------------------------ staff */

export const MAX_STAFF = 8;
export const SKILLS = {
  field:   { name: 'Field',   info: 'Picking crops and carrying them', icon: 'farmer' },
  kitchen: { name: 'Kitchen', info: 'Feeding machines and animals',    icon: 'pan' },
  shop:    { name: 'Shop',    info: 'Stocking shelves and the register', icon: 'basket' },
};
/** Which skill each kind of job uses. */
export const JOB_SKILL = { field: 'field', water: 'field', machine: 'kitchen', stock: 'shop', till: 'shop', dock: 'shop' };

/** Every trait has a good side and a price. */
export const TRAITS = {
  learner: { name: 'Fast learner', info: 'Learns twice as fast, asks for raises sooner', wage: 1 },
  owl:     { name: 'Night owl',    info: 'Slow in the morning, quick for the rest of the day', wage: 0.95 },
  animals: { name: 'Animal lover', info: 'Great with animals, a little bored elsewhere', wage: 1 },
  chatty:  { name: 'Chatty',       info: 'Shoppers wait longer, but the queue moves slower', wage: 0.95 },
  clumsy:  { name: 'Clumsy',       info: 'Drops things now and then, but works for less', wage: 0.68 },
  strong:  { name: 'Strong',       info: 'Carries three more items, walks slower', wage: 1.05 },
  steady:  { name: 'Steady',       info: 'Never gets tired of work, but learns slowly', wage: 1.05 },
  sunny:   { name: 'Cheerful',     info: 'Lifts the mood of the whole team, costs more', wage: 1.18 },
};
export const NAMES = ['Ana', 'Ben', 'Cleo', 'Dev', 'Elif', 'Finn', 'Gia', 'Hugo', 'Ines', 'Jamal', 'Kira', 'Leo', 'Mina', 'Nico', 'Olga', 'Pablo', 'Quinn', 'Rosa', 'Sami', 'Tess', 'Uma', 'Vik', 'Wren', 'Ximena', 'Yusuf', 'Zoe',
  'Arjun', 'Bea', 'Caleb', 'Dina', 'Emre', 'Freya', 'Goran', 'Hana', 'Ivo', 'June', 'Kofi', 'Lena', 'Marco', 'Nadia', 'Otis', 'Priya', 'Rafi', 'Signe', 'Theo', 'Vera'];

export const STAFF = {
  hireFee: 60,
  /** What a worker with these stars is worth per day: base + best * a + others * b. */
  wage: { base: 6, best: 34, other: 9 },
  managerPay: 1.4,
  pace: [0.35, 0.17],     // speed at no stars, and what each star adds
  load: [1, 1.5],        // items per trip, in the same way
  focus: 1.25,           // a worker with a fixed job knows the way
  away: 0.84,            // speed on a farm with neither you nor a manager
  growth: 0.24,          // stars per fully busy day at two stars
  raiseAt: 1.13,         // asks once worth this much more than the wage
};

/* ------------------------------------------------------- building upgrades */

/** Three levels per building. At each level the player picks one of two options. */
const o = (id, name, info, cost) => ({ id, name, info, cost });
const PLANTS = o('more', 'More plants', '3 more plants, so more to pick', 1.35);
const GROWTH = o('fast', 'Better soil', 'Everything grows 30% faster', 1);
const TASTY = o('quality', 'Finer seeds', 'Sells for 11% more, also in recipes (5%)', 1.1);
const OVEN = o('more', 'Second oven', '45% faster, and uses more ingredients', 1.2);
const THRIFT = o('thrift', 'Careful recipe', '4 in 10 need no ingredients', 1);
const FINE = o('quality', 'Secret recipe', 'Sells for 11% more', 1.1);
export const UPGRADES = {
  field: { cost: 170, levels: [[PLANTS, GROWTH], [GROWTH, TASTY], [PLANTS, TASTY]] },
  house: { cost: 190, levels: [[OVEN, THRIFT], [OVEN, FINE], [THRIFT, FINE]] },
  cow: { cost: 190, levels: [
    [o('more', 'Another cow', 'More milk, eats more wheat', 1.2), o('thrift', 'Better barn', 'The same milk from less wheat', 1)],
    [o('more', 'Another cow', 'More milk, eats more wheat', 1.2), o('quality', 'Fresh clover', 'Milk sells for 11% more', 1.1)],
    [o('thrift', 'Better barn', 'The same milk from less wheat', 1), o('quality', 'Fresh clover', 'Milk sells for 11% more', 1.1)]] },
  coop: { cost: 190, levels: [
    [o('more', 'More hens', 'More eggs, eat more corn', 1.2), o('thrift', 'Cozy nests', 'The same eggs from less corn', 1)],
    [o('more', 'More hens', 'More eggs, eat more corn', 1.2), o('quality', 'Free range', 'Eggs and cakes sell for more', 1.1)],
    [o('thrift', 'Cozy nests', 'The same eggs from less corn', 1), o('quality', 'Free range', 'Eggs and cakes sell for more', 1.1)]] },
  hives: { cost: 190, levels: [
    [o('more', 'Another hive', '45% more honey', 1.2), o('store', 'Bigger jars', 'Holds twice as much honey', 0.8)],
    [o('more', 'Another hive', '45% more honey', 1.2), o('quality', 'Wildflowers', 'Honey and pies sell for more', 1.1)],
    [o('store', 'Bigger jars', 'Holds twice as much honey', 0.8), o('quality', 'Wildflowers', 'Honey and pies sell for more', 1.1)]] },
  shelf: { cost: 70, levels: [
    [o('space', 'Bigger shelf', 'Holds 8 more, so it runs out later', 0.8), o('display', 'Pretty display', 'Shoppers wait 40% longer here, and pay 4% more', 1.1)],
    [o('space', 'Bigger shelf', 'Holds 8 more, so it runs out later', 0.8), o('sign', 'Big sign', '50% more shoppers want this', 1)],
    [o('display', 'Pretty display', 'Shoppers wait 40% longer here, and pay 4% more', 1.1), o('sign', 'Big sign', '50% more shoppers want this', 1)]] },
  till: { cost: 170, levels: [
    [o('scan', 'Quick scanner', 'Each shopper takes 25% less time', 1.1), o('sweets', 'Free sweets', 'Shoppers wait in line 40% longer', 0.8)],
    [o('scan', 'Quick scanner', 'Each shopper takes 25% less time', 1.1), o('tips', 'Tip jar', 'Every sale earns 4% more', 1.3)],
    [o('sweets', 'Free sweets', 'Shoppers wait in line 40% longer', 0.8), o('tips', 'Tip jar', 'Every sale earns 4% more', 1.3)]] },
};
/** What the options do, in numbers. */
export const EFFECT = { quality: 0.11, recipe: 0.05, display: 0.04, sign: 0.5, thrift: 0.4, shelf: 7, space: 8 };
export const LEVEL_COST = [1, 1.9, 3.2];
export const SWAP_COST = 0.5;       // changing an earlier choice costs half that level again

/** The player's own upgrades: cheap and small. */
export const PERSONAL = {
  speed:   { name: 'Good boots',  info: 'Walk 8% faster',      cost: [40, 80, 140, 220] },
  carry:   { name: 'Big basket',  info: 'Carry 1 more item',   cost: [40, 80, 140, 220] },
  harvest: { name: 'Quick hands', info: 'Pick 15% faster',     cost: [40, 80, 140, 220] },
};

/* ----------------------------------------------------------------- market */

export const PRICES = [
  { name: 'Low',     mult: 0.8,  want: 1.3,  extra: 0.45 },
  { name: 'Normal',  mult: 1,    want: 1,    extra: 0 },
  { name: 'High',    mult: 1.24, want: 0.95, extra: -0.04 },
  { name: 'Premium', mult: 1.5,  want: 0.88, extra: -0.08 },
];
/** Share of shoppers who walk away from a price, by reputation (1 to 5 stars). */
export const REFUSE = [
  [0, 0, 0, 0, 0],
  [0.05, 0.02, 0, 0, 0],
  [0.8, 0.62, 0.24, 0.07, 0.02],
  [0.95, 0.9, 0.78, 0.52, 0.14],
];
export const MARKET = {
  shoppers: 90,          // on a day at 3 stars
  patience: 25,          // seconds
  startRep: 2.6,
  gain: 0.009, gainQuick: 0.015, partial: -0.016,
  bargain: 2.5,          // stars grow this much faster from things sold at a low price
  forgive: 0.4,          // and an empty shelf there hurts less
  lose: { empty: -0.05, queue: -0.06, price: -0.02 },
};
export const PROMOS = {
  discount: { name: 'Discount day', icon: 'tag',    cost: 0,   info: 'Tomorrow everything is 20% off. Many more shoppers, and they remember it.' },
  samples:  { name: 'Free samples', icon: 'heart',  cost: 130, info: 'Tomorrow good service earns stars twice as fast.' },
  posters:  { name: 'Posters',      icon: 'news',   cost: 170, info: '30% more shoppers for the next 2 days. Be ready for them.' },
};

/** `types` get busier; `crowd` changes how many shoppers come; `set` 2 appears in a new valley. */
export const NEWS = [
  { id: 'heat',    text: 'Heatwave: cold drinks and fresh fruit sell fast', types: ['milk', 'juice', 'strawberry', 'orange', 'latte'], boost: 1.8, crowd: 1.05 },
  { id: 'school',  text: 'School fair: bakers want bread, cakes and pies', types: ['bread', 'cake', 'pie'], boost: 1.8, crowd: 1.08 },
  { id: 'cinema',  text: 'Film night in the park: popcorn and apples go quickly', types: ['popcorn', 'apple', 'corn'], boost: 1.8, crowd: 1.05 },
  { id: 'soup',    text: 'Soup festival: everyone needs vegetables', types: ['tomato', 'carrot', 'pumpkin', 'corn'], boost: 1.8, crowd: 1.08 },
  { id: 'brunch',  text: 'Brunch weekend: eggs, jam and honey are wanted', types: ['egg', 'jam', 'honey', 'bread', 'coffee'], boost: 1.8, crowd: 1.08 },
  { id: 'cold',    text: 'Cold snap: people want coffee, pie and warm milk', types: ['coffee', 'latte', 'pie', 'milk'], boost: 1.8, crowd: 1 },
  { id: 'picnic',  text: 'Sunny picnic day: fruit and bread sell well', types: ['apple', 'grape', 'strawberry', 'bread', 'orange'], boost: 1.8, crowd: 1.1 },
  { id: 'rain',    text: 'Heavy rain: fewer shoppers. A good day to rest someone', types: [], boost: 1, crowd: 0.68 },
  { id: 'market',  text: 'Market holiday: the whole valley comes shopping', types: [], boost: 1, crowd: 1.3 },
  { id: 'writer',  text: 'A food writer praised wheat, corn and pumpkins', types: ['wheat', 'corn', 'pumpkin'], boost: 1.8, crowd: 1.12, set: 2 },
  { id: 'bridge',  text: 'The bridge is closed: far fewer shoppers', types: [], boost: 1, crowd: 0.55, set: 2 },
  { id: 'wedding', text: 'Big wedding: cakes, honey and grapes please', types: ['cake', 'honey', 'grape', 'jam', 'milk'], boost: 1.8, crowd: 1.1, set: 2 },
];
/** Goods in the news sell for a little more by themselves, and shoppers accept a higher price: `star` extra stars. */
export const NEWS_WANT = { price: 1.12, star: 2, crowd: 1 };
/** Extra crates ordered for a news day: how many items per farm, at most per product, and what share of the price they cost. */
export const STOCK = { items: 40, each: 24, cost: 0.36 };
export const NEWS_CHANCE = 0.55;

/* ------------------------------------------------------------------- bank */

export const BANK = {
  /** What is owed on the first farm, and over how many weeks. */
  start: { owed: 20400, weeks: 12 },
  /** Price of the second, third and fourth farm. */
  farms: [0, 57000, 92000, 132000],
  small: { name: 'Small loan', down: 0.5, fee: 0.08, weeks: 6 },
  large: { name: 'Large loan', down: 0.2, fee: 0.2, weeks: 8 },
  lateFee: 0.06,
  buyBack: 0.65,
  early: 1.06,           // each dollar paid early clears this much
  longer: 6,             // extra weeks when the first farm cannot keep up
};
/** Prices and building costs by the order in which farms are opened. */
export const FARM_K = [1, 1.25, 1.5, 1.8];
/** Extra bank pressure for each new valley. */
export const VALLEY_PAY = 0.2;
/** Which farms lie where. Later valleys start on different land. */
export const LANDS = [[0, 1, 2, 3], [1, 2, 0, 3], [2, 0, 3, 1], [3, 1, 0, 2]];
