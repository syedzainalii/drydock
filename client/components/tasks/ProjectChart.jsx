"use client";

import { useMemo, useState } from "react";
import { fromKey, shift } from "../TaskHabitContext";
import { generatedRaci } from "./projectUtils";
import { priorityOf } from "./objectiveUtils";
import ObjectiveModal from "./ObjectiveModal";
import Modal from "../common/Modal";
import s from "./ProjectChart.module.css";

const days = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
const nice = (key) => (key ? fromKey(key).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Not set");
const amount = (v) => Number(String(v ?? "").replace(/[^0-9.]/g, "")) || 0;
const clamp = (n) => Math.max(0, Math.min(1, n));
const shortName = (title) => title.length > 18 ? `${title.slice(0, 17)}…` : title;
const wrapTitle = (title) => {
  const words = title.split(/\s+/);
  const lines = ["", ""];
  words.forEach((word) => {
    const line = lines[0].length + word.length + 1 <= 22 ? 0 : lines[1].length + word.length + 1 <= 22 ? 1 : -1;
    if (line >= 0) lines[line] += `${lines[line] ? " " : ""}${word}`;
  });
  if (lines[1].length) lines[1] = `${lines[1].slice(0, 20)}…`;
  return lines;
};

function objectiveGraph(subtasks) {
  const ids = new Set(subtasks.map((x) => x.id));
  const prereqs = new Map(subtasks.map((x) => [x.id, (x.dependsOn ?? []).filter((id) => ids.has(id) && id !== x.id)]));
  const children = new Map();
  subtasks.forEach((x) => (prereqs.get(x.id) ?? []).forEach((from) => {
    children.set(from, [...(children.get(from) ?? []), x.id]);
  }));

  const depth = new Map();
  const visiting = new Set();
  const setDepth = (id) => {
    if (depth.has(id)) return depth.get(id);
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const value = (prereqs.get(id) ?? []).length
      ? 1 + Math.max(...(prereqs.get(id) ?? []).map(setDepth))
      : 0;
    visiting.delete(id);
    depth.set(id, value);
    return value;
  };
  subtasks.forEach((x) => setDepth(x.id));

  const blockCounts = {};
  subtasks.forEach((x) => {
    const seen = new Set();
    const walk = (id) => (children.get(id) ?? []).forEach((child) => {
      if (!seen.has(child)) { seen.add(child); walk(child); }
    });
    walk(x.id);
    blockCounts[x.id] = seen.size;
  });
  const linked = subtasks.filter((x) => (prereqs.get(x.id) ?? []).length || children.has(x.id));
  const unlinked = subtasks.filter((x) => !linked.includes(x));
  return { ids, prereqs, children, depth, blockCounts, linked, unlinked };
}

export default function ProjectChart({ task, data, go }) {
  const [selectedId, setSelectedId] = useState(task.subtasks[0]?.id ?? "");
  const [popup, setPopup] = useState(null);
  const [goalPopup, setGoalPopup] = useState(false);
  const [donePopup, setDonePopup] = useState(false);
  const objectives = task.subtasks;
  const graph = useMemo(() => objectiveGraph(objectives), [objectives]);
  const selected = objectives.find((x) => x.id === selectedId) ?? objectives[0] ?? null;
  const selectedIndex = selected ? objectives.findIndex((x) => x.id === selected.id) : -1;
  const sprintGoal = task.scrum?.goal ?? task.methodConfig?.sprintGoal ?? "";
  const definitionOfDone = task.methodConfig?.definitionOfDone ?? "";

  const total = objectives.length;
  const finished = objectives.filter((x) => x.done).length;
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
    !objectives.length && ["plan", "Add the first objective"],
    risks.some((r) => r.chance * r.impact >= 6) && ["risks", "Respond to serious risks"],
    budget > 0 && spent > budget && ["method", "Budget is overspent"],
    unowned > 0 && ["raci", `Assign accountability (${unowned} missing)`],
  ].filter(Boolean);
  const meters = [
    ["Work done", progress, `${Math.round(progress * 100)}%`],
    ["Time used", planned ?? 0, planned === null ? "No dates" : `${Math.round(planned * 100)}%`],
    ["Budget used", budget ? spent / budget : 0, budget ? `${spent.toLocaleString()} / ${budget.toLocaleString()}` : "Not set"],
  ];

  const layers = new Map();
  objectives.forEach((x) => {
    const layer = graph.depth.get(x.id) ?? 0;
    layers.set(layer, [...(layers.get(layer) ?? []), x]);
  });
  const layerCount = Math.max(1, layers.size);
  const maxRows = Math.max(1, ...[...layers.values()].map((x) => x.length));
  const unlinkedCols = Math.max(1, Math.min(5, Math.ceil(Math.sqrt(graph.unlinked.length || 1))));
  const unlinkedRows = Math.ceil(graph.unlinked.length / unlinkedCols);
  const width = Math.max(1000, layerCount * 230 + 180, unlinkedCols * 215 + 80);
  const height = Math.max(430, maxRows * 115 + 150 + (graph.unlinked.length ? unlinkedRows * 95 + 90 : 0));
  const nodeX = (layer) => 130 + layer * 230;
  const nodeY = (layer, row) => 95 + row * 115;
  const notConnectedY = height - unlinkedRows * 95 - 40;
  const riskByObjective = new Map();
  risks.forEach((r) => {
    if (r.itemId && graph.ids.has(r.itemId)) riskByObjective.set(r.itemId, [...(riskByObjective.get(r.itemId) ?? []), r]);
  });

  return (
    <>
      <section className={`${s.card} ${s.sprintBrief}`}>
        <div><h3>Sprint goal</h3><p>{sprintGoal || "No sprint goal yet."}</p><button type="button" onClick={() => setGoalPopup(true)}>Edit sprint goal</button></div>
        <div><h3>Definition of done</h3><p>{definitionOfDone || "No definition of done yet."}</p><button type="button" onClick={() => setDonePopup(true)}>Edit definition</button></div>
      </section>
      <div className={s.bridge}>
        <section className={s.chart}>
          <header>
            <div><small>Project goal · The outcome this project should create</small><h2>{task.outcome || "Add a desired outcome in Edit project"}</h2></div>
            <p data-late={progress < 1 && (overdue > 0 || (gap !== null && gap < -1))}>{heading}</p>
          </header>
          <div className={s.scroll}>
            <svg viewBox={`0 0 ${width} ${height}`} style={{ minWidth: `${Math.max(760, width)}px` }} role="group" aria-label={`Objective chart, ${objectives.length} objectives`}>
              <defs>
                <pattern id="objective-grid" width="100" height="80" patternUnits="userSpaceOnUse"><path d="M100 0H0V80" className={s.grid} /></pattern>
                <marker id="objective-arrow" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto"><path d="M0,0 L0,6 L9,3 z" /></marker>
              </defs>
              <rect width={width} height={height} fill="url(#objective-grid)" />
              <text className={s.dateLabel} x="25" y="32">Start: {nice(task.startDate)}</text>
              <text className={s.dateLabel} x={width - 25} y="32" textAnchor="end">Finish: {nice(task.endDate)}</text>
              {[...layers.entries()].flatMap(([layer, items]) => items.map((x, row) => {
                const [cx, cy] = [nodeX(layer), nodeY(layer, row)];
                return (graph.prereqs.get(x.id) ?? []).map((from) => {
                  const fromItem = objectives.find((o) => o.id === from);
                  if (!fromItem) return null;
                  const fromLayer = graph.depth.get(from) ?? 0;
                  const fromRow = (layers.get(fromLayer) ?? []).findIndex((o) => o.id === from);
                  const [fx, fy] = [nodeX(fromLayer), nodeY(fromLayer, fromRow)];
                  return <line key={`${from}-${x.id}`} className={s.arrow} x1={fx + 95} y1={fy} x2={cx - 95} y2={cy} markerEnd="url(#objective-arrow)" />;
                });
              }))}
              {[...layers.entries()].flatMap(([layer, items]) => items.map((x, row) => {
                const [cx, cy] = [nodeX(layer), nodeY(layer, row)];
                const blocks = graph.blockCounts[x.id] ?? 0;
                const priority = priorityOf(x.priority);
                const risk = riskByObjective.get(x.id)?.[0];
                return (
                  <g key={x.id} className={s.objectiveNode} data-done={x.done} data-priority={priority} data-picked={selected?.id === x.id}
                    transform={`translate(${cx} ${cy})`} role="button" tabIndex={0}
                    aria-label={`${selectedIndex + 1 ? "" : ""}${x.title}, ${priority} priority, ${x.done ? "done" : "not done"}, blocks ${blocks}`}
                    onClick={() => setSelectedId(x.id)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setSelectedId(x.id))}>
                    <title>{x.title}</title>
                    <rect className={s.cardRect} x="-95" y="-35" width="190" height="70" rx="14" />
                    <rect className={s.badge} x="-80" y="-22" width="28" height="28" rx="8" />
                    <text className={s.number} x="-66" y="-3">{objectives.findIndex((o) => o.id === x.id) + 1}</text>
                    {wrapTitle(x.title).map((line, i) => <text key={i} className={s.name} x="-42" y={i ? 14 : 0}>{line}</text>)}
                    {blocks > 0 && <text className={s.blocks} x="-42" y="25">Blocks {blocks}</text>}
                    {risk && <g className={s.riskMarker} transform="translate(78 -23)" role="button" aria-label={`Risk: ${risk.text}`} onClick={(e) => { e.stopPropagation(); go("risks"); }}><circle r="12" /><text y="4">!</text></g>}
                  </g>
                );
              }))}
              {graph.unlinked.length > 0 && (
                <g className={s.notConnected}>
                  <text x="25" y={notConnectedY - 58}>Not connected</text>
                  {graph.unlinked.map((x, i) => {
                    const cx = 105 + (i % unlinkedCols) * 215;
                    const cy = notConnectedY + Math.floor(i / unlinkedCols) * 95;
                    const priority = priorityOf(x.priority);
                    return <g key={x.id} className={s.objectiveNode} data-done={x.done} data-priority={priority} data-picked={selected?.id === x.id}
                      transform={`translate(${cx} ${cy})`} role="button" tabIndex={0}
                      aria-label={`${x.title}, ${priority} priority, ${x.done ? "done" : "not done"}`}
                      onClick={() => setSelectedId(x.id)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setSelectedId(x.id)}>
                      <title>{x.title}</title><rect className={s.cardRect} x="-95" y="-35" width="190" height="70" rx="14" /><rect className={s.badge} x="-80" y="-22" width="28" height="28" rx="8" /><text className={s.number} x="-66" y="-3">{objectives.findIndex((o) => o.id === x.id) + 1}</text>{wrapTitle(x.title).map((line, j) => <text key={j} className={s.name} x="-42" y={j ? 14 : 0}>{line}</text>)}
                    </g>;
                  })}
                </g>
              )}
            </svg>
          </div>
          <div className={s.picked} aria-live="polite">
            <i>{selectedIndex + 1 || "–"}</i>
            <div><b>{selected?.title ?? "No objective selected"}</b><span>{selected ? `${priorityOf(selected.priority)} priority · ${selected.done ? "Done" : "Not done"} · Blocks ${graph.blockCounts[selected.id] ?? 0}` : "Add an objective to begin."}</span></div>
            <button type="button" disabled={!selected} onClick={() => selected && setPopup(selected)}>Open objective</button>
          </div>
        </section>
        <aside className={s.side}>
          <section className={s.card}>
            <h3>Progress <small>How much work is done and what is left</small></h3>
            {meters.map(([label, value, text]) => (
              <div key={label} className={s.meter} data-over={value > 1}><span>{label}</span><b>{text}</b><div><i style={{ width: `${Math.min(100, value * 100)}%` }} /></div></div>
            ))}
            <dl><div><dt>Target arrival</dt><dd>{nice(task.endDate)}</dd></div><div><dt>Forecast arrival</dt><dd>{forecast ? nice(forecast) : progress >= 1 ? "Arrived" : "Needs progress"}</dd></div><div><dt>Open risks</dt><dd>{risks.length}</dd></div></dl>
          </section>
          <section className={s.card}>
            <h3>What to do next <small>The most useful next action</small></h3>
            {orders.map(([tab, text]) => <button key={text} type="button" className={s.order} onClick={() => go(tab)}>{text}<span aria-hidden="true">→</span></button>)}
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
      {goalPopup && <Modal title="Edit sprint goal" onClose={() => setGoalPopup(false)} footer={<><button type="button" onClick={() => setGoalPopup(false)}>Cancel</button><button type="button" onClick={() => {
        data.updateProject(task.id, { scrum: { ...task.scrum, goal: document.querySelector('[aria-label="Overview sprint goal"]').value } });
        setGoalPopup(false);
      }}>Save</button></>}><label>Sprint goal<textarea aria-label="Overview sprint goal" rows={3} defaultValue={sprintGoal} /></label></Modal>}
      {donePopup && <Modal title="Edit definition of done" onClose={() => setDonePopup(false)} footer={<><button type="button" onClick={() => setDonePopup(false)}>Cancel</button><button type="button" onClick={() => {
        data.updateProject(task.id, { methodConfig: { ...task.methodConfig, definitionOfDone: document.querySelector('[aria-label="Overview definition of done"]').value } });
        setDonePopup(false);
      }}>Save</button></>}><label>Definition of done<textarea aria-label="Overview definition of done" rows={4} defaultValue={definitionOfDone} /></label></Modal>}
    </>
  );
}
