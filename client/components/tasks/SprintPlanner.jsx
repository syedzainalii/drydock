"use client";

import { useState } from "react";
import { ArrowRight, ArrowUp, Check, Minus, Pencil, Play, Plus, X } from "lucide-react";
import { shift } from "../TaskHabitContext";
import ObjectiveModal from "./ObjectiveModal";
import { priorityOf, sortObjectives } from "./objectiveUtils";
import s from "./Sprint.module.css";

const initials = (name) => (name ? name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() : "?");

export default function SprintPlanner({ data, task, sprint, stories, inSprint, backlog, velocity, save, change, goTo, onGoal, selectedPlan }) {
  const [popup, setPopup] = useState(null);
  const planning = sprint.phase === "planning";
  const capacity = Number(sprint.capacity) || 1;
  const load = inSprint.length;
  const ready = Boolean(sprint.goal.trim()) && load > 0;
  const need = !sprint.goal.trim() ? "Set a sprint goal first" : "Choose at least one objective";
  const steps = [
    ["Add objectives", stories.length > 0, () => setPopup("add")],
    ["Set the goal", Boolean(sprint.goal.trim()), onGoal],
    ["Choose for sprint", load > 0, () => document.querySelector("[data-waiting-list]")?.scrollIntoView({ behavior: "smooth" })],
    ["Start", !planning, () => (ready ? start() : window.alert(need))],
  ];
  const next = steps.findIndex(([, done]) => !done);

  const add = (id) => save({}, change(id, { sprint: sprint.number, status: "todo" }));
  const takeOut = (id) => save({}, change(id, { sprint: null }));
  const raise = (id, aboveId) => data.moveSubtask(task.id, task.subtasks.findIndex((x) => x.id === id), task.subtasks.findIndex((x) => x.id === aboveId));
  const setCapacity = (n) => save({ capacity: Math.max(1, n), capacityObjectives: true });
  function start() {
    if (load > capacity && !window.confirm("This sprint is over capacity. Start it anyway?")) return;
    const weeks = Number(sprint.length) || 2;
    goTo("active", { start: data.today, end: shift(data.today, weeks * 7 - 1), committed: load, committedObjectives: true, standups: [], blockers: 0 });
  }

  const sorted = sortObjectives(backlog);
  const card = (story, i, chosen) => {
    const priority = priorityOf(story.priority);
    const above = !chosen && i > 0 && priorityOf(sorted[i - 1].priority) === priority ? sorted[i - 1] : null;
    return (
      <li key={story.id} className={s.card} data-priority={priority} draggable={planning && !chosen}
        onDragStart={(e) => e.dataTransfer.setData("text/plain", story.id)}>
        <i title={story.owner || "Unassigned"}>{initials(story.owner)}</i>
        <div>
          <b>{story.title}</b>
          <small><em>{priority}</em>{story.owner || "Unassigned"}{story.acceptance && ` · ${story.acceptance}`}</small>
        </div>
        <span>
          {above && <button type="button" aria-label={`Move ${story.title} up`} onClick={() => raise(story.id, above.id)}><ArrowUp size={15} /></button>}
          <button type="button" aria-label={`Edit ${story.title}`} onClick={() => setPopup(story)}><Pencil size={15} /></button>
          {planning && (chosen
            ? <button type="button" aria-label={`Remove ${story.title} from sprint`} onClick={() => takeOut(story.id)}><X size={16} /></button>
            : <button type="button" className={s.go} aria-label={`Add ${story.title} to sprint`} title="Add to sprint" onClick={() => add(story.id)}><ArrowRight size={16} /></button>)}
        </span>
      </li>
    );
  };

  return (
    <div className={s.deck}>
      {planning && (
        <ol className={s.guide}>
          {steps.map(([text, done, act], i) => (
            <li key={text}><button type="button" data-done={done} data-next={i === next} onClick={act}><i>{done ? <Check size={13} /> : i + 1}</i>{text}</button></li>
          ))}
        </ol>
      )}

      <div className={s.columns}>
        <section className={s.column} data-waiting-list>
          <header>
            <h3>Waiting list <em>{backlog.length}</em></h3>
            <button type="button" onClick={() => setPopup("add")}><Plus size={15} /> Add objective</button>
          </header>
          <ul>{sorted.map((x, i) => card(x, i, false))}</ul>
          {!backlog.length && <p className={s.empty}>Nothing is waiting. Add an objective to begin.</p>}
        </section>

        <section className={s.column} data-target onDragOver={(e) => planning && e.preventDefault()} onDrop={(e) => {
          const id = e.dataTransfer.getData("text/plain");
          if (planning && backlog.some((x) => x.id === id)) add(id);
        }}>
          <header>
            <h3>This sprint <em data-over={load > capacity}>{load} of {capacity}</em></h3>
            {planning && (
              <div className={s.stepper} role="group" aria-label="How many objectives can we finish?">
                <small>Capacity</small>
                <button type="button" aria-label="Lower capacity" onClick={() => setCapacity(capacity - 1)}><Minus size={14} /></button>
                <b>{capacity}</b>
                <button type="button" aria-label="Raise capacity" onClick={() => setCapacity(capacity + 1)}><Plus size={14} /></button>
              </div>
            )}
          </header>
          <div className={s.slots} data-over={load > capacity}>
            {Array.from({ length: Math.min(30, Math.max(capacity, load)) }, (_, i) => <i key={i} data-full={i < load} data-extra={i >= capacity} />)}
          </div>
          {planning && velocity !== null && velocity > 0 && velocity !== capacity && (
            <button type="button" className={s.hintButton} onClick={() => setCapacity(velocity)}>You usually finish {velocity}. Use that</button>
          )}
          <ul>{inSprint.map((x, i) => card(x, i, true))}</ul>
          {!load && <p className={s.empty}>Drag objectives here, or press the arrow on one.</p>}
          {planning
            ? <button type="button" className={s.start} disabled={!ready} onClick={start}><Play size={17} /> {ready ? `Start sprint ${sprint.number}` : need}</button>
            : <p className={s.empty}>This sprint is in progress.</p>}
        </section>
      </div>
      {popup && <ObjectiveModal task={task} data={data} objective={popup === "add" ? null : popup} planId={selectedPlan.id} initialPatch={{ planId: selectedPlan.id, sprint: popup === "add" ? null : undefined }} onClose={() => setPopup(null)} />}
    </div>
  );
}