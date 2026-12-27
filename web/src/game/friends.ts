import type { Kind } from "./kinds";

/**
 * Two or three of the same animal together: what a family should know before the second one comes home.
 * The first line is the most important one. They stand on the Home page of every guide too.
 */
const FRIENDS: Record<Kind, string[]> = {
  dog: ["Two dogs need twice the food, twice the walks and twice the money.", "Give each dog a bowl, a bed and toys of its own.", "Dogs can fight over food or toys. Staring and growling are warnings."],
  cat: ["Many cats are happy to live alone. Some cats never make friends.", "Give each cat a bowl, a bed and a litter tray. Then add one more tray.", "Flat ears and hissing? Give the cats more space."],
  rabbit: ["New rabbits must meet slowly. First let them sniff through a fence.", "Give your rabbits two of everything.", "A boy and a girl get on best. A vet can stop them having babies."],
  hamster: ["Most hamsters fight if they share a cage. Real ones need a cage each.", "Some tiny kinds can share if they grew up together. Even they may fall out.", "Hamsters don't play at fighting. Every fight is real."],
  guinea: ["Two girls are good friends. So are brothers who grew up together.", "Three boys often fight.", "More guinea pigs need a bigger home, with two of everything."],
  fish: ["More fish need a bigger tank.", "Keep the same kind together. Fast fish eat all the food, and slow fish stay hungry."],
  tortoise: ["Tortoises are happiest alone.", "Two tortoises may push and chase each other. Then each one needs its own home."],
  budgie: ["Two budgies or four are best. With three, one is often left out.", "More birds need a bigger cage.", "Is one bird being picked on? It needs a cage of its own."],
  parrot: ["Big parrots can hurt each other. Real ones need a cage each.", "Put the cages in the same room. Then your parrots can see and hear each other."],
  pony: ["New ponies may squabble for some days. That's normal.", "Let new ponies say hello over a fence first.", "Put out one more pile of hay than you have ponies."],
};
export const friendLines = (kind: Kind) => FRIENDS[kind];
