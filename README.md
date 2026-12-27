# Pets

Choose one pet and look after her in your kitchen: a dog, cat, rabbit, hamster, goldfish or budgie. Food, fresh water, cleaning, play, training and check-ups.

Each home screen copy keeps one pet for good. `web/src/game/copy.ts` explains how the copies stay apart, and `web/vite.config.ts` makes one manifest per copy and animal.

- `species.ts`: what each animal eats, learns, plays and fears
- `sim.ts`: needs, illness, trust, coins and saving
- `stage.ts`: the scene, input and what she's doing
- `beast.ts`, `fish.ts`, `art.ts`: how the animals are drawn
- `homes.ts`, `kitchen.ts`, `things.ts`: where they live and their things
- `plays.ts`, `flight.ts`: the games
