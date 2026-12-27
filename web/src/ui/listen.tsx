import { useSound } from "@freegamestore/games";
import { useEffect, useSyncExternalStore } from "react";
import { voice } from "../game/voice";

export const useTalk = () => useSyncExternalStore(voice.subscribe, voice.read);

const Speaker = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 9.500h4l5-4.500v14l-5-4.500H4ZM16.500 9a4.500 4.500 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11" />
  </svg>
);
const Square = () => <span className="grid h-[22px] w-[22px] place-items-center" aria-hidden="true"><span className="h-3.5 w-3.5 rounded-[3px] bg-current" /></span>;

/** Reads its lines aloud, or stops. It turns the sound on when it's off, since that's what the press asks for. */
export function Listen({ lines, className = "" }: { lines: string[]; className?: string }) {
  const { muted, toggle } = useSound();
  const talk = useTalk();
  const key = lines.join("|");
  const mine = talk.list?.join("|") === key;
  useEffect(() => () => {
    if (voice.read().list?.join("|") === key) voice.stop();
  }, [key]);
  const press = () => {
    if (mine) return voice.stop();
    if (muted) toggle();
    voice.wake();
    void voice.play(lines);
  };
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <button type="button" onClick={press} className={`flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-[16px] font-bold ${mine ? "bg-danger text-paper" : "bg-accent text-paper"}`}>
        {mine ? <Square /> : <Speaker />}
        {mine ? "Stop" : "Read it to me"}
      </button>
      {talk.lost && <span className="text-[13px] leading-tight text-muted">The voice needs internet the first time.</span>}
    </div>
  );
}

/** Lines that light up while they're read. */
export const lit = (on: boolean) => (on ? "rounded-lg bg-panel outline-2 outline-offset-2 outline-accent" : "");

/** Shown over the scene while the sound is off, so a child can find it. */
export function SoundOn({ className = "" }: { className?: string }) {
  const { muted, toggle } = useSound();
  if (!muted) return null;
  return (
    <button type="button" onClick={() => { toggle(); voice.wake(); }} className={`flex h-[52px] w-[52px] flex-col items-center justify-center rounded-2xl border border-line bg-paper text-[12px] font-bold leading-tight shadow-md ${className}`}>
      <Speaker size={20} />
      Sound
    </button>
  );
}
