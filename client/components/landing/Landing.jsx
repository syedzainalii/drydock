"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { FolderKanban, Timer, TowerControl, Trophy, User, Wrench } from "lucide-react";
import s from "./Landing.module.css";

const KEY = "daymark-lit";

// x and y are the island's place in the harbour, in percent: [wide screen, phone].
const islands = [
  { id: "personal", name: "Personal Tasks", line: "Plan your own day with Eisenhower, Eat the Frog or Ivy Lee.", href: "/todo", space: "personal", icon: User, wide: [15, 30], tall: [27, 15] },
  { id: "habits", name: "Habits", line: "Keep a lighthouse burning for every streak.", href: "/habit", icon: TowerControl, wide: [38, 70], tall: [73, 21] },
  { id: "project", name: "Projects", line: "Run real projects with Scrum, Waterfall and more.", href: "/todo", space: "project", icon: FolderKanban, wide: [50, 25], tall: [27, 47] },
  { id: "focus", name: "Focus", line: "Set a timer and sail through one task.", href: "/focus", icon: Timer, wide: [65, 70], tall: [73, 53] },
  { id: "maintenance", name: "Maintenance", line: "Never miss a service or a repair.", href: "/todo", space: "maintenance", icon: Wrench, wide: [84, 32], tall: [27, 79] },
  { id: "cove", name: "Cove", line: "See the miles and islands you have earned.", href: "/cove", icon: Trophy, wide: [88, 78], tall: [73, 85] },
];

function live(id, data) {
  const open = (space) => data.tasks.filter((t) => t.space === space && !t.done).length;
  if (id === "habits") return `${data.habits.filter((h) => h.history.includes(data.today)).length}/${data.habits.length} lit today`;
  if (id === "focus") return `${(data.log?.focus ?? []).filter((f) => f.day === data.today).reduce((n, f) => n + f.minutes, 0)} min today`;
  if (id === "cove") return `${data.miles} miles sailed`;
  return `${open(id)} open`;
}

export default function Landing({ data, greeting }) {
  const sea = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [lamp, setLamp] = useState(null); // null: the lamp wanders by itself
  const [drift, setDrift] = useState({ x: 0.5, y: 0.5 });
  const [lit, setLit] = useState([]);
  const uid = useId().replace(/:/g, "");
  const hidden = useRef(false); // was the tapped island still in the fog?

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (Array.isArray(saved)) setLit(saved);
    } catch {
      // Start in the fog.
    }
    const watch = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    watch.observe(sea.current);
    return () => watch.disconnect();
  }, []);

  const save = (next) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Not essential.
    }
    return next;
  };
  const reveal = (...ids) => setLit((old) => (ids.every((id) => old.includes(id)) ? old : save([...new Set([...old, ...ids])])));
  const all = lit.length >= islands.length;
  const tall = size.w > 0 && size.w < 700;
  const place = (island) => (tall ? island.tall : island.wide);

  // Until someone takes the lamp, it sweeps the water to show what it does.
  useEffect(() => {
    if (lamp || all || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame;
    const move = (t) => {
      setDrift({ x: 0.5 + 0.38 * Math.sin(t / 2100), y: 0.5 + 0.3 * Math.sin(t / 1300) });
      frame = requestAnimationFrame(move);
    };
    frame = requestAnimationFrame(move);
    return () => cancelAnimationFrame(frame);
  }, [lamp, all]);

  const beam = lamp ?? { x: drift.x * size.w, y: drift.y * size.h };
  const radius = tall ? 95 : 170;

  const aim = (e) => {
    const box = sea.current.getBoundingClientRect();
    const point = { x: e.clientX - box.left, y: e.clientY - box.top };
    setLamp(point);
    const found = islands.filter((i) => {
      const [px, py] = place(i);
      return Math.hypot((px / 100) * size.w - point.x, (py / 100) * size.h - point.y) < radius * 0.7;
    });
    if (found.length) reveal(...found.map((i) => i.id));
  };

  const dock = (island) => (e) => {
    if (hidden.current || !lit.includes(island.id)) {
      hidden.current = false;
      e.preventDefault(); // the first tap only finds the island
      reveal(island.id);
      return;
    }
    if (island.space) {
      try {
        localStorage.setItem("daymark-space", island.space);
      } catch {
        // The Tasks page will ask instead.
      }
    }
  };

  return (
    <div className={s.harbour} data-wide>
      <header className={s.hero}>
        <small>{greeting} · Welcome to Drydock</small>
        <h1>{all ? "Your harbour is lit." : "Lost in the fog of things to do?"}</h1>
        <p>One harbour for your tasks, projects, maintenance, habits and focus. No account needed.</p>
      </header>

      <div className={s.sea} ref={sea} onPointerMove={aim} onPointerDown={aim} data-all={all}>
        <svg className={s.route} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline points={islands.filter((i) => lit.includes(i.id)).map((i) => place(i).join(",")).join(" ")} />
        </svg>

        <ul>
          {islands.map((island) => {
            const found = lit.includes(island.id);
            const [x, y] = place(island);
            const Icon = island.icon;
            return (
              <li key={island.id} style={{ left: `${x}%`, top: `${y}%` }} data-found={found}>
                <Link href={island.href} onClick={dock(island)} onPointerDownCapture={() => { hidden.current = !found; }} onFocus={(e) => e.target.matches(":focus-visible") && reveal(island.id)} aria-label={`${island.name}. ${island.line}`}>
                  <span className={s.mound}><Icon size={28} /></span>
                  <b>{island.name}</b>
                  <em>{live(island.id, data)}</em>
                  <small>{island.line}</small>
                </Link>
              </li>
            );
          })}
        </ul>

        {size.w > 0 && (
          <svg className={s.fog} width={size.w} height={size.h} aria-hidden="true">
            <defs>
              <radialGradient id={`${uid}hole`}>
                <stop offset="55%" stopColor="#000" />
                <stop offset="100%" stopColor="#000" stopOpacity="0" />
              </radialGradient>
              <mask id={`${uid}mask`}>
                <rect width="100%" height="100%" fill="#fff" />
                <circle cx={beam.x} cy={beam.y} r={radius} fill={`url(#${uid}hole)`} />
                {islands.filter((i) => lit.includes(i.id)).map((i) => (
                  <circle key={i.id} cx={(place(i)[0] / 100) * size.w} cy={(place(i)[1] / 100) * size.h} r={radius * 0.85} fill={`url(#${uid}hole)`} />
                ))}
              </mask>
            </defs>
            <rect width="100%" height="100%" mask={`url(#${uid}mask)`} />
          </svg>
        )}
        {!all && <i className={s.glow} style={{ left: beam.x, top: beam.y, width: radius * 2, height: radius * 2 }} />}
        {!lamp && !all && <p className={s.hint}>Take the lamp: move your mouse or tap the water</p>}
      </div>

      <footer className={s.log}>
        <div role="status">
          <span>{all ? "All six found. Choose where to sail." : `${lit.length} of ${islands.length} islands found`}</span>
          <div>{islands.map((i) => <i key={i.id} data-on={lit.includes(i.id)} />)}</div>
        </div>
        {all ? (
          <>
            <button type="button" onClick={() => { setLit(save([])); setLamp(null); }}>Bring back the fog</button>
            <Link className={s.cta} href="/todo">Start with one task</Link>
          </>
        ) : (
          <button type="button" onClick={() => reveal(...islands.map((i) => i.id))}>Light up everything</button>
        )}
      </footer>
    </div>
  );
}