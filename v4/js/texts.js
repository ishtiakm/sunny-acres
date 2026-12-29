// People, lessons in words, help and short lines. Everything here is short on purpose.

/** What Rose says when the group photo of the fair is taken. */
export const OPENING = { iowa: ['Closer together, everybody. Just like in the old photo!', 'Now smile. Twenty years is long enough!'], texas: ['Hats off, chins up. Say cheese!'], florida: ['Everybody ready? Say fish!'] };
/** The very first minutes. Each entry is a small talk: who says what. */
export const FIRST = {
  start: [['rose', 'You came! This was my very first stand. It has been quiet for a long time.'], ['rose', 'Old Walter still waits here every morning. Shall we pick him some wheat?']],
  oven: [['rose', 'Smoke from my chimney! Oh, I missed that smell.']],
  photo: [['rose', 'I kept this photo all these years. That is my farm, back when the fair was still here.'], ['rose', 'Look! The bakery has its colors back.']],
  evening: [['rose', 'What a first day! Walk around a little. The evening lasts as long as you like.']],
};
/** Around the county fair. */
export const FAIRTALK = {
  name: 'The county fair',
  meadow: [['rose', 'Two of my old places are alive again! The county says yes to the fair.'], ['rose', 'Only the meadow across the road is still a jungle. There is a sign at the gate.']],
  ready: [['rose', 'The entrance stands! Open the old photo and pick the fair, whenever you are ready.'], ['grubb', 'A fair? With homemade bread? MegaMart was not invited. I checked twice.']],
  won: [['grubb', 'I only came for the parking. And for four slices of bread.'], ['rose', 'A ribbon for you, and mine right next to it. I am so proud, dear.']],
  again: [['rose', 'Another fair, and I did not get sick on the wheel. Nearly.']],
};
export const PEOPLE = {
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

/** One line when a surprise begins. */
export const SURPRISES = {
  bus: 'The school bus is here! Hungry children!',
  crop: 'One plant glows like gold. Tap it!',
  merchant: 'A merchant with a funny wagon stops by',
};

/** What people order food for. */
/** Notes in the bottles that swim to the pier. */
export const BOTTLES = ['The best farm is the one with muddy boots.', 'I hid this in 1974. Did you find it, dear?', 'Fish early, sleep late, share your bread.', 'If you read this, eat an orange for me.', 'The sea gives back what you lose. Mostly boots.'];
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
  { id: 'controls', icon: 'hand', name: 'Controls', text: 'Drag anywhere to walk, or use the arrow keys or WASD. Tap a building, a sign or a worker to open its card. Space pauses the market.' },
  { id: 'day', icon: 'sun', name: 'The three parts of a day', text: 'In the morning and in the evening nothing runs away: walk, build, decorate, shop. The market opens when you turn the big sign, and it lasts longer when your farm is bigger. "Close" ends it early. You keep everything.' },
  { id: 'rose', icon: 'camera', name: 'Rose\'s old photo', feature: 'photo', text: 'It shows your farm as it once was. Tap something brown to see what it was, who misses it and what it costs. When it is repaired, its colors come back. Two of the three things Rose misses most bring the fair home. The rest can wait forever.' },
  { id: 'fair', icon: 'flag', name: 'The fair', feature: 'fair', text: 'When the old entrance stands again, you pick the day of the fair in the photo. It is one long market on your own land. It cannot go wrong.' },
  { id: 'shop', icon: 'truck', name: 'The shop', feature: 'shop', text: 'Eight pictures, and behind each one everything of its kind. The heart on a card makes it your next wish, and a small bar shows how close you are. You pay one price: the travel fund goes first, the farm pays the rest.' },
  { id: 'catalog', icon: 'heart', name: 'Decorating', feature: 'decorate', text: 'Animals, rides, gardens and colors make the farm yours. Each one also helps a little: more shoppers, more patience or better tips. "Decorate" shows every free place. Nothing here is ever needed.' },
  { id: 'book', icon: 'book', name: 'The challenge book', feature: 'book', text: 'Only for fun. Choose one before a market. If it does not work out, nothing happens, and you can try again.' },
  { id: 'bank', icon: 'bank', name: 'Ms. Penny\'s loans', feature: 'loan', text: 'You never need a loan. If you take one, the card shows what you pay back and after how many markets. If you are short, she waits one more market for a small fee. She never takes anything away.' },
  { id: 'photos', icon: 'camera', name: 'Photos', feature: 'camera', text: 'The camera button hides all boxes, shows the whole farm and saves a picture in the album. Try it in the evening!' },
  { id: 'fund', icon: 'coin', name: 'Travel fund', feature: 'shop', text: 'Prizes and gifts go into Rose\'s travel fund. It pays for things that travel with you, but never for buildings, wages or loans.' },
  { id: 'upgrades', icon: 'board', name: 'Making things bigger', feature: 'upgrade', text: 'Tap a building to improve it. A red sign on a building means that people leave because something is missing. Tap the sign to fix it.' },
  { id: 'jobs', icon: 'farmer', name: 'Workers and jobs', feature: 'staff', text: 'Tap a worker, then "Give a job", then a place. The happier the face, the better they fit. When their job is done, they help elsewhere.' },
  { id: 'ranks', icon: 'star', name: 'Beginner to Master', feature: 'staff', text: 'Whoever works gets better. Trained people carry 1 more, experts now and then bring one extra, and masters work faster. You see it by the hat and the badge.' },
  { id: 'machines', icon: 'tractor', name: 'Machines', feature: 'shop', text: 'A tractor, sprinklers, a milking machine, belts and a donkey cart. You buy each size once, and it rides along to every state. A worker drives the tractor, or you do.' },
  { id: 'powers', icon: 'star', name: 'Special powers', feature: 'express', text: 'The round buttons fill up while you sell. Big Harvest picks a whole field. Express Checkout lets everybody in line pay at once, and a long line tips more.' },
  { id: 'pay', icon: 'coin', name: 'Skills and pay', feature: 'wages', text: 'Stars show what people are good at, and they grow with practice. Wages are paid every evening. You can raise the pay on every worker card.' },
  { id: 'lots', icon: 'plot', name: 'Empty plots', feature: 'lots', text: 'There are more buildings than plots, so choose what fits your ranch. You can sell a building and get half the money back.' },
  { id: 'boat', icon: 'fish', name: 'The boat', feature: 'boat', text: 'With a captain, the boat sails three or four times a day. Set the plan with the boat button; it stays until you change it. Far away the fish are bigger and sell for more, but storms are dangerous. An angler on the pier catches fish all day. Fish must be sold the same day, unless you have an ice house.' },
  { id: 'finds', icon: 'bottle', name: 'Fishing by hand', feature: 'boat', text: 'Stand at the end of the pier and tap when the float dips. It is just for fun, but there are six rare things in the sea. Find them all for a prize.' },
  { id: 'prices', icon: 'tag', name: 'Prices and news', feature: 'prices', text: 'High prices scare some people away. When the news says that something is wanted, people pay more for it.' },
  { id: 'contracts', icon: 'deed', name: 'Orders', feature: 'contracts', text: 'Hotels pay well for a big order, but you pay a fine if you are late. Watch the pile grow in the loading bay. When it is full, the customer comes and picks it up.' },
];
