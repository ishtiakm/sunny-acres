// The journey: every state with its farm. This file is data only.
// The order here is the order of the levels: Iowa is level 1, Florida is level 2.
// To add a state, copy a block, give it a new id and a place on the map, and remove `soon`.
//
// Farm:   `order` is the order of the shelves. Positions are measured on one farm (see SLOTS in world.js).
//         `pads` are building sites with a fixed place. `needs` is what must stand first, `shops` how many of the
//         state's `main` buildings, and `free` sites do not count for `sites`, the number of sites that show at once.
//         `event` is the big celebration of the state. `opens` says when the state can be played.
//         `kind` of a crop picks its upgrades in rules.js, `name` is what people call the place.
// `next`  marks states that come back in the next part of version 4. Their old levels are kept here until then.

const M1 = [840, 200], M2 = [1300, 200], B = [660, 690], C = [350, 420], PEN = [316, 690];
/** Tables 3 to 10 of the restaurant. The first two come with the terrace. */
const TABLES = [[3728, 500], [4408, 500], [3728, 665], [3955, 665], [4181, 665], [4408, 665], [3728, 830], [4408, 830]];
const BAKERY = ['#ffe6bb', '#b5533d', '#ea6a55'];

export const STATES = [
  {
    id: 'iowa', name: 'Iowa', farm: 'Rose\'s First Stand', theme: 'spring', money: 0, tune: 0,
    crops: { wheat: { slot: 'A', grow: 5 }, tomato: { slot: 'B', grow: 6.5 }, apple: { slot: 'D', grow: 8 } },
    prices: { wheat: 3, bread: 6, tomato: 5, egg: 5, milk: 7, pizza: 14, apple: 7, pie: 17, cake: 22 },
    order: ['wheat', 'bread', 'tomato', 'egg', 'milk', 'pizza', 'apple', 'pie', 'cake'],
    machines: {
      bakery: { name: 'Bakery', kind: 'house', slot: 'M1', needs: ['wheat'], makes: 'bread', rate: 1.5, look: BAKERY },
      coop: { name: 'Chicken coop', kind: 'coop', slot: 'COOP', needs: ['wheat'], makes: 'egg', rate: 1.8 },
      cow: { name: 'Cows', kind: 'cow', slot: 'PEN', needs: ['wheat'], makes: 'milk', rate: 2.2 },
      pizza: { name: 'Pizza oven', kind: 'house', slot: 'M2', needs: ['wheat', 'tomato'], makes: 'pizza', rate: 2.4, look: ['#fff1d8', '#7d4a2e', '#4fa556'] },
      pie: { name: 'Pie shop', kind: 'house', slot: 'M3', needs: ['apple', 'wheat'], makes: 'pie', rate: 2.6, look: ['#ffe9c4', '#8a4a26', '#e0842e'] },
      cake: { name: 'Cake shop', kind: 'house', slot: 'M4', needs: ['egg', 'milk'], makes: 'cake', rate: 2.8, look: ['#ffe4ec', '#a8577e', '#f08fb4'] },
    },
    sites: 3, main: ['pizza', 'pie', 'cake'],
    pads: [
      { id: 'bakery', label: 'Light the oven', cost: 18, at: [840, 300], icon: 'bread', needs: [], level: 1 },
      { id: 'sign', label: 'Roadside sign', cost: 45, at: [1690, 590], icon: 'news', needs: ['bakery'], level: 1, free: true },
      { id: 'tomato', label: 'Tomato field', cost: 60, at: B, icon: 'tomato', needs: ['bakery'] },
      { id: 'coop', label: 'Chicken coop', cost: 120, at: [316, 420], icon: 'egg', needs: ['bakery'] },
      { id: 'cow', label: 'Cows', cost: 200, at: PEN, icon: 'milk', needs: ['bakery'] },
      { id: 'pizza', label: 'Rose\'s pizza oven', cost: 400, at: [1300, 300], icon: 'pizza', needs: ['tomato'] },
      { id: 'field', label: 'Rose\'s back field', cost: 1200, at: [1775, 800], icon: 'plot', needs: ['pizza', 'coop', 'cow'] },
      { id: 'windmill', label: 'Windmill', cost: 2000, at: [494, 268], icon: 'wheat', needs: ['pizza', 'coop', 'cow'] },
      { id: 'apple', label: 'Apple orchard', cost: 450, at: [2250, 965], icon: 'apple', needs: ['field'] },
      { id: 'pie', label: 'Rose\'s pie shop', cost: 1500, at: [2310, 818], icon: 'pie', needs: ['apple'] },
      { id: 'cake', label: 'Rose\'s cake shop', cost: 2800, at: [700, 1026], icon: 'cake', needs: ['field'] },
      { id: 'meadow', label: 'Fair entrance', cost: 4000, was: 5000, at: [1150, 1450], icon: 'flag', needs: [], shops: 2, free: true },
    ],
    event: { name: 'County fair', crowd: 1.9 },
    card: { title: 'Greetings from Iowa', text: 'The blue ribbon hangs above the oven again.' },
  },
  {
    id: 'florida', name: 'Florida', farm: 'Irrfan\'s pier', theme: 'beach', money: 0, tune: 2, fresh: true,
    // Level 2 opens when the farm in Iowa runs by itself (see `aims` in story.js).
    opens: (farms) => !!farms.iowa?.story?.alone,
    crops: {
      fish: { slot: 'A', grow: 5, kind: 'pond', name: 'Fish pond' }, lime: { slot: 'B', grow: 5, name: 'Lime trees' }, shrimp: { slot: 'C', grow: 6.5, kind: 'shallow', name: 'Shrimp pond' },
      coconut: { slot: 'D', grow: 8, kind: 'grove', name: 'Coconut palms' }, spice: { slot: 'E', grow: 7, name: 'Spice garden' }, crab: { slot: 'TRAPS', grow: 7.2, kind: 'traps', name: 'Crab traps' },
    },
    prices: { fish: 5, lime: 4, grill: 16, shrimp: 8, coconut: 7, crab: 10, spice: 6 },
    order: ['fish', 'lime', 'grill', 'shrimp', 'crab', 'coconut', 'spice'],
    // What the storehouse keeps for the restaurant.
    raw: ['fish', 'lime', 'shrimp', 'crab', 'coconut', 'spice'],
    machines: {
      grill: { name: 'Rosa\'s old grill', kind: 'house', slot: 'M1', needs: ['fish', 'lime'], makes: 'grill', rate: 2.2, look: ['#fff1d8', '#7d4a2e', '#f08a3c'], hut: ['#7a4a34', '#a3694a', '#b9522f', '#e07a45'] },
      rgrill: { name: 'The restaurant grill', kind: 'kitchen', slot: 'K1', needs: ['fish', 'lime'], makes: 'fishplate', rate: 2.2, look: ['#fff1d8', '#7d4a2e', '#f08a3c'], hut: ['#7a4a34', '#a3694a', '#c98a2e', '#eab54a'] },
      shack: { name: 'The shrimp shack', kind: 'kitchen', slot: 'K2', needs: ['shrimp', 'coconut'], makes: 'cshrimp', rate: 2.6, look: ['#e6f6f4', '#2f7f96', '#ff8f73'], hut: ['#4f8f96', '#7fc2c6', '#d9694f', '#ff9a80'] },
      crabhouse: { name: 'The crab kitchen', kind: 'kitchen', slot: 'K3', needs: ['crab', 'spice'], makes: 'scrab', rate: 2.8, look: ['#ffe9d2', '#a03c1c', '#e8503f'], hut: ['#8a3a2c', '#c25a40', '#3f3a44', '#5f5866'], flames: true },
      dock: { name: 'Rosa\'s boat', kind: 'dock', slot: 'DOCK', needs: [], makes: 'boat' },
      ice: { name: 'Ice house', kind: 'ice', slot: 'ICE', needs: [], makes: 'ice' },
      store: { name: 'The storehouse', kind: 'store', slot: 'STORE', needs: [], makes: 'store' },
      drinks: { name: 'The drinks machine', kind: 'drinks', slot: 'BAR', needs: ['lime', 'coconut'], makes: 'cooler', rate: 3.4 },
      platter: { name: 'Irrfan\'s platter', kind: 'platter', slot: 'FIRE', needs: ['fish', 'shrimp', 'crab'], makes: 'platter', rate: 4.5 },
    },
    // The restaurant to the right of the garden, with a kitchen yard of its own. Its dishes are only on the menu, not in the market.
    terrace: true, menu: { fishplate: 26, cshrimp: 40, scrab: 46, cooler: 10, platter: 75 },
    // At noon everybody wants something to take away. The evening belongs to the tables.
    rush: { base: 0.45, peaks: [[0.32, 1.2, 0.11], [0.66, 0.5, 0.08]] },
    sites: 3, main: ['rgrill', 'shack', 'crabhouse'],
    // Nothing stands across the road here. The lighthouse stands in the sea, and the beach goes on behind the garden for the rides and gifts.
    beach: { right: 5556, gifts: [[78, 590], [5376, 420], [5376, 740]] },
    pads: [
      { id: 'lime', label: 'Lime trees', cost: 20, at: B, icon: 'lime', needs: [] },
      { id: 'grill', label: 'Rosa\'s old grill', cost: 45, at: [840, 300], icon: 'grill', needs: ['lime'] },
      { id: 'shrimp', label: 'Shrimp pond', cost: 110, at: C, icon: 'shrimp', needs: ['grill'] },
      { id: 'ice', label: 'Ice house', cost: 550, at: [650, 975], icon: 'ice', needs: ['shrimp'] },
      { id: 'field', label: 'The old garden', cost: 1600, at: [1775, 750], icon: 'plot', needs: ['shrimp'] },
      { id: 'crab', label: 'Crab traps', cost: 480, at: [470, 950], icon: 'crab', needs: ['shrimp'] },
      { id: 'coconut', label: 'Coconut palms', cost: 600, was: 350, at: [2250, 965], icon: 'coconut', needs: ['field'] },
      { id: 'spice', label: 'Spice garden', cost: 900, was: 450, at: [2250, 745], icon: 'spice', needs: ['field'] },
      { id: 'dock', label: 'Rosa\'s boat', cost: 1300, at: [440, 800], icon: 'boat', needs: ['crab'] },
      // The way to the restaurant: first the storehouse, then somebody who runs the market. `ready` waits until the board of the storehouse is full.
      // `holds`: it can be paid for at any time, and is built when that is there. `groups`: happy groups at the last table come first.
      { id: 'store', label: 'The storehouse', cost: 900, at: [2720, 420], icon: 'store', needs: ['crab', 'coconut', 'spice'], free: true },
      { id: 'manager', label: 'A manager', cost: 1500, at: [2720, 590], icon: 'manager', needs: ['store'], ready: true, free: true },
      // The restaurant. These squares never push another one away.
      { id: 'terrace', label: 'The old beach terrace', cost: 2400, at: [4068, 610], icon: 'table', needs: ['store'], holds: 'manager', free: true },
      { id: 'shack', label: 'The shrimp shack', cost: 950, at: [3210, 400], icon: 'cshrimp', needs: ['terrace'], free: true },
      { id: 'crabhouse', label: 'The crab kitchen', cost: 2400, at: [3470, 400], icon: 'scrab', needs: ['shack'], free: true },
      ...[[700, 400], [950, 600], [1200, 800], [1500, 1000], [1800, 1300], [2100, 1600], [2500, 2000], [2900, 2400]].map(([cost, was], i) => ({ id: `table${i + 3}`, label: `Table ${i + 3}`, cost, was, at: TABLES[i], icon: 'table', needs: [i ? `table${i + 2}` : 'terrace'], groups: true, free: true })),
      { id: 'drinks', label: 'The drinks machine', cost: 900, at: [4090, 392], icon: 'cooler', needs: ['terrace'], free: true },
      { id: 'platter', label: 'Irrfan\'s platter', cost: 7000, at: [4368, 392], icon: 'platter', needs: ['terrace'], shops: 3, free: true },
      { id: 'square', label: 'The festival square', cost: 9000, at: [4408, 1000], icon: 'flag', needs: ['table6'], shops: 3, free: true },
    ],
    event: { name: 'Seafood festival', crowd: 1.9 },
    card: { title: 'Sunshine from Florida', text: 'The hotel windows shine on the water again.' },
  },
  {
    id: 'texas', name: 'Texas', next: true, farm: 'Lone Star Ranch', theme: 'summer', money: 300, tune: 1, bring: 2, gifts: ['oven', 'bell', 'boots'],
    crops: { corn: { slot: 'A', grow: 5 }, chili: { grow: 7, cost: 190, info: 'Grows chili peppers', down: 'Needs someone to pick' } },
    prices: { corn: 4, tortilla: 9, milk: 9, cheese: 17, chili: 8 },
    order: ['corn', 'tortilla', 'milk', 'cheese', 'chili'],
    machines: {
      tortillas: { name: 'Tortilla kitchen', kind: 'house', needs: ['corn'], makes: 'tortilla', rate: 1.7, look: ['#ffe9b8', '#b8652e', '#e9a13b'], cost: 160, info: 'Turns corn into tortillas', down: 'Uses a lot of corn' },
      cow: { name: 'Cattle pen', kind: 'cow', needs: ['corn'], makes: 'milk', rate: 2.1, cost: 200, info: 'Cows eat corn and give milk', down: 'Uses a lot of corn', yard: true },
      dairy: { name: 'Cheese dairy', kind: 'house', needs: ['milk'], makes: 'cheese', rate: 2.6, look: ['#fff3cf', '#7f6a4a', '#f0c04a'], cost: 230, info: 'Turns milk into cheese', down: 'Useless without cows', needsKey: 'cow' },
    },
    lots: [
      { id: 'L1', at: M1, kitchen: true, level: 1 }, { id: 'L2', at: B, level: 2 }, { id: 'L3', at: PEN, yard: true, level: 2 }, { id: 'L4', at: M2, kitchen: true, level: 2 }, { id: 'L5', at: C, yard: true, level: 4 },
    ],
    first: { L1: 'tortillas' }, perks: ['billboard', 'windmill', 'bunkhouse', 'ponies'],
    levels: [
      { name: 'A ranch without cows', goal: { k: 'sell', type: 'tortilla', n: 100 }, pay: [[2, 110]], extra: { k: 'days', n: 4 }, crowd: 1.05, want: { tortilla: 1.6 },
        before: [['rose', 'Texas! Here your workers get a wage every evening, so choose them well.'], ['penny', 'The first payment is a small one. They will grow.']],
        after: [['rose', 'The ranch is awake again. Now it needs more than one kitchen.']] },
      { name: 'Empty plots', goal: { k: 'earn', n: 2200 }, bring: ['bus', 'crop'], pay: [[2, 200], [4, 300]], extra: { k: 'kids', n: 15 }, crowd: 1.15,
        before: [['rose', 'There is room for a few buildings, but not for all of them. What kind of ranch will it be?']],
        after: [['grubb', 'I bought the land next door. You will never grow bigger than this.']] },
      { name: 'The big blue sign', goal: { k: 'serve', n: 200 }, pay: [[2, 480], [4, 620]], extra: { k: 'earn', n: 3700 }, crowd: 1.25,
        before: [['grubb', 'My new sign is as tall as a church. All your shoppers will come to me.'], ['rose', 'A sign cannot smile at anybody. Look after people and they will stay.']],
        after: [['rose', 'They drove past his sign and came to you.']] },
      { name: 'The last plot', goal: { k: 'earn', n: 4700 }, pay: [[2, 700], [4, 860]], extra: { k: 'lost', n: 12 }, crowd: 1.35,
        before: [['penny', 'Mr. Grubb could not pay for his land. One plot is yours now.'], ['rose', 'The rodeo is coming. Make this ranch strong.']],
        after: [['rose', 'You run this ranch better than I ever did.']] },
      { name: 'The rodeo weekend', goal: { k: 'event', n: 185 }, pay: [[2, 900]], extra: { k: 'lost', n: 20 }, crowd: 1.35, event: { from: 3, days: 2, length: 1.2, crowd: 1.7, name: 'Rodeo weekend' },
        before: [['rose', 'Two days of rodeo, and the whole of Texas is hungry. Are you ready?']],
        after: [['rose', 'They are still dancing! The Texas page of my album is full again.'], ['grubb', 'You cannot win at sea. Nobody beats my frozen fish.']] },
    ],
    card: { title: 'Howdy from Texas', text: 'The whole rodeo ate at our stand.' },
  },
  { id: 'california', name: 'California', soon: true },
  { id: 'alaska', name: 'Alaska', soon: true },
  { id: 'newyork', name: 'New York', soon: true },
];

/** Plain names for goods, used in sentences. */
export const GOODS = {
  wheat: 'wheat', bread: 'bread', tomato: 'tomatoes', milk: 'milk', apple: 'apples', egg: 'eggs', pizza: 'pizza', pie: 'pies', cake: 'cakes', corn: 'corn', tortilla: 'tortillas', cheese: 'cheese', chili: 'chilies',
  orange: 'oranges', juice: 'juice', fish: 'fish', grill: 'grilled fish', fishplate: 'fish plates', store: 'the storehouse', lime: 'limes', shrimp: 'shrimp', coconut: 'coconuts', spice: 'spices', crab: 'crabs', cshrimp: 'coconut shrimp', scrab: 'spicy crab', cooler: 'lime coolers', platter: 'platters', boat: 'the boat', ice: 'ice',
};
/** 'Tomato' for 'tomatoes': used in names such as 'Tomato field'. */
export const single = (t) => { const n = t === 'chili' ? 'chili' : GOODS[t]; return (n[0].toUpperCase() + n.slice(1)).replace(/oes$/, 'o').replace(/s$/, ''); };
