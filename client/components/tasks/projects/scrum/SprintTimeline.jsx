"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { fromKey } from "../../../TaskHabitContext";
import { ensurePlans, PLAN1_ID } from "../shared/planUtils";
import ObjectiveModal from "../shared/ObjectiveModal";
import s from "./SprintTimeline.module.css";

const HUES = ["#d6456b", "#1f9fb5", "#c98a00", "#6b5bd2", "#2f9e62", "#e0702f"];
const days = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
const nice = (key) => fromKey(key).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const startOf = (x) => x.startDate || x.startTime || "";
const dueOf = (x) => x.dueDate || x.endDate || x.endTime || "";

export default function SprintTimeline({ task, data }) {
  const [tab, setTab] = useState("all");
  const [popup, setPopup] = useState(null);
  const plans = ensurePlans(task).plans;
  const objectives = task.subtasks ?? [];
  const planOf = (x) => plans.find((p) => p.id === x.planId) ?? plans[0] ?? { id: PLAN1_ID, name: "Plan 1" };
  const hueOf = (id) => HUES[Math.max(0, plans.findIndex((p) => p.id === id)) % HUES.length];
  const dated = objectives.filter((x) => startOf(x) || dueOf(x));
  const loose = objectives.filter((x) => !startOf(x) && !dueOf(x));
  const shown = tab === "all" ? dated : dated.filter((x) => planOf(x).id === tab);
  const groups = tab === "all" ? plans.map((plan) => ({ plan, items: shown.filter((x) => planOf(x).id === plan.id) })) : [];
  const rows = tab === "all" ? groups.flatMap((group) => group.items) : shown;
  const marks = [data.today, task.endDate, ...dated.flatMap((x) => [startOf(x), dueOf(x)])].filter(Boolean).sort();
  const first = marks[0];
  const last = marks.at(-1);
  const total = Math.max(1, days(first, last) + 1);
  const at = (key) => (days(first, key) / total) * 100;
  const reset = () => {
    if (!window.confirm("Reset the timeline? This clears objective start and due dates only. Sprints and history will be kept.")) return;
    data.updateProject(task.id, {
      subtasks: task.subtasks.map((x) => ({ ...x, startDate: "", startTime: "", dueDate: "", endDate: "", endTime: "" })),
    });
  };
  const bar = (x) => {
    const from = startOf(x) || dueOf(x);
    const to = dueOf(x) || startOf(x);
    const left = at(from);
    const width = from === to ? Math.max(0.8, (1 / total) * 100) : Math.max(0.8, ((days(from, to) + 1) / total) * 100);
    const overdue = !x.done && dueOf(x) && dueOf(x) < data.today;
    return (
      <div key={x.id} className={s.lane}>
        <span title={x.title}>{x.title}</span>
        <div>
          <i data-done={x.done} data-overdue={overdue} style={{ left: `${left}%`, width: `${width}%` }} title={`${from} to ${to}`} />
          <u style={{ left: `${at(data.today)}%` }} />
          {task.endDate && <em style={{ left: `${at(task.endDate)}%` }} />}
        </div>
        <small>{x.done ? "Completed" : overdue ? "Overdue" : `${from} → ${to}`}</small>
      </div>
    );
  };

  return (
    <div className={s.timeline}>
      <div className={s.tabs}>
        <button type="button" aria-pressed={tab === "all"} onClick={() => setTab("all")}>All plans</button>
        {plans.map((plan) => <button key={plan.id} type="button" aria-pressed={tab === plan.id} onClick={() => setTab(plan.id)}>{plan.name}</button>)}
      </div>
      <div className={s.legend}><span><u />Today</span>{task.endDate && <span><em />Project finish</span>}<span className={s.overdue}>Overdue</span><span className={s.done}>Completed</span></div>
      <div className={s.scroll}>
        <div className={s.chart}>
          {tab === "all" ? groups.map(({ plan, items }) => (
            <section key={plan.id} className={s.group} style={{ "--c": hueOf(plan.id) }}>
              <h3>{plan.name}</h3>
              {items.map(bar)}
              {!items.length && <p>No objectives in this plan.</p>}
            </section>
          )) : rows.map(bar)}
          {!rows.length && <p className={s.empty}>No objectives on this timeline.</p>}
          <p className={s.axis}><span>{nice(first)}</span><span>{nice(last)}</span></p>
        </div>
      </div>
      {loose.length > 0 && <section className={s.loose}><h2>Not on the timeline</h2>{loose.map((x) => <div key={x.id}><span>{x.title}</span><button type="button" onClick={() => setPopup(x)}>Add dates</button></div>)}</section>}
      <button type="button" className={s.reset} disabled={!dated.length} onClick={reset}><RotateCcw size={16} /> Reset timeline</button>
      {popup && <ObjectiveModal task={task} data={data} objective={popup} onClose={() => setPopup(null)} />}
    </div>
  );
}
