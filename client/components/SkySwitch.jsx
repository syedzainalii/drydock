"use client";

import { useEffect, useState } from "react";
import { Clock, Moon, Sun, Sunrise, Sunset } from "lucide-react";
import s from "./Daymark.module.css";

const modes = [
  { id: "auto", name: "Auto", icon: Clock },
  { id: "dawn", name: "Sunrise", icon: Sunrise },
  { id: "day", name: "Afternoon", icon: Sun },
  { id: "dusk", name: "Sunset", icon: Sunset },
  { id: "night", name: "Night", icon: Moon },
];

// "Auto" follows the clock; any other choice stays until you change it.
export function useSky(clockPhase) {
  const [mode, setMode] = useState("auto");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("daymark-sky");
      if (modes.some((m) => m.id === saved)) setMode(saved);
    } catch {
      // Stay on Auto.
    }
  }, []);

  const choose = (id) => {
    setMode(id);
    try {
      localStorage.setItem("daymark-sky", id);
    } catch {
      // The choice still works for this visit.
    }
  };

  return { mode, choose, phase: mode === "auto" ? clockPhase : mode };
}

export default function SkySwitch({ mode, choose }) {
  return (
    <div className={s.skySwitch} role="radiogroup" aria-label="Sky mode">
      {modes.map(({ id, name, icon: Icon }) => (
        <button key={id} type="button" role="radio" aria-checked={mode === id} aria-label={name} title={name} onClick={() => choose(id)}>
          <Icon size={18} />
          {mode === id && <span>{name}</span>}
        </button>
      ))}
    </div>
  );
}