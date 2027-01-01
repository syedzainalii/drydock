"use client";

import { useState } from "react";
import { Anchor, Check, ChevronLeft, Pencil, Plus, Star, Trash2, X } from "lucide-react";
import { Header, Porthole, Voyage } from "../../shared";
import SubtaskEditor from "./SubtaskEditor";
import { DEFAULT_QUADRANT, quadrants, techniqueName } from "../techniques";
import s from "../../Daymark.module.css";

export default function TaskDetail({ task, data, close }) {
  const { moveTask, toggleTask, setFrog, toggleBig, deleteTask, addSubtask, toggleSubtask, renameTask } = data;
  const [title, setTitle] = useState("");
  const [draft, setDraft] = useState(null); // the new task title while editing
  const done = task.subtasks.filter((x) => x.done).length;

  const submit = (event) => {
    event.preventDefault();
    addSubtask(task.id, title);
    setTitle("");
  };

  const saveTitle = (event) => {
    event.preventDefault();
    renameTask(task.id, draft);
    setDraft(null);
  };

  const remove = () => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    close();
    deleteTask(task.id);
  };

  return (
    <>
      <button type="button" className={s.back} onClick={close}><ChevronLeft size={18} /> All tasks</button>
      <Header eyebrow={`${task.category} · ${task.time} · ${techniqueName(task)}`} title={
        <>
          {task.title}{" "}
          <button type="button" className={s.editTitle} aria-label="Edit task title" onClick={() => setDraft(task.title)}>
            <Pencil size={18} />
          </button>
        </>
      }>
        <Porthole done={task.subtasks.length ? done : Number(task.done)} total={task.subtasks.length || 1} />
      </Header>

      {draft !== null && (
        <form onSubmit={saveTitle} className={s.row}>
          <input autoFocus aria-label="Task title" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setDraft(null)} />
          <button type="submit" className={s.primary} aria-label="Save title"><Check size={18} /></button>
          <button type="button" className={s.danger} aria-label="Cancel" onClick={() => setDraft(null)}><X size={18} /></button>
        </form>
      )}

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
          <SubtaskEditor task={task} data={data} />
        </>
      ) : (
        <p className={s.empty}>Break this task into steps and your boat will sail through them.</p>
      )}

      <div className={s.actions}>
        <button type="button" className={s.primary} onClick={() => toggleTask(task.id)}>
          <Anchor size={18} /> {task.done ? "Mark as not done" : "Complete task"}
        </button>
        {task.space === "personal" ? (
          <button type="button" className={s.danger} aria-pressed={Boolean(task.big && !task.frogStep)} disabled={task.done} onClick={() => setFrog(task.id)}>
            🐸 {task.big && !task.frogStep ? "This is my frog" : "Eat the frog"}
          </button>
        ) : (
          <button type="button" className={s.danger} aria-pressed={Boolean(task.big)} disabled={task.done} onClick={() => toggleBig(task.id)}>
            <Star size={17} fill={task.big ? "currentColor" : "none"} /> {task.big ? "Big catch" : "Make big catch"}
          </button>
        )}
        <button type="button" className={s.danger} onClick={remove}><Trash2 size={17} /> Delete</button>
      </div>
    </>
  );
}