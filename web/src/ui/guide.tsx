import { useState } from "react";
import { breedOf } from "../game/breeds";
import { GUIDES, SOURCES, type Topic, TOPICS } from "../game/guides";
import { type Kind, SPECIES } from "../game/species";
import { Icon, type IconName, Sheet } from "./bits";

const PICTURE: Record<Topic, IconName> = { food: "food", water: "water", home: "home", clean: "clean", play: "play", health: "check" };

/** How to look after the real animal: six short pages, one for each thing she needs. */
export function GuideSheet({ kind, breed = "", start, onClose }: { kind: Kind; breed?: string; start: Topic; onClose: () => void }) {
  const [topic, setTopic] = useState(start);
  const g = GUIDES[kind];
  const sp = SPECIES[kind];
  const own = breedOf(kind, breed);
  return (
    <Sheet title={`${sp.label} care guide`} onClose={onClose}>
      <div className="mb-2 grid shrink-0 grid-cols-6 gap-1 rounded-xl bg-panel p-0.5" role="group" aria-label="Pages">
        {TOPICS.map((t) => (
          <button key={t.id} type="button" aria-pressed={topic === t.id} onClick={() => setTopic(t.id)} className={`flex min-h-[48px] flex-col items-center justify-center rounded-lg text-[12px] font-bold leading-tight ${topic === t.id ? "bg-accent text-paper" : "text-ink"}`}>
            <Icon name={PICTURE[t.id]} size={20} />
            {t.label}
          </button>
        ))}
      </div>
      <div key={topic} className="grid h-[236px] min-h-0 content-start gap-1.5 overflow-y-auto overscroll-contain text-[15px] leading-snug landscape:h-auto landscape:flex-1" tabIndex={0} role="region" aria-label={TOPICS.find((t) => t.id === topic)!.label}>
        <ul className="grid gap-1.5">
          {g[topic].map((line) => (
            <li key={line} className="flex gap-2"><span aria-hidden="true" className="mt-[7px] h-2 w-2 shrink-0 rounded-full bg-accent" />{line}</li>
          ))}
        </ul>
        {own.notes[topic] && <p className="rounded-xl border-2 border-accent px-2.5 py-1.5"><b>{own.name}:</b> {own.notes[topic]}</p>}
        {topic === "food" && <p className="rounded-xl border-2 border-danger px-2.5 py-1.5"><b>Never feed her:</b> {g.never} If she eats something bad, tell a grown-up and ring a vet straight away.</p>}
        {topic === "health" && (
          <>
            <p className="rounded-xl border-2 border-danger px-2.5 py-1.5"><b>Tell a grown-up and ring a vet if:</b> {g.vet[0]!.toLowerCase() + g.vet.slice(1)}</p>
            <p className="text-[13px] text-muted">Medicine in this game is pretend. Only a vet can say what a real pet needs. Facts from {SOURCES}.</p>
          </>
        )}
      </div>
    </Sheet>
  );
}
