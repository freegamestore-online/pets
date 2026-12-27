/** The guinea pig, tortoise, parrot and pony: what each one eats, learns, plays and fears. */
import { cups, f, type Kind, pan, type Species, t, toy } from "./kinds";

const stroke = "You can also stroke her with your finger any time.";

export const MORE: Record<Extract<Kind, "guinea" | "tortoise" | "parrot" | "pony">, Species> = {
  guinea: {
    id: "guinea", label: "Guinea pig", one: "guinea pig", many: "guinea pigs", name: "Pumpkin",
    coats: [
      { id: "ginger", name: "Ginger and white", dot: ["#e2954a", "#fbf4e8"] },
      { id: "black", name: "Black and white", dot: ["#3a3539", "#fbf8f4"] },
      { id: "cream", name: "Cream", dot: ["#f3dfb8", "#d9b67c"] },
      { id: "cocoa", name: "Chocolate", dot: ["#805338", "#55331f"] },
      { id: "grey", name: "Grey", dot: ["#a9a9ae", "#6f7078"] },
    ],
    foods: [
      f("hay", "Hay", 60, 4, "#cdb45e"), f("greens", "Leafy greens", 38, 9, "#63a844"), f("herbs", "Herbs", 28, 10, "#4b8f45"), f("nuggets", "Pellets", 46, 4, "#8d7a45"), f("grass", "Fresh grass", 30, 10, "#6fb043"),
      f("pepper", "Sweet pepper", 14, 18, "#e2523f"),
      f("avocado", "Avocado", 5, 0, "#6c8f3a", "Avocado is poisonous to guinea pigs."), f("potato", "Raw potato", 5, 0, "#c9a566", "Potato is poisonous to guinea pigs."),
    ],
    treat: "pepper", treatPic: "pepper",
    tricks: [t("come", "Come here", "trots to you", 1, 2.2), t("boop", "Nose touch", "pokes her nose out", 1, 2), t("speak", "Wheek", "wheeks", 2, 1.8), t("stand", "Stand up", "stands up tall", 2, 2.6), t("spin", "Circle", "trots in a circle", 3, 1.6), t("hop", "Popcorn", "jumps for joy", 4, 1.6)],
    games: [
      { id: "trail", pic: "grass", name: "Garden", text: "Find safe plants.", how: "Slide to steer. Eat the safe plants. Leave the bad ones." },
      { id: "pop", pic: "dig", name: "Veg patch", text: "Catch the carrots.", how: "Tap each carrot top before it goes back down." },
      cups("pepper"),
    ],
    toys: [toy("willow", "Willow ball", 20), toy("tunnel", "Tunnel", 25), toy("house", "Hidey house", 30), toy("rack", "Hay rack", 45)],
    dangers: [pan("her lungs"), { id: "hot", call: "The heater's too hot! Turn it down", fixed: "Heater down. Guinea pigs get too hot quickly.", late: "got much too hot. She needs medicine.", ill: "weak", harm: 20 }],
    ills: {
      cold: { why: "Damp bedding or a cold draught can bring this on." },
      tummy: { why: "Old water or the wrong food can bring this on. She needs lots of hay." },
      weak: { why: "She has gone too long without good food, or got too hot. She needs vitamin C from fresh greens every day." },
    },
    tips: ["Hay all day, every day.", "Fresh greens daily, for vitamin C.", "Change her water every day.", "Never give avocado or potato.", "Give her a house to hide in.", "Hunched and not eating? She's ill."],
    clean: { button: "Clean", title: "Sweep her pen", text: "Sweep every mess away.", done: "Lovely and clean.", already: "Her pen is clean already.", low: "Her pen is dirty.", need: "a clean pen" },
    water: { title: "Fresh water", text: "Hold to fill her bowl. Let go in the green band.", low: "Her water needs changing.", good: "Fresh water, filled just right." },
    bored: "is bored", stroke,
  },
  tortoise: {
    id: "tortoise", label: "Tortoise", one: "tortoise", many: "tortoises", name: "Shelly",
    coats: [
      { id: "honey", name: "Honey", dot: ["#dcae50", "#6b4c26"] },
      { id: "sand", name: "Sandy", dot: ["#e6cf9b", "#a98a55"] },
      { id: "olive", name: "Olive", dot: ["#a5a052", "#4c4d22"] },
      { id: "dark", name: "Dark brown", dot: ["#5a493d", "#d5a95a"] },
      { id: "star", name: "Star pattern", dot: ["#54402b", "#f0d58c"] },
    ],
    foods: [
      f("dandelion", "Dandelions", 56, 10, "#e9c02f"), f("plantain", "Plantain leaves", 50, 6, "#5f9b46"), f("chickweed", "Chickweed", 42, 7, "#7dbb58"), f("honeysuckle", "Honeysuckle", 28, 9, "#efc978"), f("greens", "Leafy greens", 24, 7, "#63a844"),
      f("hibiscus", "Hibiscus flower", 14, 18, "#e2557a"),
      f("strawberry", "Strawberry", 5, 0, "#dd3d47", "Fruit is too sugary. It upsets a tortoise's tummy."), f("sprayed", "Sprayed weeds", 5, 0, "#8a9a58", "Weeds sprayed with garden chemicals are poisonous."),
    ],
    treat: "hibiscus", treatPic: "hibiscus",
    tricks: [t("boop", "Nose touch", "pokes her nose out", 1, 2.2), t("come", "Come here", "walks to you", 1, 2.8), t("stretch", "Long neck", "stretches her neck up", 2, 2.6), t("peek", "Peekaboo", "tucks in and peeps out", 2, 2.8), t("spin", "Slow turn", "turns all the way round", 3, 2.6), t("stand", "Climb up", "puts her front feet up", 4, 2.8)],
    games: [
      { id: "trail", pic: "dandelion", name: "Weed walk", text: "Find tasty weeds.", how: "Slide to steer. Eat the safe weeds. Leave the bad ones." },
      { id: "ball", pic: "ball", name: "Ball push", text: "Roll it. She follows.", how: "Tap where the ball should roll. She'll plod after it." },
      cups("flower"),
    ],
    toys: [toy("pot", "Safe plant", 20), toy("log", "Climbing log", 25), toy("house", "Hidey house", 30), toy("rocks", "Warm rocks", 45)],
    dangers: [
      { id: "lamp", call: "Her warm lamp is off! Turn it on", fixed: "Lamp on. Tortoises can't warm themselves up.", late: "got much too cold. She needs medicine.", ill: "cold", harm: 18 },
      { id: "hatch", call: "Her door is open! Shut it", fixed: "Door shut. Tortoises are good at wandering off.", late: "wandered into the cold. She needs medicine.", ill: "cold", harm: 14 },
    ],
    ills: {
      cold: { name: "a runny nose", why: "Getting cold or damp can bring this on. She needs her warm lamp." },
      tummy: { why: "Old water or the wrong food can bring this on. Fruit is too sugary for her." },
      weak: { name: "a soft shell", why: "She has gone too long without what she needs. Weeds, calcium and her special lamp keep her shell strong." },
    },
    tips: ["Feed her weeds and leaves, not fruit.", "Dust her food with calcium.", "Change her water every day.", "Keep her lamp on in the day.", "Wash your hands after touching her.", "Runny nose or bubbles? She's ill."],
    clean: { button: "Bath", title: "Warm bath", text: "Rub the mud off her shell. Gently!", done: "Warm, clean and shiny.", already: "Her shell is clean already.", low: "Her shell is muddy.", need: "a warm bath" },
    water: { title: "Fresh water", text: "Hold to fill her shallow dish. Let go in the green band.", low: "Her water needs changing.", good: "Fresh water, filled just right." },
    bored: "wants to explore", stroke: "You can also stroke her shell with your finger any time.",
  },
  parrot: {
    id: "parrot", label: "Parrot", one: "parrot", many: "parrots", name: "Coco",
    coats: [
      { id: "grey", name: "Grey", dot: ["#a5abb3", "#d2343a"] },
      { id: "red", name: "Red", dot: ["#dc3a35", "#2f69b8"] },
      { id: "blue", name: "Blue and gold", dot: ["#2f86cf", "#f4b832"] },
      { id: "green", name: "Green", dot: ["#4fae47", "#f0cf3e"] },
      { id: "pink", name: "Pink", dot: ["#f0a3ac", "#d9d3d6"] },
    ],
    foods: [
      f("pellets", "Pellets", 60, 4, "#b98a4e"), f("broccoli", "Broccoli", 28, 8, "#4f9a45"), f("carrot", "Carrot", 26, 8, "#ee8a34"), f("pepper", "Sweet pepper", 24, 10, "#e2523f"), f("apple", "Apple", 20, 10, "#dd4a3d"),
      f("nuts", "Nut", 14, 18, "#b9824a"),
      f("avocado", "Avocado", 5, 0, "#6c8f3a", "Avocado is deadly for parrots."), f("chocolate", "Chocolate", 5, 0, "#6b3f28", "Chocolate is poisonous to parrots."),
    ],
    treat: "nuts", treatPic: "nuts",
    tricks: [t("step", "Step up", "steps up", 1, 2.6), t("wave", "Wave", "lifts her foot", 1, 2.4), t("turn", "Turn round", "turns round", 2, 1.6), t("wings", "Big wings", "opens her wings wide", 2, 2.4), t("dance", "Dance", "bobs up and down", 3, 3), t("talk", "Talk", "opens her beak", 4, 2.2)],
    games: [
      { id: "copy", pic: "copy", name: "Copy me", text: "Repeat her tune.", how: "Listen to her tune, then tap the same colours in order." },
      { id: "flight", pic: "wing", name: "Flight", text: "Fly for nuts.", how: "Hold to climb, let go to glide. Miss the pans and jars." },
      cups("nut"),
    ],
    toys: [toy("ladder", "Ladder", 20), toy("beads", "Bead toy", 25), toy("swing", "Swing", 30), toy("puzzle", "Puzzle box", 45)],
    dangers: [{ ...pan("parrots"), fixed: "Pan off. Pan smoke is deadly for parrots.", harm: 28 }, { id: "window", call: "The window is open! Shut it", fixed: "Window shut. No draughts, no escapes.", late: "caught a cold in the draught. She needs medicine.", ill: "cold", harm: 12 }],
    ills: { fumes: { why: "Smoke from a hot pan is very dangerous for birds." }, cold: { why: "A dirty stand or a cold draught can bring this on." } },
    tips: ["Talk and play with her every day.", "Mostly pellets, with fresh veg.", "Nuts are only a treat.", "Never give avocado or chocolate.", "Keep her away from pans and smoke.", "Fluffed up and quiet? She's ill."],
    clean: { button: "Clean", title: "Clean her stand", text: "Rub every mess away with your finger.", done: "Lovely and clean.", already: "Her stand is clean already.", low: "Her stand is dirty.", need: "a clean stand" },
    water: { title: "Fresh water", text: "Hold on the dish to fill it. Let go in the green band.", low: "Her water needs changing.", good: "Fresh water, filled just right." },
    bored: "wants company", stroke,
  },
  pony: {
    id: "pony", label: "Pony", one: "pony", many: "ponies", name: "Star",
    coats: [
      { id: "chestnut", name: "Chestnut", dot: ["#b9683a", "#e2ab6a"] },
      { id: "bay", name: "Bay", dot: ["#7d4b2c", "#2a211f"] },
      { id: "grey", name: "Grey", dot: ["#dcdde0", "#8f949c"] },
      { id: "gold", name: "Golden", dot: ["#dfb068", "#fbf3df"] },
      { id: "patch", name: "Brown and white", dot: ["#94593a", "#fbf6ee"] },
    ],
    foods: [
      f("hay", "Hay", 60, 6, "#cdb45e"), f("grass", "Fresh grass", 44, 10, "#6fb043"), f("chaff", "Chaff", 38, 5, "#c9b36a"), f("nuggets", "Pony nuts", 34, 7, "#8d7a45"), f("carrot", "Carrot sticks", 20, 11, "#ee8a34"),
      f("apple", "Apple slice", 14, 18, "#dd4a3d"),
      f("ragwort", "Ragwort", 5, 0, "#e3b92c", "Ragwort is poisonous to ponies."), f("clippings", "Lawn clippings", 5, 0, "#7fae52", "Lawn clippings can give ponies bad tummy ache."),
    ],
    treat: "apple", treatPic: "apple",
    tricks: [t("come", "Come here", "walks to you", 1, 2.4), t("paw", "Give a hoof", "lifts her hoof", 1, 2.6), t("speak", "Neigh", "neighs", 2, 1.8), t("smile", "Smile", "curls her lip up", 2, 2.2), t("bow", "Bow", "bows down low", 3, 2.6), t("hop", "Jump", "jumps up", 4, 1.6)],
    games: [
      { id: "run", pic: "fence", name: "Jumping", text: "Jump the fences.", how: "Tap to jump. Hold for a bigger jump." },
      { id: "trail", pic: "horseshoe", name: "Trail ride", text: "Find good food.", how: "Slide to steer. Eat the good food. Leave the bad plants." },
      cups("apple"),
    ],
    toys: [toy("lick", "Salt lick", 20), toy("bigball", "Big ball", 25), toy("blanket", "Stable rug", 30), toy("net", "Hay net", 45)],
    dangers: [
      { id: "ragwort", call: "Ragwort in her hay! Take it out", fixed: "Ragwort gone. It's poisonous, even dried.", late: "ate ragwort. She needs medicine.", ill: "tummy", harm: 26 },
      { id: "gate", call: "Her door is open! Shut it", fixed: "Door shut. No wandering near the road.", late: "got out and hurt her leg. She needs medicine.", ill: "weak", harm: 18 },
    ],
    ills: {
      cold: { why: "A dirty, dusty stable can bring this on." },
      tummy: { name: "colic", why: "Old water or the wrong food can bring this on. It's a very bad tummy ache, so call the vet quickly." },
      weak: { name: "a sore leg", why: "She has gone too long without what she needs, or hurt herself." },
    },
    tips: ["Hay or grass, little and often.", "Fill her water every day. She drinks a lot.", "Brush her and check her hooves daily.", "Never give ragwort or lawn clippings.", "Let her walk and run every day.", "Rolling and looking at her tummy? Call the vet."],
    clean: { button: "Brush", title: "Brush her coat", text: "Brush the mud off her coat.", done: "Shiny and smart.", already: "Her coat is shiny already.", low: "Her coat is muddy.", need: "a good brush" },
    water: { title: "Fresh water", text: "Hold to fill her bucket. Let go in the green band.", low: "Her water needs changing.", good: "Fresh water, filled just right." },
    bored: "wants to go out", stroke,
  },
};
