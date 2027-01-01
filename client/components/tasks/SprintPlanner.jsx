"use client";

import { useState } from "react";
import { Check, Pencil, Play, Plus, Trash2 } from "lucide-react";
import { shift } from "../TaskHabitContext";
import s from "./Scrum.module.css";

const POINTS = [1, 2, 3, 5, 8, 13];
const PRIORITY = ["Must", "Should", "Could"];
const BLANK = { title: "", points: 3, priority: "Should", owner: "", acceptance: "" };
const uid = () => Math.random().toString(36).slice(2, 9);
const pts = (list) => list.reduce((n, x) => n + (Number(x.points) || 0), 0);

export default function SprintPlanner({ data, task, sprint, stories, inSprint, backlog, people, velocity, save, change, goTo }) {
  const [draft, setDraft] = useState(BLANK);
  const planning = sprint.phase === "planning";
  const capacity = Number(sprint.capacity) || 0;
  const load = pts(inSprint);
  const scale = Math.max(capacity, load, 1);
  const ready = sprint.goal.trim() && inSprint.length > 0 && inSprint.every((x) => x.points);
  const need = !sprint.goal.trim() ? "Write a sprint goal" : !inSprint.length ? "Add at least one story" : "Give every story points";
  const share = inSprint.reduce((all, x) => ({ ...all, [x.owner || "Unassigned"]: (all[x.owner || "Unassigned"] || 0) + (Number(x.points) || 0) }), {});

  const add = (id) => save({}, change(id, { sprint: sprint.number, status: "todo" }));
  const takeOut = (id) => save({}, change(id, { sprint: null }));
  const submit = (e) => {
    e.preventDefault();
    const title = draft.title.trim();
    if (!title) return;
    const story = { ...draft, title, points: Number(draft.points) };
    save({}, draft.id ? change(draft.id, story) : [...stories, { ...story, id: uid(), done: false, sprint: null }]);
    setDraft(BLANK);
  };
  const remove = () => {
    if (!window.confirm(`Delete “${draft.title}”?`)) return;
    save({}, stories.filter((x) => x.id !== draft.id));
    setDraft(BLANK);
  };
  const raise = (i) => {
    const from = stories.findIndex((x) => x.id === backlog[i].id);
    const to = stories.findIndex((x) => x.id === backlog[i - 1].id);
    data.moveSubtask(task.id, from, to);
  };
  const start = () => {
    if (load > capacity && !window.confirm("This sprint is over capacity. Start it anyway?")) return;
    const weeks = parseInt(task.methodConfig?.sprintLength, 10) || 2;
    goTo("active", { start: data.today, end: shift(data.today, weeks * 7 - 1), committed: load, standups: [], blockers: 0 });
  };

  const card = (story, i, chosen) => (
    <li key={story.id} className={s.story} data-priority={story.priority} draggable={planning && !chosen}
      onDragStart={(e) => e.dataTransfer.setData("text/plain", story.id)}>
      <span className={s.weight}>{story.points || "?"}</span>
      <div>
        <b>{story.title}</b>
        <small>{[story.priority ?? "No priority", story.owner || "Unassigned"].join(" · ")}</small>
        {story.acceptance && <small>Accept when: {story.acceptance}</small>}
      </div>
      <div className={s.storyActions}>
        <button type="button" aria-label={`Edit ${story.title}`} onClick={() => setDraft({ ...BLANK, ...story, points: story.points ?? 3 })}><Pencil size={15} /></button>
        {!chosen && i > 0 && <button type="button" aria-label={`Move ${story.title} up`} onClick={() => raise(i)}>↑</button>}
        {planning && (chosen
          ? <button type="button" onClick={() => takeOut(story.id)}>Remove</button>
          : <button type="button" className={s.solid} onClick={() => add(story.id)}>Add →</button>)}
      </div>
    </li>
  );

  return (
    <div className={s.planner}>
      <div className={s.column}>
        <h3>Product backlog ({backlog.length})</h3>
        <ul className={s.list}>{backlog.map((x, i) => card(x, i, false))}</ul>
        {!backlog.length && <p className={s.empty}>The backlog is empty.</p>}

        <form onSubmit={submit} className={`${s.panel} ${s.fields}`}>
          <h3>{draft.id ? "Edit story" : "Add a story"}</h3>
          <label className={s.wide}>Story<input value={draft.title} placeholder="As a user, I can…" onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></label>
          <label>Story points<select value={draft.points} onChange={(e) => setDraft({ ...draft, points: e.target.value })}>{POINTS.map((p) => <option key={p}>{p}</option>)}</select></label>
          <label>Priority<select value={draft.priority} onChange={(e) => setDraft({ ...draft, priority: e.target.value })}>{PRIORITY.map((p) => <option key={p}>{p}</option>)}</select></label>
          <label className={s.wide}>Assignee<select value={draft.owner} onChange={(e) => setDraft({ ...draft, owner: e.target.value })}>
            <option value="">Unassigned</option>
            {people.map((p) => <option key={p}>{p}</option>)}
          </select></label>
          <label className={s.wide}>Acceptance criteria<input value={draft.acceptance} onChange={(e) => setDraft({ ...draft, acceptance: e.target.value })} /></label>
          <div className={`${s.wide} ${s.row}`}>
            <button type="submit" className={s.solid}>{draft.id ? <Check size={16} /> : <Plus size={16} />} {draft.id ? "Save story" : "Add story"}</button>
            {draft.id && <button type="button" onClick={() => setDraft(BLANK)}>Cancel</button>}
            {draft.id && <button type="button" onClick={remove}><Trash2 size={15} /> Delete</button>}
          </div>
        </form>
      </div>

      <div className={s.column} onDragOver={(e) => planning && e.preventDefault()}
        onDrop={(e) => {
          const id = e.dataTransfer.getData("text/plain");
          if (planning && backlog.some((x) => x.id === id)) add(id);
        }}>
        {planning ? (
          <>
            <section className={s.panel}>
              <h2>Sprint {sprint.number} plan</h2>
              <label>Sprint goal<input value={sprint.goal} placeholder="What should this sprint achieve?" onChange={(e) => save({ goal: e.target.value })} /></label>
              <label>Team capacity in points<input type="number" min="1" value={sprint.capacity} onChange={(e) => save({ capacity: e.target.value })} /></label>
              {velocity !== null && (
                <p className={s.muted}>Average velocity is {velocity} points. <button type="button" className={s.link} onClick={() => save({ capacity: velocity })}>Use it</button></p>
              )}

              <div className={s.gauge} data-over={load > capacity} role="img" aria-label={`${load} of ${capacity} points committed`}>
                {inSprint.map((x) => <i key={x.id} style={{ width: `${((Number(x.points) || 0) / scale) * 100}%` }} title={x.title}>{x.points}</i>)}
                <u style={{ left: `${(capacity / scale) * 100}%` }} />
              </div>
              <p role="status" className={s.total}>
                <b>{load} / {capacity} points</b>
                <span>{load > capacity ? `${load - capacity} over capacity` : `${capacity - load} available`}</span>
              </p>
              {Object.entries(share).map(([name, value]) => (
                <p key={name} className={s.share}><span>{name}</span><b>{value} points</b></p>
              ))}
            </section>

            <h3>Committed stories ({inSprint.length})</h3>
            <ul className={s.list}>{inSprint.map((x, i) => card(x, i, true))}</ul>
            {!inSprint.length && <p className={s.drop}>Drag stories here, or press Add on a backlog story.</p>}
            <button type="button" className={s.launch} disabled={!ready} onClick={start}>
              <Play size={18} /> {ready ? `Start sprint ${sprint.number}` : need}
            </button>

            {sprint.actions.length > 0 && (
              <section className={s.panel}>
                <h3>Improvements from last retrospective</h3>
                {sprint.actions.map((a) => (
                  <label key={a.id} className={s.tickRow}>
                    <input type="checkbox" checked={a.done} onChange={() => save({ actions: sprint.actions.map((x) => (x.id === a.id ? { ...x, done: !x.done } : x)) })} />
                    {a.text}
                  </label>
                ))}
              </section>
            )}
          </>
        ) : (
          <p className={s.note}>A sprint is in progress. New stories wait in the backlog until the next planning.</p>
        )}
      </div>
    </div>
  );
}