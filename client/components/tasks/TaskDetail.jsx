"use client";

import { useState } from "react";
import { Anchor, ChevronLeft, Plus, Star, Trash2 } from "lucide-react";
import { Header, Porthole, Voyage } from "../shared";
import { DEFAULT_QUADRANT, quadrants, techniqueName } from "./techniques";
import s from "../Daymark.module.css";

export default function TaskDetail({ task, data, close }) {
  const { moveTask, toggleTask, toggleBig, deleteTask, addSubtask, toggleSubtask, deleteSubtask } = data;
  const [title, setTitle] = useState("");
  const done = task.subtasks.filter((x) => x.done).length;

  const submit = (event) => {
    event.preventDefault();
    addSubtask(task.id, title);
    setTitle("");
  };

  const remove = () => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    close();
    deleteTask(task.id);
  };

  return (
    <>
      <button type="button" className={s.back} onClick={close}><ChevronLeft size={18} /> All tasks</button>
      <Header eyebrow={`${task.category} · ${task.time} · ${techniqueName(task)}`} title={task.title}>
        <Porthole done={task.subtasks.length ? done : Number(task.done)} total={task.subtasks.length || 1} />
      </Header>

      {task.space === "personal" && (
        <label className={s.boardPick}>
          Eisenhower board
          <select value={task.quadrant ?? DEFAULT_QUADRANT} onChange={(e) => moveTask(task.id, e.target.value)}>
            {quadrants.map((q) => <option key={q.id} value={q.id}>{q.numeral}. {q.name}</option>)}
          </select>
        </label>
      )}

      <form onSubmit={submit} className={s.row}>
        <input aria-label="Subtask name" placeholder="Add a subtask…" value={title} onChange={(e) => setTitle(e.target.value)} />
        <button type="submit" className={s.primary}><Plus size={18} /> Add</button>
      </form>

      {task.subtasks.length ? (
        <>
          <section className={s.glass}>
            <Voyage
              stops={task.subtasks.map((x) => ({
                id: x.id, title: x.title, done: x.done, onToggle: () => toggleSubtask(task.id, x.id),
              }))}
            />
          </section>
          <details className={`${s.glass} ${s.manage}`}>
            <summary>Remove subtasks</summary>
            <ul>
              {task.subtasks.map((x) => (
                <li key={x.id}>
                  <span>{x.title}</span>
                  <button type="button" className={s.icon} aria-label={`Delete ${x.title}`} onClick={() => deleteSubtask(task.id, x.id)}>
                    <Trash2 size={17} />
                  </button>
                </li>
              ))}
            </ul>
          </details>
        </>
      ) : (
        <p className={s.empty}>Break this task into steps and your boat will sail through them.</p>
      )}

      <div className={s.actions}>
        <button type="button" className={s.primary} onClick={() => toggleTask(task.id)}>
          <Anchor size={18} /> {task.done ? "Mark as not done" : "Complete task"}
        </button>
        <button type="button" className={s.danger} aria-pressed={Boolean(task.big)} disabled={task.done} onClick={() => toggleBig(task.id)}>
          <Star size={17} fill={task.big ? "currentColor" : "none"} /> {task.big ? "Big catch" : "Make big catch"}
        </button>
        <button type="button" className={s.danger} onClick={remove}><Trash2 size={17} /> Delete</button>
      </div>
    </>
  );
}

