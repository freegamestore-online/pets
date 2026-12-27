/**
 * How to look after the real animal, in words for children.
 * Checked in December 2026 against PDSA, RSPCA, Blue Cross, Cats Protection, Wood Green, World Horse Welfare,
 * SPCA New Zealand, RSPCA Australia and the Royal Veterinary College. See SOURCES.
 */
import type { Kind } from "./kinds";

export type Topic = "food" | "water" | "home" | "clean" | "play" | "health";
export const TOPICS: { id: Topic; label: string }[] = [
  { id: "food", label: "Food" },
  { id: "water", label: "Water" },
  { id: "home", label: "Home" },
  { id: "clean", label: "Clean" },
  { id: "play", label: "Play" },
  { id: "health", label: "Health" },
];
export type Guide = Record<Topic, string[]> & { never: string; vet: string };

export const GUIDES: Record<Kind, Guide> = {
  dog: {
    food: ["Dogs eat complete dog food, split into two meals a day.", "Treats are only a tiny part of what she eats.", "Let her rest between a meal and a run."],
    water: ["Fill her bowl with fresh water every day.", "Take water with you on long walks."],
    home: ["She needs a soft bed in a quiet, warm place.", "Don't leave a dog alone for more than four hours.", "Keep the bin shut and people's food out of reach."],
    clean: ["Brush her coat every week. Curly and long coats need it more.", "Wash and dry muddy paws after a walk.", "Always pick up her poo, then wash your hands."],
    play: ["Dogs need a walk every single day.", "Teach her with treats and kind words. Never shout.", "Playing fetch is good exercise for her."],
    health: ["She sees a vet for a check-up, even when she's well.", "A quiet dog who won't eat may be ill."],
    never: "Chocolate, grapes, raisins, onions, garlic, macadamia nuts, sugar-free gum and cooked bones can make a dog very ill.",
    vet: "She won't eat, is very tired, or has eaten something bad.",
  },
  cat: {
    food: ["Cats need meat, so give her complete cat food.", "Cats like lots of small meals.", "Dog food isn't right for a cat."],
    water: ["Put her water well away from her food. Cats like that.", "Give her water, never cow's milk. It upsets her tummy."],
    home: ["She likes a high place to sit and a box to hide in.", "A scratching post keeps her claws healthy.", "Keep lilies out of the house. They're deadly to cats."],
    clean: ["Scoop her litter tray every day.", "Brush long fur every day, and short fur every week.", "One cat needs two trays, in quiet places."],
    play: ["Play for a few minutes, many times a day.", "Let her catch the toy sometimes, so she feels clever.", "If her tail swishes, give her a rest."],
    health: ["A cat who hides away may be feeling ill.", "Never use dog flea medicine on a cat. It can kill her."],
    never: "Lilies, onions, garlic and chocolate are poisonous to cats.",
    vet: "She hides, stops eating, or has been near a lily.",
  },
  rabbit: {
    food: ["Most of what a rabbit eats is hay. She needs it all day.", "Give her a handful of safe leafy greens every day.", "Carrots are sweet, so they're only a treat.", "Feed plain pellets, not colourful muesli."],
    water: ["Fresh, clean water every day, in a bowl or bottle.", "In winter, check that her water hasn't frozen."],
    home: ["A hutch is not enough. She needs room to run, all day.", "Rabbits need a rabbit friend. They get lonely.", "Hide the cables. Rabbits chew everything."],
    clean: ["Take out wet bedding and poo every day.", "Check that her bottom is clean, every day.", "Brush her gently, more often when she's losing fur."],
    play: ["Give her tunnels to run in and boxes to hide in.", "Sit on the floor and let her come to you.", "When she jumps and twists in the air, she's happy."],
    health: ["Chewing hay keeps her teeth short.", "A rabbit who stops eating needs a vet that same day."],
    never: "Chocolate, raw potato, onion, garlic, avocado, rhubarb, iceberg lettuce, bread, bluebells, foxgloves and mown grass.",
    vet: "She stops eating or pooing. That's an emergency.",
  },
  hamster: {
    food: ["One tablespoon of hamster food a day is enough.", "Scatter her food, so she can hunt for it.", "A treat should be no bigger than her ear, once or twice a week.", "She carries food in her cheeks to hide it."],
    water: ["Change her water every day.", "Check that her bottle isn't blocked."],
    home: ["She needs a big cage, one metre long.", "Make her bedding deep, so that she can dig tunnels.", "Hamsters live alone. Two will fight."],
    clean: ["Take out the wet and dirty bits every day.", "When you change her bedding, keep a little of the old. It smells like home."],
    play: ["Hamsters sleep in the day. Play in the evening.", "Her wheel must be solid and big, so her back stays straight.", "Scoop her up with two hands, low down, over something soft."],
    health: ["A wet, dirty tail is serious. She needs a vet at once.", "Never use fluffy cotton bedding. It can tangle her legs."],
    never: "Chocolate, onion, garlic, raw potato, tomato, rhubarb, apple pips, and oranges or lemons.",
    vet: "Her tail is wet, or she's wobbly, thin or not eating.",
  },
  guinea: {
    food: ["She needs hay to nibble all day long.", "She can't make vitamin C, so give her a cup of fresh veg daily.", "One spoon of pellets a day is enough. No muesli.", "Fruit is sweet, so it's only a rare treat."],
    water: ["Fresh water every day, in a bottle or a heavy bowl.", "Check that the bottle still drips."],
    home: ["Guinea pigs need a guinea pig friend. Never keep just one.", "Give each one a house to hide in, and one spare.", "Keep her out of hot sun and cold draughts."],
    clean: ["Change her bedding every two or three days.", "Brush her often if her hair is long.", "Take out wet bits every day."],
    play: ["Hide her veg in tunnels, so she can go and find it.", "Hold her in your lap, with one hand under her bottom.", "When she's happy she hops in the air. It's called popcorning."],
    health: ["Guinea pigs hide it when they're ill, so look closely every day.", "If she sits hunched and won't eat, she needs a vet quickly."],
    never: "Potato, onion, garlic, mushrooms, avocado, rhubarb, tomato leaves, iceberg lettuce, apple pips and mown grass.",
    vet: "She sits hunched, or she hasn't eaten.",
  },
  fish: {
    food: ["Feed her once a day, only what she eats in two minutes.", "Food that's left over makes the water dirty.", "Soft, cooked peas are a good treat."],
    water: ["Change a little of the water every week, never all of it.", "Use water conditioner. Tap water can hurt her.", "Take out food she hasn't eaten."],
    home: ["She needs a big tank, not a bowl.", "A filter keeps the water clean and full of air.", "Goldfish like company. Keep at least two.", "Keep the tank out of the sun."],
    clean: ["Wipe the green off the glass.", "Ask a grown-up to clean the filter the way its booklet says."],
    play: ["Give her plants and smooth stones to swim around.", "Goldfish can learn. She'll know who feeds her.", "Never tap the glass. It frightens her."],
    health: ["Clamped fins, sinking or floating oddly are signs she's ill.", "If she's ill, test the water first."],
    never: "Bread, biscuits and other people food.",
    vet: "She floats on her side, sinks, or keeps her fins shut.",
  },
  tortoise: {
    food: ["Most of her food should be weeds, like dandelion and plantain.", "Fruit upsets her tummy.", "A little calcium powder keeps her shell strong.", "Only pick plants that nobody has sprayed."],
    water: ["Give her fresh water every day.", "Twice a week she needs a shallow, warm bath. She drinks in it."],
    home: ["She needs a warm lamp, and a cool end to walk to.", "A special UVB light keeps her shell and bones strong.", "Her lamps are off at night."],
    clean: ["Clean up after her every day.", "Wash your hands each time you touch her. She can carry germs."],
    play: ["She loves to walk, dig and look around.", "Hide weeds under stones, so she has to find them.", "Lift her as little as you can. She likes the ground."],
    health: ["Some tortoises sleep all winter, and some don't. Ask a vet first.", "Take her to a vet every year for a check-up."],
    never: "Foxgloves, sprayed plants, strawberry and other fruit, bread, and cat or dog food.",
    vet: "She won't eat, her eyes are puffy, or her nose runs.",
  },
  budgie: {
    food: ["Give her pellets, a little seed and fresh veg every day.", "Seed alone is too fatty for a budgie.", "Wash her fruit and veg first."],
    water: ["Change her drinking water every day.", "She likes a shallow bath too."],
    home: ["This kitchen is only pretend. A real bird should never live in a kitchen.", "Fumes from hot non-stick pans can kill a bird.", "Budgies need a budgie friend."],
    clean: ["Clean her tray and dishes every day.", "Never use sprays or candles near a bird."],
    play: ["Let her fly every day, in a room with the windows shut.", "Change her toys around, so she isn't bored.", "Talk to her softly. She's listening."],
    health: ["A bird who sits fluffed up all day may be ill.", "Check her droppings. A change can mean she's ill."],
    never: "Avocado, chocolate, apple pips, and drinks with caffeine or alcohol.",
    vet: "She's fluffed up, sleepy, or breathing with her tail bobbing.",
  },
  parrot: {
    food: ["Most of her food should be parrot pellets.", "Add washed veg and a little fruit every day.", "Nuts and seeds are only treats."],
    water: ["Change her water every day, because she drops food in it.", "Give her a dish to bathe in. It's good for her feathers."],
    home: ["This kitchen is only pretend. A real bird should never live in a kitchen.", "Fumes from hot non-stick pans can kill a bird.", "She needs a special lamp, because window glass stops the good sunlight."],
    clean: ["Clean her tray and dishes every day.", "Keep smoke, candles and sprays far away from her."],
    play: ["She's very clever. Give her puzzles, or she gets sad.", "She needs to fly every day, in a safe room.", "Parrots need friends. Never leave her alone all day."],
    health: ["Pulling out her own feathers means something is wrong.", "Weigh her often. Losing weight is a warning."],
    never: "Avocado, chocolate, apple pips, and drinks with caffeine or alcohol.",
    vet: "Her droppings change, she loses weight, or she pulls out feathers.",
  },
  pony: {
    food: ["Ponies eat grass and hay, a little at a time, all day.", "Cut carrots and apples into long, thin strips.", "Too much rich grass can make her ill."],
    water: ["A pony drinks a lot: from two up to five big buckets a day.", "Break the ice on her water in winter."],
    home: ["She lives outside in a field, with somewhere dry to stand.", "Ponies need a pony friend.", "Check the field for bad plants, like ragwort."],
    clean: ["Pick the mud and stones out of her hooves every day.", "Brush her before you ride, and look for sore places.", "Take the poo out of her stable every day."],
    play: ["Wait an hour after a meal before you ride.", "Walk up to her shoulder, never from behind.", "Always wear a riding hat."],
    health: ["Rolling, pawing and looking at her tummy can be colic. Call a vet right away.", "Look at her eyes, legs and poo every day."],
    never: "Ragwort, foxglove, yew, acorns, sycamore seeds, and lawn clippings or any garden cuttings.",
    vet: "She rolls, paws the ground or won't eat. Call at once.",
  },
};

/** Where the care facts come from. */
export const SOURCES = "PDSA, RSPCA, Blue Cross, Cats Protection, Wood Green, World Horse Welfare and the Royal Veterinary College";
/** The page that belongs to what the player just did. */
export const tipFor = (kind: Kind, topic: Topic, turn: number) => {
  const lines = GUIDES[kind][topic];
  return lines[turn % lines.length]!;
};
