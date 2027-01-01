"use client";

import { useEffect, useState } from "react";
import { ArrowRight, CirclePlus, Search } from "lucide-react";
import { Header, markOpened } from "../../shared";
import { fromKey } from "../../TaskHabitContext";
import { techniques } from "../techniques";
import s from "../projects/ProjectGoals.module.css";
import { previewStyle } from "../previewColors";

const methods = techniques.maintenance;
const days = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
const glyphs = {
  all: "M8 12h.01M20 8h.01M32 12h.01M14 22h.01M26 22h.01",
  preventive: "M7 22h26M10 22V10h20v12M14 10V6h12v4M16 16h8",
  condition: "M5 20l7-7 6 5 8-10 9 8M5 20h.01M12 13h.01M18 18h.01M26 8h.01M35 16h.01",
  corrective: "M9 26l17-17M22 9l5-5 5 5-5 5M9 26l-4 4M5 30l4-4M10 18l8 8",
};
const Glyph = ({ id }) => <svg viewBox="0 0 40 32" aria-hidden="true"><path d={glyphs[id] ?? glyphs.all} /></svg>;
const read = (task, today) => {
  const done = task.subtasks.filter((x) => x.done).length;
  const total = task.subtasks.length;
  const percent = task.done ? 100 : total ? Math.round(done / total * 100) : 0;
  const left = task.nextDue ? days(today, task.nextDue) : null;
  const tone = task.done ? "done" : left !== null && left < 0 ? "late" : task.priority === "Critical" ? "behind" : "ok";
  const state = task.done ? "Complete" : left !== null && left < 0 ? "Overdue" : task.priority === "Critical" ? "Critical" : task.status ?? "Planning";
  const reasons = task.done ? [] : [
    left !== null && left < 0 && `${-left} days overdue`,
    task.priority === "Critical" && "Critical priority",
    !task.owner && "No owner",
  ].filter(Boolean);
  return { task, done, total, percent, left, tone, state, reasons };
};
const sorts = {
  attention: ["Needs attention", (a, b) => b.reasons.length - a.reasons.length],
  finish: ["Due soonest", (a, b) => (a.left ?? 1e9) - (b.left ?? 1e9)],
  progress: ["Most progress", (a, b) => b.percent - a.percent],
};
function useWide() {
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1100px)");
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return wide;
}
function Preview({ item }) {
  const { task, done, total, percent, left, tone, state, reasons } = item;
  return (
    <article className={s.preview} data-tone={tone} key={task.id} style={previewStyle(task.technique, task.assetType ?? task.category)}>
      <header><div className={s.ring} style={{ "--p": percent }} role="img" aria-label={`${percent}% complete`}><b>{percent}%</b></div><div><small>{methods.find((x) => x.id === task.technique)?.name ?? "Maintenance"} · {task.category}</small><h2>{task.title}</h2><em>{state}</em></div></header>
      <p className={s.outcome}>{task.notes || "No notes added yet."}</p>
      <dl><div><dt>Work done</dt><dd>{done}/{total}</dd></div><div><dt>{left !== null && left < 0 ? "Days over" : "Days left"}</dt><dd>{left === null ? "–" : Math.abs(left)}</dd></div><div><dt>Priority</dt><dd>{task.priority ?? "Normal"}</dd></div></dl>
      <div className={s.board}><div><small>Location</small><span>{task.location || "No location"}</span></div><div><small>Owner</small><span>{task.owner || "No owner"}</span></div><div><small>Next due</small><span>{task.nextDue || "Not set"}</span></div></div>
      {reasons.length > 0 && <ul className={s.flags}>{reasons.map((x) => <li key={x}>{x}</li>)}</ul>}
      <footer><span /><a href={`#${task.id}`} onClick={markOpened}>Open record <ArrowRight size={16} /></a></footer>
    </article>
  );
}
export default function MaintenanceOverview({ data, onNew }) {
  const [method, setMethod] = useState("all");
  const [sort, setSort] = useState("attention");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState("");
  const wide = useWide();
  const all = data.tasks.filter((x) => x.space === "maintenance").map((x) => read(x, data.today));
  const shown = all.filter((x) => method === "all" || x.task.technique === method).filter((x) => x.task.title.toLowerCase().includes(query.trim().toLowerCase())).sort(sorts[sort][1]);
  const current = shown.find((x) => x.task.id === picked) ?? shown[0];
  const need = all.filter((x) => x.reasons.length).length;
  const choices = [{ id: "all", name: "Whole dock" }, ...methods];
  return (
    <div className={s.fleet}>
      <Header eyebrow={`${all.length} records · ${need} need you`} title="Maintenance"><button type="button" className={s.launch} onClick={onNew}><CirclePlus size={18} /> New record</button></Header>
      <div className={s.methods} role="group" aria-label="Maintenance type">{choices.map((x) => {
        const count = x.id === "all" ? all.length : all.filter((y) => y.task.technique === x.id).length;
        return <button key={x.id} type="button" aria-pressed={method === x.id} data-empty={!count} onClick={() => setMethod(x.id)}><Glyph id={x.id} /><b>{count}</b><span>{x.name}</span></button>;
      })}</div>
      {method !== "all" && <p className={s.muted}>{methods.find((x) => x.id === method)?.hint}</p>}
      <div className={s.deck}>
        <section className={s.log}><div className={s.tools}><label><Search size={15} /><input aria-label="Search maintenance records" placeholder="Search records" value={query} onChange={(e) => setQuery(e.target.value)} /></label><select aria-label="Sort maintenance records" value={sort} onChange={(e) => setSort(e.target.value)}>{Object.entries(sorts).map(([id, [name]]) => <option key={id} value={id}>{name}</option>)}</select></div><ul>{shown.map((item) => {
          const on = item === current;
          return <li key={item.task.id}><button type="button" className={s.row} aria-pressed={on} data-tone={item.tone} onClick={() => setPicked(item.task.id)}><Glyph id={item.task.technique} /><span><b>{item.task.title}</b><small>{item.reasons[0] ?? item.state}</small><i><u style={{ width: `${item.percent}%` }} /></i></span><em>{item.percent}%</em></button>{!wide && on && <Preview item={item} />}</li>;
        })}</ul>{!shown.length && <p className={s.muted}>{query ? "No record matches that." : "No maintenance records here yet."}</p>}</section>
        {wide && current && <Preview item={current} />}
      </div>
    </div>
  );
}
