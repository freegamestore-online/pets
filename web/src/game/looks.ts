/** How each breed differs from the plain animal: her shape, her ears and tail, and the colours she comes in. */
type P = [number, number];

export interface Coat {
  base: string;
  light: string;
  dark: string;
  under: string; // chest, muzzle
  paw: string;
  ear: string;
  inner: string;
  nose: string;
  eye: string;
  mark?: "stripes" | "patches" | "saddle" | "dutch" | "points" | "line" | "mealy";
  tint?: string; // colour of the marks
  mane?: string;
}
export const coat = (base: string, light: string, dark: string, under: string, o: Partial<Coat> = {}): Coat => ({ base, light, dark, under, paw: base, ear: base, inner: "#e9b3a8", nose: "#2b2322", eye: "#6b3d1c", ...o });
/** How one animal is dressed: breed and colour, and what was chosen on top of them. */
export interface Dress {
  breed: string;
  colour: string;
  mark: string;
  eye?: string;
  wear?: string;
}
export const PINK = "#dd8f90";

export interface Look {
  size?: number;
  leg?: number; // length of her legs
  long?: number; // length of her back
  girth?: number;
  thick?: number; // of her legs
  fur?: number; // longer or shorter fur
  curl?: boolean;
  head?: P; // how wide and how tall
  ear?: P[]; // another shape
  earAt?: [P, P];
  earTurn?: P;
  earSize?: number;
  drop?: boolean; // ears that hang, over her cheeks
  tuft?: boolean; // tips on the ears
  ruff?: number; // a collar of long fur
  tail?: "plume" | "pom" | "whip" | "short" | "thin";
  flat?: number; // her nose sits this much higher
  topknot?: boolean;
  brow?: boolean; // white spots over the eyes
  swirl?: boolean; // rosettes
  skirt?: number; // long hair that hangs to the ground
  mane?: number;
  crest?: boolean;
}

const LOP: P[] = [[-7, -7], [7, -8], [12, 12], [13, 36], [4, 52], [-9, 46], [-12, 22]];
const SMALL: P[] = [[-8, 6], [-10, -14], [-7, -32], [0, -42], [7, -32], [10, -14], [8, 6]];

export const LOOKS: Record<string, Look> = {
  "dog/labrador": { size: 1.06, girth: 1.1, thick: 1.16, fur: 0.45, head: [1.06, 1], earSize: 0.86, tail: "thin" },
  "dog/poodle": { size: 1.02, leg: 1.1, girth: 0.84, thick: 1.2, curl: true, head: [0.86, 1], ear: [[-10, -9], [8, -9], [17, 10], [17, 32], [4, 44], [-13, 40], [-18, 16]], tail: "pom", topknot: true },
  "dog/dachshund": { size: 0.98, leg: 0.34, long: 1.34, girth: 0.8, thick: 0.95, fur: 0.3, head: [0.84, 0.98], ear: [[-8, -7], [6, -8], [16, 10], [18, 34], [6, 50], [-10, 46], [-16, 20]], tail: "whip" },
  "dog/jackrussell": { size: 0.86, leg: 0.9, girth: 0.86, thick: 0.86, fur: 0.45, head: [0.96, 0.96], ear: [[-10, -8], [9, -12], [14, 2], [5, 20], [-8, 13], [-13, 2]], earTurn: [0.35, -0.4], tail: "short" },
  "cat/persian": { size: 1, leg: 0.74, girth: 1.16, thick: 1.2, fur: 2, head: [1.12, 1], earSize: 0.68, earAt: [[-25, -17], [27, -17]], earTurn: [-0.5, 0.52], ruff: 1.25, tail: "plume", flat: 7 },
  "cat/siamese": { size: 1, leg: 1.1, long: 1.04, girth: 0.8, thick: 0.84, fur: 0.3, head: [0.88, 1.04], earSize: 1.24, earAt: [[-22, -16], [24, -17]], earTurn: [-0.42, 0.46], tail: "thin" },
  "cat/mainecoon": { size: 1.14, long: 1.08, girth: 1.1, thick: 1.22, fur: 1.8, head: [1, 1.04], earSize: 1.12, tuft: true, ruff: 1.1, tail: "plume" },
  "rabbit/dwarf": { size: 0.84, girth: 0.94, head: [1.12, 1.08], ear: SMALL, earSize: 0.98 },
  "rabbit/lop": { size: 0.98, girth: 1.06, head: [1.06, 1], ear: LOP, earAt: [[-24, -19], [26, -20]], earTurn: [0.14, -0.16], drop: true, fur: 1.2 },
  "rabbit/lionhead": { size: 0.9, girth: 0.96, head: [1, 1], ear: SMALL, earSize: 1.06, ruff: 1.8, fur: 1.2 },
  "hamster/winterwhite": { size: 0.8, girth: 1, head: [1.02, 0.96], earSize: 0.74 },
  "hamster/roborovski": { size: 0.68, girth: 0.98, head: [1.06, 1], earSize: 1.04, brow: true },
  "hamster/chinese": { size: 0.84, long: 1.22, girth: 0.82, fur: 0.5, head: [0.92, 0.94], earSize: 0.96, tail: "thin" },
  "guinea/abyssinian": { swirl: true, fur: 1.5, girth: 1.02 },
  "guinea/peruvian": { skirt: 1, fur: 1.5, girth: 1.02 },
  "guinea/teddy": { curl: true, fur: 0.9, girth: 1.02 },
  "pony/shetland": { size: 0.86, leg: 0.68, girth: 1.12, thick: 1.12, fur: 1.9, mane: 1.5 },
  "pony/welsh": { size: 0.98, leg: 1.05, girth: 0.92, thick: 0.86, head: [0.94, 0.96], mane: 0.9 },
  "pony/exmoor": { size: 0.94, leg: 0.86, girth: 1.08, thick: 1.06, fur: 1.5, mane: 1.2 },
};
/** Which look she has. A breed without one, or none at all, is the plain animal. */
export const lookOf = (kind: string, breed = ""): Look => LOOKS[`${kind}/${breed}`] ?? {};

export const COATS: Record<string, Record<string, Coat>> = {
  dog: {
    golden: coat("#dda55a", "#f3d096", "#b37632", "#f4dcae", { ear: "#c48840" }),
    brown: coat("#7f4f30", "#a8734c", "#532f1a", "#96623f", { ear: "#643a21", nose: "#4a2a1c", eye: "#a06a2c" }),
    tan: coat("#332c2b", "#5a5050", "#171313", "#c98b4e", { paw: "#c98b4e", ear: "#2a2423" }),
    patch: coat("#f6efe3", "#ffffff", "#cdc0ab", "#ffffff", { ear: "#9c6238", mark: "patches", tint: "#a56a3e" }),
    grey: coat("#8f949e", "#bcc1c9", "#5f646e", "#dfe2e6", { ear: "#6c717c", eye: "#5c7fa3" }),
  },
  "dog/labrador": {
    yellow: coat("#ead1a0", "#fbedcc", "#c39d62", "#f8e9c8", { ear: "#d6b078" }),
    black: coat("#2b282b", "#524e54", "#121013", "#343035", { ear: "#232023" }),
    chocolate: coat("#6b412a", "#946044", "#432516", "#7d5037", { ear: "#583320", nose: "#4a2a1c", eye: "#a87436" }),
  },
  "dog/poodle": {
    white: coat("#f7f3ec", "#ffffff", "#cfc7ba", "#ffffff"),
    apricot: coat("#e0a872", "#f6d0a4", "#b67a45", "#eec092"),
    black: coat("#2d2a2e", "#58535b", "#131114", "#38343a"),
    silver: coat("#a4a7ad", "#cfd2d6", "#74777e", "#b9bcc1"),
  },
  "dog/dachshund": {
    red: coat("#b5612f", "#dc8d57", "#823d18", "#cf7f48", { ear: "#97491f" }),
    tan: coat("#2d2726", "#544a49", "#141010", "#c2803f", { paw: "#c2803f", ear: "#241e1d" }),
    chocolate: coat("#5f3823", "#8a5a3e", "#3a2012", "#c78f58", { paw: "#c78f58", ear: "#4f2d1b", nose: "#4a2a1c", eye: "#9a6a34" }),
  },
  "dog/jackrussell": {
    tan: coat("#f8f3ea", "#ffffff", "#d2c7b6", "#ffffff", { ear: "#b06f38", mark: "patches", tint: "#b8763d" }),
    black: coat("#f8f3ea", "#ffffff", "#d2c7b6", "#ffffff", { ear: "#2c2727", mark: "patches", tint: "#332c2c" }),
  },
  cat: {
    ginger: coat("#e39548", "#f6c283", "#b9682a", "#fbe6c8", { mark: "stripes", tint: "#b8622a", nose: PINK, eye: "#8fa838" }),
    tabby: coat("#a09b92", "#c9c4bb", "#69645d", "#e2ddd4", { mark: "stripes", tint: "#4d4843", nose: "#b9716a", eye: "#a9b63f" }),
    black: coat("#2f2c33", "#57535e", "#141217", "#37343c", { nose: "#1c191e", inner: "#7d6067", eye: "#e0b436" }),
    white: coat("#f7f4ef", "#ffffff", "#cbc5bd", "#ffffff", { nose: PINK, eye: "#5da3cf" }),
    tuxedo: coat("#2d2a31", "#55515c", "#131116", "#ffffff", { paw: "#fbf9f5", nose: PINK, inner: "#8f6d73", eye: "#7fae45" }),
  },
  "cat/persian": {
    white: coat("#faf7f2", "#ffffff", "#d3cbc1", "#ffffff", { nose: PINK, eye: "#d58a2c" }),
    cream: coat("#edcfa4", "#fbe9cd", "#c79f6b", "#faedd8", { nose: PINK, eye: "#cf7f28" }),
    blue: coat("#8a909c", "#b5bac4", "#5d626d", "#a4a9b4", { nose: "#5f646e", inner: "#b99ea0", eye: "#d88a2a" }),
    ginger: coat("#dc8a42", "#f3b877", "#ae5f25", "#efb57c", { nose: "#c9736a", eye: "#cc7a22" }),
  },
  "cat/siamese": {
    seal: coat("#efe2cd", "#fbf4e6", "#c8b293", "#f8efdf", { mark: "points", tint: "#4a342a", paw: "#4a342a", ear: "#4a342a", inner: "#8d6a5e", nose: "#33231c", eye: "#4f9bdc" }),
    chocolate: coat("#f4eadb", "#fffaf0", "#d2bfa5", "#fbf5ea", { mark: "points", tint: "#8a5d44", paw: "#8a5d44", ear: "#8a5d44", inner: "#c79b8b", nose: "#6b4433", eye: "#4f9bdc" }),
    blue: coat("#ebe9e6", "#fbfaf8", "#c0bfc1", "#f6f5f3", { mark: "points", tint: "#767d8b", paw: "#767d8b", ear: "#767d8b", inner: "#b59da0", nose: "#565c68", eye: "#4f9bdc" }),
  },
  "cat/mainecoon": {
    brown: coat("#97714b", "#c49e72", "#5e432a", "#e4cfb0", { mark: "stripes", tint: "#3f2c1e", nose: "#b26a5e", eye: "#a8b43c" }),
    silver: coat("#b9babc", "#e2e3e4", "#7c7e82", "#f1f0ee", { mark: "stripes", tint: "#4b4c50", nose: "#bb7069", eye: "#8fb04a" }),
    red: coat("#d9853f", "#f2b377", "#a75a23", "#fae0c0", { mark: "stripes", tint: "#a75220", nose: PINK, eye: "#d0a030" }),
    black: coat("#2d2a30", "#56515b", "#131115", "#3a363e", { nose: "#1b181d", inner: "#7d6067", eye: "#b9c04a" }),
  },
  rabbit: {
    wild: coat("#a67f59", "#cfae86", "#6f5036", "#e9d8c1", { nose: "#b98077", eye: "#3a2216" }),
    white: coat("#f8f5f1", "#ffffff", "#cfc7c0", "#ffffff", { nose: PINK, inner: "#f0b9b9", eye: "#8f3a4b" }),
    grey: coat("#8c9099", "#b9bdc5", "#5b5f69", "#dadde2", { nose: "#a77a7c", eye: "#2c2622" }),
    dutch: coat("#353138", "#5d5864", "#18151b", "#ffffff", { mark: "dutch", paw: "#fbf8f4", nose: PINK, inner: "#8c6b72", eye: "#33201a" }),
    sand: coat("#dfae72", "#f3d3a3", "#b47c42", "#f8e9d0", { nose: PINK, eye: "#4a2c18" }),
  },
  "rabbit/dwarf": {
    grey: coat("#9096a1", "#bec3cc", "#5f6570", "#dfe2e7", { nose: "#a77a7c", eye: "#2c2622" }),
    black: coat("#2f2b31", "#59535d", "#141116", "#3d383f", { nose: "#3a3036", inner: "#7d6067", eye: "#1d1512" }),
    white: coat("#f9f6f2", "#ffffff", "#d0c8c1", "#ffffff", { nose: PINK, inner: "#f0b9b9", eye: "#4b7fb5" }),
    fawn: coat("#d99b58", "#f2c78f", "#ab6d30", "#f9e8cf", { nose: PINK, eye: "#4a2c18" }),
  },
  "rabbit/lop": {
    sand: coat("#d8a56b", "#f0cd9d", "#aa7440", "#f5e2c5", { ear: "#b98350", nose: PINK, eye: "#4a2c18" }),
    grey: coat("#8b8f98", "#b8bcc4", "#5a5e68", "#d8dbe0", { ear: "#70747e", nose: "#a77a7c", eye: "#2c2622" }),
    white: coat("#f8f5f1", "#ffffff", "#cfc7c0", "#ffffff", { nose: PINK, eye: "#4b7fb5" }),
    brown: coat("#8a6241", "#b48a66", "#573b24", "#d8bf9f", { ear: "#6c4a2f", nose: "#a8736a", eye: "#2e1b12" }),
  },
  "rabbit/lionhead": {
    fawn: coat("#dba263", "#f4d0a0", "#ad7439", "#f9ead4", { nose: PINK, eye: "#4a2c18" }),
    grey: coat("#8f939c", "#c3c7ce", "#5b5f69", "#dcdfe4", { nose: "#a77a7c", eye: "#2c2622" }),
    white: coat("#f8f5f1", "#ffffff", "#cfc7c0", "#ffffff", { nose: PINK, inner: "#f0b9b9", eye: "#4b7fb5" }),
    cocoa: coat("#74502f", "#a37b57", "#472e19", "#c9a47e", { nose: "#8d5f52", eye: "#26160e" }),
  },
  hamster: {
    golden: coat("#dc9648", "#f1bd7c", "#ab6a28", "#fff8ec", { paw: "#f3c6b0", nose: PINK, eye: "#17110f" }),
    grey: coat("#8f8e92", "#b9b8bb", "#605f64", "#faf8f5", { paw: "#f0c4b8", nose: PINK, eye: "#17110f" }),
    cream: coat("#f0d5a4", "#fcecca", "#cda769", "#fffaf0", { paw: "#f3c6b0", nose: PINK, eye: "#17110f" }),
    cocoa: coat("#87593a", "#b08058", "#573521", "#f5e8d8", { paw: "#eebfa9", nose: "#c98078", eye: "#120d0c" }),
    white: coat("#fbf8f4", "#ffffff", "#d3ccc5", "#ffffff", { paw: "#f3c6bb", nose: PINK, eye: "#3a1418" }),
  },
  "hamster/winterwhite": {
    grey: coat("#9b958f", "#c4bfb9", "#69635d", "#fbf9f6", { mark: "line", tint: "#38322f", paw: "#fbf4ee", nose: PINK, eye: "#120d0c" }),
    pearl: coat("#efece8", "#ffffff", "#bdb7b1", "#ffffff", { mark: "line", tint: "#a39c96", paw: "#fbf4ee", nose: PINK, eye: "#120d0c" }),
    sapphire: coat("#9aa5b8", "#c5cddb", "#6a7489", "#f8f8fa", { mark: "line", tint: "#56617a", paw: "#f7f3f1", nose: PINK, eye: "#120d0c" }),
  },
  "hamster/roborovski": {
    sand: coat("#d3a468", "#eeca97", "#a2763f", "#fffaf0", { paw: "#f6d5c2", nose: PINK, eye: "#120d0c" }),
    white: coat("#f7f1e8", "#ffffff", "#d0c4b4", "#ffffff", { paw: "#f6d5c2", nose: PINK, eye: "#120d0c" }),
  },
  "hamster/chinese": {
    brown: coat("#8d7055", "#b4977b", "#5c4734", "#efe6da", { mark: "line", tint: "#33261d", paw: "#efc9b8", nose: PINK, eye: "#120d0c" }),
    spot: coat("#f5f1ea", "#ffffff", "#cbc2b6", "#ffffff", { mark: "line", tint: "#6b5a4c", paw: "#f3cfc0", nose: PINK, eye: "#120d0c" }),
  },
  guinea: {
    ginger: coat("#faf4ea", "#ffffff", "#d3c6b4", "#ffffff", { mark: "patches", tint: "#cf7f3c", ear: "#c07a44", paw: "#eebfa9", inner: "#d99a8c", nose: PINK, eye: "#2a1511" }),
    black: coat("#322d33", "#5a5460", "#161318", "#faf5ee", { mark: "patches", tint: "#a8602e", paw: "#4a4046", ear: "#2a262b", inner: "#7d6067", nose: "#241d20", eye: "#120d0c" }),
    cream: coat("#efd6a8", "#fbebcb", "#caa66c", "#fff6e6", { paw: "#f0c4b0", ear: "#d9aa78", nose: PINK, eye: "#3a1a14" }),
    cocoa: coat("#7f5338", "#a97b57", "#523220", "#a3785a", { paw: "#8a5f48", ear: "#6a432c", inner: "#a8736a", nose: "#6b4138", eye: "#160f0d" }),
    grey: coat("#8b8378", "#b7afa3", "#575047", "#c9bfb1", { paw: "#6b635a", ear: "#6f675d", nose: "#5b4a45", eye: "#17110f" }),
  },
  pony: {
    chestnut: coat("#a85f33", "#cd8a57", "#77401e", "#f4ece0", { paw: "#f4ece0", mane: "#e6c48d", nose: "#8a5a49", inner: "#c99a86", eye: "#3a2116" }),
    bay: coat("#7d4a2c", "#a87049", "#4c2a17", "#8d5937", { paw: "#241b1a", mane: "#231c1d", nose: "#3a2c2b", inner: "#a87a68", eye: "#2c1910" }),
    grey: coat("#c3c6ca", "#eceef0", "#8d9198", "#eceef0", { paw: "#9a9da4", mane: "#f3f1ec", nose: "#6d6a70", inner: "#cbb0aa", eye: "#2b2422" }),
    gold: coat("#ddb067", "#f4d59b", "#ae8040", "#fbf0da", { paw: "#fbf0da", mane: "#fbf5e8", nose: "#9b7461", inner: "#d9a893", eye: "#4a2e1a" }),
    patch: coat("#f7f1e7", "#ffffff", "#cbbfae", "#ffffff", { mark: "patches", tint: "#8a5230", ear: "#8a5230", mane: "#5f3820", nose: "#b18478", inner: "#c9958a", eye: "#2f1c12" }),
  },
  "pony/shetland": {
    black: coat("#352b2a", "#5e504d", "#191313", "#3f3432", { mane: "#1d1716", nose: "#231c1c", inner: "#8a6a62", eye: "#1f1411" }),
    chestnut: coat("#9a5430", "#c07d50", "#6b381b", "#a8623b", { mane: "#d9ab72", nose: "#74493b", inner: "#c08f7c", eye: "#2f1a12" }),
    patch: coat("#f7f1e7", "#ffffff", "#cbbfae", "#ffffff", { mark: "patches", tint: "#3b2f2c", ear: "#3b2f2c", mane: "#2a2120", nose: "#8d736b", inner: "#b08a80", eye: "#2f1c12" }),
  },
  "pony/welsh": {
    grey: coat("#dfe0e1", "#ffffff", "#a5a8ad", "#f5f5f5", { paw: "#b4b6bb", mane: "#fbfaf7", nose: "#77737a", inner: "#cbb0aa", eye: "#241d1b" }),
    chestnut: coat("#b0632f", "#d99559", "#7c431c", "#f4ece0", { paw: "#f4ece0", mane: "#efd19d", nose: "#8a5a49", inner: "#c99a86", eye: "#3a2116" }),
    bay: coat("#86502e", "#b1784d", "#532f19", "#96613c", { paw: "#241b1a", mane: "#231c1d", nose: "#3a2c2b", inner: "#a87a68", eye: "#2c1910" }),
  },
  // Exmoors only come in browns, always with a pale mouth and pale rings around the eyes.
  "pony/exmoor": {
    bay: coat("#6d432a", "#956545", "#412516", "#7a4d31", { mark: "mealy", tint: "#e0c19a", paw: "#2a1f1c", mane: "#2a1f1d", nose: "#d9bb96", inner: "#a87a68", eye: "#241510" }),
    brown: coat("#4b3226", "#735043", "#291a13", "#573c2e", { mark: "mealy", tint: "#d6b48c", paw: "#211917", mane: "#1f1716", nose: "#cfae88", inner: "#96705f", eye: "#1c110d" }),
  },
};
/** Her colours, by breed where that breed has its own. */
export const coatOf = (kind: string, breed: string, colour: string): Coat => {
  const set = COATS[`${kind}/${breed}`] ?? COATS[kind]!;
  return set[colour] ?? Object.values(set)[0]!;
};
