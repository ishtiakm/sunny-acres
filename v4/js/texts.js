// People, lessons in words, help and short lines. Everything here is short on purpose.

/** What Rose says at the grand opening of each state. */
export const OPENING = {
  iowa: ['My little stand! Look what you made of it.', 'Closer together, everybody. And smile!'],
  texas: ['The biggest ranch party since my wedding!', 'Hats off, chins up. Say cheese!'],
  florida: ['The sun, the sea and all of you. I am so proud!', 'Everybody ready? Say fish!'],
};
export const PEOPLE = {
  rose:  { name: 'Grandma Rose', look: { skin: '#f8cda4', hair: '#d9d9e0', shirt: '#c06a9a', apron: '#fff6e0', shoes: '#5a4636', bun: true } },
  penny: { name: 'Ms. Penny', look: { skin: '#a86f48', hair: '#3a2a20', shirt: '#4c5f95', shoes: '#3f4757', long: true } },
  grubb: { name: 'Mr. Grubb', look: { skin: '#f0b99a', hair: '#5a4636', shirt: '#2f5fa8', shoes: '#22262e', hat: 'cap', band: '#1f4684' } },
};

/** Lines that Ms. Penny says when something happens. */
export const PENNY = {
  seed: 'I paid for your oven: ${n}, due at sunset. Sell some bread and you will have it.',
  bill: 'Your next payment is ${n}. Please have it ready on day {d}.',
  paid: 'Thank you! Paid in full and on time.',
  paidLate: 'Thank you. Now we are even again.',
  late: 'Not enough today? I give you one more day, for a small fee of ${n}.',
  part: 'I took what you could spare. The rest can wait until tomorrow.',
  forgive: 'Let us forget the rest. A fresh start will do you good.',
};

/** Said on the map before a level is played again. */
export const REPLAY = (state) => `Starts from the beginning, with your team from back then.${state ? ` Your farm in ${state} stays as it is.` : ''}`;

/** The evening card, when it is tapped. */
export const EVENING = {
  empty: (goods, n) => `No ${goods}, ${n} times.`,
  queue: (n) => `The line was too long for ${n} shoppers.`,
  price: (n) => `The price was too high ${n} times.`,
  fine: 'Nothing! What a day!',
  star: (name, part) => `${name}, busy ${part}% of the day`,
  next: 'Good morning!',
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
  { id: 'controls', icon: 'hand', name: 'Controls', text: 'Drag anywhere to walk, or use the arrow keys or WASD. Tap a building or a worker to open its card. Space pauses.' },
  { id: 'goal', icon: 'trophy', name: 'Goals and stars', text: 'Every level has one goal. The first star is for the goal, the second for paying on time, the third for a small challenge. One star is enough to go on.' },
  { id: 'catalog', icon: 'heart', name: 'Rose\'s catalog', feature: 'gear', text: 'Animals, rides, gardens and colors. Each thing helps a little while it stands on the farm: more shoppers, more patience or better tips. With only a few shelves, it helps less. "Decorate" stops the clock and shows every free place.' },
  { id: 'town', icon: 'heart', name: 'House and town', feature: 'gear', text: 'Rose\'s farmhouse grows in four steps and keeps your photos and postcards. Every gift to the town changes the land across the road and brings a few more shoppers.' },
  { id: 'farms', icon: 'deed', name: 'Farms you keep', feature: 'staff', text: 'A finished farm stays yours. Open the map, tap its picture and go back whenever you like. There are no goals and no payments there. Playing a level again never changes it.' },
  { id: 'manager', icon: 'card', name: 'The manager', feature: 'staff', text: 'When you move to a new state, one worker stays as the manager. After every day you play elsewhere, they send a little money to the travel fund. Nothing can go wrong while you are away.' },
  { id: 'photos', icon: 'camera', name: 'Photos', text: 'The camera button hides all boxes, shows the whole farm and saves a picture in the album. Try it at sunset!' },
  { id: 'fund', icon: 'coin', name: 'Travel fund', text: 'When a state is finished, all the money that is left goes into Rose\'s travel fund. New second and third stars add to it too. It pays for things that travel with you, but never for buildings, wages or loans.' },
  { id: 'bank', icon: 'bank', name: 'Payments', text: 'The payment is taken at sunset of the day shown. If you are short, Ms. Penny gives you one more day for a small fee.' },
  { id: 'upgrades', icon: 'board', name: 'Making things bigger', feature: 'upgrade', text: 'Tap a building to improve it. A red sign on a building means that people leave because something is missing. Tap the sign to fix it.' },
  { id: 'jobs', icon: 'farmer', name: 'Workers and jobs', feature: 'staff', text: 'Tap a worker, then "Give a job", then a place. The happier the face, the better they fit. When their job is done, they help elsewhere.' },
  { id: 'ranks', icon: 'star', name: 'Beginner to Master', feature: 'staff', text: 'Whoever works gets better. Trained people carry 1 more, experts now and then bring one extra, and masters work faster. You see it by the hat and the badge.' },
  { id: 'machines', icon: 'tractor', name: 'Machines', feature: 'gear', text: 'Rose\'s truck sells a tractor, sprinklers, a milking machine, belts, a donkey cart, and nets and a second boat for Florida. You buy each size once, and it rides along to every state. A worker drives the tractor, or you do.' },
  { id: 'powers', icon: 'star', name: 'Special powers', feature: 'powers', text: 'Two round buttons fill up while you sell. Big Harvest picks a whole field. Express Checkout lets everybody in line pay at once, and a long line tips more.' },
  { id: 'pay', icon: 'coin', name: 'Skills and pay', feature: 'wages', text: 'Stars show what people are good at, and they grow with practice. Wages are paid every evening. You can raise the pay on every worker card.' },
  { id: 'lots', icon: 'plot', name: 'Empty plots', feature: 'lots', text: 'There are more buildings than plots, so choose what fits your ranch. You can sell a building and get half the money back.' },
  { id: 'boat', icon: 'fish', name: 'The boat', feature: 'boat', text: 'With a captain, the boat sails three or four times a day. Set the plan with the boat button; it stays until you change it. Far away the fish are bigger and sell for more, but storms are dangerous. An angler on the pier catches fish all day. Fish must be sold the same day, unless you have an ice house.' },
  { id: 'finds', icon: 'bottle', name: 'Fishing by hand', feature: 'boat', text: 'Stand at the end of the pier and tap when the float dips. It is just for fun, but there are six rare things in the sea. Find them all for a prize.' },
  { id: 'prices', icon: 'tag', name: 'Prices and news', feature: 'prices', text: 'High prices scare some people away. When the news says that something is wanted, people pay more for it.' },
  { id: 'contracts', icon: 'deed', name: 'Orders', feature: 'contracts', text: 'Hotels pay well for a big order, but you pay a fine if you are late. Watch the pile grow in the loading bay. When it is full, the customer comes and picks it up.' },
];
