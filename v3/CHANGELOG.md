# Changes in version 3

## 3.1

Old 3.0 games load with everything intact.

- **More room on phones.** One slim bar at the top holds the money, the goal and the payment. Tap it for stars, payment, weather and orders. The basket only shows while you carry something. In Florida, a boat button jumps to the dock.
- **Buildings that grow.** Every kitchen, pen, field, dock, shelf and register has four looks, and the option you picked shows too. Upgrade cards show now and after. Paths, flowers, lamps and trees appear as the farm grows, and the postcard shows the farm before and after.
- **Two powers.** Big Harvest and Express Checkout fill up while the farm sells.
- **Surprises.** The school bus, the golden crop and Barnaby the merchant, at most one a day. All of it is a bonus.
- **A faster Iowa.** Level 1 needs 28 bread. Long goals have three steps, and the third stars are more varied.
- **Machines.** A tractor and a fishing net in three sizes each. You buy them once and they ride along. A worker drives the tractor, or you do. "Bigger nets" from 3.0 became the first net, for free. The dock's upgrade is now a better engine.
- **Florida.** With a captain, the boat makes three or more trips a day and the plan stays. New job: the angler on the pier. Fishing by hand is a bonus with rare things to collect. More to see on the water.
- **Big orders you can see.** They grow on a pallet in the loading bay, and the customer comes to pick them up. A van brings extra crates.
- **Rose's travel fund.** All money left at the end of a state goes into it, and new second and third stars add to it. Playing a state again only adds what is more than before. It pays for machines and the catalog, never for buildings, wages or loans.
- **Stay a while.** After a goal, move on or stay without a goal and without payments.
- **Lower payments** from Texas on: 30% to 42% of what a farm can have, instead of 42% to 60%.
- **Rose's catalog.** A dog, a cat, hats, truck paint, string lights, a fountain, fireworks and a hot air balloon. The merchant sells two rare things.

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

## Adding something to Rose's catalog

Add a line to `TOYS` in `js/rules.js` and a picture with the same name to `ART` in `js/toys.js`. If it moves or does something, add that to `Toys.update`.
