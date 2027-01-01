"use client";

import { useState } from "react";
import { Pencil, Play, Plus } from "lucide-react";
import { shift } from "../TaskHabitContext";
import s from "./Scrum.module.css";
import ObjectiveModal from "./ObjectiveModal";
import { priorityOf, sortObjectives } from "./objectiveUtils";

export default function SprintPlanner({ data, task, sprint, stories, inSprint, backlog, velocity, save, change, goTo, onGoal, selectedPlan }) {
  const [popup, setPopup] = useState(null);
  const planning = sprint.phase === "planning";
  const capacity = Number(sprint.capacity) || 0;
  const load = inSprint.length;
  const scale = Math.max(capacity, load, 1);
  const ready = sprint.goal.trim() && inSprint.length > 0;
  const need = !sprint.goal.trim() ? "Write what this sprint should achieve" : !inSprint.length ? "Choose at least one objective" : "";
  const share = inSprint.reduce((all, x) => ({ ...all, [x.owner || "Unassigned"]: (all[x.owner || "Unassigned"] || 0) + 1 }), {});
  const checklist = [
    ["Add objectives to the waiting list", stories.length > 0, "Add objective"],
    ["Write what this sprint should achieve", Boolean(sprint.goal.trim()), "Sprint goal"],
    ["Press Add to sprint on the objectives you will do now", inSprint.length > 0, "Add to sprint"],
    ["Press Start sprint to begin the work", sprint.phase !== "planning", "Start sprint"],
  ];
  const next = checklist.findIndex(([, done]) => !done);

  const add = (id) => save({}, change(id, { sprint: sprint.number, status: "todo" }));
  const takeOut = (id) => save({}, change(id, { sprint: null }));
  const raise = (i) => {
    const from = task.subtasks.findIndex((x) => x.id === backlog[i].id);
    const to = task.subtasks.findIndex((x) => x.id === backlog[i - 1].id);
    data.moveSubtask(task.id, from, to);
  };
  const start = () => {
    if (load > capacity && !window.confirm("This sprint is over capacity. Start it anyway?")) return;
    const weeks = Number(sprint.length) || 2;
    goTo("active", { start: data.today, end: shift(data.today, weeks * 7 - 1), committed: load, committedObjectives: true, standups: [], blockers: 0 });
  };

  const card = (story, i, chosen) => (
    <li key={story.id} className={s.story} data-priority={priorityOf(story.priority)} draggable={planning && !chosen}
      onDragStart={(e) => e.dataTransfer.setData("text/plain", story.id)}>
      <span className={s.priority} data-priority={priorityOf(story.priority)}>{priorityOf(story.priority)}</span>
      <div><b>{story.title}</b><small>{story.owner || "Unassigned"}</small>{story.acceptance && <small>Accept when: {story.acceptance}</small>}</div>
      <div className={s.storyActions}>
        <button type="button" aria-label={`Edit ${story.title}`} onClick={() => setPopup(story)}><Pencil size={15} /></button>
        {!chosen && i > 0 && <button type="button" aria-label={`Move ${story.title} up`} onClick={() => raise(i)}>↑</button>}
        {planning && (chosen
          ? <button type="button" onClick={() => takeOut(story.id)}>Remove</button>
          : <button type="button" className={s.solid} onClick={() => add(story.id)}>Add to sprint</button>)}
      </div>
    </li>
  );

  return (
    <>
      <div className={s.planner}>
        <section className={s.guide}>
          <h2>Plan this sprint</h2>
          <p>A sprint is a short work period, usually 1 to 4 weeks.</p>
          {checklist.map(([text, done, action], i) => (
            <button key={text} type="button" data-done={done} data-next={i === next} onClick={() => {
              if (i === 0) setPopup("add");
              if (i === 1) onGoal?.();
              if (i === 2) document.querySelector('[data-waiting-list]')?.scrollIntoView({ behavior: "smooth" });
              if (i === 3) ready ? start() : window.alert(`Start sprint is missing: ${need}.`);
            }}>
              <span>{done ? "✓" : i + 1}</span><b>{text}</b><small>{action}</small>
            </button>
          ))}
        </section>
        <div className={s.column} data-waiting-list>
          <h3>Waiting list ({backlog.length})</h3>
          <button type="button" className={s.solid} onClick={() => setPopup("add")}><Plus size={18} /> Add objective</button>
          <ul className={s.list}>{sortObjectives(backlog).map((x, i) => card(x, i, false))}</ul>
          {!backlog.length && <p className={s.empty}>Add an objective to start your waiting list.</p>}
        </div>

        <div className={s.column} onDragOver={(e) => planning && e.preventDefault()} onDrop={(e) => {
          const id = e.dataTransfer.getData("text/plain");
          if (planning && backlog.some((x) => x.id === id)) add(id);
        }}>
          {planning ? (
            <>
              <section className={s.panel}>
                <h2>This sprint (Sprint {sprint.number})</h2>
                <label>What should this sprint achieve?<input value={sprint.goal} placeholder="Write the sprint goal" onChange={(e) => save({ goal: e.target.value })} /></label>
                <label>How many objectives can we finish?<input type="number" min="1" value={sprint.capacity} onChange={(e) => save({ capacity: e.target.value, capacityObjectives: true })} /></label>
                {velocity !== null && <p className={s.muted}>Recent average: {velocity} objectives. <button type="button" className={s.link} onClick={() => save({ capacity: velocity, capacityObjectives: true })}>Use it</button></p>}
                <div className={s.gauge} data-over={load > capacity} role="img" aria-label={`${load} of ${capacity} objectives committed`}>
                  {inSprint.map((x) => <i key={x.id} style={{ width: `${(1 / scale) * 100}%` }} title={x.title}>1</i>)}
                  <u style={{ left: `${(capacity / scale) * 100}%` }} />
                </div>
                <p role="status" className={s.total}><b>{load} / {capacity} objectives</b><span>{load > capacity ? `${load - capacity} over capacity` : `${capacity - load} available`}</span></p>
                {Object.entries(share).map(([name, value]) => <p key={name} className={s.share}><span>{name}</span><b>{value} objectives</b></p>)}
              </section>
              <h3>Chosen for this sprint ({inSprint.length})</h3>
              <ul className={s.list}>{inSprint.map((x, i) => card(x, i, true))}</ul>
              {!inSprint.length && <p className={s.drop}>Press Add to sprint on an objective in the waiting list.</p>}
              <button type="button" className={s.launch} disabled={!ready} onClick={start}><Play size={18} /> {ready ? `Start sprint ${sprint.number}` : need}</button>
              {!ready && <p className={s.muted}>Start is missing: {need}.</p>}
            </>
          ) : (
            <p className={s.note}>A sprint is in progress. New objectives wait in the waiting list until the next planning.</p>
          )}
        </div>
      </div>
      {popup && <ObjectiveModal task={task} data={data} objective={popup === "add" ? null : popup} planId={selectedPlan.id} initialPatch={{ planId: selectedPlan.id, sprint: popup === "add" ? null : undefined }} onClose={() => setPopup(null)} />}
    </>
  );
}
