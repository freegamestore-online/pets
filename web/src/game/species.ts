/** What makes each animal its own pet: what she eats, learns, plays and fears. */

export type Kind = "dog" | "cat" | "rabbit" | "hamster" | "fish" | "budgie";
export const KINDS: Kind[] = ["dog", "cat", "rabbit", "hamster", "fish", "budgie"];

export interface Food {
  id: string;
  name: string;
  fill: number;
  joy: number;
  tint: string;
  bad?: string;
}
export interface Trick {
  id: string;
  name: string;
  cue: string; // "Click the moment she ..."
  bond: number;
  secs: number; // how long she shows it off
}
export type GameId = "ball" | "flight" | "cups" | "fetch" | "run" | "wand" | "pop" | "wheel" | "rings";
export interface Game {
  id: GameId;
  pic: string;
  name: string;
  text: string;
  how: string;
}
export interface Item {
  id: string;
  name: string;
  cost: number;
  wall?: boolean;
  toy?: boolean;
}
export type IllKind = "cold" | "tummy" | "weak" | "fumes";
export interface Danger {
  id: string;
  call: string; // on the button that fixes it
  fixed: string;
  late: string;
  ill: IllKind;
  harm: number;
}
export interface Coat {
  id: string;
  name: string;
  dot: [string, string];
}

export interface Species {
  id: Kind;
  label: string;
  one: string;
  many: string;
  name: string;
  coats: Coat[];
  foods: Food[];
  treat: string; // her favourite, always welcome
  treatPic: string;
  tricks: Trick[];
  games: Game[];
  toys: Item[];
  dangers: [Danger, Danger];
  ills: Partial<Record<IllKind, { name?: string; why: string }>>;
  tips: string[];
  clean: { button: string; title: string; text: string; done: string; already: string; low: string; need: string };
  water: { title: string; text: string; low: string; good: string };
  bored: string;
  stroke: string;
}

const f = (id: string, name: string, fill: number, joy: number, tint: string, bad?: string): Food => ({ id, name, fill, joy, tint, bad });
const t = (id: string, name: string, cue: string, bond: number, secs: number): Trick => ({ id, name, cue, bond, secs });
const toy = (id: string, name: string, cost: number): Item => ({ id, name, cost, toy: true });
const cups = (what: string): Game => ({ id: "cups", pic: "cups", name: "Cups", text: "Find the treat.", how: `Which cup has the ${what}? Tap it.` });
const pan = (who: string): Danger => ({ id: "pan", call: "Smoke! Turn the pan off", fixed: `Pan off. Smoke is bad for ${who}.`, late: "breathed in the smoke. She needs medicine.", ill: "fumes", harm: 24 });

export const SPECIES: Record<Kind, Species> = {
  dog: {
    id: "dog", label: "Dog", one: "dog", many: "dogs", name: "Daisy",
    coats: [
      { id: "golden", name: "Golden", dot: ["#e9bd77", "#c98d3f"] },
      { id: "brown", name: "Brown", dot: ["#8f5c3b", "#5f3822"] },
      { id: "tan", name: "Black and tan", dot: ["#3a3230", "#c07f45"] },
      { id: "patch", name: "White with patches", dot: ["#fbf6ec", "#a5693c"] },
      { id: "grey", name: "Grey", dot: ["#a9adb5", "#6d727c"] },
    ],
    foods: [
      f("kibble", "Kibble", 60, 3, "#a9703c"), f("wet", "Wet food", 52, 7, "#9b5b3c"), f("chicken", "Chicken", 42, 10, "#e8c79a"), f("carrot", "Carrot", 24, 5, "#ee8a34"), f("egg", "Egg", 34, 8, "#f7d65a"),
      f("bone", "Dog biscuit", 14, 18, "#d9a869"),
      f("chocolate", "Chocolate", 5, 0, "#6b3f28", "Chocolate is poisonous to dogs."), f("grapes", "Grapes", 5, 0, "#7a4a8f", "Grapes are poisonous to dogs."),
    ],
    treat: "bone", treatPic: "bone",
    tricks: [t("sit", "Sit", "sits down", 1, 2.6), t("paw", "Give a paw", "lifts her paw", 1, 2.6), t("down", "Lie down", "lies down", 2, 2.8), t("speak", "Speak", "barks", 2, 1.8), t("spin", "Spin", "spins round", 3, 1.6), t("roll", "Roll over", "rolls over", 4, 2.2)],
    games: [
      { id: "fetch", pic: "ball", name: "Fetch", text: "Throw it. She brings it back.", how: "Tap where to throw the ball. She'll bring it back." },
      { id: "run", pic: "lead", name: "Walk", text: "Jump the logs.", how: "Tap to jump. Hold for a bigger jump." },
      cups("biscuit"),
    ],
    toys: [toy("rope", "Rope", 20), toy("duck", "Squeaky duck", 25), toy("rug", "Cosy rug", 30), toy("frisbee", "Frisbee", 45)],
    dangers: [pan("her lungs"), { id: "bin", call: "She's after the bin! Close it", fixed: "Bin shut. Leftovers can make dogs ill.", late: "ate from the bin. She needs medicine.", ill: "tummy", harm: 16 }],
    ills: { cold: { name: "kennel cough", why: "A dirty coat and damp can bring this on." } },
    tips: ["Walk and play with her every day.", "Change her water every day.", "Never give chocolate or grapes.", "Wash the mud off after a walk.", "Keep the bin shut.", "Quiet, with droopy eyes? She's ill."],
    clean: { button: "Bath", title: "Bath time", text: "Rub the mud off her coat.", done: "Clean and fluffy.", already: "Her coat is clean already.", low: "Her coat is muddy.", need: "a bath" },
    water: { title: "Fresh water", text: "Hold to fill her bowl. Let go in the green band.", low: "Her water needs changing.", good: "Fresh water, filled just right." },
    bored: "wants to play", stroke: "You can also stroke her with your finger any time.",
  },
  cat: {
    id: "cat", label: "Cat", one: "cat", many: "cats", name: "Luna",
    coats: [
      { id: "ginger", name: "Ginger", dot: ["#f0ab63", "#cf7a31"] },
      { id: "tabby", name: "Grey tabby", dot: ["#b4b0a8", "#6f6a64"] },
      { id: "black", name: "Black", dot: ["#46434a", "#232127"] },
      { id: "white", name: "White", dot: ["#ffffff", "#dcd9d4"] },
      { id: "tuxedo", name: "Black and white", dot: ["#2e2c33", "#fbf9f5"] },
    ],
    foods: [
      f("kibble", "Cat biscuits", 56, 3, "#a9703c"), f("wet", "Wet food", 56, 8, "#9b5b3c"), f("fishy", "Fish", 42, 11, "#a9c0cc"), f("chicken", "Chicken", 42, 9, "#e8c79a"), f("pumpkin", "Pumpkin", 22, 4, "#ec9333"),
      f("tuna", "Tuna treat", 14, 18, "#e6a48c"),
      f("onion", "Onion", 5, 0, "#c987a5", "Onion is poisonous to cats."), f("chocolate", "Chocolate", 5, 0, "#6b3f28", "Chocolate is poisonous to cats."),
    ],
    treat: "tuna", treatPic: "tuna",
    tricks: [t("sit", "Sit", "sits down", 1, 2.6), t("boop", "Nose touch", "pokes her nose out", 1, 2), t("paw", "High five", "lifts her paw", 2, 2.4), t("speak", "Meow", "meows", 2, 1.8), t("spin", "Spin", "spins round", 3, 1.6), t("stand", "Stand up", "stands up tall", 4, 2.6)],
    games: [
      { id: "wand", pic: "feather", name: "Feather", text: "Move it. She pounces.", how: "Drag the feather about, then hold it still. She'll pounce." },
      { id: "run", pic: "shelf", name: "Shelves", text: "Jump the gaps.", how: "Tap to jump. Hold for a bigger jump." },
      cups("tuna treat"),
    ],
    toys: [toy("mouse", "Toy mouse", 20), toy("box", "Cardboard box", 25), toy("rug", "Cosy rug", 30), toy("post", "Scratching post", 45)],
    dangers: [pan("her lungs"), { id: "lily", call: "She's sniffing a lily! Move it", fixed: "Lily gone. Lilies are deadly for cats.", late: "licked the lily. She needs medicine.", ill: "tummy", harm: 26 }],
    ills: { cold: { name: "cat flu", why: "An unbrushed coat and a dirty bed can bring this on." } },
    tips: ["Play with her a little, often.", "Change her water every day.", "Never keep lilies near a cat.", "Never give onion or chocolate.", "Brush out her loose fur.", "Hiding, with half-shut eyes? She's ill."],
    clean: { button: "Brush", title: "Brush her", text: "Brush out every bit of loose fur.", done: "Smooth and shiny.", already: "Her coat is smooth already.", low: "Her coat needs a brush.", need: "a brush" },
    water: { title: "Fresh water", text: "Hold to fill her bowl. Let go in the green band.", low: "Her water needs changing.", good: "Fresh water, filled just right." },
    bored: "is bored", stroke: "You can also stroke her with your finger any time.",
  },
  rabbit: {
    id: "rabbit", label: "Rabbit", one: "rabbit", many: "rabbits", name: "Clover",
    coats: [
      { id: "wild", name: "Brown", dot: ["#b58f68", "#7d5c3f"] },
      { id: "white", name: "White", dot: ["#ffffff", "#e0dbd6"] },
      { id: "grey", name: "Grey", dot: ["#a4a7ae", "#6e727b"] },
      { id: "dutch", name: "Black and white", dot: ["#38343a", "#fbf8f4"] },
      { id: "sand", name: "Sandy", dot: ["#ecc48f", "#c9925a"] },
    ],
    foods: [
      f("hay", "Hay", 60, 4, "#cdb45e"), f("greens", "Leafy greens", 38, 9, "#63a844"), f("herbs", "Herbs", 28, 10, "#4b8f45"), f("nuggets", "Pellets", 46, 4, "#8d7a45"), f("apple", "Apple", 20, 9, "#dd4a3d"),
      f("carrot", "Carrot treat", 14, 18, "#ee8a34"),
      f("chocolate", "Chocolate", 5, 0, "#6b3f28", "Chocolate is poisonous to rabbits."), f("potato", "Raw potato", 5, 0, "#c9a566", "Raw potato is bad for rabbits."),
    ],
    treat: "carrot", treatPic: "carrot",
    tricks: [t("come", "Come here", "hops to you", 1, 2.2), t("stand", "Stand up", "stands up tall", 1, 2.6), t("boop", "Nose touch", "pokes her nose out", 2, 2), t("spin", "Spin", "spins round", 2, 1.6), t("hop", "Big hop", "leaps in the air", 3, 1.6), t("flop", "Flop", "flops on her side", 4, 2.8)],
    games: [
      { id: "run", pic: "fence", name: "Hop course", text: "Jump the fences.", how: "Tap to hop. Hold for a bigger hop." },
      { id: "pop", pic: "dig", name: "Dig", text: "Catch the carrots.", how: "Tap each carrot top before it goes back down." },
      cups("carrot"),
    ],
    toys: [toy("willow", "Willow ball", 20), toy("tunnel", "Tunnel", 25), toy("rug", "Cosy rug", 30), toy("rack", "Hay rack", 45)],
    dangers: [pan("her lungs"), { id: "cable", call: "She's by a cable! Unplug it", fixed: "Cable away. Rabbits chew everything.", late: "chewed the cable and got a nasty shock. She needs medicine.", ill: "weak", harm: 22 }],
    ills: { cold: { name: "snuffles", why: "A dirty pen or a damp bed can bring this on." }, tummy: { why: "Old water or the wrong food can bring this on. Rabbits need plenty of hay." } },
    tips: ["Give her hay every day.", "Greens daily, carrots only as a treat.", "Change her water every day.", "Never give chocolate or raw potato.", "Hide cables. She chews.", "Hunched and still? She's ill."],
    clean: { button: "Clean", title: "Sweep her pen", text: "Sweep every mess away.", done: "Lovely and clean.", already: "Her pen is clean already.", low: "Her pen is dirty.", need: "a clean pen" },
    water: { title: "Fresh water", text: "Hold to fill her bowl. Let go in the green band.", low: "Her water needs changing.", good: "Fresh water, filled just right." },
    bored: "is bored", stroke: "You can also stroke her with your finger any time.",
  },
  hamster: {
    id: "hamster", label: "Hamster", one: "hamster", many: "hamsters", name: "Peanut",
    coats: [
      { id: "golden", name: "Golden", dot: ["#e6a659", "#fbf3e4"] },
      { id: "grey", name: "Grey", dot: ["#9b9a9d", "#f4f2ef"] },
      { id: "cream", name: "Cream", dot: ["#f6e1ba", "#e4c48d"] },
      { id: "cocoa", name: "Brown", dot: ["#94653f", "#f1e2cf"] },
      { id: "white", name: "White", dot: ["#ffffff", "#dedad6"] },
    ],
    foods: [
      f("nuggets", "Pellets", 58, 3, "#8d7a45"), f("seed", "Seed mix", 48, 7, "#d9b45f"), f("broccoli", "Broccoli", 28, 7, "#4f9a3f"), f("carrot", "Carrot", 26, 7, "#ee8a34"), f("egg", "Egg", 32, 8, "#f7d65a"),
      f("sunflower", "Sunflower seed", 14, 18, "#6d6a66"),
      f("chocolate", "Chocolate", 5, 0, "#6b3f28", "Chocolate is poisonous to hamsters."), f("orange", "Orange", 5, 0, "#f39a2d", "Orange is too sour for a hamster's tummy."),
    ],
    treat: "sunflower", treatPic: "sunflower",
    tricks: [t("come", "Come here", "runs to you", 1, 2.2), t("stand", "Stand up", "stands up tall", 1, 2.6), t("paw", "High five", "lifts her paw", 2, 2.2), t("spin", "Spin", "spins round", 2, 1.6), t("hold", "Hold a seed", "holds a seed", 3, 2.6), t("roll", "Roll over", "rolls over", 4, 2)],
    games: [
      { id: "wheel", pic: "wheel", name: "Wheel", text: "Tap in time.", how: "Tap each time the light reaches the top." },
      { id: "pop", pic: "dig", name: "Dig", text: "Catch the seeds.", how: "Tap each seed before it sinks back down." },
      cups("sunflower seed"),
    ],
    toys: [toy("chew", "Chew stick", 20), toy("bridge", "Bridge", 25), toy("tube", "Tube", 30), toy("house", "Little house", 45)],
    dangers: [pan("tiny lungs"), { id: "door", call: "Her cage is open! Shut the door", fixed: "Door shut. Hamsters are escape artists.", late: "got out and caught a chill. She needs medicine.", ill: "cold", harm: 16 }],
    ills: { cold: { why: "Dirty bedding or a cold draught can bring this on." } },
    tips: ["Change her bedding before it smells.", "Give her a big wheel to run in.", "Change her water every day.", "Never give chocolate or orange.", "Let her sleep. Don't wake her.", "Wet tail or hunched up? She's ill."],
    clean: { button: "Bedding", title: "Fresh bedding", text: "Rub the old bedding away.", done: "Soft, fresh bedding.", already: "Her bedding is fresh already.", low: "Her bedding is dirty.", need: "fresh bedding" },
    water: { title: "Fresh water", text: "Hold to fill her dish. Let go in the green band.", low: "Her water needs changing.", good: "Fresh water, filled just right." },
    bored: "is bored", stroke: "You can also stroke her with your finger any time.",
  },
  fish: {
    id: "fish", label: "Goldfish", one: "goldfish", many: "goldfish", name: "Bubbles",
    coats: [
      { id: "gold", name: "Gold", dot: ["#ffb03b", "#f0701c"] },
      { id: "ruby", name: "Red and white", dot: ["#e8452c", "#fff5ec"] },
      { id: "lemon", name: "Yellow", dot: ["#ffe36b", "#f1b922"] },
      { id: "ink", name: "Black", dot: ["#4c4a55", "#24222b"] },
      { id: "calico", name: "Blue calico", dot: ["#8fb6d8", "#f08a3c"] },
    ],
    foods: [
      f("flakes", "Flakes", 56, 4, "#d8693c"), f("nuggets", "Sinking pellets", 54, 4, "#8d7a45"), f("peas", "Peas", 30, 8, "#6bb04a"), f("worms", "Bloodworms", 36, 11, "#b5423a"), f("greens", "Leafy greens", 26, 7, "#63a844"),
      f("shrimp", "Shrimp treat", 14, 18, "#f2a08a"),
      f("bread", "Bread", 5, 0, "#dcb377", "Bread swells up inside goldfish."), f("bone", "Biscuit", 5, 0, "#d9a869", "Biscuits are bad for goldfish."),
    ],
    treat: "shrimp", treatPic: "shrimp",
    tricks: [t("come", "Come here", "swims up close", 1, 2.4), t("circle", "Circle", "swims in a circle", 1, 2.2), t("kiss", "Kiss", "kisses the glass", 2, 2.2), t("zigzag", "Zigzag", "zigzags", 2, 2.4), t("hoop", "Through the hoop", "swims through the hoop", 3, 2.4), t("jump", "Jump", "leaps from the water", 4, 1.8)],
    games: [
      { id: "rings", pic: "rings", name: "Rings", text: "Lead her through.", how: "Lead her with your finger. She follows it through the rings." },
      { id: "flight", pic: "swim", name: "Swim", text: "Dodge the reeds.", how: "Hold to rise, let go to sink. Miss the reeds and rocks." },
      { id: "pop", pic: "bubbles", name: "Bubbles", text: "Pop them quick.", how: "Tap each bubble before it's gone." },
    ],
    toys: [toy("plant", "Water plant", 20), toy("snail", "Snail friend", 25), toy("chest", "Treasure chest", 30), toy("castle", "Castle", 45)],
    dangers: [
      { id: "heater", call: "The tank's too hot! Cool it down", fixed: "Just right. Goldfish like cool water.", late: "got too hot. She needs medicine.", ill: "fumes", harm: 22 },
      { id: "lid", call: "The lid is off! Close it", fixed: "Lid on. Goldfish can jump right out.", late: "jumped and bumped herself. She needs medicine.", ill: "weak", harm: 20 },
    ],
    ills: { cold: { name: "white spot", why: "A dirty tank can bring this on." }, tummy: { name: "swim bladder trouble", why: "Old water or the wrong food can bring this on." }, fumes: { name: "heat stress", why: "Goldfish need cool, fresh water." } },
    tips: ["Change part of her water often.", "Only feed what she eats in two minutes.", "Never give bread or biscuits.", "Wipe the green off the glass.", "Keep the tank cool with the lid on.", "Clamped fins or floating oddly? She's ill."],
    clean: { button: "Clean", title: "Clean the glass", text: "Wipe every green patch away.", done: "Crystal clear.", already: "Her tank is clean already.", low: "Her tank is turning green.", need: "a clean tank" },
    water: { title: "Fresh tank water", text: "Hold to fill the jug. Let go in the green band.", low: "Her tank needs fresh water.", good: "Fresh water, measured just right." },
    bored: "is bored", stroke: "She'll also come to your finger on the glass.",
  },
  budgie: {
    id: "budgie", label: "Budgie", one: "budgie", many: "budgies", name: "Kiwi",
    coats: [
      { id: "green", name: "Green", dot: ["#fbe34a", "#64bf38"] },
      { id: "blue", name: "Blue", dot: ["#ffffff", "#4aa6e2"] },
      { id: "violet", name: "Violet", dot: ["#ffffff", "#8566d8"] },
      { id: "yellow", name: "Yellow", dot: ["#fff08a", "#f8d62c"] },
      { id: "snow", name: "White", dot: ["#ffffff", "#d9e3ec"] },
    ],
    foods: [
      f("pellets", "Pellets", 60, 2, "#b98a4d"), f("seed", "Seed mix", 50, 6, "#d9b45f"), f("broccoli", "Broccoli", 34, 7, "#4f9a3f"), f("carrot", "Carrot", 32, 7, "#ee8a34"), f("apple", "Apple", 28, 9, "#dd4a3d"),
      f("millet", "Millet", 16, 18, "#e3c069"),
      f("avocado", "Avocado", 5, 0, "#6f8f3a", "Avocado is poisonous to budgies."), f("chocolate", "Chocolate", 5, 0, "#6b3f28", "Chocolate is poisonous to budgies."),
    ],
    treat: "millet", treatPic: "millet",
    tricks: [t("step", "Step up", "steps on the stick", 1, 2.6), t("turn", "Turn around", "turns around", 1, 1.6), t("wave", "Wave", "lifts her foot", 2, 2.4), t("talk", "Talk", "chatters", 2, 2.4), t("bell", "Ring the bell", "taps the bell", 3, 2), t("dance", "Dance", "bobs her head", 4, 3.6)],
    games: [
      { id: "ball", pic: "ball", name: "Ball", text: "Roll it. She chases.", how: "Tap where the ball should roll. She'll chase it." },
      { id: "flight", pic: "wing", name: "Flight", text: "Fly for millet.", how: "Hold to climb, let go to glide. Miss the pans and jars." },
      cups("millet"),
    ],
    toys: [toy("ladder", "Ladder", 20), toy("mirror", "Mirror", 25), toy("beads", "Bead toy", 30), toy("swing", "Swing", 45)],
    dangers: [{ ...pan("budgies"), fixed: "Pan off. Smoke is deadly for budgies.", harm: 28 }, { id: "window", call: "The window is open! Shut it", fixed: "Window shut. No draughts, no escapes.", late: "caught a cold in the draught. She needs medicine.", ill: "cold", harm: 12 }],
    ills: { fumes: { why: "Smoke from a hot pan is very dangerous for birds." } },
    tips: ["Change her water every day.", "Mix pellets, seed, greens and fruit.", "Never give avocado or chocolate.", "Keep her away from smoke and draughts.", "Turn the light off at night.", "Fluffed up with sleepy eyes? She's ill."],
    clean: { button: "Clean", title: "Clean her tray", text: "Rub every mess away with your finger.", done: "Lovely and clean.", already: "Her cage is clean already.", low: "Her cage is dirty.", need: "a clean cage" },
    water: { title: "Fresh water", text: "Hold on the dish to fill it. Let go in the green band.", low: "Her water needs changing.", good: "Fresh water, filled just right." },
    bored: "is bored", stroke: "You can also stroke her with your finger any time.",
  },
};

export const WALLS: Item[] = [
  { id: "bunting", name: "Bunting", cost: 25 },
  { id: "sage", name: "Green", cost: 35, wall: true },
  { id: "sky", name: "Blue", cost: 35, wall: true },
  { id: "rose", name: "Pink", cost: 35, wall: true },
];

const ILLS: Record<IllKind, { name: string; why: string }> = {
  cold: { name: "a cold", why: "A dirty cage or a cold draught can bring this on." },
  tummy: { name: "a bad tummy", why: "Old water or the wrong food can bring this on." },
  weak: { name: "weakness", why: "She has gone too long without what she needs, or had a bad shock." },
  fumes: { name: "sore lungs", why: "Smoke from a hot pan is dangerous for her." },
};
export const illness = (k: Kind, i: IllKind) => ({ ...ILLS[i], ...SPECIES[k].ills[i] });
export const itemsFor = (k: Kind) => [...SPECIES[k].toys, ...WALLS];
