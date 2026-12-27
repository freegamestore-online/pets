/** Everything the game reads aloud, and the name of each recording. */
import { BREEDS } from "./breeds";
import { BAD_FOOD, GUIDES, pageOf, PRETEND, RULES, TOPICS } from "./guides";
import { FAMILY_SHARED } from "./family";
import { ENOUGH_TREATS, freeWords, TOO_DARK } from "./free";
import { type IllKind, type Kind, KINDS } from "./kinds";
import { illness, SPECIES } from "./species";

/** A recording is named after its words, so changed words can never be read out by an old recording. */
export function clipId(text: string) {
  let a = 0x811c9dc5;
  let b = 0x1000193;
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 0x01000193);
    b = Math.imul(b ^ text.charCodeAt(i), 0x5bd1e995);
    b ^= b >>> 15;
  }
  return (a >>> 0).toString(36).padStart(7, "0") + (b >>> 0).toString(36).padStart(7, "0");
}
export const clipUrl = (text: string) => `/voice/${clipId(text)}.mp3`;

export const ruleLines = () => RULES.map(([head, text]) => `${head}. ${text}`);

const ILLS: IllKind[] = ["cold", "tummy", "weak", "fumes", "bite"];
/** What one kind of animal needs: her guide, her breeds, her dangers and her illnesses. */
export function linesFor(kind: Kind): string[] {
  const g = GUIDES[kind];
  const sp = SPECIES[kind];
  const all = [
    ...TOPICS.flatMap((t) => pageOf(kind, t.id)),
    ...freeWords(kind),
    ...g.never,
    g.vet,
    ...sp.dangers.flatMap((d) => [d.call, d.fixed]),
    ...ILLS.map((i) => illness(kind, i).why),
    ...BREEDS[kind].flatMap((b) => [b.about, ...Object.values(b.notes), ...(b.job ? [b.job.why] : [])]),
  ];
  return [...new Set(all)];
}
export const SHARED = [BAD_FOOD, PRETEND, ENOUGH_TREATS, TOO_DARK, ...FAMILY_SHARED, ...ruleLines()];
export const allLines = () => [...new Set([...SHARED, ...KINDS.flatMap(linesFor)])];
