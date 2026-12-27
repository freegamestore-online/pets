import { useState } from "react";
import { breedOf } from "../game/breeds";
import { BAD_FOOD, GUIDES, pageOf, PRETEND, SOURCES, type Topic, TOPICS, VOICE } from "../game/guides";
import { type Kind, SPECIES } from "../game/species";
import { Icon, type IconName, Sheet } from "./bits";
import { Listen, lit, useTalk } from "./listen";

const PICTURE: Record<Topic, IconName> = { food: "food", water: "water", home: "home", clean: "clean", play: "play", touch: "hand", health: "check", family: "family" };

/** How to look after the real animal: eight short pages, one for each thing she needs. */
export function GuideSheet({ kind, breed = "", start, onClose }: { kind: Kind; breed?: string; start: Topic; onClose: () => void }) {
  const [topic, setTopic] = useState(start);
  const g = GUIDES[kind];
  const lines = pageOf(kind, topic);
  const sp = SPECIES[kind];
  const own = breedOf(kind, breed);
  const { line: heard } = useTalk();
  const note = own.notes[topic];
  const red = topic === "food" ? [...g.never, BAD_FOOD] : topic === "health" ? [g.vet, PRETEND] : [];
  return (
    <Sheet title={`${sp.label} care guide`} onClose={onClose}>
      <div className="mb-2 grid shrink-0 grid-cols-4 gap-0.5 rounded-xl bg-panel p-0.5" role="group" aria-label="Pages">
        {TOPICS.map((t) => (
          <button key={t.id} type="button" aria-pressed={topic === t.id} onClick={() => setTopic(t.id)} className={`flex min-h-[44px] flex-col landscape:flex-row landscape:gap-0.5 items-center justify-center rounded-lg text-[12px] font-bold leading-tight ${topic === t.id ? "bg-accent text-paper" : "text-ink"}`}>
            <Icon name={PICTURE[t.id]} size={20} />
            {t.label}
          </button>
        ))}
      </div>
      <div key={topic} className="grid h-[236px] min-h-0 content-start gap-1.5 overflow-y-auto overscroll-contain text-[15px] leading-snug landscape:h-auto landscape:flex-1" tabIndex={0} role="region" aria-label={TOPICS.find((t) => t.id === topic)!.label}>
        <Listen lines={[...lines, ...(note ? [note] : []), ...red]} />
        <ul className="grid gap-1.5">
          {lines.map((line) => (
            <li key={line} className={`flex gap-2 ${lit(heard === line)}`}><span aria-hidden="true" className="mt-[7px] h-2 w-2 shrink-0 rounded-full bg-accent" />{line}</li>
          ))}
        </ul>
        {note && <p className={`rounded-xl border-2 border-accent px-2.5 py-1.5 ${lit(heard === note)}`}><b>{own.name}:</b> {note}</p>}
        {red.length > 0 && (
          <div className="grid gap-1 rounded-xl border-2 border-danger px-2.5 py-1.5">
            {red.map((line) => <p key={line} className={lit(heard === line)}>{line}</p>)}
          </div>
        )}
        {topic === "health" && <p className="text-[13px] text-muted">Facts from {SOURCES}. {VOICE}</p>}
      </div>
    </Sheet>
  );
}
