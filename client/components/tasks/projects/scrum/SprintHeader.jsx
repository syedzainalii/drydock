"use client";

import { ChevronLeft, Pencil, Plus, Settings2 } from "lucide-react";
import { fromKey } from "../../../TaskHabitContext";
import s from "./Sprint.module.css";

const days = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
const nice = (key) => fromKey(key).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export default function SprintHeader({ plans, selectedPlan, onSelect, onAdd, onEditPlan, onEditSprint, onEditStages, onGoal, onStage, onBack, sprint, inSprint, stages, stage, reached, today }) {
  const done = inSprint.filter((x) => x.done).length;
  const percent = inSprint.length ? Math.round((done / inSprint.length) * 100) : 0;
  const left = sprint.phase !== "planning" && sprint.end ? days(today, sprint.end) : null;
  const canEdit = sprint.phase === "planning" || sprint.phase === "active";

  return (
    <header className={s.head}>
      <div className={s.tabs}>
        {plans.map((p) => <button key={p.id} type="button" aria-pressed={p.id === selectedPlan.id} onClick={() => onSelect(p.id)}>{p.name}</button>)}
        <button type="button" aria-label="Add plan" title="Add plan" onClick={onAdd}><Plus size={15} /></button>
        <span />
        <button type="button" onClick={onEditPlan}><Pencil size={14} /> Edit plan</button>
        {canEdit && <button type="button" onClick={onEditSprint}><Pencil size={14} /> Edit sprint</button>}
        <button type="button" onClick={onEditStages}><Settings2 size={14} /> Stages</button>
      </div>

      <div className={s.hero}>
        <div className={s.ring} style={{ "--p": percent }} role="img" aria-label={`${done} of ${inSprint.length} objectives done`}>
          <b>{done}<small>/{inSprint.length}</small></b>
        </div>
        <div className={s.title}>
          <small>{selectedPlan.name} · Sprint {sprint.number}</small>
          <button type="button" onClick={onGoal}>{sprint.goal || "Set the goal"} <Pencil size={14} /></button>
          {selectedPlan.goals?.length > 0 && <ul className={s.goals}>{selectedPlan.goals.slice(0, 3).map((goal) => <li key={goal.id} data-done={goal.done}>{goal.text}</li>)}</ul>}
          <p>
            {sprint.start && sprint.end && sprint.phase !== "planning" ? `${nice(sprint.start)} to ${nice(sprint.end)}` : "Not started yet"}
            {left !== null && <em data-late={left < 0}>{left < 0 ? `${-left} days over` : left === 0 ? "Last day" : `${left} days left`}</em>}
          </p>
        </div>
      </div>

      <nav className={s.steps} aria-label="Sprint stages">
        {stages.map(([id, label, Icon, about], i) => (
          <button key={id} type="button" aria-current={stage === id} data-passed={i < reached} title={about} onClick={() => onStage(id)}>
            <Icon size={17} /><span>{label}</span>
          </button>
        ))}
      </nav>
      <div className={s.about}>
        <span>{stages.find(([id]) => id === stage)?.[3]}</span>
        {stage !== stages[0]?.[0] && <button type="button" onClick={onBack}><ChevronLeft size={14} /> Previous stage</button>}
      </div>
    </header>
  );
}