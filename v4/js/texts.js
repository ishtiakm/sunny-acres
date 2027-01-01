// People, lessons in words, help and short lines. Everything here is short on purpose.

/** What Rose says when the group photo of the fair is taken. */
export const OPENING = { iowa: ['Closer together, everybody. Just like in the old photo!', 'Now smile. Twenty years is long enough!'], texas: ['Hats off, chins up. Say cheese!'], florida: ['Come here, Irrfan. Right under your name. I have something for you.', 'Everybody ready? Say fish!'] };
/** The very first minutes in each state. Each entry is a small talk: who says what. */
export const FIRST = { iowa: {
  start: [['rose', 'You came! This was my very first stand. It has been quiet for a long time.'], ['rose', 'Old Walter still waits here every morning. Shall we pick him some wheat?']],
  oven: [['rose', 'Smoke from my chimney! Oh, I missed that smell.']],
  photo: [['rose', 'I kept this photo all these years. That is my farm, back when the fair was still here.'], ['rose', 'Look! The bakery has its colors back.']],
  evening: [['rose', 'What a first day! Walk around a little. The evening lasts as long as you like.']],
}, florida: {
  start: [['rosa', 'You must be the new boy! I am Rosa. This was my pier for forty years. Here, take my old apron.'], ['rosa', 'Look, the fish are jumping! Shall we scoop some out, for the neighbors?']],
  oven: [['rosa', 'Fire! Mmm, I missed that smell. Fish and lime, that is all it needs.']],
  photo: [['rosa', 'That is my hotel. It was full of guests, every summer. Now the windows are dark, and I cannot do it alone any more.'], ['rosa', 'Here is the key, Irrfan. The pier is in your hands now. Every place you build lights one window.']],
  evening: [['rosa', 'Your first market! Did you hear them? They asked for "Irrfan\'s fish". Walk around a little, the evening is all yours.']],
} };
/** Around the county fair. */
export const FAIRTALK = { iowa: {
  name: 'The county fair',
  meadow: [['rose', 'Two of my old places are alive again! The county says yes to the fair.'], ['rose', 'Only the meadow across the road is still a jungle. There is a sign at the gate.']],
  ready: [['rose', 'The entrance stands! The fair comes with your next market. Look at the big sign.'], ['grubb', 'A fair? With homemade bread? MegaMart was not invited. I checked twice.']],
  won: [['grubb', 'I only came for the parking. And for four slices of bread.'], ['rose', 'A ribbon for you, and mine right next to it. I am so proud, dear.']],
  again: [['rose', 'Another fair, and I did not get sick on the wheel. Nearly.']],
  back: 'The fair is back in Iowa', plan: 'The fair opens with the next market!', again2: 'Hold the fair again', short: 'Fair', sign: 'Open the fair', where: 'Tonight, on your own land',
}, florida: {
  name: 'The seafood festival',
  second: [['rosa', 'Irrfan keeps looking at my old terrace. The best view in Florida, and nobody sits there. But a restaurant is always hungry.'], ['rosa', 'First show me that your market can fill this storehouse. Take your time, every piece counts.']],
  ready2: [['rosa', 'The board is full! Your market can feed a restaurant, too.'], ['rosa', 'Marisol from the harbor office would love to run it. Then you can open the restaurant.']],
  invite: [['rosa', 'Six tables and three kitchens! In my day that meant one thing: the seafood festival. We only need the old square back.']],
  ready: [['rosa', 'The square stands! The festival comes with your next market. Look at the big sign.'], ['grubb', 'A festival? With fresh fish? MegaMart has fish, too. It is in the freezer, since 2019.']],
  won: [['rosa', 'Forty years I was the captain here. The cap is yours now, Irrfan. Wear it crooked, like me.'], ['irrfan', 'And tomorrow we open again. Table four wants the usual.']],
  again: [['rosa', 'Another festival! I danced with the mayor. He still cannot dance.']],
  back: 'The festival at Irrfan\'s', plan: 'The festival begins with the next market!', again2: 'Hold the festival again', short: 'Festival', sign: 'Open the festival', where: 'Tonight, under the lanterns',
} };
/** Level 1 is done: the farm in Iowa runs by itself. */
export const LEVELUP = [['rose', 'Did you see that? A whole market, and your team did nearly everything. This farm runs by itself now!'], ['rose', 'My friend Rosa has an old pier in Florida. It is quiet there, and somebody has to light the grill again.']];
export const PEOPLE = {
  // This is how Irrfan looks. Change it here, and he changes everywhere.
  irrfan: { name: 'Irrfan', look: { skin: '#ffdfc4', hair: '#15110f', shirt: '#2e9fd6', apron: '#fff3dc', shoes: '#4b5563', hat: '', band: '#2e9fd6' } },
  rosa:   { name: 'Captain Rosa', look: { skin: '#d9a071', hair: '#e6e6ea', shirt: '#24466e', apron: '', shoes: '#3a3f4a', bun: true, hat: 'cap', band: '#ffffff' } },
  rose:  { name: 'Grandma Rose', look: { skin: '#f8cda4', hair: '#d9d9e0', shirt: '#c06a9a', apron: '#fff6e0', shoes: '#5a4636', bun: true } },
  penny: { name: 'Ms. Penny', look: { skin: '#a86f48', hair: '#3a2a20', shirt: '#4c5f95', shoes: '#3f4757', long: true } },
  grubb: { name: 'Mr. Grubb', look: { skin: '#f0b99a', hair: '#5a4636', shirt: '#2f5fa8', shoes: '#22262e', hat: 'cap', band: '#1f4684' } },
};

/** Lines that Ms. Penny says when something happens. */
export const PENNY = {
  paid: 'Thank you! Paid in full and on time.',
  paidLate: 'Thank you. Now we are even again.',
  late: 'Not enough today? No trouble. I wait one more market, for a small fee of {n}.',
  wait: 'Take your time. I ask again after the next market.',
  forgive: 'Let us forget the rest. A fresh start will do you good.',
};

/** The receipt of a market. */
export const EVENING = {
  empty: (goods, n) => `No ${goods}, ${n} times.`,
  queue: (n) => `The line was too long for ${n} shoppers.`,
  price: (n) => `The price was too high ${n} times.`,
  fine: 'Nothing! What a day!',
  star: (name, part) => `${name}, busy ${part}% of the market`,
};

/** The challenge book: the name of each entry, and what a star takes. */
export const BOOK = {
  bread: ['The bread rush', (n) => `Sell ${n} bread in one market.`],
  serve: ['A full house', (n) => `Serve ${n} shoppers in one market.`],
  smile: ['Nobody leaves hungry', (n) => `Serve 40 shoppers, and at most ${n} leave with nothing.`],
  car: ['Hop in, it is full!', (n) => `Fill an order car in under ${n} seconds.`],
  cars: ['The loading team', (n) => `Fill ${n} order cars in one market.`],
  kids: ['Butter on the nose', (n) => `Serve ${n} children from the school bus.`],
  powers: ['Busy hands', (n) => `Use your big buttons ${n} times in one market.`],
  tomato: ['Better than MegaMart', (n) => `Sell ${n} tomatoes in one market.`],
  egg: ['The early bird', (n) => `Sell ${n} eggs in one market.`],
  milk: ['Milk for the town', (n) => `Sell ${n} milk in one market.`],
  pizza: ['Friday is pizza day', (n) => `Sell ${n} pizzas in one market.`],
  apple: ['Pie weather', (n) => `Sell ${n} apples in one market.`],
  pie: ['Rose\'s recipe', (n) => `Sell ${n} pies in one market.`],
  cake: ['Cream on the nose', (n) => `Sell ${n} cakes in one market.`],
  kinds: ['A bit of everything', (n) => `Sell at least 10 of ${n} different goods.`],
  nine: ['All nine', (n) => (n > 1 ? `Sell at least ${n} of all nine goods in one market.` : 'Sell all nine goods in one market.')],
  seven: ['The whole market', (n) => (n > 1 ? `Sell at least ${n} of all seven goods in one market.` : 'Sell all seven goods in one market.')],
  fish: ['The pond is empty again', (n) => `Sell ${n} fish in one market.`],
  grill: ['Smoke over the beach', (n) => `Sell ${n} grilled fish in one market.`],
  shrimp: ['Small, but many', (n) => `Sell ${n} shrimp in one market.`],
  coconut: ['Mind your head', (n) => `Sell ${n} coconuts in one market.`],
  cshrimp: ['Rosa\'s rainy day recipe', (n) => `Serve ${n} coconut shrimp in one market.`],
  crab: ['Mind your fingers', (n) => `Sell ${n} crabs in one market.`],
  scrab: ['Hot, hot, hot!', (n) => `Serve ${n} spicy crabs in one market.`],
  dishes: ['The cook of the coast', (n) => `Serve ${n} dishes from your three kitchens in one market.`],
  landed: ['A full boat', (n) => `Bring home ${n} fish, shrimp and crabs by boat in one market.`],
  trips: ['Out and back again', (n) => `Send Rosa\'s boat out ${n} times in one market.`],
  tables: ['Please, have a seat', (n) => `Serve ${n} tables in one market.`],
  tips: ['Keep the change', (n) => `Get $${n} in tips in one market.`],
  tableFast: ['Quick feet', (n) => `Bring a table everything in under ${n} seconds.`],
  guests: ['Friends of the house', (n) => `Serve ${n} guests at your tables in one market.`],
  plates: ['Hot plates coming through', (n) => `Bring ${n} dishes and drinks to the tables in one market.`],
  cooler: ['Ice cold', (n) => `Serve ${n} lime coolers in one market.`],
  platter: ['The best dish of the house', (n) => `Serve ${n} of Irrfan's platters in one market.`],
  tablesFull: ['Not one free chair', (n) => `Have guests at ${n} tables at the same time.`],
  hungry: ['Everybody was happy', (n) => (n ? `Serve 8 tables, and at most ${n} leave because they waited too long.` : 'Serve 8 tables, and nobody waits too long.')],
  evening: ['A good evening', (n) => `Earn $${n.toLocaleString('en-US')} at the tables in one market.`],
  tickets: ['Tickets, please!', (n) => `Sell tickets for $${n} in one market.`],
  earn: ['Rose\'s record', (n) => `Earn $${n.toLocaleString('en-US')} in one market.`],
};

/** One line when a surprise begins. */
export const SURPRISES = {
  bus: 'The school bus is here! Hungry children!',
  crop: 'One plant glows like gold. Tap it!',
  merchant: 'A merchant with a funny wagon stops by',
};

/** What people order food for. */
/** Notes in the bottles that swim to the pier. */
export const BOTTLES = ['The best farm is the one with muddy boots.', 'I hid this in 1974. Did you find it, dear?', 'Fish early, sleep late, share your bread.', 'If you read this, eat a coconut for me.', 'The sea gives back what you lose. Mostly boots.'];
export const CLIENTS = ['Hotel Rosa', 'The sailing club', 'Sunset Cruises', 'The beach school', 'Cafe Flamingo', 'The lighthouse'];

/** News: people suddenly want some goods. Only news about goods on your shelves is ever used. */
export const NEWS = [
  { id: 'beach', text: 'Beach party: people want oranges and juice', types: ['orange', 'juice'] },
  { id: 'chef',  text: 'A TV chef cooks fish: everybody wants some', types: ['fish', 'grill'] },
  { id: 'vita',  text: 'Health week: fruit and juice sell fast', types: ['lime', 'orange', 'juice'] },
  { id: 'boats', text: 'Boat parade: hungry sailors want grilled fish', types: ['grill', 'fish'] },
];

/** One picture and two or three sentences per topic. */
export const HELP = [
  { id: 'controls', icon: 'hand', name: 'Controls', text: 'Drag anywhere to walk, or use the arrow keys or WASD. Tap a building, a sign or a worker to open its card. Space pauses the market. The Drop button, or the X key, empties your hands. What you drop is gone.' },
  { id: 'day', icon: 'sun', name: 'The three parts of a day', text: 'In the morning and in the evening nothing runs away: walk, build, decorate, shop. The market opens when you turn the big sign, and it lasts longer when your farm is bigger. "Close" ends it early. You keep everything.' },
  { id: 'hotel', icon: 'house', name: 'Hotel Rosa', feature: 'photo', state: 'florida', text: 'Every window belongs to a place at your pier. Tap a dark one to see what is missing, what it costs and where it stands. When you build it, the light goes on, somebody moves in, and more guests come down to the market.' },
  { id: 'ice', icon: 'ice', name: 'Fresh from the sea', state: 'florida', text: 'Fish, shrimp and crabs do not keep. What is left at sunset goes to Rosa\'s neighbors for half the price. With the ice house everything stays fresh. Helpers fill it when a pond is full, and fetch from it when a kitchen or a shelf runs low. You can do both, too: come with full hands to put things in, or with free hands and stand still to take some out.' },
  { id: 'rose', icon: 'camera', name: 'Rose\'s old photo', feature: 'photo', state: 'iowa', text: 'It shows your farm as it once was. Tap something brown to see what it was and what it costs. When you build it, its colors come back. Two of Rose\'s three shops bring the fair home.' },
  { id: 'levels', icon: 'star', name: 'The levels', text: 'Level 1 is Rose\'s farm in Iowa. When it runs by itself for one whole market, level 2 opens: the pier in Florida. The menu shows what is still missing. More levels come later. You can go back to every farm at any time.' },
  { id: 'fair', icon: 'flag', name: 'The fair', feature: 'fair', state: 'iowa', text: 'When the old entrance stands again, the fair comes with the next market. It is one long market on your own land, and it cannot go wrong. After the first one, the flag next to the market sign brings it back whenever you like.' },
  { id: 'shop', icon: 'truck', name: 'The shop', feature: 'shop', text: 'Eight pictures, and behind each one everything of its kind. The heart on a card makes it your next wish, and a small bar shows how close you are. You pay one price: the travel fund goes first, the farm pays the rest.' },
  { id: 'catalog', icon: 'heart', name: 'Decorating', feature: 'decorate', text: 'Animals, rides, gardens and colors make the farm yours. Animals make shoppers wait longer, the garden brings tips, and rides make people buy more and wait longer. The card shows the numbers before you buy. Colors and styles are just for fun.' },
  { id: 'book', icon: 'book', name: 'The challenge book', feature: 'market', text: 'It fills up by itself while you play. Every entry has three stars, and each one puts a prize into the travel fund. It also keeps your best results.' },
  { id: 'bank', icon: 'bank', name: 'Ms. Penny\'s loans', feature: 'loan', text: 'You never need a loan. If you take one, the card shows what you pay back and after how many markets. If you are short, she waits one more market for a small fee. She never takes anything away.' },
  { id: 'photos', icon: 'camera', name: 'Photos', feature: 'camera', text: 'The camera button hides all boxes, shows the whole farm and saves a picture in the album. Try it in the evening!' },
  { id: 'fund', icon: 'coin', name: 'Travel fund', feature: 'shop', text: 'Prizes and gifts go into Rose\'s travel fund. It pays for things that travel with you, but never for buildings, wages or loans. The fund is the same in every state, but each farm has its own money. While you are in Florida, your farm in Iowa sends a postcard with a little money after each market.' },
  { id: 'upgrades', icon: 'board', name: 'Making things bigger', feature: 'upgrade', text: 'Stand on a green square or a plus sign, and your coins fill it up. Walk away and it stops, but what you paid stays in. You can also tap the building and press "Build it". The stand of a product grows with its field or kitchen. A red sign means that people leave because something is missing.' },
  { id: 'jobs', icon: 'farmer', name: 'Workers and jobs', feature: 'staff', text: 'Tap a worker, then "Give a job", then a place. The happier the face, the better they fit. When their job is done, they help elsewhere.' },
  { id: 'build', icon: 'plot', name: 'When something is built', feature: 'upgrade', text: 'A big building takes a few seconds. First there is a fence, then a truck brings wood, and then you see the ribbon. Come and look: it opens when you see it. The builders do one big thing at a time. A picture at the edge of the screen shows where something happens. Tap it to look there.' },
  { id: 'ranks', icon: 'star', name: 'Beginner to Master', feature: 'staff', text: 'Whoever works gets better. Trained people carry 1 more, experts now and then bring one extra, and masters do that twice as often. Nobody has to run. You see it by the hat and the badge.' },
  { id: 'machines', icon: 'tractor', name: 'Machines', feature: 'shop', text: 'A tractor, sprinklers, a milking machine, belts, a donkey cart and a cart for the restaurant. You buy each size once, and it rides along to every state. A worker drives the tractor, or you do. Tap a cart or a belt to choose what it brings. The donkey cart loads at fields, ponds, kitchens and pens. The restaurant cart brings goods only to the restaurant. A belt runs from one kitchen to its shelf.' },
  { id: 'cars', icon: 'truck', name: 'Order cars', feature: 'market', text: 'Now and then a car waits at the loading place. Its bubble shows what it wants. Carry the goods there, or tap the car to send a helper. Or give a helper this second job on their card: Also loads order cars. A full car pays 30% more. If it has to go, it pays for what it got.' },
  { id: 'powers', icon: 'star', name: 'Special powers', feature: 'express', text: 'The round buttons fill up while you sell. Big Harvest picks a whole field. Express Checkout lets everybody in line pay at once, and a long line tips more.' },
  { id: 'pay', icon: 'coin', name: 'Skills and pay', feature: 'wages', text: 'Stars show what people are good at, and they grow with practice. Wages are paid every evening. You can raise the pay on every worker card.' },
  { id: 'lots', icon: 'plot', name: 'Empty plots', feature: 'lots', text: 'There are more buildings than plots, so choose what fits your ranch. You can sell a building and get half the money back.' },
  { id: 'boat', icon: 'boat', name: 'Rosa\'s boat', state: 'florida', text: 'Give somebody the job of captain. The boat sails again and again until sunset, all by itself. One tap on the boat button chooses the next trip: near the shore, the reef or deep water. The crew brings the catch to the grill, the shelves and the ice house. Nothing gets lost.' },
  { id: 'store', icon: 'store', name: 'From the market to the restaurant', state: 'florida', text: 'Build the storehouse. Your helpers bring something now and then, and you can, too. The board counts over many markets: ten of each good, and a tick stays. Then you can hire a manager. You can pay for the terrace while the board fills, and it opens when the manager is there. For the next table, three groups have to go home happy from the last one.' },
  { id: 'manager', icon: 'manager', name: 'The manager', state: 'florida', text: 'She runs the market while you cook. She finds a job for people without one, sends somebody to every order car, and her cart brings goods to the storehouse. She gets a wage like everybody else and never spends your money. You can still work in the market whenever you like.' },
  { id: 'rest', icon: 'table', name: 'Irrfan\'s, the restaurant', state: 'florida', text: 'A hand goes up: walk to the table. Then fetch each dish: stand right in front of it, where the green ring is, and you get exactly as many as you need. Bring them, and pick up the coins at the end. Its dishes are not sold in the market, and quick service brings a tip. The round button takes you to the restaurant and back.' },
  { id: 'waiter', icon: 'tray', name: 'The restaurant team', state: 'florida', text: 'Tap the counter and hire people for the restaurant. There is one waiter for every two tables, and up to three cooks. They work only here, never in the market. Every waiter has a few tables of their own. A cook carries goods from the storehouse to the kitchens and the finished dishes to the counter. A waiter takes orders and brings plates. You can do both jobs, too. Guests come when there is food and somebody to serve it, and a sign over the counter says what is missing.' },
  { id: 'festival', icon: 'flag', name: 'The seafood festival', state: 'florida', text: 'It needs six tables, three kitchens and the festival square. When the square stands, the festival comes with the next market. It is one long market with many more guests, and it cannot go wrong. After the first one, the flag next to the market sign brings it back whenever you like.' },
  { id: 'calm', icon: 'moon', name: 'A calm evening', state: 'florida', text: 'When the market is closed, stand still on a white ring. Sit with Rosa at the end of the pier, feed the gulls, lie under the umbrella or watch the dolphins. There is nothing to win, it is only nice.' },
  { id: 'finds', icon: 'bottle', name: 'Fishing by hand', state: 'florida', text: 'Stand at the end of the pier and tap when the float dips. It is just for fun, but there are six rare things in the sea. Find them all for a prize.' },
  { id: 'prices', icon: 'tag', name: 'Prices and news', feature: 'prices', text: 'High prices scare some people away. When the news says that something is wanted, people pay more for it.' },
  { id: 'contracts', icon: 'deed', name: 'Orders', feature: 'contracts', text: 'Hotels pay well for a big order, but you pay a fine if you are late. Watch the pile grow in the loading bay. When it is full, the customer comes and picks it up.' },
];
