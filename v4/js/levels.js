// The journey: every state with its farm, its story and its levels. This file is data only.
// To add a state, copy a block, give it a new id and a place on the map, and remove `soon`.
//
// Farm:   `order` is the order of the shelves. Positions are measured on one farm (see SLOTS in world.js).
//         `pads` are building sites with a fixed place, `lots` are empty plots where the player chooses.
// Level:  `goal` and `extra` are { k, n, type }. Goals: sell, serve, earn, contracts, event.
//         Extras: days, lost, cash, sell, up, kids. `steps` are the two marks on the way to the goal (thirds when
//         left out), and `bring` names the surprise that each of them brings: bus, crop or merchant. `pay` lists [day, amount]. `crowd` scales the number of shoppers.
//         `event` turns some days into a big celebration. `want` makes some goods more popular.
// Story:  at most two bubbles before and two after a level, two short sentences each.

const M1 = [840, 200], M2 = [1300, 200], B = [660, 690], C = [350, 420], PEN = [316, 690];
const BAKERY = ['#ffe6bb', '#b5533d', '#ea6a55'];

export const STATES = [
  {
    id: 'iowa', name: 'Iowa', farm: 'Rose\'s First Stand', theme: 'spring', money: 0, tune: 0,
    crops: { wheat: { slot: 'A', grow: 5 }, tomato: { slot: 'B', grow: 6.5 }, apple: { slot: 'C', grow: 9 } },
    prices: { wheat: 3, bread: 6, tomato: 5, milk: 7, apple: 7 },
    order: ['wheat', 'bread', 'tomato', 'milk', 'apple'],
    machines: {
      bakery: { name: 'Bakery', kind: 'house', slot: 'M1', needs: ['wheat'], makes: 'bread', rate: 1.5, look: BAKERY },
      cow: { name: 'Cow pen', kind: 'cow', slot: 'PEN', needs: ['wheat'], makes: 'milk', rate: 2.2 },
    },
    pads: [
      { id: 'bakery', label: 'Bakery',        cost: 18,  at: M1,  icon: 'bread',  needs: [], level: 1 },
      { id: 'sign',   label: 'Roadside sign', cost: 30,  at: [1650, 590], icon: 'news', needs: ['bakery'], level: 1 },
      { id: 'tomato', label: 'Tomato field',  cost: 60,  at: B,   icon: 'tomato', needs: ['bakery'], level: 3 },
      { id: 'cow',    label: 'Cow pen',       cost: 110, at: PEN, icon: 'milk',   needs: ['tomato'], level: 4 },
      { id: 'apple',  label: 'Apple orchard', cost: 130, at: C,   icon: 'apple',  needs: ['cow'], level: 5 },
    ],
    levels: [
      { name: 'The old stand', goal: { k: 'sell', type: 'bread', n: 28 }, pay: [[1, 40]], extra: { k: 'days', n: 3 }, crowd: 0.58, guided: true, want: { bread: 1.1 },
        before: [['rose', 'Welcome to Iowa, dear! My very first stand stood right here.']],
        after: [['rose', 'Fresh bread in Iowa again! I can smell it from my kitchen.'], ['grubb', 'What a cute little stand. MegaMart will buy it for ten dollars.']] },
      { name: 'The bread rush', goal: { k: 'sell', type: 'bread', n: 150 }, steps: [40, 90], bring: ['bus', 'merchant'], pay: [[2, 80]], extra: { k: 'kids', n: 15 }, crowd: 1.1, want: { bread: 2.2 },
        before: [['rose', 'The whole town is talking about your bread. One oven will not be enough!']],
        after: [['rose', 'You did not sell to Mr. Grubb. Good! I never did either.']] },
      { name: 'Tomato season', goal: { k: 'sell', type: 'tomato', n: 115 }, bring: ['crop', 'merchant'], pay: [[2, 120]], extra: { k: 'up', n: 3 }, crowd: 1, want: { tomato: 1.5 },
        before: [['grubb', 'My tomatoes last three months. They taste of nothing, but who cares?'], ['rose', 'Your shoppers care, dear. Plant some real ones.']],
        after: [['rose', 'Did you see his face? Nobody buys tomatoes at MegaMart now.']] },
      { name: 'Milk for the town', goal: { k: 'sell', type: 'milk', n: 120 }, bring: ['bus', 'crop'], pay: [[3, 420]], extra: { k: 'lost', n: 15 }, crowd: 1, want: { milk: 1.6 },
        before: [['rose', 'The school needs fresh milk. We need cows, and somebody at the register.']],
        after: [['grubb', 'Hmpf. The county fair will show who feeds Iowa.'], ['rose', 'The winner gets the blue ribbon. I won it once, long ago.']] },
      { name: 'The county fair', goal: { k: 'event', n: 105 }, pay: [[2, 750]], extra: { k: 'sell', type: 'apple', n: 50 }, crowd: 1, event: { from: 3, days: 1, length: 2, crowd: 1.9, name: 'County fair' },
        before: [['rose', 'The fair comes in two days, and all of Iowa with it. Fill the shelves and make things bigger!']],
        after: [['rose', 'The blue ribbon! Iowa has its stand back, and I have my first postcard.'], ['grubb', 'Beginner\'s luck. In Texas nobody will help you.']] },
    ],
    card: { title: 'Greetings from Iowa', text: 'The blue ribbon hangs above the oven again.' },
  },
  {
    id: 'texas', name: 'Texas', farm: 'Lone Star Ranch', theme: 'summer', money: 300, tune: 1, bring: 2, gifts: ['oven', 'bell', 'boots'],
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
  {
    id: 'florida', name: 'Florida', farm: 'Rose\'s Pier', theme: 'beach', money: 260, tune: 2, bring: 2, gifts: ['seeds', 'basket', 'horn'],
    crops: { orange: { slot: 'A', grow: 6 }, lime: { slot: 'C', grow: 8 } },
    prices: { orange: 6, juice: 13, fish: 10, grill: 22, lime: 10 },
    order: ['orange', 'fish', 'juice', 'grill', 'lime'],
    machines: {
      juicery: { name: 'Juice bar', kind: 'house', slot: 'M1', needs: ['orange'], makes: 'juice', rate: 1.9, look: ['#fff0d2', '#c96f1e', '#f59a35'] },
      dock: { name: 'Fishing dock', kind: 'dock', slot: 'DOCK', needs: [], makes: 'fish', rate: 2 },
      grill: { name: 'Seafood grill', kind: 'house', slot: 'M2', needs: ['fish'], makes: 'grill', rate: 2.6, look: ['#e6f4f5', '#2f7f96', '#f06a55'] },
    },
    pads: [
      { id: 'juicery', label: 'Juice bar',     cost: 180, at: M1, icon: 'juice', needs: [], level: 1 },
      { id: 'ice',     label: 'Ice house',     cost: 220, at: [660, 720], icon: 'ice', needs: [], level: 2 },
      { id: 'lime',    label: 'Lime grove',    cost: 240, at: C,  icon: 'lime',  needs: ['juicery'], level: 3 },
      { id: 'grill',   label: 'Seafood grill', cost: 320, at: M2, icon: 'grill', needs: ['juicery'], level: 3 },
    ],
    start: ['dock'],
    levels: [
      { name: 'The old pier', goal: { k: 'sell', type: 'fish', n: 95 }, pay: [[2, 140]], extra: { k: 'days', n: 4 }, crowd: 1, want: { fish: 1.5 }, weather: ['calm', 'storm', 'wind', 'calm', 'storm', 'wind'],
        before: [['rose', 'Florida! My boat is old, but she still floats. Every day you decide how far she goes.']],
        after: [['grubb', 'Fresh fish? My fish has been frozen since spring.'], ['rose', 'And it tastes like it.']] },
      { name: 'Storm watch', goal: { k: 'earn', n: 3300 }, bring: ['bus'], pay: [[2, 380], [4, 740]], extra: { k: 'kids', n: 20 }, crowd: 1.15,
        before: [['rose', 'The weather changes everything here. We always know it one day before.']],
        after: [['rose', 'You read the sky like a real sailor.']] },
      { name: 'Hotel Rosa', goal: { k: 'contracts', n: 3 }, pay: [[2, 880], [4, 1200]], extra: { k: 'earn', n: 6000 }, crowd: 1.2,
        before: [['grubb', 'The big hotels order from MegaMart. They always have.'], ['rose', 'Then make them a better offer. But promise only what you can bring.']],
        after: [['rose', 'Hotel Rosa has changed its menu. Your name is on it!']] },
      { name: 'Smoke over the beach', goal: { k: 'sell', type: 'grill', n: 115 }, pay: [[2, 800], [4, 980]], extra: { k: 'contracts', n: 1 }, crowd: 1.25, want: { grill: 1.6 },
        before: [['rose', 'The old grill is my favorite. One smell of it and the whole beach comes running.']],
        after: [['penny', 'A big storm is coming, just before the festival. Please be careful.']] },
      { name: 'The seafood festival', goal: { k: 'event', n: 180 }, pay: [[2, 1000]], extra: { k: 'sell', type: 'fish', n: 90 }, crowd: 1.2, weather: ['wind', 'storm', 'calm', 'hot', 'calm'], event: { from: 3, days: 2, length: 1.2, crowd: 1.65, name: 'Seafood festival' },
        before: [['rose', 'First the storm, then the festival. Get ready while the wind blows!']],
        after: [['grubb', 'I tried your grilled fish. Please do not tell anybody.'], ['rose', 'Three states are smiling again, dear. The road goes on!']] },
    ],
    card: { title: 'Sunshine from Florida', text: 'After the storm, the whole beach danced.' },
  },
  { id: 'california', name: 'California', soon: true },
  { id: 'alaska', name: 'Alaska', soon: true },
  { id: 'newyork', name: 'New York', soon: true },
];

export const LEVELS = STATES.flatMap((s, si) => (s.levels || []).map((l, i) => ({ ...l, state: si, n: i + 1, abs: si * 5 + i + 1, key: `${s.id}${i + 1}` })));
export const levelAt = (key) => LEVELS.find((l) => l.key === key);

/** Plain names for goods, used in sentences. */
export const GOODS = {
  wheat: 'wheat', bread: 'bread', tomato: 'tomatoes', milk: 'milk', apple: 'apples', corn: 'corn', tortilla: 'tortillas', cheese: 'cheese', chili: 'chilies',
  orange: 'oranges', juice: 'juice', fish: 'fish', grill: 'grilled fish', lime: 'limes',
};
/** 'Tomato' for 'tomatoes': used in names such as 'Tomato field'. */
export const single = (t) => { const n = t === 'chili' ? 'chili' : GOODS[t]; return (n[0].toUpperCase() + n.slice(1)).replace(/oes$/, 'o').replace(/s$/, ''); };
