import type { ReactNode } from "react";
import { THINGS } from "../game/things";

const LINES = {
  hand: "M8 12.500V5.200a1.500 1.500 0 0 1 3 0V11M11 10.500V3.700a1.500 1.500 0 0 1 3 0V11M14 11V5.200a1.500 1.500 0 0 1 3 0V14c0 4-2 6.800-5.500 6.800-2.700 0-4.200-1.200-5.500-3.300l-2.300-3.800a1.500 1.500 0 0 1 2.500-1.600L8 14",
  book: "M12 6.500C10 5 7 4.500 3.500 4.800v13.700c3.500-.3 6.500.2 8.500 1.700 2-1.500 5-2 8.500-1.700V4.800C17 4.500 14 5 12 6.500ZM12 6.500v13.700",
  food: "M4 11h16a8 8 0 0 1-5 7.4V20H9v-1.6A8 8 0 0 1 4 11ZM8 8c0-2 1.5-2.5 1.5-4M13 8c0-2 1.5-2.5 1.5-4",
  water: "M12 3c4 5 6 7.7 6 10.500a6 6 0 0 1-12 0C6 10.7 8 8 12 3ZM9.5 14a2.7 2.7 0 0 0 2.5 2.7",
  clean: "M14 3l-3 8M7 11h9l2 9H5l2-9ZM9.5 15v5M13.5 15v5",
  play: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3.5 9.500c5 1.5 12 1.5 17 0M8 20c-2-6-1-12 4-17M16 20c2-6 1-12-4-17",
  train: "M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.100L12 16.8 6.6 19.700l1.1-6.100L3.2 9.400l6.1-.8L12 3Z",
  light: "M9 18h6M10 21h4M8.5 15C6.5 13.7 5.5 11.8 5.5 9.500a6.5 6.5 0 0 1 13 0c0 2.3-1 4.2-3 5.500v1h-7v-1Z",
  check: "M12 20C5 15.5 3 12 3 8.800A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 9 1.800C21 12 19 15.5 12 20ZM7 12h2.500l1.5-3 2 5 1.2-2H17",
  shop: "M5 8h14l1 12H4L5 8ZM9 10V7a3 3 0 0 1 6 0v3",
  plus: "M12 5v14M5 12h14",
  family: "M8 11a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400ZM16.500 12a2.600 2.600 0 1 0 0-5.200 2.600 2.600 0 0 0 0 5.200ZM2.500 19.500c0-3.300 2.400-5.500 5.500-5.500s5.500 2.200 5.500 5.500M15 14.700c3.500-.8 6.500 1.300 6.500 4.800",
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4v-9Z",
  close: "M6 6l12 12M18 6L6 18",
} as const;
export type IconName = keyof typeof LINES;

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={LINES[name]} />
    </svg>
  );
}

const LOOK = {
  main: "bg-accent text-paper",
  plain: "bg-panel text-ink border border-line",
  quiet: "text-ink",
};

export function Btn({ look = "plain", className = "", ...rest }: { look?: keyof typeof LOOK } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={`min-h-[44px] min-w-[44px] rounded-xl px-3 text-[15px] font-bold leading-tight transition-transform active:scale-[.97] disabled:opacity-45 ${LOOK[look]} ${className}`} {...rest} />;
}

export function Bar({ value, label }: { value: number; label: string }) {
  const v = Math.round(value);
  const colour = v < 25 ? "bg-danger" : v < 50 ? "bg-warning" : "bg-success";
  return (
    <span className="block h-[6px] w-full overflow-hidden rounded-full bg-line" role="meter" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
      {/* dynamic: the width is the value */}
      <span className={`block h-full rounded-full ${colour}`} style={{ width: `${v}%` }} />
    </span>
  );
}

/** Slides over the buttons, so she stays in view above it. */
export function Sheet({ title, onClose, extra, children }: { title: string; onClose: () => void; extra?: ReactNode; children: ReactNode }) {
  return (
    <section role="dialog" aria-label={title} className="absolute inset-x-0 bottom-0 z-20 flex max-h-full flex-col rounded-t-2xl border-t border-line bg-paper px-3 pb-3 shadow-[0_-8px_30px_rgba(0,0,0,.22)] landscape:inset-y-0 landscape:left-auto landscape:w-[332px] landscape:rounded-none landscape:border-l landscape:border-t-0">
      <header className="flex h-[48px] shrink-0 items-center gap-2">
        <h2 className="flex-1 font-display text-[19px] font-bold">{title}</h2>
        {extra}
        <Btn look="quiet" className="-mr-2 grid place-items-center !px-0" aria-label="Close" onClick={onClose}>
          <Icon name="close" />
        </Btn>
      </header>
      {children}
    </section>
  );
}

/** Small colour pictures for foods, toys and games that the scene draws its own way. */
const ART: Record<string, ReactNode> = {
  pellets: <g fill="#b98a4d">{[[10, 24], [19, 27], [28, 24], [14, 17], [24, 17], [19, 11]].map(([x, y]) => <rect key={`${x}-${y}`} x={x! - 4} y={y! - 3} width="9" height="6" rx="3" />)}</g>,
  seed: <g fill="#d9b45f" stroke="#8c6a26">{[[9, 25, 20], [18, 27, -30], [28, 25, 40], [13, 17, -20], [23, 17, 25], [18, 10, 0]].map(([x, y, r]) => <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="5" ry="2.8" transform={`rotate(${r} ${x} ${y})`} />)}</g>,
  broccoli: <><path d="M16 20h6l2 12h-9Z" fill="#a9cf7c" /><g fill="#4f9a3f"><circle cx="11" cy="17" r="7" /><circle cx="27" cy="17" r="7" /><circle cx="19" cy="11" r="8" /><circle cx="19" cy="19" r="6" /></g></>,
  apple: <><path d="M19 12c-5-4-13-1-12 8 1 8 6 13 12 10 6 3 11-2 12-10 1-9-7-12-12-8Z" fill="#dd4a3d" /><path d="M19 12c0-4 1-6 3-8" stroke="#6b4a2a" strokeWidth="2.5" fill="none" strokeLinecap="round" /><ellipse cx="13" cy="18" rx="2.5" ry="4" fill="#fff" opacity=".4" /></>,
  millet: <><path d="M8 34C14 26 20 18 28 6" stroke="#8aa04c" strokeWidth="2.5" fill="none" /><g fill="#e3c069">{[[14, 24], [19, 23], [17, 18], [23, 18], [21, 12], [27, 13], [26, 7], [30, 7]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3.7" />)}</g></>,
  avocado: <><path d="M19 4c5 0 6 7 9 12 5 9 0 18-9 18S5 25 10 16c3-5 4-12 9-12Z" fill="#55702a" /><path d="M19 8c3 0 4 6 7 11 3 7 0 12-7 12s-10-5-7-12c3-5 4-11 7-11Z" fill="#dbe39a" /><circle cx="19" cy="23" r="5.5" fill="#8a5a30" /></>,
  chocolate: <g><rect x="8" y="5" width="22" height="28" rx="2" fill="#5a3220" /><g fill="#7d4a30">{[8, 17, 26].flatMap((y) => [11, 20.5].map((x) => <rect key={`${x}-${y}`} x={x} y={y - 1} width="7" height="6.5" rx="1" />))}</g></g>,
  ladder: <path d="M11 34V4M27 34V4M11 9h16M11 16h16M11 23h16M11 30h16" stroke="#c08a4e" strokeWidth="3.5" strokeLinecap="round" />,
  mirror: <><circle cx="19" cy="20" r="13" fill="#e2574c" /><circle cx="19" cy="20" r="10" fill="#cfe6f0" /><path d="M13 22l8-8" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></>,
  beads: <><path d="M19 2v32" stroke="#8a6a44" strokeWidth="2" /><circle cx="19" cy="9" r="5" fill="#e2574c" /><rect x="13" y="14" width="12" height="7" rx="2" fill="#f3b43f" /><circle cx="19" cy="25.5" r="4.5" fill="#3f86c6" /><circle cx="19" cy="33" r="3" fill="#4aa564" /></>,
  swing: <path d="M8 28L19 4l11 24M5 28h28" stroke="#c08a4e" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />,
  bunting: <><path d="M3 9q16 8 32 0" stroke="#7a6a5c" strokeWidth="1.5" fill="none" /><path d="M5 10l8 2-3 10Z" fill="#e2574c" /><path d="M15 13h9l-5 11Z" fill="#f3b43f" /><path d="M26 12l8-2-5 12Z" fill="#3f86c6" /></>,
  ball: <><circle cx="19" cy="19" r="14" fill="#f3b43f" /><path d="M19 5a14 14 0 0 1 14 14H19Z" fill="#e2574c" /><path d="M19 33A14 14 0 0 1 5 19h14Z" fill="#3f86c6" /><circle cx="19" cy="19" r="4" fill="#fff" /></>,
  cups: <g fill="#4b8f9b"><path d="M2 30l3-15h6l3 15Z" /><path d="M24 30l3-15h6l3 15Z" /><path d="M13 22l3-15h6l3 15Z" fill="#6ab0bb" /></g>,
};
const TILES: Record<string, string> = { sage: "#a9c3a1", sky: "#a6c6da", rose: "#e3b6b8" };

export function Pic({ id, size = 38 }: { id: string; size?: number }) {
  const tile = TILES[id];
  const thing = THINGS[id];
  return (
    <svg width={size} height={size} viewBox="0 0 38 38" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {tile ? <g fill={tile}>{[3, 20].flatMap((x) => [3, 20].map((y) => <rect key={`${x}-${y}`} x={x} y={y} width="15" height="15" rx="2" />))}</g>
        : thing ? thing.map(([d, colour, width], i) => <path key={i} d={d} fill={width ? "none" : colour} stroke={width ? colour : "none"} strokeWidth={width} />)
          : ART[id]}
    </svg>
  );
}
