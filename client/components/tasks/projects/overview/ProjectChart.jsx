"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, Expand, Minus, Pencil, Plus, Scan, X } from "lucide-react";
import { fromKey, shift } from "../../../TaskHabitContext";
import { generatedRaci } from "../shared/projectUtils";
import { priorityOf } from "../shared/objectiveUtils";
import { ensurePlans, PLAN1_ID } from "../shared/planUtils";
import ObjectiveModal from "../shared/ObjectiveModal";
import s from "./ProjectChart.module.css";

const W = 210;
const H = 84;
const GX = 64;
const GY = 16;
const HUES = ["#d6456b", "#1f9fb5", "#c98a00", "#6b5bd2", "#2f9e62", "#e0702f"];

const days = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
const nice = (key) => (key ? fromKey(key).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Not set");
const amount = (v) => Number(String(v ?? "").replace(/[^0-9.]/g, "")) || 0;
const clamp = (n) => Math.max(0, Math.min(1, n));
const initials = (name) => (name ? name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() : "?");

// Who comes before and after whom, and how much each objective holds up.
function relations(list) {
  const ids = new Set(list.map((x) => x.id));
  const before = new Map(list.map((x) => [x.id, (x.dependsOn ?? []).filter((id) => ids.has(id) && id !== x.id)]));
  const after = new Map(list.map((x) => [x.id, []]));
  list.forEach((x) => before.get(x.id).forEach((from) => after.get(from).push(x.id)));
  const depth = new Map();
  const deep = (id, seen = new Set()) => {
    if (depth.has(id)) return depth.get(id);
    if (seen.has(id)) return 0;
    seen.add(id);
    const value = before.get(id).length ? 1 + Math.max(...before.get(id).map((p) => deep(p, seen))) : 0;
    depth.set(id, value);
    return value;
  };
  list.forEach((x) => deep(x.id));
  const reach = (start, map) => {
    const found = new Set();
    const walk = (id) => map.get(id).forEach((n) => { if (!found.has(n)) { found.add(n); walk(n); } });
    walk(start);
    return found;
  };
  return { before, after, depth, reach };
}

export default function ProjectChart({ task, data, go }) {
  const objectives = task.subtasks;
  const plans = ensurePlans(task).plans;
  const [hidden, setHidden] = useState([]);
  const [pickedId, setPickedId] = useState("");
  const [popup, setPopup] = useState(null);
  const [zoom, setZoom] = useState(null); // null fits the width
  const [full, setFull] = useState(false);
  const [room, setRoom] = useState(900);
  const box = useRef(null);
  const graph = useMemo(() => relations(objectives), [objectives]);

  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setRoom(entry.contentRect.width));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!full) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (e) => e.key === "Escape" && setFull(false);
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", key);
    };
  }, [full]);

  const planOf = (x) => (plans.some((p) => p.id === x.planId) ? x.planId : plans[0]?.id ?? PLAN1_ID);
  const hueOf = (id) => HUES[Math.max(0, plans.findIndex((p) => p.id === id)) % HUES.length];
  const shown = plans.filter((p) => !hidden.includes(p.id));

  // One lane per plan; columns follow the order of work.
  const place = new Map();
  const lanes = [];
  let top = 0;
  const cols = Math.max(3, ...objectives.map((x) => (graph.depth.get(x.id) ?? 0) + 1));
  shown.forEach((plan) => {
    const mine = objectives.filter((x) => planOf(x) === plan.id);
    if (!mine.length) {
      lanes.push({ plan, top, height: 36, label: 0, done: 0, count: 0 });
      top += 44;
      return;
    }
    const linked = mine.filter((x) => graph.before.get(x.id).length || graph.after.get(x.id).length);
    const loose = mine.filter((x) => !linked.includes(x));
    const used = {};
    linked.forEach((x) => {
      const col = graph.depth.get(x.id);
      used[col] = (used[col] ?? 0) + 1;
      place.set(x.id, { x: 20 + col * (W + GX), y: top + 40 + (used[col] - 1) * (H + GY) });
    });
    const rows = Math.max(0, ...Object.values(used));
    const looseTop = top + 40 + rows * (H + GY) + (rows && loose.length ? 26 : 0);
    loose.forEach((x, i) => place.set(x.id, { x: 20 + (i % cols) * (W + GX), y: looseTop + Math.floor(i / cols) * (H + GY) }));
    const bottom = loose.length ? looseTop + Math.ceil(loose.length / cols) * (H + GY) : top + 40 + Math.max(1, rows) * (H + GY);
    lanes.push({ plan, top, height: bottom - top, label: rows && loose.length ? looseTop - 10 : 0, done: mine.filter((x) => x.done).length, count: mine.length });
    top = bottom + 12;
  });
  const natural = 40 + cols * W + (cols - 1) * GX;
  const height = Math.max(40, top - (lanes.length ? 12 : 0));
  const scale = zoom ?? Math.max(0.65, Math.min(1, room / natural));
  const width = Math.max(natural, room / scale); // lanes always fill the map

  const picked = objectives.find((x) => x.id === pickedId) ?? null;
  const chainIds = picked ? new Set([picked.id, ...graph.reach(picked.id, graph.before), ...graph.reach(picked.id, graph.after)]) : null;
  const focus = chainIds?.size > 1 ? chainIds : null; // dim others only when there is a chain
  const byId = (id) => objectives.find((x) => x.id === id);
  const risks = (task.riskList ?? []).filter((r) => !r.closed);

  const total = objectives.length;
  const finished = objectives.filter((x) => x.done).length;
  const progress = task.done ? 1 : total ? finished / total : 0;
  const span = task.startDate && task.endDate ? Math.max(1, days(task.startDate, task.endDate)) : null;
  const used = span ? Math.max(0, days(task.startDate, data.today)) : 0;
  const planned = span ? clamp(used / span) : null;
  const toGo = task.endDate ? days(data.today, task.endDate) : null;
  const gap = span ? Math.round((progress - planned) * span) : null;
  const forecast = progress > 0 && used > 0 && progress < 1 ? shift(task.startDate, Math.round(used / progress)) : null;
  const late = progress < 1 && ((toGo !== null && toGo < 0) || (gap !== null && gap < -1));
  const status = progress >= 1 ? "Complete" : toGo !== null && toGo < 0 ? "Past finish date" : gap === null ? "No schedule yet" : late ? "Behind schedule" : "On track";
  const budget = amount(task.budget);
  const spent = (task.waterfall?.phases ?? []).reduce((n, p) => n + amount(p.spent), 0);
  const unowned = (task.raciData ?? generatedRaci(task)).filter((r) => !r.accountable?.trim()).length;
  const orders = [
    !task.owner && ["team", "Name a project owner"],
    !span && ["timeline", "Set start and finish dates"],
    late && ["timeline", "Recover the schedule or move the finish date"],
    !total && ["plan", "Add the first objective"],
    risks.some((r) => r.chance * r.impact >= 6) && ["risks", "Respond to serious risks"],
    budget > 0 && spent > budget && ["method", "Budget is overspent"],
    unowned > 0 && ["raci", `Assign accountability (${unowned} missing)`],
  ].filter(Boolean);
  const tiles = [
    ["Objectives done", `${finished}/${total}`, forecast ? `Forecast ${nice(forecast)}` : progress >= 1 ? "All finished" : "No forecast yet"],
    [toGo !== null && toGo < 0 ? "Days over" : "Days left", toGo === null ? "–" : Math.abs(toGo), `Finish ${nice(task.endDate)}`],
    ["Open risks", risks.length, `${risks.filter((r) => r.chance * r.impact >= 6).length} serious`, "risks"],
    ["Budget used", budget ? `${Math.round((spent / budget) * 100)}%` : "–", budget ? `${spent.toLocaleString()} of ${budget.toLocaleString()}` : "Not set"],
  ];

  const chain = (title, ids) => (
    <div className={s.chain}>
      <small>{title}</small>
      {ids.map((id) => <button key={id} type="button" onClick={() => setPickedId(id)}>{byId(id).title}<ArrowRight size={13} /></button>)}
      {!ids.length && <p>Nothing</p>}
    </div>
  );

  return (
    <div className={s.bridge}>
      <section className={s.hero}>
        <div className={s.goal}>
          <div className={s.ring} style={{ "--p": progress * 100 }} role="img" aria-label={`${Math.round(progress * 100)}% complete`}><b>{Math.round(progress * 100)}%</b></div>
          <div>
            <small>Project goal</small>
            <h2>{task.outcome || "Add a desired outcome in Edit project"}</h2>
            <span data-late={late}>{status}</span>
          </div>
        </div>
        <div className={s.tiles}>
          {tiles.map(([label, value, note, tab]) => {
            const Tag = tab ? "button" : "div";
            return <Tag key={label} {...(tab && { type: "button", onClick: () => go(tab) })}><small>{label}</small><b>{value}</b><span>{note}</span></Tag>;
          })}
        </div>
      </section>

      <section className={s.map} data-full={full}>
        <header>
          <h3>Objective map</h3>
          <div className={s.chips}>
            {plans.map((p) => (
              <button key={p.id} type="button" style={{ "--c": hueOf(p.id) }} aria-pressed={!hidden.includes(p.id)}
                onClick={() => setHidden(hidden.includes(p.id) ? hidden.filter((x) => x !== p.id) : [...hidden, p.id])}>{p.name}</button>
            ))}
            {hidden.length > 0 && <button type="button" onClick={() => setHidden([])}>All</button>}
          </div>
          <div className={s.zoom}>
            <button type="button" aria-label="Zoom out" onClick={() => setZoom(Math.max(0.4, scale - 0.15))}><Minus size={15} /></button>
            <button type="button" aria-label="Fit" onClick={() => setZoom(null)}><Scan size={14} /></button>
            <button type="button" aria-label="Zoom in" onClick={() => setZoom(Math.min(1.6, scale + 0.15))}><Plus size={15} /></button>
            <button type="button" aria-label="Open map full screen" onClick={() => setFull(true)}><Expand size={14} /></button>
          </div>
          {full && <button type="button" className={s.closeFull} aria-label="Close full screen map" onClick={() => setFull(false)}><X size={18} /></button>}
        </header>

        <div className={s.body} data-open={Boolean(picked)}>
          <div className={s.canvas} ref={box}>
            <div style={{ width: width * scale, height: height * scale }}>
              <div className={s.stage} style={{ width, height, transform: `scale(${scale})` }}>
                {lanes.map((lane) => (
                  <div key={lane.plan.id} className={s.lane} style={{ top: lane.top, height: lane.height, "--c": hueOf(lane.plan.id) }}>
                    <b>{lane.plan.name}</b><small>{lane.done} of {lane.count} done</small>
                  </div>
                ))}
                {lanes.filter((lane) => lane.label).map((lane) => <p key={lane.plan.id} className={s.loose} style={{ top: lane.label - 12 }}>Not connected</p>)}
                <svg width={width} height={height} aria-hidden="true">
                  {objectives.flatMap((x) => graph.before.get(x.id).map((from) => {
                    const a = place.get(from);
                    const b = place.get(x.id);
                    if (!a || !b) return null;
                    const x1 = a.x + W, y1 = a.y + H / 2, x2 = b.x - 4, y2 = b.y + H / 2;
                    const on = focus?.has(from) && focus.has(x.id);
                    return (
                      <g key={`${from}-${x.id}`} data-on={on} data-dim={focus && !on}>
                        <path d={`M${x1} ${y1} C${x1 + GX * 0.7} ${y1} ${x2 - GX * 0.7} ${y2} ${x2} ${y2}`} />
                        <circle cx={x2} cy={y2} r="4" />
                      </g>
                    );
                  }))}
                </svg>
                {objectives.map((x) => {
                  const at = place.get(x.id);
                  if (!at) return null;
                  const blocks = graph.reach(x.id, graph.after).size;
                  const risky = risks.some((r) => r.itemId === x.id);
                  return (
                    <button key={x.id} type="button" className={s.node} style={{ left: at.x, top: at.y, "--c": hueOf(planOf(x)) }}
                      data-done={x.done} data-picked={x.id === pickedId} data-dim={focus && !focus.has(x.id)} title={x.title}
                      onClick={() => setPickedId(x.id === pickedId ? "" : x.id)}>
                      <b>{x.title}</b>
                      <span>
                        <i>{x.done ? <Check size={12} /> : initials(x.owner)}</i>
                        <em data-priority={priorityOf(x.priority)}>{priorityOf(x.priority)}</em>
                        {blocks > 0 && <small>Blocks {blocks}</small>}
                        {risky && <u title="Has an open risk">!</u>}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            {!total && <p className={s.none}>Add objectives in the {task.technique === "scrum" ? "Sprint" : "Plan"} tab to draw your map.</p>}
          </div>

          {picked && (
            <aside className={s.inspect}>
              <small>{plans.find((p) => p.id === planOf(picked))?.name} · {picked.done ? "Done" : "Not done"}</small>
              <h4>{picked.title}</h4>
              <p>{priorityOf(picked.priority)} priority · {picked.owner || "Unassigned"}</p>
              {chain("Comes after", graph.before.get(picked.id))}
              {chain("Unlocks", graph.after.get(picked.id))}
              {risks.filter((r) => r.itemId === picked.id).map((r) => <p key={r.id} className={s.risk}>{r.text}</p>)}
              <button type="button" className={s.edit} onClick={() => setPopup(picked)}><Pencil size={15} /> Edit objective</button>
            </aside>
          )}
        </div>
        <p className={s.key}>Lines run from what is done first to what follows. Tap a card to trace its chain.</p>
      </section>

      <div className={s.foot}>
        <section>
          <h3>What to do next</h3>
          {orders.map(([tab, text]) => <button key={text} type="button" onClick={() => go(tab)}>{text}<ArrowRight size={15} /></button>)}
          {!orders.length && <p>Nothing needs you right now.</p>}
        </section>
        <section>
          <h3>Sprint goals</h3>
          {plans.filter((plan) => plan.goals?.length).map((plan) => (
            <div key={plan.id} className={s.planGoals}>
              <b>{plan.name}</b>
              {plan.goals?.length ? <ul>{plan.goals.map((goal) => <li key={goal.id} data-done={goal.done}>{goal.text}</li>)}</ul> : <p>No goals set.</p>}
            </div>
          ))}
          {!plans.some((plan) => plan.goals?.length) && <p>No goals set.</p>}
        </section>
        <section>
          <h3>Definition of done</h3>
          <p>{task.methodConfig?.definitionOfDone || "Add one in Edit project."}</p>
        </section>
        <section>
          <h3>Success looks like</h3>
          <p>{task.successCriteria || "No success criteria added."}</p>
          {task.constraints && <p className={s.soft}>Constraints: {task.constraints}</p>}
        </section>
      </div>
      {popup && <ObjectiveModal task={task} data={data} objective={popup} onClose={() => setPopup(null)} />}
    </div>
  );
}