"use client";

import { RotateCcw } from "lucide-react";
import { fromKey, shift } from "../TaskHabitContext";
import s from "./SprintTimeline.module.css";

const days = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
const nice = (key) => fromKey(key).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export default function SprintTimeline({ task, data }) {
  const sprint = { number: 1, phase: "planning", history: [], capacity: 8, ...task.scrum,
    capacity: task.scrum?.capacityObjectives ? task.scrum.capacity : 8 };
  const length = (parseInt(task.methodConfig?.sprintLength, 10) || 2) * 7;
  const load = task.subtasks.filter((x) => x.sprint === sprint.number);
  const running = sprint.phase !== "planning";
  const start = running ? sprint.start : data.today;
  const end = running ? sprint.end : shift(data.today, length - 1);

  const rows = sprint.history.map((h) => ({ name: `Sprint ${h.number}`, from: h.start, to: h.end, state: "done", note: `${h.completed}/${h.committed} ${h.committedObjectives ? "objectives" : "points"}` }));
  rows.push({ name: `Sprint ${sprint.number}`, from: start, to: end, state: running ? "now" : "plan", note: running ? `${load.filter((x) => x.done).length}/${load.length} objectives` : "Not started" });

  // Forecast the sprints still needed for the backlog, at the recent pace.
  const queue = task.subtasks.filter((x) => !x.done && x.sprint !== sprint.number);
  const waiting = queue.length;
  const last = sprint.history.slice(-3);
  const pace = Math.max(1, last.length ? last.reduce((n, h) => n + (h.completedObjectives ?? h.completed), 0) / last.length : Number(sprint.capacity) || 8);
  const more = queue.length ? Math.min(8, Math.max(1, Math.ceil(waiting / pace))) : 0;
  for (let i = 0; i < more; i += 1) {
    const from = shift(end, 1 + i * length);
    rows.push({ name: `Sprint ${sprint.number + i + 1}`, from, to: shift(from, length - 1), state: "forecast", note: "Forecast" });
  }
  if (running) {
    load.forEach((x) => rows.push({
      name: x.title, from: start, to: x.done && x.doneOn ? x.doneOn : data.today < end ? data.today : end,
      state: x.done ? "done" : x.blocker ? "blocked" : "now", note: x.done ? "Done" : x.blocker ? "Blocked" : "Open", story: true,
    }));
  }

  const finish = rows.filter((r) => !r.story).at(-1).to;
  const late = task.endDate && finish > task.endDate;
  // A target far outside the sprints would squash the bars, so it stays off the chart.
  const target = task.endDate && days(start, task.endDate) > -60 && days(finish, task.endDate) < 180 ? task.endDate : "";
  const marks = [data.today, ...rows.flatMap((r) => [r.from, r.to]), target].filter(Boolean).sort();
  const first = marks[0];
  const total = days(first, marks[marks.length - 1]) + 1;
  const at = (key) => (days(first, key) / total) * 100;

  const reset = () => {
    if (!window.confirm("Clear all past sprint records and restart at sprint 1? Your stories are kept.")) return;
    data.updateProject(task.id, {
      scrum: { ...sprint, number: 1, phase: "planning", history: [], standups: [], actions: [], blockers: 0 },
      subtasks: task.subtasks.map((x) => ({ ...x, sprint: null, status: x.done ? "done" : "todo", blocker: "" })),
    });
  };

  return (
    <div className={s.timeline}>
      <div className={s.summary}>
        <div><small>Forecast finish</small><b data-late={late}>{nice(finish)} {fromKey(finish).getFullYear()}</b></div>
        <div><small>Target finish</small><b>{task.endDate ? `${nice(task.endDate)} ${fromKey(task.endDate).getFullYear()}` : "Not set"}</b></div>
        <div><small>Sprint length</small><b>{length / 7} {length === 7 ? "week" : "weeks"}</b></div>
      </div>

      <div className={s.scroll}>
        <div className={s.chart}>
          {rows.map((r, i) => (
            <div key={i} className={s.lane} data-story={Boolean(r.story)}>
              <span title={r.name}>{r.name}</span>
              <div>
                <i data-state={r.state} style={{ left: `${at(r.from)}%`, width: `${((days(r.from, r.to) + 1) / total) * 100}%` }} title={`${nice(r.from)} to ${nice(r.to)}`} />
                <u style={{ left: `${at(data.today)}%` }} />
                {target && <em style={{ left: `${at(target)}%` }} />}
              </div>
              <small>{r.note}</small>
            </div>
          ))}
          <p className={s.axis}><span>{nice(first)}</span><span>{nice(marks[marks.length - 1])}</span></p>
        </div>
      </div>
      <p className={s.key}>Solid line: today. Dashed line: target finish. Faded bars are forecasts.</p>
      <button type="button" className={s.reset} disabled={!sprint.history.length && !running} onClick={reset}><RotateCcw size={16} /> Reset timeline</button>
    </div>
  );
}