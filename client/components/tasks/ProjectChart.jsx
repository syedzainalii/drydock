"use client";

import { useMemo, useState } from "react";
import { fromKey, shift } from "../TaskHabitContext";
import { generatedRaci } from "./projectUtils";
import s from "./ProjectChart.module.css";
import ObjectiveModal from "./ObjectiveModal";

const days = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
const nice = (key) => (key ? fromKey(key).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Not set");
const amount = (v) => Number(String(v ?? "").replace(/[^0-9.]/g, "")) || 0;
const clamp = (n) => Math.max(0, Math.min(1, n));

// Turns any project method into a list of waypoints.
function waypointsOf(task) {
  if (task.technique === "scrum") {
    const sprint = { number: 1, history: [], capacity: 8, ...task.scrum,
      capacity: task.scrum?.capacityObjectives ? task.scrum.capacity : 8 };
    const past = sprint.history.map((h) => ({ name: `Sprint ${h.number}`, state: "passed", note: `${h.completed} of ${h.committed} ${h.committedObjectives ? "objectives" : "points"} delivered`, date: h.end }));
    const load = task.subtasks.filter((x) => x.sprint === sprint.number);
    const now = { name: `Sprint ${sprint.number}`, state: "now", note: load.length ? `${load.filter((x) => x.done).length} of ${load.length} objectives done` : "Being planned", date: sprint.phase === "planning" ? "" : sprint.end };
    const waiting = task.subtasks.filter((x) => !x.done && x.sprint !== sprint.number);
    const last = sprint.history.slice(-3);
    const pace = last.length ? last.reduce((n, h) => n + h.completed, 0) / last.length : Number(sprint.capacity) || 8;
    const more = waiting.length ? Math.min(6, Math.max(1, Math.ceil(waiting.length / Math.max(1, pace)))) : 0;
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
  const found = useMemo(() => waypointsOf(task), [task]);
  const marks = found.length ? found : [{ name: "First step", state: "now", note: "Add work to plot your course", date: "" }];
  const nowAt = Math.max(0, marks.findIndex((m) => m.state === "now"));
  const [picked, setPicked] = useState(nowAt);
  const [route, setRoute] = useState("timeline");
  const [popup, setPopup] = useState(null);
  const mark = marks[picked] ?? marks[0];

  const scrum = task.technique === "scrum";
  const total = task.subtasks.length;
  const finished = task.subtasks.filter((x) => x.done).length;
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
  const graph = useMemo(() => {
    const children = new Map();
    task.subtasks.forEach((x) => (x.dependsOn ?? []).forEach((from) => {
      children.set(from, [...(children.get(from) ?? []), x.id]);
    }));
    const blockCounts = {};
    task.subtasks.forEach((x) => {
      const seen = new Set();
      const walk = (id) => (children.get(id) ?? []).forEach((child) => {
        if (!seen.has(child)) { seen.add(child); walk(child); }
      });
      walk(x.id);
      blockCounts[x.id] = seen.size;
    });
    const linked = task.subtasks.filter((x) => (x.dependsOn ?? []).length || children.has(x.id));
    const unlinked = task.subtasks.filter((x) => !linked.includes(x));
    const openRiskIds = new Set((task.riskList ?? []).filter((r) => !r.closed && r.itemId).map((r) => r.itemId));
    return { blockCounts, linked, unlinked, openRiskIds };
  }, [task.subtasks, task.riskList]);
  const { blockCounts, linked, unlinked, openRiskIds } = graph;
  const nodePos = (i) => [80 + (i % 4) * 280, 85 + Math.floor(i / 4) * 150];

  return (
    <>
    <div className={s.bridge}>
      <section className={s.chart}>
        <header>
          <div><small>Project goal · The outcome this project should create</small><h2>{task.outcome || "Add a desired outcome in Edit project"}</h2></div>
          <p data-late={progress < 1 && (overdue > 0 || (gap !== null && gap < -1))}>{heading}</p>
        </header>

        <div className={s.routeToggle}>
          <button type="button" aria-pressed={route === "timeline"} onClick={() => setRoute("timeline")}>Timeline route</button>
          <button type="button" aria-pressed={route === "connect"} onClick={() => setRoute("connect")}>How objectives connect</button>
        </div>
        {route === "timeline" ? <div className={s.scroll}>
          <svg viewBox="0 0 1000 400" role="group" aria-label={`Project chart, ${Math.round(progress * 100)}% complete`}>
            <defs>
              <pattern id="grid" width="100" height="80" patternUnits="userSpaceOnUse"><path d="M100 0H0V80" className={s.grid} /></pattern>
            </defs>
            <rect width="1000" height="400" fill="url(#grid)" />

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
              <circle r="9" />
            </g>
            <text className={s.end} x="920" y="70">{nice(task.endDate)}</text>
          </svg>
        </div> : <div className={s.connect}>
          <svg viewBox="0 0 1000 520" role="group" aria-label="Objectives and dependencies">
            <defs><marker id="arrow" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto"><path d="M0,0 L0,6 L9,3 z" /></marker></defs>
            {linked.flatMap((x) => (x.dependsOn ?? []).map((from) => {
              const a = task.subtasks.findIndex((y) => y.id === from);
              const b = task.subtasks.findIndex((y) => y.id === x.id);
              if (a < 0 || b < 0) return [];
              const [ax, ay] = nodePos(a); const [bx, by] = nodePos(b);
              return [<line key={`${from}-${x.id}`} x1={ax} y1={ay} x2={bx} y2={by} markerEnd="url(#arrow)" />];
            }))}
            {task.subtasks.map((x, i) => {
              const [cx, cy] = nodePos(i); const blocks = blockCounts[x.id] ?? 0; const r = 24 + Math.min(18, blocks * 3);
              return <g key={x.id} className={s.node} transform={`translate(${cx} ${cy})`} role="button" tabIndex={0} aria-label={`${x.title}. Blocks ${blocks} others${openRiskIds.has(x.id) ? ". Open risk" : ""}`} onClick={() => setPopup(x)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setPopup(x)}>
                <circle r={r} data-risk={openRiskIds.has(x.id)} /><text y="5">{x.title.slice(0, 2).toUpperCase()}</text><text className={s.nodeName} y={r + 18}>{x.title}</text><text className={s.nodeCount} y={r + 34}>Blocks {blocks} others</text>
              </g>;
            })}
          </svg>
          <h3>Not connected to anything</h3>
          {unlinked.length ? <ul>{unlinked.map((x) => <li key={x.id}><button type="button" onClick={() => setPopup(x)}>{x.title}</button></li>)}</ul> : <p>Every objective is connected.</p>}
        </div>}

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
          <h3>Progress <small>How much work is done and what is left</small></h3>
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
          <h3>What to do next <small>The most useful next action</small></h3>
          {orders.map(([tab, text]) => (
            <button key={text} type="button" className={s.order} onClick={() => go(tab)}>{text}<span aria-hidden="true">→</span></button>
          ))}
          {!orders.length && <p className={s.muted}>Nothing needs you right now.</p>}
        </section>

        <section className={s.card}>
          <h3>How we know it's done <small>The evidence that success has arrived</small></h3>
          <p>{task.successCriteria || "No success criteria added."}</p>
          {task.constraints && <p className={s.muted}>Constraints: {task.constraints}</p>}
        </section>
      </aside>
    </div>
      {popup && <ObjectiveModal task={task} data={data} objective={popup} onClose={() => setPopup(null)} />}
    </>
  );
}