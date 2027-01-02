"use client";

import { useState } from "react";
import { CalendarClock, Check, Compass, Plus, Send, Wind, Zap } from "lucide-react";
import { markOpened } from "../../shared";
import { DEFAULT_QUADRANT, quadrants } from "../techniques";
import b from "./Boards.module.css";

const moves = {
  q1: { verb: "Do now", icon: Zap, empty: "Nothing is on fire. Nice." },
  q2: { verb: "Plan", icon: CalendarClock, empty: "Add what matters but can wait." },
  q3: { verb: "Hand off", icon: Send, empty: "Nothing to pass on." },
  q4: { verb: "Let go", icon: Wind, empty: "No distractions here." },
};

const shortDate = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

export default function EisenhowerBoard({ tasks, today, onToggle, onMove, onAdd }) {
  const [over, setOver] = useState("");
  const zone = (t) => t.quadrant ?? DEFAULT_QUADRANT;
  const open = tasks.filter((t) => !t.done);
  const count = (id) => open.filter((t) => zone(t) === id).length;

  const drop = (event, quadrant) => {
    event.preventDefault();
    setOver("");
    const id = event.dataTransfer.getData("text/task");
    if (id) onMove(id, quadrant);
  };

  return (
    <div className={b.board} data-wide>
      <div className={b.spread} role="img" aria-label={quadrants.map((q) => `${moves[q.id].verb}: ${count(q.id)}`).join(", ")}>
        {open.length ? quadrants.map((q) => count(q.id) > 0 && (
          <i key={q.id} data-q={q.id} style={{ flexGrow: count(q.id) }}>{moves[q.id].verb} {count(q.id)}</i>
        )) : <i>All clear</i>}
      </div>

      <div className={b.compass}>
        {quadrants.map((q) => {
          const { verb, icon: Icon, empty } = moves[q.id];
          const mine = tasks.filter((t) => zone(t) === q.id).sort((a, c) => Number(a.done) - Number(c.done));
          return (
            <section
              key={q.id}
              className={b.zone}
              data-q={q.id}
              data-over={over === q.id}
              aria-label={`${verb}: ${q.name}`}
              onDragOver={(e) => { e.preventDefault(); setOver(q.id); }}
              onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver("")}
              onDrop={(e) => drop(e, q.id)}
            >
              <header>
                <span className={b.badge}><Icon size={20} /></span>
                <div><h2>{verb}</h2><small>{q.name}</small></div>
                <button type="button" className={b.plus} aria-label={`Add to ${q.name}`} onClick={() => onAdd(q.id)}><Plus size={18} /></button>
              </header>

              {mine.length ? (
                <ul>
                  {mine.map((t) => (
                    <li key={t.id} className={b.ticket} data-done={t.done} draggable onDragStart={(e) => e.dataTransfer.setData("text/task", t.id)}>
                      <button type="button" className={b.tick} role="checkbox" aria-checked={t.done} aria-label={`Done: ${t.title}`} onClick={() => onToggle(t.id)}>
                        {t.done && <Check size={14} strokeWidth={3.5} />}
                      </button>
                      <a href={`#${t.id}`} draggable={false} onClick={markOpened}>
                        <b>{t.big ? "🐸 " : ""}{t.title}</b>
                        <small data-late={Boolean(t.due && t.due < today && !t.done)}>
                          {[
                            t.due && shortDate(t.due),
                            t.time !== "Anytime" && t.time,
                            t.subtasks.length > 0 && `${t.subtasks.filter((x) => x.done).length}/${t.subtasks.length} steps`,
                          ].filter(Boolean).join(" · ") || t.category}
                        </small>
                      </a>
                      {/* Moving without drag, for phones and keyboards */}
                      <label className={b.move} title="Move">
                        <span aria-hidden="true">⇄</span>
                        <select aria-label={`Move ${t.title}`} value={q.id} onChange={(e) => onMove(t.id, e.target.value)}>
                          {quadrants.map((x) => <option key={x.id} value={x.id}>{moves[x.id].verb}</option>)}
                        </select>
                      </label>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={b.blank}>{empty}</p>
              )}
            </section>
          );
        })}
        <div className={b.hub} aria-hidden="true"><Compass size={22} /><b>{count("q1")}</b><small>now</small></div>
      </div>
    </div>
  );
}