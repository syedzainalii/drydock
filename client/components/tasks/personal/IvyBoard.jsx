"use client";

import { useEffect, useRef, useState } from "react";
import { Check, GripVertical, Plus, X } from "lucide-react";
import { markOpened } from "../../shared";
import { shift } from "../../TaskHabitContext";
import { IVY_LIMIT, ivyLists } from "../techniques";
import s from "../../Daymark.module.css";

const reorder = (list, from, to) => {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

export default function IvyBoard({ tasks, all, today, listDay, onListDay, onToggle, onIvy, onAdd }) {
  const lists = ivyLists(all, today);
  const planning = listDay === "tomorrow";
  const list = planning ? lists.tomorrow : lists.today;
  const day = planning ? shift(today, 1) : today;
  const room = IVY_LIMIT - list.length - (planning ? lists.carried : 0);
  const current = !planning && list.find((t) => !t.done);
  const waiting = tasks.filter((t) => !t.done && !lists.today.includes(t) && !lists.tomorrow.includes(t));

  const [drag, setDrag] = useState(null); // { from, to } while dragging
  const listRef = useRef(null);
  const preview = drag ? reorder(list, drag.from, drag.to) : list;
  const save = (next) => onIvy(next.map((t) => t.id), day);

  useEffect(() => {
    if (!drag) return;
    const move = (e) => {
      const rows = [...listRef.current.querySelectorAll("[data-row]")];
      const to = rows.filter((row, i) => {
        const box = row.getBoundingClientRect();
        return i !== drag.from && box.top + box.height / 2 < e.clientY;
      }).length;
      if (to !== drag.to) setDrag({ from: drag.from, to });
    };
    const drop = () => {
      if (drag.from !== drag.to) save(reorder(list, drag.from, drag.to));
      setDrag(null);
    };
    const cancel = () => setDrag(null);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", cancel);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", cancel);
    };
  });

  const onKey = (e, i) => {
    const to = i + (e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0);
    if (to === i || to < 0 || to >= list.length) return;
    e.preventDefault();
    save(reorder(list, i, to));
  };

  return (
    <div className={`${s.matrix} ${s.pond}`}>
      <section className={`${s.quad} ${s.ivy}`} aria-label="Your six">
        <div className={s.ivyTabs} role="radiogroup" aria-label="Which day">
          {[["today", "Today"], ["tomorrow", "Plan tomorrow"]].map(([id, name]) => (
            <button key={id} type="button" role="radio" aria-checked={(listDay === "tomorrow") === (id === "tomorrow")} onClick={() => onListDay(id)}>
              {name}
            </button>
          ))}
        </div>
        {planning && lists.carried > 0 && (
          <p className={s.ivyNote}>Unfinished from today ({lists.carried}) will go first.</p>
        )}
        {!planning && list.length > 0 && !current && <p className={s.ivyNote}>All lanterns lit. Voyage complete!</p>}

        <ol ref={listRef}>
          {list.map((t, i) => (
            <li
              key={t.id}
              data-row
              data-done={t.done}
              data-now={current === t}
              data-dragging={drag?.from === i}
              style={{ order: preview.indexOf(t) }}
            >
              <button
                type="button"
                className={s.grip}
                aria-label={`Move ${t.title} (drag, or use the arrow keys)`}
                onPointerDown={(e) => { e.preventDefault(); setDrag({ from: i, to: i }); }}
                onKeyDown={(e) => onKey(e, i)}
              >
                <GripVertical size={16} />
              </button>
              <i>{preview.indexOf(t) + 1 + (planning ? lists.carried : 0)}</i>
              <a href={`#${t.id}`} onClick={markOpened}>
                <b>{t.big ? "🐸 " : ""}{t.title}</b>
                <small>{current === t ? "Now · " : ""}{t.category}{t.time !== "Anytime" && ` · ${t.time}`}</small>
              </a>
              {!planning && (
                // Only the current task (or a finished one) can be ticked.
                <button type="button" className={s.ivyTick} role="checkbox" aria-checked={t.done} aria-label={`Done: ${t.title}`} disabled={!t.done && current !== t} onClick={() => onToggle(t.id)}>
                  {(t.done || current === t) && <Check size={16} strokeWidth={3} />}
                </button>
              )}
              <button type="button" className={s.ivyRemove} aria-label={`Remove ${t.title} from the list`} onClick={() => save(list.filter((x) => x !== t))}>
                <X size={15} />
              </button>
            </li>
          ))}
          {Array.from({ length: Math.max(0, room) }, (_, i) => (
            <li key={`empty-${i}`} className={s.ivyEmpty} style={{ order: 10 + i }}>
              <button type="button" onClick={() => onAdd(listDay)}>
                <i>{list.length + i + 1 + (planning ? lists.carried : 0)}</i> <Plus size={15} /> Add a task
              </button>
            </li>
          ))}
        </ol>
      </section>

      <section className={s.quad} data-q="q3" aria-label="Waiting">
        <header>
          <h2>Waiting</h2>
          <small>{room > 0 ? `room for ${room}` : "list is full"}</small>
        </header>
        {waiting.length ? (
          <ul>
            {waiting.map((t) => (
              <li key={t.id}>
                <a href={`#${t.id}`} onClick={markOpened}>
                  <b>{t.big ? "🐸 " : ""}{t.title}</b>
                  <small>{t.category}</small>
                </a>
                <button type="button" className={s.ivyRemove} disabled={room <= 0} aria-label={`Add ${t.title} to the list`} onClick={() => save([...list, t])}>
                  <Plus size={18} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p>No Tasks</p>
        )}
      </section>
    </div>
  );
}