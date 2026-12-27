/** Breeds and varieties: what each is called, looks like and needs, from vets and animal charities. */
import type { Topic } from "./guides";
import type { Coat, Kind } from "./kinds";
import { SPECIES } from "./species";
import { COATS } from "./looks";

export interface Job {
  id: string;
  button: string;
  done: string;
  why: string;
}
export interface Breed {
  id: string;
  name: string;
  about: string; // one line on the choosing screen
  coats: Coat[];
  notes: Partial<Record<Topic, string>>; // added to the care guide
  need?: Partial<Record<"food" | "water" | "fun" | "clean" | "rest", number>>; // how much faster a need drops
  job?: Job; // extra care, once a day
}

/** What can be chosen beyond breed and colour. An empty string is the way she'd usually look. */
export interface Style {
  eyes: string;
  mark: string;
  size: string;
  wear: string;
}
export const PLAIN: Style = { eyes: "", mark: "", size: "", wear: "" };

type Raw = Omit<Breed, "coats" | "notes"> & { coats?: string; notes?: Breed["notes"] };
const dots = (kind: Kind, breed: string, list: string): Coat[] =>
  list.split(",").map((s) => {
    const [id, name, a, b] = s.split(":") as [string, string, string?, string?];
    const c = COATS[`${kind}/${breed}`]?.[id];
    return { id, name, dot: c ? [c.base, c.tint ?? (c.mane && c.mane !== c.base ? c.mane : c.under)] : [a!, b!] };
  });

const RAW: Record<Kind, Raw[]> = {
  dog: [
    { id: "", name: "Crossbreed", about: "A bit of everything. Every one is different." },
    { id: "labrador", name: "Labrador", about: "Loves food and long walks. Gets fat easily.", coats: "yellow:Yellow,black:Black,chocolate:Chocolate", need: { fun: 1.25, food: 1.1 }, notes: { food: "Labradors love food and get fat easily. Weigh every meal.", play: "Labradors need lots of exercise. They love to fetch.", clean: "Brush a Labrador every week." }, job: { id: "weigh", button: "Weigh her", done: "Just right. Weighing her keeps her slim.", why: "Labradors get heavy easily." } },
    { id: "poodle", name: "Poodle", about: "Clever and lively, with curls to brush every day.", coats: "white:White,apricot:Apricot,black:Black,silver:Silver", need: { clean: 1.5, fun: 1.15 }, notes: { clean: "A poodle's curls never stop growing. Brush them every day, and visit a groomer.", play: "Poodles are very clever. Teach them new tricks." }, job: { id: "groom", button: "Brush her curls", done: "No knots left. Good job.", why: "Curls tangle every day." } },
    { id: "dachshund", name: "Dachshund", about: "A long back and short legs. No jumping off the sofa!", coats: "red:Red,tan:Black and tan,chocolate:Chocolate and tan", need: { fun: 0.95 }, notes: { home: "A dachshund's long back hurts easily. Use a ramp, so there's no jumping.", play: "Dachshunds need one hour of exercise a day, or more. Mini ones need half an hour.", clean: "Brush a dachshund every week." }, job: { id: "back", button: "Set up her ramp", done: "Now she can walk down and spare her back.", why: "Jumping can hurt a long back." } },
    { id: "jackrussell", name: "Jack Russell", about: "Small, fast and never tired.", coats: "tan:White and tan,black:White and black", need: { fun: 1.4 }, notes: { play: "Jack Russells are small, but they need more than one hour of exercise a day.", home: "A bored Jack Russell digs and barks." }, job: { id: "sniff", button: "Hide treats to sniff out", done: "She found them all. Busy nose, happy dog.", why: "A clever nose needs a job." } },
  ],
  cat: [
    { id: "", name: "Moggy", about: "A mix of cats. Most pet cats are moggies." },
    { id: "persian", name: "Persian", about: "Long fur and a flat face. Needs brushing every day.", coats: "white:White,cream:Cream,blue:Blue grey,ginger:Ginger", need: { clean: 1.6, fun: 0.85 }, notes: { clean: "Brush a Persian every day. Gently wipe the corners of the eyes.", health: "A flat face makes it hard to breathe. Take a Persian to the vet every year." }, job: { id: "eyes", button: "Wipe her eyes", done: "Clean and comfy.", why: "Flat faces make eyes run." } },
    { id: "siamese", name: "Siamese", about: "Very chatty, and lonely without you.", coats: "seal:Seal,chocolate:Chocolate,blue:Blue", need: { fun: 1.4 }, notes: { play: "Siamese cats talk a lot, and they get lonely. Spend lots of time together.", home: "Siamese cats love high places to climb.", clean: "Brush a Siamese every week." }, job: { id: "chat", button: "Have a chat with her", done: "Meow! She told you all about her day.", why: "Siamese cats hate being ignored." } },
    { id: "mainecoon", name: "Maine Coon", about: "A gentle giant with thick fur.", coats: "brown:Brown tabby,silver:Silver tabby,red:Red tabby,black:Black", need: { food: 1.2, clean: 1.4 }, notes: { clean: "Brush a Maine Coon's thick fur every day.", home: "Maine Coons grow very big. They need a big bed, a big tray and room to run." }, job: { id: "comb", button: "Comb her thick fur", done: "Smooth, with no knots.", why: "Long fur gets knots if you skip a day." } },
  ],
  rabbit: [
    { id: "", name: "Crossbreed", about: "A bit of everything, and often strong." },
    { id: "dwarf", name: "Netherland Dwarf", about: "Tiny, quick and easily scared.", coats: "grey:Grey,black:Black,white:White,fawn:Fawn", need: { food: 0.9, fun: 1.1 }, notes: { play: "Dwarf rabbits scare easily. Move slowly, and let them come to you.", health: "Check a dwarf rabbit's teeth. They can grow crooked." }, job: { id: "teeth", button: "Check her teeth", done: "Nice and short. Hay keeps them that way.", why: "Small faces can mean crooked teeth." } },
    { id: "lop", name: "Mini Lop", about: "Floppy ears that you check often.", coats: "sand:Sandy,grey:Grey,white:White,brown:Brown", notes: { health: "Floppy ears get sore easily. Look inside a lop's ears often, and check the teeth too." }, job: { id: "ears", button: "Check her ears", done: "Clean and pink inside.", why: "Air can't get into floppy ears." } },
    { id: "lionhead", name: "Lionhead", about: "A fluffy mane to brush.", coats: "fawn:Fawn,grey:Grey,white:White,cocoa:Brown", need: { clean: 1.35 }, notes: { clean: "Brush a lionhead's mane often, so it doesn't get knots.", play: "A big mane can cover the eyes. Come from the front, so you don't scare a lionhead." }, job: { id: "mane", button: "Brush her mane", done: "Fluffy, and she can see again.", why: "A long mane gets knots easily." } },
  ],
  hamster: [
    { id: "", name: "Syrian", about: "The biggest hamster. Always lives alone." },
    { id: "winterwhite", name: "Winter White", about: "A small dwarf hamster with a dark stripe.", coats: "grey:Grey,pearl:Pearl,sapphire:Blue grey", need: { food: 0.95 }, notes: { play: "A Winter White needs a wheel about 22 to 25 cm wide.", home: "Dwarf hamsters can squeeze through tiny gaps. Check the bars." }, job: { id: "forage", button: "Scatter her food", done: "She's stuffing her cheeks.", why: "Hamsters love to hunt for food." } },
    { id: "roborovski", name: "Roborovski", about: "Tiny and super fast. Best for watching.", coats: "sand:Sandy,white:White", need: { fun: 1.3, food: 0.9 }, notes: { play: "Roborovskis are tiny and very fast. Watch them, don't chase them. Their wheel is about 20 to 22 cm wide." }, job: { id: "sand", button: "Fill her sand bath", done: "Roll, roll. Her fur is clean.", why: "Rolling in sand keeps the fur clean." } },
    { id: "chinese", name: "Chinese", about: "Long, slim and a great climber.", coats: "brown:Brown,spot:White with a stripe", need: { fun: 1.15 }, notes: { play: "A Chinese hamster needs a wheel about 25 to 27 cm wide." }, job: { id: "forage", button: "Scatter her food", done: "She's stuffing her cheeks.", why: "Hamsters love to hunt for food." } },
  ],
  guinea: [
    { id: "", name: "American", about: "Short, smooth fur. Easy to care for." },
    { id: "abyssinian", name: "Abyssinian", about: "Swirls of fur all over.", coats: "ginger:Ginger and white:#faf4ea:#cf7f3c,black:Black and tan:#322d33:#a8602e,cream:Cream:#efd6a8:#fff6e6,cocoa:Chocolate:#7f5338:#a3785a,grey:Grey:#8b8378:#c9bfb1", need: { clean: 1.15 }, notes: { clean: "Hay hides in an Abyssinian's swirls. Brush them every week." }, job: { id: "swirl", button: "Pick out the hay", done: "Tidy swirls.", why: "Hay gets stuck in the swirls." } },
    { id: "peruvian", name: "Peruvian", about: "Very long hair. Needs combing every day.", coats: "ginger:Ginger and white:#faf4ea:#cf7f3c,black:Black and tan:#322d33:#a8602e,cream:Cream:#efd6a8:#fff6e6,cocoa:Chocolate:#7f5338:#a3785a,grey:Grey:#8b8378:#c9bfb1", need: { clean: 1.7 }, notes: { clean: "Comb a Peruvian every day. Some owners trim the long hair, so it stays clean.", health: "Long hair gets dirty underneath. In warm weather, check the bottom two times a day." }, job: { id: "comb", button: "Comb her long hair", done: "Silky, with no knots.", why: "Long hair knots every day." } },
    { id: "teddy", name: "Teddy", about: "Thick, springy fur, like a teddy bear.", coats: "ginger:Ginger and white:#faf4ea:#cf7f3c,black:Black and tan:#322d33:#a8602e,cream:Cream:#efd6a8:#fff6e6,cocoa:Chocolate:#7f5338:#a3785a,grey:Grey:#8b8378:#c9bfb1", need: { clean: 1.1 }, notes: { clean: "Brush a Teddy's thick, springy fur every week." }, job: { id: "brush", button: "Brush her springy fur", done: "Boing! Clean and springy.", why: "Dust hides in thick fur." } },
  ],
  fish: [
    { id: "", name: "Common goldfish", about: "Strong and fast. Grows big." },
    { id: "fantail", name: "Fantail", about: "A round fish with a double tail.", coats: "gold:Gold:#ffb03b:#f0701c,ruby:Red and white:#e8452c:#fff5ec,lemon:Yellow:#ffe36b:#f1b922,calico:Blue calico:#8fb6d8:#f08a3c", need: { clean: 1.1 }, notes: { home: "Fancy goldfish swim slowly. Keep the water calm, and don't add fast fish.", food: "Give fancy goldfish food that sinks slowly." }, job: { id: "flow", button: "Slow the filter down", done: "Gentle water. Easy swimming.", why: "Round fish get tired in fast water." } },
    { id: "oranda", name: "Oranda", about: "A goldfish with a bumpy cap.", coats: "gold:Gold:#ffb03b:#f0701c,redcap:Red cap:#e8452c:#fff5ec,ruby:Red and white:#e8452c:#fff5ec,calico:Blue calico:#8fb6d8:#f08a3c", need: { clean: 1.2 }, notes: { health: "An oranda's cap can grow over the eyes. Check that your fish can see.", home: "Fancy goldfish swim slowly. Keep the water calm, and don't add fast fish.", food: "Give fancy goldfish food that sinks slowly." }, job: { id: "cap", button: "Check her cap", done: "Clean, and she can see well.", why: "The cap can cover the eyes." } },
    { id: "moor", name: "Black Moor", about: "Big round eyes that can't see well.", coats: "ink:Black:#4c4a55:#24222b,bronze:Bronze:#8a6a3c:#4c3a24", need: { clean: 1.1 }, notes: { home: "A moor's big eyes scratch easily. Put nothing sharp in the tank, and keep the water calm.", food: "Moors can't see well. Give food that sinks slowly, always in the same spot." }, job: { id: "edges", button: "Check for sharp edges", done: "All smooth. Her eyes are safe.", why: "Big eyes scratch easily." } },
  ],
  tortoise: [
    { id: "", name: "Hermann's", about: "A small, friendly tortoise from warm woods." },
    { id: "horsfield", name: "Horsfield's", about: "Small and round. Loves to dig.", coats: "sand:Sandy:#e6cf9b:#a98a55,olive:Olive:#a5a052:#4c4d22", need: { fun: 1.15 }, notes: { home: "Horsfield's tortoises are great diggers. They need deep soil, and a wall that goes under the ground." }, job: { id: "dig", button: "Loosen her soil", done: "Off she goes, digging.", why: "Horsfield's tortoises need to dig." } },
    { id: "spur", name: "Spur-thighed", about: "Has a little spur on each back leg.", coats: "honey:Honey:#dcae50:#6b4c26,olive:Olive:#a5a052:#4c4d22,dark:Dark brown:#5a493d:#d5a95a", notes: { health: "Before a winter sleep, take a spur-thighed tortoise to the vet." }, job: { id: "weigh", button: "Weigh her", done: "A good weight. Write it down.", why: "The weight shows if a tortoise is well." } },
    { id: "marginated", name: "Marginated", about: "The biggest one, with a wavy shell.", coats: "dark:Black and gold:#3f342c:#d5a95a,honey:Honey:#dcae50:#6b4c26", need: { food: 1.15 }, notes: { home: "A marginated tortoise can grow to 40 cm long. It needs a lot of garden." }, job: { id: "weigh", button: "Weigh her", done: "A good weight. Write it down.", why: "The weight shows if a tortoise is well." } },
  ],
  budgie: [
    { id: "", name: "Pet budgie", about: "Small, slim and quick. About 18 cm long." },
    { id: "show", name: "Show budgie", about: "Bigger, with a fluffy head.", coats: "green:Green:#fbe34a:#64bf38,blue:Blue:#ffffff:#4aa6e2,violet:Violet:#ffffff:#8566d8,yellow:Yellow:#fff08a:#f8d62c,snow:White:#ffffff:#d9e3ec", need: { food: 1.1 }, notes: { health: "A show budgie's head feathers can cover the eyes. Check that your bird can see." }, job: { id: "brow", button: "Check she can see", done: "Bright eyes under all that fluff.", why: "Head feathers can cover the eyes." } },
    { id: "crested", name: "Crested", about: "Has a little fringe of feathers.", coats: "green:Green:#fbe34a:#64bf38,blue:Blue:#ffffff:#4aa6e2,violet:Violet:#ffffff:#8566d8,yellow:Yellow:#fff08a:#f8d62c,snow:White:#ffffff:#d9e3ec", notes: { clean: "Offer a small bath. It keeps the crest clean." }, job: { id: "bath", button: "Offer a bath", done: "Splash! A tidy crest.", why: "Bathing keeps feathers clean." } },
  ],
  parrot: [
    { id: "grey", name: "African Grey", about: "The best talker. Needs a special lamp.", coats: "grey:Grey:#a5abb3:#d2343a,timneh:Dark grey:#7a7f88:#7a3440", need: { fun: 1.2 }, notes: { health: "African greys need good food and a special UV lamp. It keeps their bones strong.", play: "African greys are very clever. They get upset when they're bored." }, job: { id: "lamp", button: "Turn on her UV lamp", done: "The light helps keep her bones strong.", why: "African greys need UV light." } },
    { id: "macaw", name: "Macaw", about: "Huge, loud and colorful.", coats: "red:Red:#dc3a35:#2f69b8,blue:Blue and gold:#2f86cf:#f4b832", need: { food: 1.15, fun: 1.2 }, notes: { home: "Macaws are huge and loud. They need room to spread their wings.", food: "Macaws get fat easily. Nuts are just treats." }, job: { id: "wood", button: "Give wood to chew", done: "Crunch! That keeps her beak busy.", why: "Macaws need to chew." } },
    { id: "amazon", name: "Amazon", about: "A singer who loves food.", coats: "green:Green:#4fae47:#f0cf3e,bluefront:Blue front:#4fae47:#4fa3e0", need: { food: 1.1 }, notes: { food: "Amazons get fat easily. Give lots of vegetables, and only a few seeds." }, job: { id: "wing", button: "Do wing exercises", done: "Flap, flap! Good exercise.", why: "Amazons get fat easily." } },
    { id: "cockatoo", name: "Cockatoo", about: "Very cuddly. Hates to be alone.", coats: "pink:Pink:#f0a3ac:#d9d3d6,white:White:#ffffff:#f4dc5a", need: { fun: 1.35 }, notes: { play: "Cockatoos need lots of company. A lonely one can pull out its feathers.", food: "Galahs, the pink cockatoos, get fat easily." }, job: { id: "bath", button: "Mist her feathers", done: "Shake, shake! Less dust.", why: "Cockatoos have dusty feathers." } },
  ],
  pony: [
    { id: "", name: "Cross pony", about: "A bit of everything, and good fun." },
    { id: "shetland", name: "Shetland", about: "Tiny, strong and always hungry.", coats: "black:Black,chestnut:Chestnut,patch:Black and white", need: { food: 0.85, clean: 1.1 }, notes: { food: "Too much rich grass makes Shetlands fat, and it hurts their feet. Give only a little.", health: "Are the feet warm and sore? That's a serious illness. Call the vet right away.", home: "Shetlands grow a thick winter coat. They don't often need a rug." }, job: { id: "grass", button: "Move her off rich grass", done: "Hay now, and healthy feet.", why: "Too much rich grass hurts a pony's feet." } },
    { id: "welsh", name: "Welsh", about: "Pretty, quick and clever.", coats: "grey:Grey,chestnut:Chestnut,bay:Bay", need: { fun: 1.2 }, notes: { food: "Too much rich grass makes Welsh ponies fat, and it hurts their feet. Give only a little.", play: "Welsh ponies are lively. They need exercise every day." }, job: { id: "grass", button: "Move her off rich grass", done: "Hay now, and healthy feet.", why: "Too much rich grass hurts a pony's feet." } },
    { id: "exmoor", name: "Exmoor", about: "A strong, wild pony with a pale nose.", coats: "bay:Bay,brown:Dark brown", need: { food: 0.9, rest: 0.9 }, notes: { home: "An Exmoor's thick winter coat keeps out rain and snow. It doesn't often need a rug.", food: "Exmoors are used to rough grass. Rich grass is too much for them." }, job: { id: "hooves", button: "Pick out her hooves", done: "No stones in there now.", why: "Mud and stones hurt a pony's feet." } },
  ],
};

export const BREEDS = Object.fromEntries(
  (Object.keys(RAW) as Kind[]).map((k) => [k, RAW[k].map((r): Breed => ({ ...r, notes: r.notes ?? {}, coats: r.coats ? dots(k, r.id, r.coats) : SPECIES[k].coats.filter((c) => c.id !== "star") }))]),
) as Record<Kind, Breed[]>;

export const breedOf = (kind: Kind, id: string): Breed => BREEDS[kind].find((b) => b.id === id) ?? BREEDS[kind][0]!;
/** Parrots were kept by colour before they had breeds. */
export const breedFor = (kind: Kind, colour: string): string => (kind === "parrot" ? BREEDS.parrot.find((b) => b.coats.some((c) => c.id === colour))?.id ?? "grey" : "");
export const coatName = (kind: Kind, breed: string, colour: string): Coat => breedOf(kind, breed).coats.find((c) => c.id === colour) ?? SPECIES[kind].coats.find((c) => c.id === colour) ?? breedOf(kind, breed).coats[0]!;

export interface Choice {
  id: string;
  name: string;
  tint?: string;
}
const NOTHING: Choice = { id: "", name: "None" };
const usual = (name = "Usual"): Choice => ({ id: "", name });
const WEAR = [["red", "Red", "#c8323a"], ["blue", "Blue", "#2f74c0"], ["green", "Green", "#3c8f4a"], ["purple", "Purple", "#7c4fb5"]].map(([id, name, tint]) => ({ id: id!, name: name!, tint: tint! }));
export const wearTint = (id: string) => WEAR.find((w) => w.id === id)?.tint ?? "";

const EYES: Partial<Record<Kind, Choice[]>> = {
  dog: [usual(), { id: "brown", name: "Brown", tint: "#6b3d1c" }, { id: "amber", name: "Amber", tint: "#b9782a" }, { id: "blue", name: "Blue", tint: "#6fa6d6" }],
  cat: [usual(), { id: "green", name: "Green", tint: "#7fae45" }, { id: "gold", name: "Gold", tint: "#dfae34" }, { id: "copper", name: "Copper", tint: "#c06a24" }, { id: "blue", name: "Blue", tint: "#5da3cf" }],
  rabbit: [usual(), { id: "brown", name: "Brown", tint: "#4a2c18" }, { id: "blue", name: "Blue", tint: "#4b7fb5" }],
  pony: [usual(), { id: "brown", name: "Brown", tint: "#3f2415" }, { id: "blue", name: "Blue", tint: "#7fb0d8" }],
};
const WHITE: Choice[] = [NOTHING, { id: "socks", name: "Socks" }, { id: "bib", name: "Bib" }, { id: "blaze", name: "Blaze" }, { id: "all", name: "All" }];
const PONY: Choice[] = [NOTHING, { id: "socks", name: "Socks" }, { id: "blaze", name: "Blaze" }, { id: "all", name: "Both" }];

const pale = (hex: string) => [1, 3, 5].every((i) => parseInt(hex.slice(i, i + 2), 16) > 215);

/** The choices that make sense for this breed. Siamese cats always have blue eyes, and Exmoors never have white. */
export function choices(kind: Kind, breed: string, colour: string): { key: keyof Style; label: string; list: Choice[] }[] {
  const out: { key: keyof Style; label: string; list: Choice[] }[] = [];
  const c = COATS[`${kind}/${breed}`]?.[colour] ?? COATS[kind]?.[colour];
  if (c && ["dog", "cat", "rabbit", "guinea", "pony"].includes(kind) && breed !== "siamese" && breed !== "exmoor" && !pale(c.base) && c.mark !== "dutch" && !(kind === "guinea" && c.mark)) out.push({ key: "mark", label: "Markings", list: kind === "pony" ? PONY : WHITE });
  if (kind === "fish") out.push({ key: "mark", label: "Fins", list: [usual(), { id: "long", name: "Long fins" }] });
  if (kind === "budgie") out.push({ key: "mark", label: "Feathers", list: [usual(), { id: "pied", name: "Patchy" }, { id: "clear", name: "Pale wings" }] });
  if (kind === "tortoise") out.push({ key: "mark", label: "Shell", list: [usual(), { id: "bold", name: "Bold pattern" }, { id: "soft", name: "Soft pattern" }] });
  if (EYES[kind] && breed !== "siamese") out.push({ key: "eyes", label: "Eyes", list: EYES[kind]! });
  out.push({ key: "size", label: "Size", list: [{ id: "small", name: "Small" }, { id: "", name: "Medium" }, { id: "big", name: "Big" }] });
  if (["dog", "cat", "pony", "budgie", "parrot"].includes(kind)) out.push({ key: "wear", label: kind === "budgie" || kind === "parrot" ? "Leg ring" : "Collar", list: [NOTHING, ...WEAR] });
  return out;
}
export const eyeTint = (kind: Kind, id: string) => EYES[kind]?.find((e) => e.id === id)?.tint;
export const SIZES: Record<string, number> = { small: 0.9, "": 1, big: 1.1 };
