"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Clock } from "lucide-react";
import s from "./Daymark.module.css";

const pad = (n) => String(n).padStart(2, "0");

// value is "HH:MM" (24-hour) or "" for no time.
export default function TimePicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const [h, m] = value ? value.split(":").map(Number) : [9, 0];
  const hour = h % 12 || 12;
  const period = h < 12 ? "AM" : "PM";
  const set = (hours, minutes) => onChange(`${pad((hours + 24) % 24)}:${pad((minutes + 60) % 60)}`);

  // Close on an outside tap or the Escape key.
  useEffect(() => {
    if (!open) return;
    const away = (e) => !box.current.contains(e.target) && setOpen(false);
    const key = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const toggle = () => {
    if (!open && !value) {
      const now = new Date();
      set(now.getHours(), Math.ceil(now.getMinutes() / 5) * 5);
    }
    setOpen(!open);
  };

  // Hours stay within AM or PM; use the last column to switch.
  const stepHour = (n) => set((h < 12 ? 0 : 12) + ((h % 12) + n + 12) % 12, m);
  const stepMinute = (n) => set(h, n > 0 ? Math.floor(m / 5) * 5 + 5 : Math.ceil(m / 5) * 5 - 5);
  const flip = () => set(h + 12, m);

  const columns = [
    { name: "hour", text: pad(hour), step: stepHour },
    { name: "minute", text: pad(m), step: stepMinute },
    { name: "AM or PM", text: period, step: flip },
  ];

  return (
    <div className={s.timePicker} ref={box}>
      <button type="button" className={s.timeButton} aria-expanded={open} onClick={toggle}>
        {value ? `${pad(hour)}:${pad(m)} ${period}` : "Set time"}
        <Clock size={18} />
      </button>

      {open && (
        <div className={s.timePanel} role="group" aria-label="Choose a time">
          {columns.map(({ name, text, step }) => (
            <div key={name}>
              <button type="button" aria-label={`Next ${name}`} onClick={() => step(1)}><ChevronUp size={22} /></button>
              <b aria-live="polite">{text}</b>
              <button type="button" aria-label={`Previous ${name}`} onClick={() => step(-1)}><ChevronDown size={22} /></button>
            </div>
          ))}
          <button type="button" onClick={() => { onChange(""); setOpen(false); }}>Clear</button>
          <button type="button" className={s.timeDone} onClick={() => setOpen(false)}>Done</button>
        </div>
      )}
    </div>
  );
}