"use client";

import { useEffect, useRef, useState } from "react";
import { GripVertical, Trash2 } from "lucide-react";
import s from "../../Daymark.module.css";

const reorder = (list, from, to) => {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

export default function SubtaskEditor({ task, data }) {
  const { renameSubtask, deleteSubtask, moveSubtask, setFrog } = data;
  const [drag, setDrag] = useState(null); // { from, to } while dragging
  const listRef = useRef(null);
  const items = task.subtasks;
  const preview = drag ? reorder(items, drag.from, drag.to) : items;

  // Pointer events work with both a mouse and a finger.
  useEffect(() => {
    if (!drag) return;
    const move = (e) => {
      const to = [...listRef.current.children].filter((row, i) => {
        const box = row.getBoundingClientRect();
        return i !== drag.from && box.top + box.height / 2 < e.clientY;
      }).length;
      if (to !== drag.to) setDrag({ from: drag.from, to });
    };
    const drop = () => {
      if (drag.from !== drag.to) moveSubtask(task.id, drag.from, drag.to);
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
  }, [drag, moveSubtask, task.id]);

  const onKey = (e, index) => {
    const to = index + (e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0);
    if (to === index || to < 0 || to >= items.length) return;
    e.preventDefault();
    moveSubtask(task.id, index, to);
  };

  const save = (event, subtask) => {
    const value = event.target.value.trim();
    if (!value) event.target.value = subtask.title;
    else if (value !== subtask.title) renameSubtask(task.id, subtask.id, value);
  };

  return (
    <details className={`${s.glass} ${s.manage}`} open>
      <summary>Edit subtask</summary>
      <ul ref={listRef} className={s.editList}>
        {items.map((x, i) => (
          // CSS order moves the row on screen while you drag it.
          <li key={x.id} data-dragging={drag?.from === i} style={{ order: preview.indexOf(x) }}>
            <button
              type="button"
              className={s.grip}
              aria-label={`Move ${x.title} (drag, or use the arrow keys)`}
              onPointerDown={(e) => { e.preventDefault(); setDrag({ from: i, to: i }); }}
              onKeyDown={(e) => onKey(e, i)}
            >
              <GripVertical size={18} />
            </button>
            <input
              key={x.title}
              aria-label={`Subtask ${i + 1}`}
              defaultValue={x.title}
              onBlur={(e) => save(e, x)}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            />
            {task.space === "personal" && (
              <button
                type="button"
                className={s.frogToggle}
                aria-pressed={Boolean(task.big && task.frogStep === x.id)}
                aria-label={`Eat the frog: ${x.title}`}
                title="Eat the frog"
                disabled={x.done}
                onClick={() => setFrog(task.id, x.id)}
              >
                🐸
              </button>
            )}
            <button type="button" className={s.icon} aria-label={`Delete ${x.title}`} onClick={() => deleteSubtask(task.id, x.id)}>
              <Trash2 size={17} />
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}