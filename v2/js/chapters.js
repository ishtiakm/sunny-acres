// The four farms: what grows there, what can be built, and what it looks like.
// Positions are relative to the left edge of the farm. Prices and costs are multiplied by the
// farm's place in the order (FARM_K in rules.js). This file is data only.

const SPECIAL_AT = [1650, 590], DOCK_AT = [1365, 1010];
const M1 = [840, 200], M2 = [1300, 200], B = [660, 690], C = [350, 420], PEN = [316, 690];

export const FARMS = [
  {
    id: 'home', name: 'Rosewood Farm', theme: 'spring',
    prices: { wheat: 6, bread: 15, tomato: 11, milk: 17, apple: 16 },
    order: ['wheat', 'bread', 'tomato', 'milk', 'apple'],
    plots: { wheat: { slot: 'A', grow: 10 }, tomato: { slot: 'B', grow: 24 }, apple: { slot: 'C', grow: 27 } },
    machines: {
      bakery: { name: 'Bakery', kind: 'house', slot: 'M1', needs: ['wheat'], makes: 'bread', rate: 6.6, look: ['#ffe6bb', '#b5533d', '#ea6a55'] },
      cow: { name: 'Cow pen', kind: 'cow', slot: 'PEN', needs: ['wheat'], makes: 'milk', rate: 7 },
    },
    pads: [
      { id: 'bakery', label: 'Bakery',        cost: 40,  at: M1,  icon: 'bread',  needs: [] },
      { id: 'tomato', label: 'Tomato field',  cost: 110, at: B,   icon: 'tomato', needs: ['bakery'] },
      { id: 'cow',    label: 'Cow pen',       cost: 320, at: PEN, icon: 'milk',   needs: ['tomato'] },
      { id: 'apple',  label: 'Apple orchard', cost: 480, at: C,   icon: 'apple',  needs: ['cow'] },
    ],
  },
  {
    id: 'ranch', name: 'Sunrise Ranch', theme: 'summer', challenge: 'trucks',
    prices: { corn: 7, egg: 13, popcorn: 15, carrot: 12, cake: 22 },
    order: ['corn', 'popcorn', 'egg', 'carrot', 'cake'],
    plots: { corn: { slot: 'A', grow: 10 }, carrot: { slot: 'B', grow: 23 } },
    machines: {
      coop: { name: 'Hen house', kind: 'coop', slot: 'PEN', needs: ['corn'], makes: 'egg', rate: 5 },
      popper: { name: 'Popcorn kitchen', kind: 'house', slot: 'M1', needs: ['corn'], makes: 'popcorn', rate: 6.6, look: ['#fff1d6', '#c9452f', '#e8503f'] },
      cakes: { name: 'Cake shop', kind: 'house', slot: 'M2', needs: ['egg'], makes: 'cake', rate: 7.4, look: ['#ffe4ec', '#a8577e', '#f08fb4'] },
    },
    pads: [
      { id: 'popper', label: 'Popcorn kitchen', cost: 150, at: M1,      icon: 'popcorn', needs: [] },
      { id: 'coop',   label: 'Hen house',       cost: 220, at: PEN,     icon: 'egg',     needs: ['popper'] },
      { id: 'carrot', label: 'Carrot field',    cost: 260, at: B,       icon: 'carrot',  needs: ['popper'] },
      { id: 'dock',   label: 'Truck dock',      cost: 300, at: DOCK_AT, icon: 'truck',   needs: ['coop'] },
      { id: 'cakes',  label: 'Cake shop',       cost: 420, at: M2,      icon: 'cake',    needs: ['coop'] },
    ],
  },
  {
    id: 'berry', name: 'Berry Hills', theme: 'lush', challenge: 'drought',
    prices: { strawberry: 9, jam: 17, orange: 12, juice: 19, grape: 13 },
    order: ['strawberry', 'jam', 'orange', 'juice', 'grape'],
    plots: { strawberry: { slot: 'A', grow: 13 }, orange: { slot: 'C', grow: 14 }, grape: { slot: 'B', grow: 24 } },
    machines: {
      jammery: { name: 'Jam kitchen', kind: 'house', slot: 'M1', needs: ['strawberry'], makes: 'jam', rate: 6.8, look: ['#fde7e4', '#8e3b52', '#d9486a'] },
      juicery: { name: 'Juice bar', kind: 'house', slot: 'M2', needs: ['orange'], makes: 'juice', rate: 7, look: ['#fff0d2', '#c96f1e', '#f59a35'] },
    },
    well: 'PEN',
    pads: [
      { id: 'jammery',   label: 'Jam kitchen',  cost: 150, at: M1,         icon: 'jam',    needs: [] },
      { id: 'grape',     label: 'Grape vines',  cost: 240, at: B,          icon: 'grape',  needs: ['jammery'] },
      { id: 'orange',    label: 'Orange grove', cost: 300, at: C,          icon: 'orange', needs: ['jammery'] },
      { id: 'juicery',   label: 'Juice bar',    cost: 420, at: M2,         icon: 'juice',  needs: ['orange'] },
      { id: 'sprinkler', label: 'Sprinklers',   cost: 650, at: SPECIAL_AT, icon: 'water',  needs: ['orange'] },
    ],
  },
  {
    id: 'valley', name: 'Golden Valley', theme: 'autumn', challenge: 'buses',
    prices: { pumpkin: 9, honey: 13, pie: 22, coffee: 11, latte: 17 },
    order: ['pumpkin', 'honey', 'pie', 'coffee', 'latte'],
    plots: { pumpkin: { slot: 'A', grow: 13 }, coffee: { slot: 'B', grow: 14 } },
    machines: {
      hives: { name: 'Beehives', kind: 'hives', slot: 'PEN', needs: [], makes: 'honey', rate: 4 },
      pies: { name: 'Pie bakery', kind: 'house', slot: 'M1', needs: ['pumpkin', 'honey'], makes: 'pie', rate: 7.4, look: ['#ffe9c4', '#8a4a26', '#e0842e'] },
      cafe: { name: 'Cafe', kind: 'house', slot: 'M2', needs: ['coffee'], makes: 'latte', rate: 6.8, look: ['#f3e3d0', '#5d4034', '#9c6b4a'] },
    },
    pads: [
      { id: 'hives',  label: 'Beehives',     cost: 160, at: PEN, icon: 'honey',  needs: [] },
      { id: 'coffee', label: 'Coffee field', cost: 240, at: B,   icon: 'coffee', needs: ['hives'] },
      { id: 'pies',   label: 'Pie bakery',   cost: 340, at: M1,  icon: 'pie',    needs: ['hives'] },
      { id: 'cafe',   label: 'Cafe',         cost: 420, at: M2,  icon: 'latte',  needs: ['coffee'] },
    ],
  },
];

/** Plain names for goods, used in sentences. */
export const GOODS = {
  wheat: 'wheat', bread: 'bread', tomato: 'tomatoes', milk: 'milk', apple: 'apples', corn: 'corn', egg: 'eggs', popcorn: 'popcorn', carrot: 'carrots', cake: 'cake',
  strawberry: 'strawberries', jam: 'jam', orange: 'oranges', juice: 'juice', grape: 'grapes', pumpkin: 'pumpkins', honey: 'honey', pie: 'pie', coffee: 'coffee', latte: 'latte', water: 'water',
};

/** 'Tomato' for 'tomatoes': used in names such as 'Tomato field'. */
export const single = (t) => { const n = GOODS[t]; return (n[0].toUpperCase() + n.slice(1)).replace(/oes$/, 'o').replace(/ies$/, 'y').replace(/s$/, ''); };
