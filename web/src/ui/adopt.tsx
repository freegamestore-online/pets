import { useEffect, useState } from "react";
import { BREEDS, breedOf, choices, type Style } from "../game/breeds";
import { atHome } from "../game/copy";
import type { Own, Pet, Sex } from "../game/sim";
import { type Kind, KINDS, SPECIES } from "../game/species";
import type { Stage } from "../game/stage";
import { voice } from "../game/voice";
import { he } from "../game/words";
import { Btn, Icon } from "./bits";
import { GirlBoy } from "./family";

const box = (on: boolean) => `min-w-0 rounded-xl border-2 bg-panel font-bold leading-tight ${on ? "border-accent" : "border-line"}`;

/** Choosing a pet in three steps: the animal, the breed, then her looks and name. After a loss only the last is left. */
export function Adopt({ stage, pet, more }: { stage: Stage; pet: Pet; more: () => void }) {
  const again = pet.past.length > 0;
  const [step, setStep] = useState(again ? 2 : 0);
  const [name, setName] = useState<string | null>(null);
  const sp = SPECIES[pet.kind];
  const { about } = breedOf(pet.kind, pet.breed);
  // With the sound on, a tap on a breed also says what it's like.
  useEffect(() => {
    if (step === 1) voice.say(about);
  }, [step, about]);
  if (step === 0)
    return (
      <div className="mx-auto grid w-full max-w-[420px] gap-1.5">
        <div className="grid grid-cols-5 gap-1 landscape:grid-cols-3" role="group" aria-label="Choose your pet">
          {KINDS.map((k: Kind) => (
            <button key={k} type="button" aria-label={SPECIES[k].label} aria-pressed={pet.kind === k} onClick={() => stage.dress(k)} className={`flex min-h-[54px] flex-col items-center justify-center text-[12px] landscape:min-h-[44px] ${box(pet.kind === k)}`}>
              <img src={`/${k}.svg`} alt="" width="32" height="32" className="rounded-lg" />
              <span className="landscape:sr-only">{k === "guinea" ? "Guinea" : SPECIES[k].label}</span>
            </button>
          ))}
        </div>
        <p className="text-center text-[13px] font-medium leading-tight text-muted">One kind of pet for each icon. Choose well. Your pet stays with you.</p>
        <div className="flex gap-1.5">
          {!atHome() && <Btn className="grid place-items-center" aria-label="Add Pets to your home screen" onClick={more}><Icon name="home" /></Btn>}
          <Btn look="main" className="flex-1 text-[16px]" onClick={() => setStep(1)}>Choose the {sp.one}</Btn>
        </div>
      </div>
    );
  if (step === 1)
    return (
      <div className="mx-auto grid w-full max-w-[420px] gap-1.5">
        <div className={`grid gap-1 ${BREEDS[pet.kind].length > 4 ? "grid-cols-3 landscape:grid-cols-2" : "grid-cols-2"}`} role="group" aria-label="Choose a breed">
          {BREEDS[pet.kind].map((b) => (
            <button key={b.id} type="button" aria-pressed={pet.breed === b.id} onClick={() => stage.dress(pet.kind, { breed: b.id })} className={`min-h-[48px] px-1 text-[15px] ${box(pet.breed === b.id)}`}>{b.name}</button>
          ))}
        </div>
        <p className="grid min-h-[34px] place-items-center text-center text-[13px] font-medium leading-tight text-muted">{about}</p>
        <div className="flex gap-1.5">
          <Btn onClick={() => setStep(0)}>Back</Btn>
          <Btn look="main" className="flex-1 text-[16px]" onClick={() => setStep(2)}>Next</Btn>
        </div>
      </div>
    );
  return (
    <Looks
      kind={pet.kind}
      breed={pet.breed}
      look={pet}
      dress={(o) => stage.dress(pet.kind, o)}
      name={name ?? sp.name}
      setName={setName}
      back={again ? undefined : () => setStep(1)}
      done={() => { stage.audio.wake(); stage.adopt(name ?? sp.name); }}
    />
  );
}

interface LooksProps {
  kind: Kind;
  breed: string;
  look: Pick<Own, "colour" | "style" | "sex">;
  dress: (o: { colour?: string; style?: Partial<Style>; sex?: Sex }) => void;
  name: string;
  setName: (s: string) => void;
  back?: () => void;
  backLabel?: string;
  done: () => void;
}
/** Her colour, her other looks and her name. */
export function Looks({ kind, breed, look, dress, name, setName, back, backLabel = "Back", done }: LooksProps) {
  const list = choices(kind, breed, look.colour);
  const [tab, setTab] = useState<"colour" | keyof Style>("colour");
  const at = list.find((c) => c.key === tab);
  const tabs = [{ key: "colour" as const, label: "Color" }, ...list];
  return (
    <form className="mx-auto grid w-full max-w-[420px] grid-cols-[minmax(0,1fr)] gap-1.5" onSubmit={(e) => { e.preventDefault(); done(); }}>
      <div className="flex gap-0.5 rounded-xl bg-panel p-0.5 landscape:grid landscape:grid-cols-3" role="group" aria-label="What to change">
        {tabs.map((t) => (
          <button key={t.key} type="button" aria-pressed={(at?.key ?? "colour") === t.key} onClick={() => setTab(t.key)} className={`min-h-[44px] min-w-0 flex-1 rounded-lg text-[13px] font-bold leading-tight ${(at?.key ?? "colour") === t.key ? "bg-paper text-ink" : "text-muted"}`}>{t.label}</button>
        ))}
      </div>
      {at ? <Options key={at.key} label={at.label} list={at.list} value={look.style[at.key]} pick={(id) => dress({ style: { [at.key]: id } })} /> : (
        <div className="flex gap-1" role="group" aria-label="Color">
          {breedOf(kind, breed).coats.map((c) => (
            <button key={c.id} type="button" aria-label={c.name} aria-pressed={look.colour === c.id} onClick={() => dress({ colour: c.id })} className={`grid h-[44px] flex-1 place-items-center ${box(look.colour === c.id)}`}>
              {/* dynamic: her colours */}
              <span className="h-6 w-6 rounded-full border border-line" style={{ background: `linear-gradient(${c.dot[0]} 46%, ${c.dot[1]} 50%)` }} />
            </button>
          ))}
        </div>
      )}
      <div className="flex gap-1.5">
        <GirlBoy value={look.sex} pick={(sex) => dress({ sex })} />
        <input aria-label="Name" value={name} maxLength={12} onChange={(e) => setName(e.target.value)} className="h-[44px] min-w-0 flex-1 select-text rounded-xl border border-line bg-panel px-3 text-[16px]" />
      </div>
      <div className="flex gap-1.5">
        {back && <Btn onClick={back}>{backLabel}</Btn>}
        <button type="submit" className="min-h-[44px] flex-1 rounded-xl bg-accent text-[16px] font-bold text-paper">{he(look.sex, "Bring her home")}</button>
      </div>
    </form>
  );
}

/** One row of choices, as coloured dots or as words. */
export function Options({ label, list, value, pick }: { label: string; list: { id: string; name: string; tint?: string }[]; value: string; pick: (id: string) => void }) {
  return (
    <div className="flex gap-1" role="group" aria-label={label}>
      {list.map((o) => (
        <button key={o.id} type="button" aria-label={o.name} aria-pressed={value === o.id} onClick={() => pick(o.id)} className={`grid h-[44px] flex-1 place-items-center px-0.5 text-[13px] ${box(value === o.id)}`}>
          {/* dynamic: the colour itself */}
          {o.tint ? <span className="h-6 w-6 rounded-full border border-line" style={{ background: o.tint }} /> : o.name}
        </button>
      ))}
    </div>
  );
}
