"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { useTaskHabit } from "./TaskHabitContext";
import s from "./Daymark.module.css";

// Detail screens live in the URL hash, so the phone's back button works.
let openedHere = false;
export const markOpened = () => {
  openedHere = true;
};

export function useDetail() {
  const [id, setId] = useState("");
  useEffect(() => {
    const sync = () => {
      setId(window.location.hash.slice(1));
      window.scrollTo(0, 0);
    };
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  const close = () => {
    if (openedHere) {
      openedHere = false;
      window.history.back();
    } else {
      window.history.replaceState(window.history.state, "", window.location.pathname);
      setId("");
    }
  };

  return [id, close];
}

export function Header({ eyebrow, title, children }) {
  return (
    <header className={s.header}>
      <div>
        <p className={s.eyebrow}>{eyebrow}</p>
        <h1>{title}</h1>
      </div>
      {children}
    </header>
  );
}

// A round porthole that fills with water as you make progress.
export function Porthole({ done, total }) {
  const percent = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className={s.porthole} role="img" aria-label={`${percent}% complete`}>
      <i style={{ top: `${100 - percent}%` }} />
      <b>{percent}%</b>
    </div>
  );
}

export const ships = [
  { at: 0, name: "Dinghy" },
  { at: 30, name: "Cutter" },
  { at: 80, name: "Schooner" },
  { at: 150, name: "Galleon" },
];
export const shipLevel = (miles) => ships.filter((x) => miles >= x.at).length - 1;

export function Ship({ level, size = 44 }) {
  return (
    <svg className={s.ship} viewBox="0 0 64 56" style={{ width: size, height: size * 0.875 }} aria-hidden="true">
      <path className={s.mast} d="M31 6 V40" />
      <path className={s.sail} d="M33 10 Q52 22 50 36 H33 Z" />
      {level >= 1 && <path className={s.sail2} d="M29 16 L12 36 H29 Z" />}
      {level >= 2 && <path className={s.sail} d="M46 16 Q62 26 59 36 H52 Q54 26 46 16 Z" />}
      {level >= 3 && <path className={s.flag} d="M31 2 L44 6 L31 10 Z" />}
      <path className={s.hull} d="M6 40 H58 L49 52 H16 Z" />
    </svg>
  );
}

const ROW = 104;

export function Voyage({ stops }) {
  const { miles } = useTaskHabit();
  const side = (i) => (i % 2 ? 76 : 24);
  const points = [{ x: 50, y: 40 }, ...stops.map((_, i) => ({ x: side(i), y: 80 + i * ROW + ROW / 2 }))];
  const height = 90 + stops.length * ROW;
  const route = points
    .map((p, i) => {
      if (!i) return `M ${p.x} ${p.y}`;
      const prev = points[i - 1];
      const mid = (prev.y + p.y) / 2;
      return `C ${prev.x} ${mid}, ${p.x} ${mid}, ${p.x} ${p.y}`;
    })
    .join(" ");
  const reached = stops.reduce((last, stop, i) => (stop.done ? i + 1 : last), 0);
  const boat = points[reached];

  return (
    <div className={s.voyage} style={{ height }}>
      <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" style={{ height }} aria-hidden="true">
        <path d={route} className={s.route} vectorEffect="non-scaling-stroke" />
      </svg>

      {stops.map((stop, i) => {
        const p = points[i + 1];
        const Label = stop.href ? Link : "div";
        return (
          <div key={stop.id}>
            <button
              type="button"
              className={s.buoy}
              aria-pressed={stop.done}
              aria-label={`${stop.done ? "Mark incomplete" : "Complete"}: ${stop.title}`}
              onClick={stop.onToggle}
              style={{ left: `${p.x}%`, top: p.y }}
            >
              {stop.done && <Check size={20} strokeWidth={3} />}
            </button>
            <Label
              {...(stop.href ? { href: stop.href } : {})}
              className={s.stopLabel}
              data-side={i % 2 ? "left" : "right"}
              style={{ top: p.y }}
            >
              <b>{stop.title}</b>
              {stop.note && <small>{stop.note}</small>}
            </Label>
          </div>
        );
      })}

      <span className={s.boat} style={{ left: `${boat.x}%`, top: boat.y - (reached ? 42 : 14) }} aria-hidden="true">
        <Ship level={shipLevel(miles)} />
      </span>
    </div>
  );
}

