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
    { id: "labrador", name: "Labrador", about: "Loves food and long walks. Gets fat easily.", coats: "yellow:Yellow,black:Black,chocolate:Chocolate", need: { fun: 1.25, food: 1.1 }, notes: { food: "Labradors love food and get fat easily, so weigh every meal.", play: "A Labrador needs lots of exercise and loves to fetch.", clean: "Brush a Labrador every week." }, job: { id: "weigh", button: "Weigh her", done: "Just right. Weighing her keeps her slim.", why: "Labradors get heavy easily." } },
    { id: "poodle", name: "Poodle", about: "Clever and lively. Her curls need brushing daily.", coats: "white:White,apricot:Apricot,black:Black,silver:Silver", need: { clean: 1.5, fun: 1.15 }, notes: { clean: "A poodle's curls never stop growing. Brush her every day and take her to a groomer.", play: "Poodles are very clever, so teach her new things." }, job: { id: "groom", button: "Brush her curls", done: "No knots left. Good job.", why: "Curls tangle every day." } },
    { id: "dachshund", name: "Dachshund", about: "Long back, short legs. No jumping off sofas.", coats: "red:Red,tan:Black and tan,chocolate:Chocolate and tan", need: { fun: 0.95 }, notes: { home: "A dachshund's long back hurts easily. Give her a ramp, so she doesn't jump off things.", play: "Dachshunds need at least an hour of exercise a day. Mini ones need half an hour.", clean: "Brush a dachshund's short coat every week." }, job: { id: "back", button: "Set up her ramp", done: "Now she can walk down and spare her back.", why: "Jumping can hurt her long back." } },
    { id: "jackrussell", name: "Jack Russell", about: "Small, fast and never tired.", coats: "tan:White and tan,black:White and black", need: { fun: 1.4 }, notes: { play: "Jack Russells are small but need more than an hour of exercise a day.", home: "A bored Jack Russell digs and barks." }, job: { id: "sniff", button: "Hide treats to sniff out", done: "She found them all. Busy nose, happy dog.", why: "She needs jobs for her clever nose." } },
  ],
  cat: [
    { id: "", name: "Moggy", about: "A mix of cats. Most pet cats are moggies." },
    { id: "persian", name: "Persian", about: "Long fur and a flat face. Needs grooming daily.", coats: "white:White,cream:Cream,blue:Blue grey,ginger:Ginger", need: { clean: 1.6, fun: 0.85 }, notes: { clean: "Brush a Persian every day, and gently wipe the corners of her eyes.", health: "A flat face makes it harder for a Persian to breathe. She needs a vet check every year." }, job: { id: "eyes", button: "Wipe her eyes", done: "Clean and comfy.", why: "Flat faces make eyes run." } },
    { id: "siamese", name: "Siamese", about: "Very chatty, and lonely without you.", coats: "seal:Seal,chocolate:Chocolate,blue:Blue", need: { fun: 1.4 }, notes: { play: "Siamese cats talk a lot and get lonely easily. Give her plenty of company.", home: "Siamese cats love high places to climb.", clean: "Brush a Siamese every week." }, job: { id: "chat", button: "Have a chat with her", done: "Meow! She told you all about her day.", why: "Siamese cats hate being ignored." } },
    { id: "mainecoon", name: "Maine Coon", about: "A gentle giant with thick fur.", coats: "brown:Brown tabby,silver:Silver tabby,red:Red tabby,black:Black", need: { food: 1.2, clean: 1.4 }, notes: { clean: "Brush a Maine Coon's thick fur every day.", home: "Maine Coons grow very big, so she needs a big bed, a big tray and room to run." }, job: { id: "comb", button: "Comb her thick fur", done: "Smooth, with no knots.", why: "Long fur mats if you skip a day." } },
  ],
  rabbit: [
    { id: "", name: "Crossbreed", about: "A bit of everything, and often hardy." },
    { id: "dwarf", name: "Netherland Dwarf", about: "Tiny, quick and easily scared.", coats: "grey:Grey,black:Black,white:White,fawn:Fawn", need: { food: 0.9, fun: 1.1 }, notes: { play: "Dwarf rabbits can be nervous. Move slowly and let her come to you.", health: "Check a dwarf rabbit's teeth. They can grow crooked." }, job: { id: "teeth", button: "Check her teeth", done: "Nice and short. Hay keeps them that way.", why: "Small faces can mean crooked teeth." } },
    { id: "lop", name: "Mini Lop", about: "Floppy ears that need checking.", coats: "sand:Sandy,grey:Grey,white:White,brown:Brown", notes: { health: "Floppy ears get sore easily, so look inside a lop's ears often. Check her teeth too." }, job: { id: "ears", button: "Check her ears", done: "Clean and pink inside.", why: "Air can't get into floppy ears." } },
    { id: "lionhead", name: "Lionhead", about: "A fluffy mane to brush.", coats: "fawn:Fawn,grey:Grey,white:White,cocoa:Brown", need: { clean: 1.35 }, notes: { clean: "Brush a lionhead's mane often, so it doesn't knot.", play: "Her mane can block her view. Come from the front, so you don't scare her." }, job: { id: "mane", button: "Brush her mane", done: "Fluffy, and she can see again.", why: "Her mane knots easily." } },
  ],
  hamster: [
    { id: "", name: "Syrian", about: "The biggest hamster. Always lives alone." },
    { id: "winterwhite", name: "Winter White", about: "A small dwarf hamster with a dark stripe.", coats: "grey:Grey,pearl:Pearl,sapphire:Blue grey", need: { food: 0.95 }, notes: { play: "A winter white needs a wheel about 22 to 25 cm wide.", home: "Dwarf hamsters fit through tiny gaps, so check the bars." }, job: { id: "forage", button: "Scatter her food", done: "She's stuffing her cheeks.", why: "Hamsters love to hunt for food." } },
    { id: "roborovski", name: "Roborovski", about: "Tiny and super fast. Best for watching.", coats: "sand:Sandy,white:White", need: { fun: 1.3, food: 0.9 }, notes: { play: "Roborovskis are the smallest and fastest. Watch her, don't chase her. Her wheel is about 20 to 22 cm wide." }, job: { id: "sand", button: "Fill her sand bath", done: "Roll, roll. Her fur is clean.", why: "Sand keeps her fur from getting greasy." } },
    { id: "chinese", name: "Chinese", about: "Long, slim and a great climber.", coats: "brown:Brown,spot:White with a stripe", need: { fun: 1.15 }, notes: { play: "A Chinese hamster needs a wheel about 25 to 27 cm wide." }, job: { id: "forage", button: "Scatter her food", done: "She's stuffing her cheeks.", why: "Hamsters love to hunt for food." } },
  ],
  guinea: [
    { id: "", name: "American", about: "Short, smooth fur that's easy to care for." },
    { id: "abyssinian", name: "Abyssinian", about: "Swirls of fur all over.", coats: "ginger:Ginger and white:#faf4ea:#cf7f3c,black:Black and tan:#322d33:#a8602e,cream:Cream:#efd6a8:#fff6e6,cocoa:Chocolate:#7f5338:#a3785a,grey:Grey:#8b8378:#c9bfb1", need: { clean: 1.15 }, notes: { clean: "An Abyssinian's swirls hide bits of hay. Brush her every week." }, job: { id: "swirl", button: "Pick out the hay", done: "Tidy swirls.", why: "Hay gets caught in her swirls." } },
    { id: "peruvian", name: "Peruvian", about: "Very long hair that needs combing daily.", coats: "ginger:Ginger and white:#faf4ea:#cf7f3c,black:Black and tan:#322d33:#a8602e,cream:Cream:#efd6a8:#fff6e6,cocoa:Chocolate:#7f5338:#a3785a,grey:Grey:#8b8378:#c9bfb1", need: { clean: 1.7 }, notes: { clean: "Comb a Peruvian every day. Some owners trim her long hair, so it stays clean.", health: "Long hair gets dirty underneath. In warm weather, check her bottom twice a day." }, job: { id: "comb", button: "Comb her long hair", done: "Silky, with no knots.", why: "Long hair knots every day." } },
    { id: "teddy", name: "Teddy", about: "Dense, springy fur like a toy bear.", coats: "ginger:Ginger and white:#faf4ea:#cf7f3c,black:Black and tan:#322d33:#a8602e,cream:Cream:#efd6a8:#fff6e6,cocoa:Chocolate:#7f5338:#a3785a,grey:Grey:#8b8378:#c9bfb1", need: { clean: 1.1 }, notes: { clean: "Brush a Teddy's thick, springy fur every week." }, job: { id: "brush", button: "Brush her springy fur", done: "Boing! Clean and springy.", why: "Dust hides in thick fur." } },
  ],
  fish: [
    { id: "", name: "Common goldfish", about: "Strong and fast. Grows big." },
    { id: "fantail", name: "Fantail", about: "A round fish with a double tail.", coats: "gold:Gold:#ffb03b:#f0701c,ruby:Red and white:#e8452c:#fff5ec,lemon:Yellow:#ffe36b:#f1b922,calico:Blue calico:#8fb6d8:#f08a3c", need: { clean: 1.1 }, notes: { home: "Fancy goldfish are slow swimmers. Keep the water flow gentle, and don't mix them with fast fish.", food: "Give fancy goldfish food that sinks slowly." }, job: { id: "flow", button: "Slow the filter down", done: "Gentle water. Easy swimming.", why: "Round fish tire in fast water." } },
    { id: "oranda", name: "Oranda", about: "Wears a bumpy cap on her head.", coats: "gold:Gold:#ffb03b:#f0701c,redcap:Red cap:#e8452c:#fff5ec,ruby:Red and white:#e8452c:#fff5ec,calico:Blue calico:#8fb6d8:#f08a3c", need: { clean: 1.2 }, notes: { health: "An oranda's cap can grow over her eyes, so check that she can see.", home: "Fancy goldfish are slow swimmers. Keep the water flow gentle, and don't mix them with fast fish.", food: "Give fancy goldfish food that sinks slowly." }, job: { id: "cap", button: "Check her cap", done: "Clean, and she can see well.", why: "Her cap can cover her eyes." } },
    { id: "moor", name: "Black Moor", about: "Big round eyes that don't see well.", coats: "ink:Black:#4c4a55:#24222b,bronze:Bronze:#8a6a3c:#4c3a24", need: { clean: 1.1 }, notes: { home: "A moor's big eyes scratch easily. Use nothing sharp in her tank, and keep the water flow gentle.", food: "Moors don't see well. Give food that sinks slowly, in the same spot." }, job: { id: "edges", button: "Check for sharp edges", done: "All smooth. Her eyes are safe.", why: "Her big eyes scratch easily." } },
  ],
  tortoise: [
    { id: "", name: "Hermann's", about: "A small, friendly tortoise from warm woods." },
    { id: "horsfield", name: "Horsfield's", about: "Small and round. Loves to dig.", coats: "sand:Sandy:#e6cf9b:#a98a55,olive:Olive:#a5a052:#4c4d22", need: { fun: 1.15 }, notes: { home: "Horsfield's tortoises are great diggers. Give her deep soil and a wall that goes under the ground." }, job: { id: "dig", button: "Loosen her soil", done: "Off she goes, digging.", why: "Horsfield's tortoises need to dig." } },
    { id: "spur", name: "Spur-thighed", about: "Has a little spur on each back leg.", coats: "honey:Honey:#dcae50:#6b4c26,olive:Olive:#a5a052:#4c4d22,dark:Dark brown:#5a493d:#d5a95a", notes: { health: "A spur-thighed tortoise needs a vet's check before a winter sleep." }, job: { id: "weigh", button: "Weigh her", done: "A good weight. Write it down.", why: "Her weight shows if she's well." } },
    { id: "marginated", name: "Marginated", about: "The biggest of these, with a frilled shell.", coats: "dark:Black and gold:#3f342c:#d5a95a,honey:Honey:#dcae50:#6b4c26", need: { food: 1.15 }, notes: { home: "A marginated tortoise can grow to 40 cm, so she needs a lot of garden." }, job: { id: "weigh", button: "Weigh her", done: "A good weight. Write it down.", why: "Her weight shows if she's well." } },
  ],
  budgie: [
    { id: "", name: "Pet budgie", about: "Small, slim and quick. About 18 cm long." },
    { id: "show", name: "Show budgie", about: "Bigger, with a fluffy head.", coats: "green:Green:#fbe34a:#64bf38,blue:Blue:#ffffff:#4aa6e2,violet:Violet:#ffffff:#8566d8,yellow:Yellow:#fff08a:#f8d62c,snow:White:#ffffff:#d9e3ec", need: { food: 1.1 }, notes: { health: "A show budgie's long head feathers can cover her eyes. Check that she can see." }, job: { id: "brow", button: "Check she can see", done: "Bright eyes under all that fluff.", why: "Her feathers can cover her eyes." } },
    { id: "crested", name: "Crested", about: "Has a little fringe of feathers.", coats: "green:Green:#fbe34a:#64bf38,blue:Blue:#ffffff:#4aa6e2,violet:Violet:#ffffff:#8566d8,yellow:Yellow:#fff08a:#f8d62c,snow:White:#ffffff:#d9e3ec", notes: { clean: "Offer her a shallow bath, so she keeps her crest clean." }, job: { id: "bath", button: "Offer a bath", done: "Splash! A tidy crest.", why: "Bathing keeps feathers clean." } },
  ],
  parrot: [
    { id: "grey", name: "African Grey", about: "The best talker. Needs special light.", coats: "grey:Grey:#a5abb3:#d2343a,timneh:Dark grey:#7a7f88:#7a3440", need: { fun: 1.2 }, notes: { health: "African greys can run low on calcium. She needs a special UV lamp and good food.", play: "African greys are very clever and get upset when bored." }, job: { id: "lamp", button: "Turn on her UV lamp", done: "The light helps keep her bones strong.", why: "African greys need UV light." } },
    { id: "macaw", name: "Macaw", about: "Huge, loud and colourful.", coats: "red:Red:#dc3a35:#2f69b8,blue:Blue and gold:#2f86cf:#f4b832", need: { food: 1.15, fun: 1.2 }, notes: { home: "Macaws are huge and loud, and need room to spread their wings.", food: "Macaws get fat easily. Keep nuts as treats." }, job: { id: "wood", button: "Give wood to chew", done: "Crunch! That keeps her beak busy.", why: "Macaws need to chew." } },
    { id: "amazon", name: "Amazon", about: "A singer who loves her food.", coats: "green:Green:#4fae47:#f0cf3e,bluefront:Blue front:#4fae47:#4fa3e0", need: { food: 1.1 }, notes: { food: "Amazons get fat easily. Give lots of vegetables and few seeds." }, job: { id: "wing", button: "Do wing exercises", done: "Flap, flap! Good exercise.", why: "Amazons put on weight easily." } },
    { id: "cockatoo", name: "Cockatoo", about: "Very cuddly. Hates to be alone.", coats: "pink:Pink:#f0a3ac:#d9d3d6,white:White:#ffffff:#f4dc5a", need: { fun: 1.35 }, notes: { play: "Cockatoos need lots of company. A lonely one can pull out her feathers.", food: "Galahs, the pink cockatoos, get fat easily." }, job: { id: "bath", button: "Mist her feathers", done: "Shake, shake! Less dust.", why: "Cockatoos have dusty feathers." } },
  ],
  pony: [
    { id: "", name: "Cross pony", about: "A bit of everything, and good fun." },
    { id: "shetland", name: "Shetland", about: "Tiny, strong and always hungry.", coats: "black:Black,chestnut:Chestnut,patch:Black and white", need: { food: 0.85, clean: 1.1 }, notes: { food: "Shetlands get fat on rich grass, and that hurts their feet. Limit her grass.", health: "Warm, sore feet can mean laminitis. Shetlands get it easily, so call the vet at once.", home: "A Shetland's thick winter coat means she rarely needs a rug." }, job: { id: "grass", button: "Move her off rich grass", done: "Hay now, and healthy feet.", why: "Too much grass hurts her feet." } },
    { id: "welsh", name: "Welsh", about: "Pretty, quick and clever.", coats: "grey:Grey,chestnut:Chestnut,bay:Bay", need: { fun: 1.2 }, notes: { food: "Welsh ponies get fat on rich grass, and that hurts their feet. Limit her grass.", play: "Welsh ponies are lively and need exercise every day." }, job: { id: "grass", button: "Move her off rich grass", done: "Hay now, and healthy feet.", why: "Too much grass hurts her feet." } },
    { id: "exmoor", name: "Exmoor", about: "A wild, hardy pony with a pale nose.", coats: "bay:Bay,brown:Dark brown", need: { food: 0.9, rest: 0.9 }, notes: { home: "An Exmoor's thick winter coat keeps out rain and snow, so she rarely needs a rug.", food: "Exmoors come from poor, rough grass. Rich grass is too much for her." }, job: { id: "hooves", button: "Pick out her hooves", done: "No stones in there now.", why: "Mud and stones hurt her feet." } },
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
