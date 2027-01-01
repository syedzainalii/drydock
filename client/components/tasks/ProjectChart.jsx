"use client";

import { useState } from "react";
import { fromKey, shift } from "../TaskHabitContext";
import { generatedRaci } from "./ProjectForm";
import s from "./ProjectChart.module.css";

const days = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
const nice = (key) => (key ? fromKey(key).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Not set");
const amount = (v) => Number(String(v ?? "").replace(/[^0-9.]/g, "")) || 0;
const pts = (list) => list.reduce((n, x) => n + (Number(x.points) || 0), 0);
const clamp = (n) => Math.max(0, Math.min(1, n));

// Turns any project method into a list of waypoints.
function waypointsOf(task) {
  if (task.technique === "scrum") {
    const sprint = { number: 1, history: [], capacity: 20, ...task.scrum };
    const past = sprint.history.map((h) => ({ name: `Sprint ${h.number}`, state: "passed", note: `${h.completed} of ${h.committed} points delivered`, date: h.end }));
    const load = task.subtasks.filter((x) => x.sprint === sprint.number);
    const now = { name: `Sprint ${sprint.number}`, state: "now", note: load.length ? `${pts(load.filter((x) => x.done))} of ${pts(load)} points done` : "Being planned", date: sprint.phase === "planning" ? "" : sprint.end };
    const waiting = task.subtasks.filter((x) => !x.done && x.sprint !== sprint.number);
    const last = sprint.history.slice(-3);
    const pace = last.length ? last.reduce((n, h) => n + h.completed, 0) / last.length : Number(sprint.capacity) || 20;
    const more = waiting.length ? Math.min(6, Math.max(1, Math.ceil(pts(waiting) / Math.max(1, pace)))) : 0;
    const ahead = Array.from({ length: more }, (_, i) => ({ name: `Sprint ${sprint.number + i + 1}`, state: "ahead", note: "Forecast from the backlog", date: "" }));
    return [...past, now, ...ahead];
  }
  if (task.waterfall?.phases?.length) {
    const current = task.waterfall.current ?? 0;
    return task.waterfall.phases.map((p, i) => ({
      name: p.name,
      state: p.passedOn ? "passed" : i === current ? "now" : "ahead",
      note: p.passedOn ? `Approved ${nice(p.passedOn)}` : `${p.checks?.filter((c) => c.done).length ?? 0} of ${p.checks?.length ?? 0} checks done`,
      date: p.due,
    }));
  }
  const next = task.subtasks.findIndex((x) => !x.done);
  return task.subtasks.map((x, i) => ({ name: x.title, state: x.done ? "passed" : i === next ? "now" : "ahead", note: x.done ? "Complete" : x.owner || "Unassigned", date: x.endDate || "" }));
}

export default function ProjectChart({ task, data, go }) {
  const found = waypointsOf(task);
  const marks = found.length ? found : [{ name: "First step", state: "now", note: "Add work to plot your course", date: "" }];
  const nowAt = Math.max(0, marks.findIndex((m) => m.state === "now"));
  const [picked, setPicked] = useState(nowAt);
  const mark = marks[picked] ?? marks[0];

  const scrum = task.technique === "scrum";
  const total = scrum ? pts(task.subtasks) : task.subtasks.length;
  const finished = scrum ? pts(task.subtasks.filter((x) => x.done)) : task.subtasks.filter((x) => x.done).length;
  const progress = task.done ? 1 : total ? finished / total : 0;

  const span = task.startDate && task.endDate ? Math.max(1, days(task.startDate, task.endDate)) : null;
  const used = span ? Math.max(0, days(task.startDate, data.today)) : 0;
  const planned = span ? clamp(used / span) : null;
  const gap = span ? Math.round((progress - planned) * span) : null;
  const forecast = progress > 0 && used > 0 && progress < 1 ? shift(task.startDate, Math.round(used / progress)) : null;
  const overdue = task.endDate ? days(task.endDate, data.today) : 0;
  const heading = progress >= 1 ? "Arrived" : overdue > 0 ? `${overdue} days past finish` : gap === null ? "No schedule yet" : gap < -1 ? `${-gap} days behind` : gap > 1 ? `${gap} days ahead` : "On course";

  const risks = (task.riskList ?? []).filter((r) => !r.closed);
  const budget = amount(task.budget);
  const spent = (task.waterfall?.phases ?? []).reduce((n, p) => n + amount(p.spent), 0);
  const unowned = (task.raciData ?? generatedRaci(task)).filter((r) => !r.accountable?.trim()).length;
  const orders = [
    !task.owner && ["team", "Name a project owner"],
    !span && ["timeline", "Set start and finish dates"],
    gap !== null && gap < -1 && ["timeline", "Recover the schedule or move the finish date"],
    !task.subtasks.length && ["plan", "Add the first piece of work"],
    risks.some((r) => r.chance * r.impact >= 6) && ["risks", "Respond to serious risks"],
    budget > 0 && spent > budget && ["method", "Budget is overspent"],
    unowned > 0 && ["raci", `Assign accountability (${unowned} missing)`],
  ].filter(Boolean);

  // The course: straight legs, plotted like a navigator would.
  const nodes = [[60, 300], ...marks.map((_, i) => [60 + ((i + 1) * 860) / marks.length, i === marks.length - 1 ? 110 : 215 + Math.sin(i * 1.7 + 0.6) * 95])];
  const along = (f) => {
    const at = clamp(f) * marks.length;
    const i = Math.min(marks.length - 1, Math.floor(at));
    const t = at - i;
    return [nodes[i][0] + (nodes[i + 1][0] - nodes[i][0]) * t, nodes[i][1] + (nodes[i + 1][1] - nodes[i][1]) * t];
  };
  const you = along(progress);
  const sailed = [...nodes.slice(0, Math.floor(clamp(progress) * marks.length) + 1), you];
  const line = (list) => list.map((p) => p.join(",")).join(" ");
  const meters = [
    ["Work done", progress, `${Math.round(progress * 100)}%`],
    ["Time used", planned ?? 0, planned === null ? "No dates" : `${Math.round(planned * 100)}%`],
    ["Budget used", budget ? spent / budget : 0, budget ? `${spent.toLocaleString()} / ${budget.toLocaleString()}` : "Not set"],
  ];

  return (
    <div className={s.bridge}>
      <section className={s.chart}>
        <header>
          <div><small>Destination</small><h2>{task.outcome || "Add a desired outcome in Edit project"}</h2></div>
          <p data-late={progress < 1 && (overdue > 0 || (gap !== null && gap < -1))}>{heading}</p>
        </header>

        <div className={s.scroll}>
          <svg viewBox="0 0 1000 400" role="group" aria-label={`Project chart, ${Math.round(progress * 100)}% complete`}>
            <defs>
              <pattern id="grid" width="100" height="80" patternUnits="userSpaceOnUse"><path d="M100 0H0V80" className={s.grid} /></pattern>
            </defs>
            <rect width="1000" height="400" fill="url(#grid)" />
            {[1, 0.7, 0.4].map((k) => (
              <g key={k} className={s.depth}>
                <ellipse cx="235" cy="80" rx={150 * k} ry={62 * k} transform="rotate(-8 235 80)" />
                <ellipse cx="760" cy="345" rx={180 * k} ry={70 * k} transform="rotate(10 760 345)" />
              </g>
            ))}
            <g className={s.rose} transform="translate(930 325)">
              <circle r="42" />
              <path d="M0 -40L7 -7L40 0L7 7L0 40L-7 7L-40 0L-7 -7Z" />
              <text y="-48">N</text>
            </g>

            <polyline className={s.course} points={line(nodes)} />
            <polyline className={s.sailed} points={line(sailed)} />

            {planned !== null && planned < 1 && progress < 1 && (
              <g className={s.expected} transform={`translate(${along(planned).join(" ")})`}>
                <circle r="11" /><text y="-18">Should be here</text>
              </g>
            )}

            <g className={s.start} transform={`translate(${nodes[0].join(" ")})`}>
              <rect x="-7" y="-7" width="14" height="14" transform="rotate(45)" />
              <text y="30">{nice(task.startDate)}</text>
            </g>

            {marks.map((m, i) => (
              <g key={i} className={s.mark} data-state={m.state} data-picked={i === picked} transform={`translate(${nodes[i + 1].join(" ")})`}
                role="button" tabIndex={0} aria-label={`${m.name}: ${m.note}`} onClick={() => setPicked(i)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setPicked(i))}>
                <circle r="17" /><text y="5">{i + 1}</text>
                {marks.length <= 8 && <text className={s.name} y="36">{m.name.length > 16 ? `${m.name.slice(0, 15)}…` : m.name}</text>}
              </g>
            ))}

            {risks.slice(0, 5).map((r, i) => {
              const [x, y] = along(progress + (1 - progress) * ((i + 0.5) / 5.5));
              return (
                <g key={r.id} className={s.reef} data-high={r.chance * r.impact >= 6} transform={`translate(${x} ${y - 42})`}
                  role="button" tabIndex={0} aria-label={`Risk: ${r.text}`} onClick={() => go("risks")} onKeyDown={(e) => e.key === "Enter" && go("risks")}>
                  <circle r="13" /><path d="M-6 -6L6 6M6 -6L-6 6" /><title>{r.text}</title>
                </g>
              );
            })}

            <g className={s.you} transform={`translate(${you.join(" ")})`}>
              <circle className={s.ping} r="12" /><circle r="9" />
            </g>
            <text className={s.end} x="920" y="70">{nice(task.endDate)}</text>
          </svg>
        </div>

        <ul className={s.key}>
          <li data-key="you">You are here</li><li data-key="expected">Planned position</li><li data-key="reef">Open risk</li>
        </ul>

        <div className={s.picked} aria-live="polite">
          <i>{picked + 1}</i>
          <div><b>{mark.name}</b><span>{mark.note}{mark.date && ` · due ${nice(mark.date)}`}</span></div>
          <button type="button" onClick={() => go("method")}>Open</button>
        </div>
      </section>

      <aside className={s.side}>
        <section className={s.card}>
          <h3>Instruments</h3>
          {meters.map(([label, value, text]) => (
            <div key={label} className={s.meter} data-over={value > 1}>
              <span>{label}</span><b>{text}</b>
              <div><i style={{ width: `${Math.min(100, value * 100)}%` }} /></div>
            </div>
          ))}
          <dl>
            <div><dt>Target arrival</dt><dd>{nice(task.endDate)}</dd></div>
            <div><dt>Forecast arrival</dt><dd>{forecast ? nice(forecast) : progress >= 1 ? "Arrived" : "Needs progress"}</dd></div>
            <div><dt>Open risks</dt><dd>{risks.length}</dd></div>
          </dl>
        </section>

        <section className={s.card}>
          <h3>Next orders</h3>
          {orders.map(([tab, text]) => (
            <button key={text} type="button" className={s.order} onClick={() => go(tab)}>{text}<span aria-hidden="true">→</span></button>
          ))}
          {!orders.length && <p className={s.muted}>Nothing needs you right now.</p>}
        </section>

        <section className={s.card}>
          <h3>Success looks like</h3>
          <p>{task.successCriteria || "No success criteria added."}</p>
          {task.constraints && <p className={s.muted}>Constraints: {task.constraints}</p>}
        </section>
      </aside>
    </div>
  );
}