// Letters and help. Everything here is short on purpose: nobody reads a wall of text.

export const PEOPLE = {
  rose:  { name: 'Grandma Rose', look: { skin: '#f8cda4', hair: '#d9d9e0', shirt: '#c06a9a', apron: '#fff6e0', shoes: '#5a4636', bun: true } },
  penny: { name: 'Ms. Penny', look: { skin: '#a86f48', hair: '#3a2a20', shirt: '#4c5f95', shoes: '#3f4757', long: true } },
};

export const LETTERS = {
  bank: { who: 'penny', title: 'A letter from the bank', body: ['Rosewood came with a mortgage. One payment is due at the end of every week, starting this week.', 'Pay on time and we will get along very well.'], button: 'I will' },
  late: { who: 'penny', title: 'You missed a payment', body: ['It can happen. The amount moves to next week, with a small late fee.', 'If you miss the next one too, I must lock a building.'], button: 'I understand' },
  lateCozy: { who: 'penny', title: 'You missed a payment', body: ['No harm done. I moved the amount to next week.'], button: 'Thank you' },
  lock: { who: 'penny', title: 'I have to lock a building', body: ['That is two payments in a row. You may choose which building.', 'It opens again, with all its upgrades, as soon as you catch up.'], button: 'Choose' },
  taken: { who: 'penny', title: 'The bank takes the farm back', body: ['Three payments in a row were missed. {farm} goes back to the bank, and its loan is gone.', 'The staff would love to work for you again. You can buy the farm back later for less.'], button: 'I will be back' },
  longer: { who: 'penny', title: 'A longer loan', body: ['Your first farm stays yours, always. I gave you more weeks, so each payment is smaller.', 'Take a breath and start again.'], button: 'Thank you' },
  newFarm: { who: 'penny', title: '{farm} is yours', body: ['New farms cost money before they earn it. Build, hire and be patient.', 'The first payment for it comes at the end of next week.'], button: "Let's go" },
  paidOff: { who: 'penny', title: '{farm} is paid off!', body: ['The whole loan is gone. This farm belongs to you now.'], button: 'Hooray' },
  ending: { who: 'rose', title: 'Every farm is yours', body: ['Four farms, not a single debt, and a valley full of happy people. I am so proud of you.', 'Stay and enjoy it, or start again in a new valley with one worker you trust.'], button: 'Thank you, Grandma' },
};

/** One picture and two or three sentences per topic. `show` names what "Show me" points at. */
export const HELP = [
  { id: 'controls', icon: 'hand', name: 'Controls', text: 'Walk with the arrow keys or WASD, or drag anywhere on the farm. Tap a worker or a building to open its card. Space pauses the game.' },
  { id: 'goal', icon: 'trophy', name: 'The goal', text: 'Pay off all four farms. Workers do most of the work. You decide who does what, what to improve and what to charge.' },
  { id: 'jobs', icon: 'farmer', name: 'Giving jobs', feature: 'staff', show: '#btnStaff', text: 'Tap a worker, then "Give a job", then a place on the farm. The happier the face, the better they fit. Without a job they decide for themselves, which is a little slower.' },
  { id: 'skills', icon: 'star', name: 'Skills and mood', feature: 'staff', show: '#btnStaff', text: 'Field is for picking, Kitchen for machines and animals, Shop for shelves and the register. Skills grow with practice. Fair pay, a fitting job and a day off keep people happy.' },
  { id: 'stars', icon: 'heart', name: 'Stars and patience', feature: 'stars', show: '#btnStars', text: 'The bar above a shopper is patience. Served quickly, they give your farm stars. If they leave with nothing, you lose some. More stars bring more shoppers.' },
  { id: 'prices', icon: 'tag', name: 'Prices', feature: 'stars', show: '#btnStars', text: 'High prices need about 3 stars, Premium about 4.5. Low prices bring more people who buy more, so fill the shelves first.' },
  { id: 'upgrades', icon: 'board', name: 'Upgrades', feature: 'board', show: '#btnBoard', text: 'The board shows what was missing. Tap a building to see what holds it back. Each level lets you pick one of two improvements, and you can change your mind for a price.' },
  { id: 'news', icon: 'news', name: 'News', feature: 'news', text: 'News arrives a day or two early and changes what people want. Fill those shelves and raise that price a little for the day.' },
  { id: 'bank', icon: 'bank', name: 'The mortgage', feature: 'bank', show: '#btnBank', text: 'One payment is due every week. One miss costs a small fee, two in a row lock a building, three in a row cost you the newest farm. Your first farm is always safe.' },
  { id: 'farms', icon: 'deed', name: 'New farms', feature: 'loans', show: '#btnBank', text: 'A new farm needs a down payment and a loan. It costs money at first. A small loan is cheaper in the end, a large loan lets you start sooner.' },
];
