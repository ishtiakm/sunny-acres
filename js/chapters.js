// The campaign: four farms, what can be built on each, their goals, prices and story letters.
// Positions are relative to the left edge of the farm. This file is data only.

/** Player upgrades apply everywhere. */
export const UPGRADES = {
  speed:   { name: 'Move speed',     base: 30, mult: 1.9, max: 8,  info: (l) => `${100 + l * 9}%` },
  carry:   { name: 'Carry capacity', base: 35, mult: 1.8, max: 12, info: (l) => `${6 + l * 2} items` },
  harvest: { name: 'Picking speed',  base: 30, mult: 1.9, max: 8,  info: (l) => `${100 + l * 25}%` },
  helper:  { name: 'Helper speed',   base: 60, mult: 1.9, max: 10, info: (l) => `${100 + l * 14}%, carry ${4 + l}` },
};

/** Farm upgrades are bought per farm; costs are multiplied by the farm's `k`. */
export const FARM_UPGRADES = {
  workers:  { name: 'Farm workers',    base: 160, mult: 1.6, max: 8, info: (l) => `${l} farmer${l === 1 ? '' : 's'}` },
  shelves:  { name: 'Bigger shelves',  base: 120, mult: 2.1, max: 4, info: (l) => `${10 + l * 5} per shelf` },
  fields:   { name: 'Bigger fields',   base: 160, mult: 2.2, max: 3, info: (l) => `${[6, 8, 12, 15][l]} crops per field` },
  machines: { name: 'Faster machines', base: 160, mult: 2.1, max: 4, info: (l) => `${100 + l * 35}%` },
  ads:      { name: 'More shoppers',   base: 200, mult: 2.1, max: 4, info: (l) => `${100 + l * 30}%` },
};

const nice = (n) => { const p = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return Math.max(5, Math.round(n / p) * p); };
export const upgradeCost = (id, lvl) => nice(UPGRADES[id].base * UPGRADES[id].mult ** lvl);
export const farmCost = (id, lvl, k) => nice(FARM_UPGRADES[id].base * k * FARM_UPGRADES[id].mult ** (id === 'workers' ? Math.max(0, lvl - 1) : lvl));

const FARMER_AT = [660, 900], CASHIER_AT = [1010, 900], SPECIAL_AT = [1650, 590], DEED_AT = [1772, 590];
const M1 = [840, 200], M2 = [1300, 200], B = [660, 690], C = [350, 420], PEN = [316, 690];

export const FARMS = [
  {
    id: 'home', name: 'Rosewood Farm', k: 1, theme: 'spring',
    prices: { wheat: 5, bread: 14, tomato: 9, milk: 18, apple: 24 },
    order: ['wheat', 'bread', 'tomato', 'milk', 'apple'],
    plots: { wheat: { slot: 'A', grow: 5 }, tomato: { slot: 'B', grow: 6.5 }, apple: { slot: 'C', grow: 9 } },
    machines: {
      bakery: { kind: 'house', slot: 'M1', needs: ['wheat'], makes: 'bread', rate: 1.5, look: ['#ffe6bb', '#b5533d', '#ea6a55'] },
      cow: { kind: 'cow', slot: 'PEN', needs: ['wheat'], makes: 'milk', rate: 2.2, slow: 6 },
    },
    pads: [
      { id: 'bakery',  label: 'Bakery',             cost: 40,   at: M1,         icon: 'bread',   needs: [] },
      { id: 'tomato',  label: 'Tomato Plot',        cost: 80,   at: B,          icon: 'tomato',  needs: ['bakery'] },
      { id: 'farmer',  label: 'Hire Farmer Helper', cost: 120,  at: FARMER_AT,  icon: 'farmer',  needs: ['bakery'] },
      { id: 'cashier', label: 'Hire Cashier',       cost: 150,  at: CASHIER_AT, icon: 'cashier', needs: ['tomato'] },
      { id: 'cow',     label: 'Cow Pen',            cost: 250,  at: PEN,        icon: 'milk',    needs: ['tomato'] },
      { id: 'apple',   label: 'Apple Orchard',      cost: 450,  at: C,          icon: 'apple',   needs: ['cow'] },
      { id: 'manager', label: 'Hire Manager',       cost: 700,  at: CASHIER_AT, icon: 'manager', needs: ['cashier', 'farmer', 'apple'] },
      { id: 'deed',    label: 'Buy Sunrise Ranch',  cost: 1500, at: DEED_AT,    icon: 'deed',    needs: ['manager'] },
    ],
    goals: [
      { text: 'Build the bakery', build: 'bakery' },
      { text: 'Hire a farmer to help you', build: 'farmer' },
      { text: 'Plant tomatoes, then hire a cashier', build: 'cashier' },
      { text: 'Grow your crew to 2 farmers', up: 'workers', n: 2 },
      { text: 'Order bigger shelves', up: 'shelves', n: 1 },
      { text: 'Open the cow pen and the orchard', build: 'apple' },
      { text: 'Serve 100 shoppers', stat: 'served', n: 100 },
      { text: 'Hire a manager so the farm runs itself', build: 'manager' },
      { text: 'Buy the deed to Sunrise Ranch', build: 'deed' },
    ],
    letter: {
      title: 'A letter from Grandma Rose',
      body: ['My dear, the farm is yours now. It is only a wheat patch and a market stall, but every great farm started that way.',
        'Learn the trade, find good people, and build it until it runs without you. Then come and see what else this valley has to offer.'],
      button: 'Start farming',
    },
  },
  {
    id: 'ranch', name: 'Sunrise Ranch', k: 6, theme: 'summer', challenge: 'trucks',
    prices: { corn: 20, egg: 40, popcorn: 48, carrot: 28, cake: 75 },
    order: ['corn', 'popcorn', 'egg', 'carrot', 'cake'],
    plots: { corn: { slot: 'A', grow: 5.5 }, carrot: { slot: 'B', grow: 6 } },
    machines: {
      coop: { kind: 'coop', slot: 'PEN', needs: ['corn'], makes: 'egg', rate: 1.8, slow: 5 },
      popper: { kind: 'house', slot: 'M1', needs: ['corn'], makes: 'popcorn', rate: 1.6, look: ['#fff1d6', '#c9452f', '#e8503f'] },
      cakes: { kind: 'house', slot: 'M2', needs: ['egg'], makes: 'cake', rate: 2.4, look: ['#ffe4ec', '#a8577e', '#f08fb4'] },
    },
    pads: [
      { id: 'coop',    label: 'Chicken Coop',      cost: 300,  at: PEN,        icon: 'egg',     needs: [] },
      { id: 'dock',    label: 'Truck Dock',        cost: 500,  at: [1365, 1010], icon: 'truck', needs: ['coop'] },
      { id: 'farmer',  label: 'Hire Farmer',       cost: 600,  at: FARMER_AT,  icon: 'farmer',  needs: ['coop'] },
      { id: 'popper',  label: 'Popcorn Kitchen',   cost: 900,  at: M1,         icon: 'popcorn', needs: ['coop'] },
      { id: 'cashier', label: 'Hire Cashier',      cost: 1000, at: CASHIER_AT, icon: 'cashier', needs: ['farmer'] },
      { id: 'carrot',  label: 'Carrot Field',      cost: 1500, at: B,          icon: 'carrot',  needs: ['popper'] },
      { id: 'cakes',   label: 'Cake Shop',         cost: 2800, at: M2,         icon: 'cake',    needs: ['carrot'] },
      { id: 'loader',  label: 'Train Dock Loaders', cost: 3000, at: SPECIAL_AT, icon: 'truck',  needs: ['dock', 'farmer', 'cakes'] },
      { id: 'manager', label: 'Hire Manager',      cost: 5000, at: CASHIER_AT, icon: 'manager', needs: ['cashier', 'loader'] },
      { id: 'deed',    label: 'Buy Berry Hills',   cost: 10000, at: DEED_AT,   icon: 'deed',    needs: ['manager'] },
    ],
    goals: [
      { text: 'Build the chicken coop', build: 'coop' },
      { text: 'Build the truck dock', build: 'dock' },
      { text: 'Fill a truck before it leaves', stat: 'trucks', n: 1 },
      { text: 'Hire a farmer and a cashier', build: 'cashier' },
      { text: 'Fill 4 trucks', stat: 'trucks', n: 4 },
      { text: 'Expand the ranch fields', up: 'fields', n: 1 },
      { text: 'Open the carrot field and cake shop', build: 'cakes' },
      { text: 'Train loaders so crews fill the trucks', build: 'loader' },
      { text: 'Hire a manager for the ranch', build: 'manager' },
      { text: 'Buy the deed to Berry Hills', build: 'deed' },
    ],
    letter: {
      title: 'Chapter 2: Sunrise Ranch',
      body: ['Rosewood runs itself now, and its earnings reach you wherever you are. I knew you could do it.',
        'The ranch next door is a different business. City grocers send trucks with big orders, and they will not wait. Fill a truck in time and they pay well over market price.'],
      button: 'See the ranch',
    },
  },
  {
    id: 'berry', name: 'Berry Hills', k: 22, theme: 'lush', challenge: 'drought',
    prices: { strawberry: 70, jam: 160, orange: 120, juice: 230, grape: 95 },
    order: ['strawberry', 'jam', 'orange', 'juice', 'grape'],
    plots: { strawberry: { slot: 'A', grow: 5.5 }, orange: { slot: 'C', grow: 8 }, grape: { slot: 'B', grow: 6.5 } },
    machines: {
      jammery: { kind: 'house', slot: 'M1', needs: ['strawberry'], makes: 'jam', rate: 1.8, look: ['#fde7e4', '#8e3b52', '#d9486a'] },
      juicery: { kind: 'house', slot: 'M2', needs: ['orange'], makes: 'juice', rate: 2, look: ['#fff0d2', '#c96f1e', '#f59a35'] },
    },
    well: 'PEN',
    pads: [
      { id: 'jammery',   label: 'Jam Kitchen',   cost: 2500,  at: M1,         icon: 'jam',       needs: [] },
      { id: 'farmer',    label: 'Hire Farmer',   cost: 2500,  at: FARMER_AT,  icon: 'farmer',    needs: ['jammery'] },
      { id: 'cashier',   label: 'Hire Cashier',  cost: 4000,  at: CASHIER_AT, icon: 'cashier',   needs: ['farmer'] },
      { id: 'grape',     label: 'Grape Vines',   cost: 6000,  at: B,          icon: 'grape',     needs: ['jammery'] },
      { id: 'orange',    label: 'Orange Grove',  cost: 9000,  at: C,          icon: 'orange',    needs: ['grape'] },
      { id: 'juicery',   label: 'Juice Bar',     cost: 13000, at: M2,         icon: 'juice',     needs: ['orange'] },
      { id: 'sprinkler', label: 'Sprinklers',    cost: 15000, at: SPECIAL_AT, icon: 'water',     needs: ['orange'] },
      { id: 'manager',   label: 'Hire Manager',  cost: 24000, at: CASHIER_AT, icon: 'manager',   needs: ['cashier', 'juicery', 'sprinkler'] },
      { id: 'deed',      label: 'Buy Golden Valley', cost: 45000, at: DEED_AT, icon: 'deed',     needs: ['manager'] },
    ],
    goals: [
      { text: 'Carry water from the well to dry crops', stat: 'watered', n: 2 },
      { text: 'Build the jam kitchen', build: 'jammery' },
      { text: 'Hire a farmer and a cashier', build: 'cashier' },
      { text: 'Water dry fields 8 times', stat: 'watered', n: 8 },
      { text: 'Plant the grapes and oranges', build: 'orange' },
      { text: 'Speed up your machines', up: 'machines', n: 1 },
      { text: 'Install sprinklers to beat the drought', build: 'sprinkler' },
      { text: 'Hire a manager for Berry Hills', build: 'manager' },
      { text: 'Buy the deed to Golden Valley', build: 'deed' },
    ],
    letter: {
      title: 'Chapter 3: Berry Hills',
      body: ['The grocers are talking about you in the city. Two farms, and both of them thriving!',
        'Berry Hills grows the sweetest fruit in the valley, but the rain has stopped. Dry fields do not grow. There is an old well by the grove: carry water to the crops until you can afford sprinklers.'],
      button: 'Head for the hills',
    },
  },
  {
    id: 'valley', name: 'Golden Valley', k: 70, theme: 'autumn', challenge: 'buses',
    prices: { pumpkin: 220, honey: 380, pie: 700, coffee: 300, latte: 560 },
    order: ['pumpkin', 'honey', 'pie', 'coffee', 'latte'],
    plots: { pumpkin: { slot: 'A', grow: 6 }, coffee: { slot: 'B', grow: 6.5 } },
    machines: {
      hives: { kind: 'hives', slot: 'PEN', needs: [], makes: 'honey', slow: 2.4 },
      pies: { kind: 'house', slot: 'M1', needs: ['pumpkin', 'honey'], makes: 'pie', rate: 2.2, look: ['#ffe9c4', '#8a4a26', '#e0842e'] },
      cafe: { kind: 'house', slot: 'M2', needs: ['coffee'], makes: 'latte', rate: 1.8, look: ['#f3e3d0', '#5d4034', '#9c6b4a'] },
    },
    pads: [
      { id: 'hives',    label: 'Beehives',       cost: 9000,   at: PEN,        icon: 'honey',    needs: [] },
      { id: 'farmer',   label: 'Hire Farmer',    cost: 9000,   at: FARMER_AT,  icon: 'farmer',   needs: ['hives'] },
      { id: 'cashier',  label: 'Hire Cashier',   cost: 14000,  at: CASHIER_AT, icon: 'cashier',  needs: ['farmer'] },
      { id: 'pies',     label: 'Pie Bakery',     cost: 20000,  at: M1,         icon: 'pie',      needs: ['hives'] },
      { id: 'coffee',   label: 'Coffee Field',   cost: 30000,  at: B,          icon: 'coffee',   needs: ['pies'] },
      { id: 'cafe',     label: 'Cafe',           cost: 45000,  at: M2,         icon: 'latte',    needs: ['coffee'] },
      { id: 'express',  label: 'Express Till',   cost: 50000,  at: SPECIAL_AT, icon: 'cash',     needs: ['cashier', 'coffee'] },
      { id: 'manager',  label: 'Hire Manager',   cost: 80000,  at: [1010, 900], icon: 'manager', needs: ['cafe', 'express'] },
      { id: 'monument', label: 'Golden Statue',  cost: 200000, at: C,          icon: 'trophy',   needs: ['manager'] },
    ],
    goals: [
      { text: 'Set up the beehives', build: 'hives' },
      { text: 'Please a full bus of shoppers', stat: 'buses', n: 1 },
      { text: 'Bake pies from pumpkins and honey', build: 'pies' },
      { text: 'Hire a farmer and a cashier', build: 'cashier' },
      { text: 'Please 4 buses', stat: 'buses', n: 4 },
      { text: 'Open the coffee field and cafe', build: 'cafe' },
      { text: 'Install the express till', build: 'express' },
      { text: 'Hire a manager for the valley', build: 'manager' },
      { text: 'Raise the golden statue', build: 'monument' },
    ],
    letter: {
      title: 'Chapter 4: Golden Valley',
      body: ['One farm left, the grandest of them all. Every autumn the whole county comes here by the busload.',
        'Stock up before each bus arrives, because those shoppers are hungry and in a hurry. And try my pumpkin and honey pie: it takes two ingredients, and it won me a ribbon once.'],
      button: 'To the valley',
    },
  },
];

export const ENDING = {
  title: 'Farmer of the Year',
  body: ['You started with one wheat patch. Today four farms feed the whole valley, and every one of them runs on people you hired and trusted.',
    'The county has put your name on the golden statue. I could not be prouder. The farms are yours for as long as you like: keep growing them. With love, Grandma Rose.'],
  button: 'Keep farming',
};
