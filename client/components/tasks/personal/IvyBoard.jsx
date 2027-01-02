"use client";

import { useEffect, useRef, useState } from "react";
import { Check, GripVertical, Plus, Waves, X } from "lucide-react";
import { markOpened } from "../../shared";
import { shift } from "../../TaskHabitContext";
import { IVY_LIMIT, ivyLists } from "../techniques";
import b from "./Boards.module.css";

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

  const doneCount = list.filter((t) => t.done).length;
  const rank = (t) => preview.indexOf(t) + 1 + (planning ? lists.carried : 0);

  return (
    <div className={b.board} data-wide>
      <div className={b.tideTop}>
        <div className={b.tabs} role="radiogroup" aria-label="Which day">
          {[["today", "Today"], ["tomorrow", "Plan tomorrow"]].map(([id, name]) => (
            <button key={id} type="button" role="radio" aria-checked={planning === (id === "tomorrow")} onClick={() => onListDay(id)}>{name}</button>
          ))}
        </div>
        <div className={b.meter} role="img" aria-label={`${doneCount} of ${list.length} done`}>
          {Array.from({ length: IVY_LIMIT }, (_, i) => <i key={i} data-on={i < doneCount} data-set={i < list.length} />)}
        </div>
        <small>{planning ? `${list.length} planned` : `${doneCount} of ${list.length} done`}</small>
      </div>

      <section className={b.now} data-quiet={!current} aria-live="polite">
        <span className={b.numeral}>{current ? list.indexOf(current) + 1 : <Waves size={44} />}</span>
        <div>
          <small className={b.kicker}>{planning ? "Tomorrow" : current ? "Only this one, now" : list.length ? "All six tides in" : "Start here"}</small>
          {current ? (
            <a href={`#${current.id}`} className={b.big} onClick={markOpened}>{current.title}</a>
          ) : (
            <p className={b.big}>{planning ? "Rank tonight, sail tomorrow" : list.length ? "Voyage complete!" : "Choose up to six, most important first"}</p>
          )}
          {planning && lists.carried > 0 && <small>{lists.carried} unfinished from today will go first.</small>}
        </div>
        {current && <button type="button" className={b.main} onClick={() => onToggle(current.id)}><Check size={18} /> Done, next</button>}
      </section>

      <div className={b.tides}>
        <ol ref={listRef}>
          {list.map((t, i) => (
            <li
              key={t.id}
              data-row
              className={b.step}
              data-done={t.done}
              data-now={current === t}
              data-dragging={drag?.from === i}
              style={{ order: preview.indexOf(t), "--i": preview.indexOf(t) }}
            >
              <i>{rank(t)}</i>
              <a href={`#${t.id}`} onClick={markOpened}>
                <b>{t.big ? "🐸 " : ""}{t.title}</b>
                <small>{t.category}{t.time !== "Anytime" && ` · ${t.time}`}</small>
              </a>
              {!planning && t.done && (
                <button type="button" className={b.tick} role="checkbox" aria-checked="true" aria-label={`Done: ${t.title}`} onClick={() => onToggle(t.id)}><Check size={14} strokeWidth={3.5} /></button>
              )}
              <button
                type="button"
                className={b.grip}
                aria-label={`Move ${t.title} (drag, or use the arrow keys)`}
                onPointerDown={(e) => { e.preventDefault(); setDrag({ from: i, to: i }); }}
                onKeyDown={(e) => onKey(e, i)}
              >
                <GripVertical size={17} />
              </button>
              <button type="button" className={b.plus} aria-label={`Remove ${t.title} from the list`} onClick={() => save(list.filter((x) => x !== t))}><X size={15} /></button>
            </li>
          ))}
          {Array.from({ length: Math.max(0, room) }, (_, i) => (
            <li key={`empty-${i}`} className={b.slot} style={{ order: 10 + i, "--i": list.length + i }}>
              <button type="button" onClick={() => onAdd(listDay)}><i>{list.length + i + 1 + (planning ? lists.carried : 0)}</i><Plus size={15} /> Add a task</button>
            </li>
          ))}
        </ol>
      </div>

      <section className={b.shore} aria-label="Waiting">
        <header><h2>On the shore</h2><small>{room > 0 ? `room for ${room}` : "list is full"}</small></header>
        {waiting.length ? (
          <ul className={b.pads}>
            {waiting.map((t) => (
              <li key={t.id} className={b.ticket}>
                <a href={`#${t.id}`} onClick={markOpened}><b>{t.big ? "🐸 " : ""}{t.title}</b><small>{t.category}</small></a>
                <button type="button" className={b.plus} disabled={room <= 0} aria-label={`Add ${t.title} to the list`} onClick={() => save([...list, t])}><Plus size={18} /></button>
              </li>
            ))}
          </ul>
        ) : (
          <p className={b.blank}>Nothing waiting.</p>
        )}
      </section>
    </div>
  );
}