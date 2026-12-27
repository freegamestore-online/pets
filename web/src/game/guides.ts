/**
 * How to look after the real animal, in short, easy words for children: one idea to a sentence.
 * Every line here is also read aloud. Its recording is found by its words (see voice.ts), so after a change
 * run scripts/say-it.py, which works out how the new line is spoken. Lines never say "she" or "he", so that
 * one recording fits every pet.
 * Checked in December 2026 against PDSA, RSPCA, Blue Cross, Cats Protection, Wood Green, World Horse Welfare,
 * SPCA New Zealand, RSPCA Australia and the Royal Veterinary College. See SOURCES.
 */
import { familyLines } from "./family";
import { friendLines } from "./friends";
import { freeLines } from "./free";
import type { Kind } from "./kinds";

export type Topic = "food" | "water" | "home" | "clean" | "play" | "touch" | "health" | "family";
export const TOPICS: { id: Topic; label: string }[] = [
  { id: "food", label: "Food" },
  { id: "water", label: "Water" },
  { id: "home", label: "Home" },
  { id: "clean", label: "Clean" },
  { id: "play", label: "Play" },
  { id: "touch", label: "Touch" },
  { id: "health", label: "Health" },
  { id: "family", label: "Babies" },
];
export type Guide = Record<Exclude<Topic, "touch" | "family">, string[]> & { never: string[]; vet: string };

export const GUIDES: Record<Kind, Guide> = {
  dog: {
    food: ["Give your dog dog food, two times a day.", "Treats are nice, but only a few.", "After a meal, your dog needs a rest. Run and play later."],
    water: ["Give fresh water every day.", "Going on a long walk? Take water for your dog too."],
    home: ["Dogs need a soft bed in a warm, quiet place.", "Dogs get lonely. Never leave one alone for more than four hours.", "Keep the bin shut. Keep your own food out of reach."],
    clean: ["Brush your dog every week. Curly or long hair needs more brushing.", "Muddy paws? Wash them and dry them.", "Always pick up the poo. Then wash your hands."],
    play: ["Dogs need a walk every day.", "Teach your dog with treats and kind words. Never shout.", "Throw a ball. Fetch is great exercise."],
    health: ["A dog who is very quiet and won't eat may be ill.", "Dogs visit the vet for a check-up, even when they feel well."],
    never: ["Never give a dog chocolate, grapes, raisins, onions or garlic.", "Never give a dog macadamia nuts, sugar-free gum or cooked bones."],
    vet: "Your dog won't eat, is very tired, or ate something bad? Tell a grown-up and call a vet.",
  },
  cat: {
    food: ["Cats need meat. Give your cat cat food.", "Cats like lots of small meals.", "Dog food is not right for a cat."],
    water: ["Give fresh water every day. Put it far away from the food.", "Never give a cat cow's milk. It hurts a cat's tummy."],
    home: ["Lilies can kill a cat. Never keep them in the house.", "Cats like a high place to sit and a box to hide in.", "Give your cat a scratching post. It keeps claws healthy."],
    clean: ["Scoop the litter tray every day.", "Brush long fur every day. Brush short fur every week.", "One cat needs two litter trays, in quiet places."],
    play: ["Play for a few minutes, many times a day.", "Let your cat catch the toy sometimes. That feels great!", "Is the tail swishing? Your cat wants a rest."],
    health: ["A cat who hides a lot may be ill.", "Never use dog flea medicine on a cat. It can kill a cat."],
    never: ["Never give a cat onions, garlic or chocolate.", "Lilies are poison for cats, even a tiny bit."],
    vet: "Your cat hides, stops eating, or has been near a lily? Tell a grown-up and call a vet.",
  },
  rabbit: {
    food: ["Rabbits eat hay all day long. It's their main food.", "Give a handful of safe green leaves every day.", "Carrots are sweet, so they're just a treat.", "Give plain pellets. Don't give colorful rabbit muesli."],
    water: ["Give fresh, clean water every day.", "In winter, check that the water isn't frozen."],
    home: ["A small hutch is not enough. Rabbits need room to run all day.", "Rabbits get lonely. They need a rabbit friend.", "Hide the cables. Rabbits chew everything."],
    clean: ["Take out wet bedding and poo every day.", "Check every day that your rabbit's bottom is clean.", "Brush your rabbit gently. Brush more when fur is falling out."],
    play: ["Rabbits love tunnels to run in and boxes to hide in.", "Sit on the floor. Let your rabbit come to you.", "A happy rabbit jumps and twists in the air."],
    health: ["A rabbit who stops eating needs a vet that same day.", "Chewing hay stops a rabbit's teeth from growing too long."],
    never: ["Never give a rabbit chocolate, bread, raw potato, onion, garlic, avocado, rhubarb or iceberg lettuce.", "Bluebells, foxgloves and grass from a lawn mower are bad for rabbits too."],
    vet: "Your rabbit stops eating or stops pooing? Tell a grown-up and call a vet right away.",
  },
  hamster: {
    food: ["Give one big spoon of hamster food a day.", "Hide the food around the cage. Hamsters love to hunt for it.", "Treats must be tiny, as small as a hamster's ear.", "Give a treat only once or twice a week.", "Hamsters carry food in their cheeks. Then they hide it."],
    water: ["Give fresh water every day.", "Check that the water bottle works."],
    home: ["Hamsters need a big cage. One meter long is good.", "Make the bedding deep. Hamsters love to dig tunnels.", "Hamsters like to live alone. Two can fight."],
    clean: ["Take out the wet and dirty bits every day.", "Changing the bedding? Keep a little of the old. It smells like home."],
    play: ["Hamsters sleep in the day. Play in the evening.", "The wheel must be big and solid, so your hamster can run with a straight back.", "Use two hands to lift a hamster. Stay low, over something soft."],
    health: ["A wet, dirty tail is very serious. Go to a vet right away.", "Never use fluffy cotton bedding. It can trap a hamster's legs."],
    never: ["Never give a hamster chocolate, onion, garlic, raw potato, tomato or rhubarb.", "No apple pips, no oranges and no lemons."],
    vet: "Your hamster has a wet tail, wobbles, gets thin or won't eat? Tell a grown-up and call a vet.",
  },
  guinea: {
    food: ["Guinea pigs eat hay all day long.", "Give a cup of fresh vegetables every day. They're full of vitamin C.", "Give one spoon of pellets a day. Don't give muesli.", "Fruit is sweet, so it's just a small treat."],
    water: ["Give fresh water every day.", "Check that the water bottle still drips."],
    home: ["Guinea pigs get lonely. Never keep just one.", "Give each guinea pig a little house to hide in. Then add one more.", "Keep them out of hot sun and cold wind."],
    clean: ["Take out the wet bits every day.", "Change the bedding every two or three days.", "Long hair? Brush it often."],
    play: ["Hide vegetables in tunnels. Guinea pigs love to find them.", "Hold a guinea pig on your lap. Keep one hand under the bottom.", "A happy guinea pig hops in the air. That's called popcorning!"],
    health: ["Does your guinea pig sit hunched up and not eat? Go to a vet quickly.", "Guinea pigs hide it when they feel ill. Look closely every day."],
    never: ["Never give a guinea pig potato, onion, garlic, mushrooms, avocado or rhubarb.", "No iceberg lettuce, tomato leaves, apple pips, or grass from a lawn mower."],
    vet: "Your guinea pig sits hunched up or won't eat? Tell a grown-up and call a vet.",
  },
  fish: {
    food: ["Feed a goldfish once a day, just what it eats in two minutes.", "Too much food makes the water dirty.", "Soft, cooked peas are a good treat."],
    water: ["Change a little of the water every week. Never change it all.", "Water from the tap can hurt fish. Ask a grown-up to add water conditioner.", "Take out food that nobody ate."],
    home: ["Goldfish need a big tank, not a bowl.", "A filter keeps the water clean and full of air.", "Goldfish like friends. Keep two or more.", "Keep the tank out of the sun."],
    clean: ["Wipe the green off the glass.", "Ask a grown-up to clean the filter. The filter's booklet shows how."],
    play: ["Fish love plants and smooth stones to swim around.", "Goldfish are clever. They learn who feeds them.", "Never tap on the glass. It scares fish."],
    health: ["Is your fish sinking, or floating in a funny way? It may be ill.", "A fish who keeps its fins shut may be ill.", "If a fish is ill, test the water first."],
    never: ["Never give fish bread, biscuits or other people food."],
    vet: "Your fish floats on its side, sinks, or keeps its fins shut? Tell a grown-up and call a vet.",
  },
  tortoise: {
    food: ["Tortoises mostly eat weeds, like dandelions and plantain.", "Fruit hurts a tortoise's tummy.", "A little calcium powder keeps the shell strong.", "Only pick plants that nobody has sprayed."],
    water: ["Give fresh water every day.", "Give your tortoise a warm, shallow bath two times a week."],
    home: ["Tortoises need a warm lamp, and a cool place to walk to.", "They need a special UV light too. It keeps shell and bones strong.", "Turn the lamps off at night."],
    clean: ["Clean up after your tortoise every day.", "Always wash your hands after you touch a tortoise. They can carry germs."],
    play: ["Tortoises love to walk, dig and look around.", "Hide weeds under stones. Your tortoise will find them.", "Tortoises like the ground. Don't lift them up too often."],
    health: ["Puffy eyes or a runny nose? Your tortoise may be ill.", "Some tortoises sleep all winter, and some don't. Ask a vet first.", "Go to the vet every year for a check-up."],
    never: ["Never give a tortoise bread, cat food, dog food or any fruit, not even a strawberry.", "Foxgloves and sprayed plants are poison."],
    vet: "Your tortoise won't eat, or has puffy eyes or a runny nose? Tell a grown-up and call a vet.",
  },
  budgie: {
    food: ["Give your budgie pellets, a little seed and fresh vegetables every day.", "Only seed is too fatty for a budgie.", "Wash fruit and vegetables first."],
    water: ["Change the drinking water every day.", "Budgies like a small bath too."],
    home: ["This kitchen is just pretend. A real bird must never live in a kitchen.", "Smoke from a hot non-stick pan can kill a bird.", "Budgies get lonely. They need a budgie friend."],
    clean: ["Clean the tray and the dishes every day.", "Never use sprays or candles near a bird."],
    play: ["Let your budgie fly every day. Shut the windows first!", "Swap the toys around, so your budgie doesn't get bored.", "Talk softly. Your budgie is listening."],
    health: ["A bird who sits all fluffed up for a long time may be ill.", "Look at the droppings. If they change, your bird may be ill."],
    never: ["Never give a bird avocado, chocolate or apple pips.", "Never give a bird cola, coffee, tea or alcohol."],
    vet: "Your budgie is fluffed up, sleepy, or bobs its tail with each breath? Tell a grown-up and call a vet.",
  },
  parrot: {
    food: ["Parrots mostly eat parrot pellets.", "Add washed vegetables and a little fruit every day.", "Nuts and seeds are just treats."],
    water: ["Change the water every day. Parrots drop food in it!", "Give your parrot a dish to bathe in. It's good for feathers."],
    home: ["This kitchen is just pretend. A real bird must never live in a kitchen.", "Smoke from a hot non-stick pan can kill a bird.", "Parrots need a special sun lamp. Sun through a window isn't enough."],
    clean: ["Clean the tray and the dishes every day.", "Keep smoke, candles and sprays far away from birds."],
    play: ["Parrots need company. Never leave one alone all day.", "Parrots are very clever. Give them puzzles, or they get sad.", "Parrots need to fly every day, in a safe room."],
    health: ["A parrot who pulls out feathers needs help.", "Weigh your parrot often. Getting lighter is a warning."],
    never: ["Never give a bird avocado, chocolate or apple pips.", "Never give a bird cola, coffee, tea or alcohol."],
    vet: "The droppings change, or your parrot gets thin or pulls out feathers? Tell a grown-up and call a vet.",
  },
  pony: {
    food: ["Ponies eat grass and hay, a little at a time, all day.", "Cut carrots and apples into long, thin strips.", "Too much rich grass can make a pony ill."],
    water: ["Ponies drink a lot. They need two to five big buckets a day.", "In winter, break the ice on the water."],
    home: ["Ponies live outside in a field, with a dry place to stand.", "Ponies get lonely. They need a pony friend.", "Ask a grown-up to check the field for bad plants, like ragwort."],
    clean: ["Clean mud and stones out of the hooves every day.", "Brush your pony before you ride. Look for sore places.", "Take the poo out of the stable every day."],
    play: ["Always wear a riding hat.", "Walk up to a pony's shoulder. Never walk up from behind.", "After a meal, wait one hour before you ride."],
    health: ["Is your pony rolling or looking at its tummy? Call a vet right away.", "Look at your pony's eyes, legs and poo every day."],
    never: ["Never give a pony ragwort, foxglove, yew, acorns or sycamore seeds.", "Never give a pony cut grass or anything else from the garden."],
    vet: "Your pony rolls, scrapes the ground or won't eat? Tell a grown-up and call a vet right away.",
  },
};

/** Said on every food page and every health page. */
export const BAD_FOOD = "If your pet eats something bad, tell a grown-up and call a vet right away.";
export const PRETEND = "The medicine in this game is just pretend. Only a vet knows what a real pet needs.";

/** How to play, by heading. */
export const RULES: [string, string][] = [
  ["Your pet", "Choose a pet and take good care of it. It needs you every day."],
  ["Friends", "Two or three of the same pet can live together. You look after them all."],
  ["Guide", "Tap the book. It tells you how to care for a real pet."],
  ["Food and water", "Give food, and change the water. Hold the button to fill, and let go in the green part."],
  ["Clean", "Rub the mess away with your finger."],
  ["Play", "Every pet has three games. You can stroke your pet and let it run around too."],
  ["Train", "Press Click at the very moment your pet does the trick."],
  ["Danger", "When you see a red warning, tap it fast."],
  ["Ill", "Is your pet ill? Open Check-up and give medicine. Without care, a pet can die."],
  ["Time", "One day in the game takes ten minutes. Your pet lives on when you close the game, so visit every day."],
];

/** The voice that reads the guides, and where the care facts come from. */
export const VOICE = "The voice is made by a computer, with Kokoro (Apache 2.0).";
export const SOURCES = "PDSA, RSPCA, Blue Cross, Cats Protection, Battersea, Wood Green, World Horse Welfare and the Royal Veterinary College";
/** The page that belongs to what the player just did. */
export const tipFor = (kind: Kind, topic: Topic, turn: number) => {
  const lines = pageOf(kind, topic);
  return lines[turn % lines.length]!;
};
/** The most important line of every page. */
export const quickTips = (kind: Kind) => TOPICS.map((t) => pageOf(kind, t.id)[0]!);

/** The lines on one page of an animal's guide. */
export const pageOf = (kind: Kind, topic: Topic) => (topic === "touch" ? freeLines(kind) : topic === "family" ? familyLines(kind) : topic === "home" ? [...GUIDES[kind].home, ...friendLines(kind)] : GUIDES[kind][topic]);
