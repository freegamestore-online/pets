/**
 * Stroking, chasing and time out of the cage, in words: the guide's page about it, what is said while you do it,
 * and what has to be made safe first. Spoken like the rest of the guides, so no line says "she" or "he".
 * Checked in December 2026 against RSPCA, RSPCA Australia, PDSA, Blue Cross, Cats Protection, Battersea, Wood Green,
 * SPCA New Zealand, the Royal Veterinary College, PetMD and the CDC.
 */
import type { Kind } from "./kinds";

export interface Risk {
  id: string;
  done: string;
}
export interface Free {
  like: string;
  no: string;
  chase: string;
  out: string;
  back: string;
  /** What to make safe, said when it's done. */
  risks: Risk[];
}

const door = (done: string): Risk => ({ id: "door", done });
const cable: Risk = { id: "cable", done: "Cable away. Chewing it is very dangerous." };
const plant: Risk = { id: "plant", done: "Plant moved. Some plants are poison." };
const CAT = "Door shut. Now the cat can't come in.";
const birds: Risk[] = [
  { id: "window", done: "Window shut. Now no one can fly away." },
  { id: "fan", done: "Fan off. The blades can hurt a bird." },
  door(CAT),
];

export const FREE: Record<Kind, Free> = {
  dog: {
    like: "Dogs like a stroke on the chest, the shoulders and the side of the neck.",
    no: "Many dogs don't like a hand on the head, the ears, the paws or the tail.",
    chase: "Too wild? Stop and stand still. Then throw a toy for your dog to chase.",
    out: "Before your dog runs free, shut the door and put food away.",
    back: "When your dog is tired, stop. Dogs need lots of rest.",
    risks: [door("Door shut. Now no one can run into the road."), { id: "choc", done: "Chocolate away. It's poison for dogs." }, cable],
  },
  cat: {
    like: "Cats like a stroke on the cheeks, the chin and the head.",
    no: "Don't touch the tummy, the tail or the paws. Most cats hate it.",
    chase: "Never chase a cat or pull one out of hiding. Wait, and your cat will come back.",
    out: "Shut the windows and the door. Take away any lilies.",
    back: "Stroke for a moment, then stop. Your cat will ask if it wants more.",
    risks: [{ id: "window", done: "Window shut. Now no one can fall out." }, { id: "lily", done: "Lily gone. Lilies can kill a cat." }, door("Door shut. Now no one can run into the road.")],
  },
  rabbit: {
    like: "Rabbits like a soft stroke on the forehead and behind the ears.",
    no: "Don't touch the tummy, the feet or the tail.",
    chase: "It's scary for a rabbit to be chased. Sit on the floor and wait.",
    out: "Before your rabbit comes out, hide the cables and move the plants.",
    back: "Don't grab your rabbit. Lead the way home with a treat.",
    risks: [cable, plant, door(CAT)],
  },
  hamster: {
    like: "Let your hamster sniff your hand first. Then stroke the back with one finger.",
    no: "Don't touch the face or the tummy. Never wake a sleeping hamster.",
    chase: "Never chase a hamster. A hamster is tiny, and your hand is huge.",
    out: "Let your hamster out in a play pen with walls. Stay and watch all the time.",
    back: "Use a tube or two hands to carry your hamster home.",
    risks: [{ id: "gap", done: "Gap closed. A hamster fits through a tiny hole." }, cable, door(CAT)],
  },
  guinea: {
    like: "Talk softly and stroke your guinea pig's head.",
    no: "Don't touch the tummy, the feet or the bottom.",
    chase: "It's scary for a guinea pig to be chased. Sit on the floor and wait.",
    out: "Before your guinea pig comes out, hide the cables and shut the door.",
    back: "Don't grab your guinea pig. Lead the way home with a treat.",
    risks: [cable, plant, door(CAT)],
  },
  fish: {
    like: "Fish don't like to be touched. Just watch your fish swim.",
    no: "Move slowly near the tank. Fast moves scare your fish.",
    chase: "Put your finger on the glass and wait. Your fish may come and look.",
    out: "A fish can never come out of the tank. It needs water to breathe.",
    back: "Wash your hands before and after you touch the water.",
    risks: [],
  },
  tortoise: {
    like: "Move slowly, and touch the shell softly.",
    no: "Is the head pulled in? Your tortoise is scared. Stop, and try later.",
    chase: "Don't push or poke a tortoise. A tortoise can't run away from you.",
    out: "On a warm, sunny day, a tortoise can go out in a pen with strong walls.",
    back: "Bring your tortoise in before it gets dark and cold.",
    risks: [{ id: "gate", done: "Gate shut. Now dogs can't come in." }, { id: "mower", done: "Lawn mower away. It can hurt a tortoise." }, { id: "foxglove", done: "Plant gone. Foxglove is poison." }],
  },
  budgie: {
    like: "Stroke a budgie only on the head and the neck.",
    no: "Don't stroke a bird on the back, the tummy or under the tail.",
    chase: "Never chase or grab a bird. It's very scary.",
    out: "Shut the windows and doors. Turn off the fan. Then open the cage.",
    back: "Put food in the cage. Your bird will fly home to eat.",
    risks: birds,
  },
  parrot: {
    like: "Stroke a parrot only on the head and the neck.",
    no: "Don't stroke a bird on the back, the tummy or under the tail.",
    chase: "Never chase or grab a bird. It's very scary.",
    out: "Shut the windows and doors. Turn off the fan. Then open the cage.",
    back: "Put food in the cage. Your bird will fly home to eat.",
    risks: birds,
  },
  pony: {
    like: "Stand by the shoulder. Stroke or scratch the neck and the shoulder.",
    no: "Don't touch the ears or the nose. Never stand behind a pony.",
    chase: "Are the ears flat back? The pony is cross. Step away and wait.",
    out: "Check the field first. Shut the gate and take out the bad plants.",
    back: "Don't run after a pony. Walk up slowly to the shoulder.",
    risks: [{ id: "gate", done: "Gate shut. Now no one can run into the road." }, { id: "ragwort", done: "Ragwort gone. It's poison for ponies." }, { id: "trash", done: "Trash gone. A pony could eat it." }],
  },
};

export const SAFE = "Make it safe first. Tap the things that could hurt your pet.";
export const NOT_YET = "Not yet. Something here isn't safe.";
export const ALL_SAFE = "All safe! Now open the door.";
export const ENOUGH_TREATS = "That's enough treats for today.";
export const TOO_DARK = "It's dark outside. Wait for the morning.";
export const RUNS = "Catch me if you can! Touch your pet as it runs.";
export const CAUGHT = "You caught your dog! Dogs love this game.";
export const SCARED = "You caught your pet. Now your pet is scared. Stroke slowly to help.";
export const CALMED = "That's better. Now your pet feels safe with you.";
export const ON_FINGER = "Your bird came to you! Keep your finger still.";
export const HOME_SAFE = "Home again, safe and happy.";

/** The guide's page about touch and free time. */
export const freeLines = (kind: Kind) => {
  const f = FREE[kind];
  return [f.like, f.no, f.chase, f.out, f.back];
};
export const tagLines = (kind: Kind) => (kind === "fish" || kind === "tortoise" ? [] : kind === "budgie" || kind === "parrot" ? [RUNS, ON_FINGER] : kind === "dog" ? [RUNS, CAUGHT] : [RUNS, SCARED, CALMED]);
export const freeWords = (kind: Kind) => [...freeLines(kind), ...tagLines(kind), ...FREE[kind].risks.map((r) => r.done), ...(kind === "fish" ? [] : [SAFE, NOT_YET, ALL_SAFE, HOME_SAFE])];
