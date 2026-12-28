import { he } from "../game/words";
import { SPECIES } from "../game/species";
import type { Snap, Stage } from "../game/stage";
import type { Mood, Tool } from "../game/outing";
import { Btn, Icon, Pic } from "./bits";

const MOOD: Record<Mood, string> = {
  calm: "is looking around",
  busy: "is exploring",
  happy: "is having fun",
  loving: "loves that",
  scared: "is scared",
  hiding: "is hiding",
  cross: "wants you to stop",
  wild: "is too excited",
  tired: "is tired",
  caught: "is scared",
};
const HELP: Record<Mood, string> = {
  calm: "",
  busy: "",
  happy: "",
  loving: "Slow and gentle is best.",
  scared: "Take your hand away and keep still.",
  hiding: "Leave the hiding place alone. Wait quietly.",
  cross: "Lift your hand. Try a different spot later.",
  wild: "Keep your hand still until things calm down.",
  tired: "Time to go home for a rest.",
  caught: "You caught her. Now stroke her slowly.",
};
const TOOLS: Record<Tool, string> = {
  hand: "Touch her quickly to make her run, then catch her. Stroke her slowly to be friends.",
  toy: "Tap the floor to throw the toy.",
  treat: "Tap the floor to put a treat there.",
};
const TAB = "flex min-h-[52px] min-w-[44px] flex-1 flex-col items-center justify-center rounded-xl border text-[13px] font-bold leading-tight transition-transform active:scale-[.97] disabled:opacity-45";

/** The panel while she is out of the cage. */
export function OutTask({ stage, s }: { stage: Stage; s: Snap }) {
  const o = s.out!;
  const { kind, name } = s.pet;
  const bird = kind === "budgie" || kind === "parrot";
  let title = `${name} ${MOOD[o.mood]}`;
  let text = HELP[o.mood] || TOOLS[o.tool];
  if (!HELP[o.mood] && o.tool === "toy" && kind === "cat") text = "Drag the feather along the floor. Go slowly, then stop.";
  if (!HELP[o.mood] && o.tool === "hand" && bird) text = "Touch her and she flies off. Hold your finger still and she may come to you.";
  if (!HELP[o.mood] && o.tool === "hand" && kind === "tortoise") text = "Stroke the shell slowly. Tap the floor to call.";
  if (!HELP[o.mood] && o.tool === "treat" && bird) text = "Tap to put a treat on the stand.";
  if (!HELP[o.mood] && o.tool === "hand" && kind === "dog") text = "Touch her and she runs. Touch her on the run to catch her. Or stroke her slowly.";
  if (o.phase === "safe") {
    title = "Is it safe?";
    text = o.unsafe === 1 ? "One more thing could be dangerous. Find it and tap it." : `${o.unsafe} things here could be dangerous. Find them and tap them.`;
  } else if (o.phase === "open") {
    title = "All safe now";
    text = kind === "dog" || kind === "cat" ? "Time to run around." : "You can open the door.";
  } else if (o.phase === "home") {
    title = `${name} is going home`;
    if (!HELP[o.mood] || o.mood === "tired") text = "The food is ready. Wait and don't push.";
  } else if (o.phase === "over") {
    title = `${name} is home again`;
    text = "You both had fun and won coins.";
  }
  const tab = (id: Tool, label: string, pic: React.ReactNode) => (
    <button key={id} type="button" aria-pressed={o.tool === id} disabled={id === "toy" && o.tired} onClick={() => stage.outTool(id)} className={`${TAB} ${o.tool === id ? "border-accent bg-accent text-paper" : "border-line bg-panel"}`}>
      {pic}
      {label}
    </button>
  );
  return (
    <div className="mx-auto grid w-full max-w-[420px] gap-1.5 text-center">
      <h2 className="truncate font-display text-[19px] font-bold leading-tight">{title}</h2>
      <p className="min-h-[38px] text-[15px] leading-tight">{he(s.pet.sex, text)}</p>
      {o.phase === "out" ? (
        <div className="flex gap-2 landscape:grid landscape:grid-cols-2">
          {tab("hand", "Hand", <Icon name="hand" size={22} />)}
          {tab("toy", kind === "cat" ? "Feather" : "Toy", <Icon name="play" size={22} />)}
          {tab("treat", `Treat (${o.treats})`, <Pic id={SPECIES[kind].treatPic} size={22} />)}
          <button type="button" onClick={() => stage.callHome()} className={`${TAB} ${o.tired ? "border-accent bg-accent text-paper" : "border-line bg-panel"}`}>
            <Icon name="home" size={22} />
            Go home
          </button>
        </div>
      ) : (
        <div className="flex gap-2 landscape:flex-col">
          {(o.phase === "safe" || o.phase === "open") && <Btn look={o.phase === "open" ? "main" : "plain"} className="flex-1" onClick={() => stage.letOut()}>{kind === "dog" || kind === "cat" ? "Let's play" : kind === "tortoise" || kind === "pony" ? "Open the door" : he(s.pet.sex, "Let her out")}</Btn>}
          {o.phase === "home" && <Btn className="flex-1" onClick={() => stage.outTool("hand")}>Stay out a bit longer</Btn>}
          {o.phase !== "home" && <Btn look={o.phase === "over" ? "main" : "plain"} className="flex-1" onClick={() => stage.home()}>{o.phase === "over" ? "Done" : "Stop"}</Btn>}
        </div>
      )}
    </div>
  );
}
