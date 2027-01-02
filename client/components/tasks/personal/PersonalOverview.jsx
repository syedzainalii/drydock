"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Check, CirclePlus, Search } from "lucide-react";
import { Header, markOpened } from "../../shared";
import { fromKey } from "../../TaskHabitContext";
import { techniques } from "../techniques";
import s from "../projects/ProjectGoals.module.css";
import { previewStyle } from "../previewColors";

const methods = techniques.personal;
const days = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
const glyphs = {
  all: "M8 12h.01M20 8h.01M32 12h.01M14 22h.01M26 22h.01",
  eisenhower: "M6 6h28v20H6zM20 6v20M6 16h28",
  frog: "M7 21c4-12 22-12 26 0-5 7-21 7-26 0M12 14l3-5M28 14l-3-5M14 21h.01M26 21h.01",
  ivylee: "M7 8h26M7 16h20M7 24h26M33 8l-4-4M33 8l-4 4",
};
const Glyph = ({ id }) => <svg viewBox="0 0 40 32" aria-hidden="true"><path d={glyphs[id] ?? glyphs.all} /></svg>;
const read = (task, today) => {
  const done = task.subtasks.filter((x) => x.done).length;
  const total = task.subtasks.length;
  const percent = task.done ? 100 : total ? Math.round(done / total * 100) : 0;
  const due = task.due || task.ivyDay || "";
  const left = due ? days(today, due) : null;
  const tone = task.done ? "done" : left !== null && left < 0 ? "late" : left !== null && left <= 2 ? "behind" : "ok";
  const state = task.done ? "Complete" : left !== null && left < 0 ? "Overdue" : left !== null && left <= 2 ? "Due soon" : "Open";
  const reasons = task.done ? [] : [
    left !== null && left < 0 && `${-left} days overdue`,
    left !== null && left >= 0 && left <= 2 && `Due in ${left} days`,
    !task.category && "No category",
  ].filter(Boolean);
  return { task, done, total, percent, left, tone, state, reasons };
};
const sorts = {
  attention: ["Needs attention", (a, b) => b.reasons.length - a.reasons.length],
  progress: ["Most progress", (a, b) => b.percent - a.percent],
  name: ["Name", (a, b) => a.task.title.localeCompare(b.task.title)],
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
    <article className={s.preview} data-tone={tone} key={task.id} style={previewStyle(task.technique, task.category)}>
      <header><div className={s.ring} style={{ "--p": percent }} role="img" aria-label={`${percent}% complete`}><b>{percent}%</b></div><div><small>{methods.find((x) => x.id === task.technique)?.name ?? "Personal"} · {task.category}</small><h2>{task.title}</h2><em>{state}</em></div></header>
      <p className={s.outcome}>{task.notes || task.acceptance || "No notes added yet."}</p>
      <dl><div><dt>Steps done</dt><dd>{done}/{total}</dd></div><div><dt>{left !== null && left < 0 ? "Days over" : "Days left"}</dt><dd>{left === null ? "–" : Math.abs(left)}</dd></div><div><dt>Category</dt><dd>{task.category || "–"}</dd></div></dl>
      <ol className={s.steps}>{task.subtasks.slice(0, 5).map((x, i) => <li key={x.id} data-done={x.done} data-now={!x.done && i === task.subtasks.findIndex((y) => !y.done)}><i>{x.done ? <Check size={13} /> : i + 1}</i><span>{x.title}</span></li>)}</ol>
      {!task.subtasks.length && <p className={s.muted}>No steps yet. Open the task to add the first.</p>}
      {reasons.length > 0 && <ul className={s.flags}>{reasons.map((x) => <li key={x}>{x}</li>)}</ul>}
      <footer><span /><a href={`#${task.id}`} onClick={markOpened}>Open task <ArrowRight size={16} /></a></footer>
    </article>
  );
}
export default function PersonalOverview({ data, onNew, onOpen }) {
  const [method, setMethod] = useState("all");
  const [sort, setSort] = useState("attention");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState("");
  const wide = useWide();
  const all = data.tasks.filter((x) => x.space === "personal").map((x) => read(x, data.today));
  const shown = all.filter((x) => method === "all" || x.task.technique === method).filter((x) => x.task.title.toLowerCase().includes(query.trim().toLowerCase())).sort(sorts[sort][1]);
  const current = shown.find((x) => x.task.id === picked) ?? shown[0];
  const need = all.filter((x) => x.reasons.length).length;
  const choices = [{ id: "all", name: "Whole sky" }, ...methods];
  return (
    <div className={s.fleet}>
      <Header eyebrow={`${all.length} in your sky · ${need} need you`} title="Personal Tasks"><button type="button" className={s.launch} onClick={onNew}><CirclePlus size={18} /> New task</button></Header>
      <div className={s.methods} role="group" aria-label="Personal task method">{choices.map((x) => {
        const count = x.id === "all" ? all.length : all.filter((y) => y.task.technique === x.id).length;
        return <button key={x.id} type="button" aria-pressed={method === x.id} data-empty={!count} onClick={() => (x.id === "all" ? setMethod("all") : onOpen(x.id))}><Glyph id={x.id} /><b>{count}</b><span>{x.name}</span></button>;
      })}</div>
      {method !== "all" && <p className={s.muted}>{methods.find((x) => x.id === method)?.hint}</p>}
      <div className={s.deck}>
        <section className={s.log}><div className={s.tools}><label><Search size={15} /><input aria-label="Search personal tasks" placeholder="Search tasks" value={query} onChange={(e) => setQuery(e.target.value)} /></label><select aria-label="Sort personal tasks" value={sort} onChange={(e) => setSort(e.target.value)}>{Object.entries(sorts).map(([id, [name]]) => <option key={id} value={id}>{name}</option>)}</select></div><ul>{shown.map((item) => {
          const on = item === current;
          return <li key={item.task.id}><button type="button" className={s.row} aria-pressed={on} data-tone={item.tone} onClick={() => setPicked(item.task.id)}><Glyph id={item.task.technique} /><span><b>{item.task.title}</b><small>{item.reasons[0] ?? item.state}</small><i><u style={{ width: `${item.percent}%` }} /></i></span><em>{item.percent}%</em></button>{!wide && on && <Preview item={item} />}</li>;
        })}</ul>{!shown.length && <p className={s.muted}>{query ? "No task matches that." : "No personal tasks here yet."}</p>}</section>
        {wide && current && <Preview item={current} />}
      </div>
    </div>
  );
}
