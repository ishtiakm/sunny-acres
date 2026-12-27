# Changes in version 3

## 3.0

A story game with short levels. It starts as fast and simple as version 1 and slowly turns into the management game of version 2.

- **Story and map.** Grandma Rose's truck drives across a map of the United States. Iowa, Texas and Florida have five levels each. California, Alaska and New York are shown as "Coming soon". Finishing a state adds a postcard to the album.
- **Levels.** One goal that is always on the screen, about 5 minutes, up to three stars, and they can be replayed. One star is enough to go on. Each state ends with a big event.
- **Faster start.** Version 1's speeds in Iowa. The bakery opens in the first minute, and the first small loan comes right after it.
- **Payments** have an amount and a countdown on the screen. After a missed one, Ms. Penny gives one more day for a small fee, and only that star is lost. From Texas on, payments also grow with what the farm earns.
- **Upgrades from Iowa 2 on.** Tap any building to see the price and what it changes.
- **Signs.** When people leave without something, a red sign on the building that causes it opens two or three answers with their costs and downsides.
- **Fewer cards.** One small summary between two days that closes by itself, and at most one card a day.
- **Texas** has skills, wages, patience and empty plots. There are more buildings than plots, and each can be sold for half its price.
- **Florida** has a boat with three trips, fishing by hand, weather and news a day ahead, prices and hotel orders. On days when people crave something, it sells for 30% more, and goods ordered the day before are cheap.
- **Raises.** Pay can be raised at any time. A refused amount is remembered and can still be offered later.
- **New names.** Candidates never share a first name with each other or with the team.
- **Music.** One quiet tune per state and one for the map. It follows the mute button.
- **Livelier.** Buildings pop up with dust, goods fly to the shelves, coins burst, workers cheer and the camera glides to new buildings. The "reduce motion" setting turns most of this off.
- Own saved games. Versions 1 and 2 are unchanged.

## Adding a state or a level

States and levels are data in `js/levels.js`, and what a state can grow and build is in `js/goods.js`. Numbers are in `js/rules.js` and texts in `js/texts.js`. Run `node v3/build.mjs` afterwards.
