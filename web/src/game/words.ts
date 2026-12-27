import type { Sex } from "./sim";

/**
 * The game's lines are written for a girl. For a boy, "she" becomes "he", and "her" becomes "his" or "him",
 * which only the next word can tell: "her bowl" is his bowl, and "let her out" is let him out.
 */
const HIM = new Set(
  "a about after again all alone and any anything as at back be before better between but by come coming different down eat enough every extra feel first fly for from fun gently get go good happier happy home how if in inside into it keep keeps learn less like live longer lots more much near next not now off often on once one or out over play please plenty quietly safe settle sit slim slowly so some something space still that the then there through to today together too twice under until up well what when where while who with without yet you your".split(" "),
);

export function he(sex: Sex | undefined, text: string): string {
  if (sex !== "m") return text;
  return text
    .replace(/\b([Ss])he\b/g, (_, s) => (s === "S" ? "He" : "he"))
    .replace(/\bherself\b/g, "himself")
    .replace(/\bhers\b/g, "his")
    .replace(/\b([Hh])er\b(?=(['’]?\s*)([A-Za-z]*))/g, (_, h, gap, next) => {
      const him = !/^\s+$/.test(gap) || !next || HIM.has(next);
      return (h === "H" ? "H" : "h") + (him ? "im" : "is");
    });
}
