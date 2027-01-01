"use client";

import { useState } from "react";
import { Check, Plus } from "lucide-react";
import { markOpened } from "../../shared";
import { DEFAULT_QUADRANT, quadrants } from "../techniques";
import s from "../../Daymark.module.css";
import FrogPond from "./FrogPond";

const shortDate = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

export default function EisenhowerBoard({ tasks, today, onToggle, onMove, onAdd }) {
  const [over, setOver] = useState("");

  const drop = (event, quadrant) => {
    event.preventDefault();
    setOver("");
    const id = event.dataTransfer.getData("text/task");
    if (id) onMove(id, quadrant);
  };

  return (
    <div className={s.matrix}>
      {quadrants.map((q) => {
        const mine = tasks.filter((t) => (t.quadrant ?? DEFAULT_QUADRANT) === q.id);
        return (
          <section
            key={q.id}
            className={s.quad}
            data-q={q.id}
            data-over={over === q.id}
            aria-label={q.name}
            onDragOver={(e) => { e.preventDefault(); setOver(q.id); }}
            onDragLeave={() => setOver("")}
            onDrop={(e) => drop(e, q.id)}
          >
            <header>
              <i>{q.numeral}</i>
              <h2>{q.name}</h2>
              <button type="button" aria-label={`Add to ${q.name}`} onClick={() => onAdd(q.id)}><Plus size={18} /></button>
            </header>

            {mine.length ? (
              <ul>
                {mine.map((t) => (
                  <li key={t.id} data-done={t.done} draggable onDragStart={(e) => e.dataTransfer.setData("text/task", t.id)}>
                    <button type="button" role="checkbox" aria-checked={t.done} aria-label={`Done: ${t.title}`} onClick={() => onToggle(t.id)}>
                      <span>{t.done && <Check size={14} strokeWidth={3.5} />}</span>
                    </button>
                    <a href={`#${t.id}`} draggable={false} onClick={markOpened}>
                      <b>{t.big ? "🐸 " : ""}{t.title}</b>
                      {(t.due || t.time !== "Anytime" || t.subtasks.length > 0) && (
                        <small data-late={Boolean(t.due && t.due < today && !t.done)}>
                          {[
                            t.due && shortDate(t.due),
                            t.time !== "Anytime" && t.time,
                            t.subtasks.length > 0 && `${t.subtasks.filter((x) => x.done).length}/${t.subtasks.length}`,
                          ].filter(Boolean).join(" · ")}
                        </small>
                      )}
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p>No Tasks</p>
            )}
          </section>
        );
      })}
    </div>
  );
}
