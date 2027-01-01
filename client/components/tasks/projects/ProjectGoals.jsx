"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowRight, Check, CirclePlus, Search } from "lucide-react";
import { Header, markOpened } from "../../shared";
import { fromKey } from "../../TaskHabitContext";
import { techniques } from "../techniques";
import s from "./ProjectGoals.module.css";
import { previewStyle } from "../previewColors";

const methods = techniques.project;
const ProjectForm = dynamic(() => import("./ProjectForm"), { ssr: false });

const days = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
const methodName = (id) => methods.find((x) => x.id === id)?.name ?? "Project";
const people = (text) => String(text || "").split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);
const initials = (name) => name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

// A tiny drawing of how each method moves.
const glyphs = {
  all: "M8 12h.01M20 8h.01M32 12h.01M14 22h.01M26 22h.01",
  waterfall: "M5 7h10v8h10v8h11",
  scrum: "M29 11a11 11 0 1 0 2 9M30 5v7h-7",
  apf: "M20 16a3 3 0 1 1 4-3 7 7 0 1 1-10-1 11 11 0 1 1 3 15",
  cpm: "M7 22 18 9l9 13 7-10M7 22h.01M18 9h.01M27 22h.01M34 12h.01",
  kanban: "M8 6v20M20 6v13M32 6v8",
};
const Glyph = ({ id }) => (
  <svg viewBox="0 0 40 32" aria-hidden="true"><path d={glyphs[id] ?? glyphs.all} /></svg>
);

// Everything the page needs to know about one project.
function read(task, today) {
  const done = task.subtasks.filter((x) => x.done).length;
  const percent = task.done ? 100 : task.subtasks.length ? Math.round((done / task.subtasks.length) * 100) : 0;
  const left = task.endDate ? days(today, task.endDate) : null;
  const span = task.startDate && task.endDate ? Math.max(1, days(task.startDate, task.endDate)) : null;
  const expected = span ? Math.max(0, Math.min(100, (days(task.startDate, today) / span) * 100)) : null;
  const serious = (task.riskList ?? []).filter((r) => !r.closed && r.chance * r.impact >= 6).length;
  const finished = percent === 100;
  const tone = finished ? "done" : left !== null && left < 0 ? "late" : expected !== null && percent + 10 < expected ? "behind" : "ok";
  const state = { done: "Arrived", late: "Overdue", behind: "Behind", ok: expected === null ? "No dates yet" : "On course" }[tone];
  const reasons = finished ? [] : [
    tone === "late" && `${-left} days past finish`,
    tone === "behind" && "Behind schedule",
    serious > 0 && `${serious} serious ${serious === 1 ? "risk" : "risks"}`,
    !task.owner && "No owner",
    !task.subtasks.length && "No objectives yet",
  ].filter(Boolean);
  return { task, done, percent, left, expected, tone, state, reasons };
}

const sorts = {
  attention: ["Needs attention", (a, b) => b.reasons.length - a.reasons.length],
  finish: ["Finishing soonest", (a, b) => (a.left ?? 1e9) - (b.left ?? 1e9)],
  progress: ["Most progress", (a, b) => b.percent - a.percent],
};

// The project's work, drawn the way its method runs.
function Shape({ task }) {
  const items = task.subtasks;
  if (!items.length) return <p className={s.muted}>No objectives yet. Open the project to add the first.</p>;

  if (task.technique === "scrum" || task.technique === "kanban") {
    const columns = [
      ["To do", items.filter((x) => !x.done && x.status !== "doing" && x.status !== "review")],
      ["Doing", items.filter((x) => !x.done && (x.status === "doing" || x.status === "review"))],
      ["Done", items.filter((x) => x.done)],
    ];
    return (
      <div className={s.board}>
        {columns.map(([name, list]) => (
          <div key={name}>
            <small>{name} · {list.length}</small>
            {list.slice(0, 3).map((x) => <span key={x.id}>{x.title}</span>)}
            {list.length > 3 && <em>+{list.length - 3} more</em>}
          </div>
        ))}
      </div>
    );
  }

  const first = items.findIndex((x) => !x.done);
  const from = Math.max(0, Math.min(items.length - 5, first - 1));
  const steps = task.technique === "waterfall";
  return (
    <ol className={steps ? s.steps : s.chain}>
      {items.slice(from, from + 5).map((x, i) => (
        <li key={x.id} data-done={x.done} data-now={from + i === first} style={steps ? { "--i": i } : undefined}>
          <i>{x.done ? <Check size={13} /> : from + i + 1}</i><span>{x.title}</span>
        </li>
      ))}
    </ol>
  );
}

function Preview({ project }) {
  const { task, done, percent, left, expected, tone, state, reasons } = project;
  const crew = [...new Set([...people(task.owner), ...people(task.team)])];
  return (
    <article className={s.preview} data-tone={tone} key={task.id} style={previewStyle(task.technique, task.projectType ?? task.category)}>
      <header>
        <div className={s.ring} style={{ "--p": percent }} role="img" aria-label={`${percent}% complete`}><b>{percent}%</b></div>
        <div>
          <small>{methodName(task.technique)} · {task.category}{task.demo ? " · Demo" : ""}</small>
          <h2>{task.title}</h2>
          <em>{state}</em>
        </div>
      </header>
      <p className={s.outcome}>{task.outcome || "No desired outcome added yet."}</p>

      <dl>
        <div><dt>Objectives</dt><dd>{done}/{task.subtasks.length}</dd></div>
        <div><dt>{left !== null && left < 0 ? "Days over" : "Days left"}</dt><dd>{left === null ? "–" : Math.abs(left)}</dd></div>
        <div><dt>Planned by now</dt><dd>{expected === null ? "–" : `${Math.round(expected)}%`}</dd></div>
      </dl>

      <Shape task={task} />

      {reasons.length > 0 && <ul className={s.flags}>{reasons.map((r) => <li key={r}>{r}</li>)}</ul>}
      <footer>
        <div className={s.crew}>
          {crew.slice(0, 5).map((name) => <i key={name} title={name}>{initials(name)}</i>)}
          {crew.length > 5 && <i>+{crew.length - 5}</i>}
        </div>
        <a href={`#${task.id}`} onClick={markOpened}>Open project <ArrowRight size={16} /></a>
      </footer>
    </article>
  );
}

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

export default function ProjectGoals({ data }) {
  const [method, setMethod] = useState("all");
  const [sort, setSort] = useState("attention");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState("");
  const [setup, setSetup] = useState(false);
  const wide = useWide();
  const all = data.tasks.filter((t) => t.space === "project").map((t) => read(t, data.today));
  const shown = all
    .filter((p) => method === "all" || p.task.technique === method)
    .filter((p) => p.task.title.toLowerCase().includes(query.trim().toLowerCase()))
    .sort(sorts[sort][1]);
  const current = shown.find((p) => p.task.id === picked) ?? shown[0];
  const need = all.filter((p) => p.reasons.length).length;
  const choices = [{ id: "all", name: "Whole fleet" }, ...methods];

  const create = (project) => {
    data.addTask({
      title: project.title, category: project.projectType, time: "Anytime", space: "project",
      technique: project.method, raci: Boolean(project.team), ...project,
    });
    setSetup(false);
    setMethod("all");
  };

  return (
    <div className={s.fleet}>
      <Header eyebrow={`${all.length} at sea · ${need} need you`} title="Project Goals">
        <button type="button" className={s.launch} onClick={() => setSetup(true)}><CirclePlus size={18} /> New project</button>
      </Header>

      <div className={s.methods} role="group" aria-label="Delivery method">
        {choices.map((m) => {
          const count = m.id === "all" ? all.length : all.filter((p) => p.task.technique === m.id).length;
          return (
            <button key={m.id} type="button" aria-pressed={method === m.id} data-empty={!count} onClick={() => setMethod(m.id)}>
              <Glyph id={m.id} />
              <b>{count}</b>
              <span>{m.name}</span>
            </button>
          );
        })}
      </div>
      {method !== "all" && <p className={s.muted}>{methods.find((m) => m.id === method)?.hint}</p>}

      <div className={s.deck}>
        <section className={s.log}>
          <div className={s.tools}>
            <label><Search size={15} /><input aria-label="Search projects" placeholder="Search projects" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
            <select aria-label="Sort projects" value={sort} onChange={(e) => setSort(e.target.value)}>
              {Object.entries(sorts).map(([id, [name]]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </div>
          <ul>
            {shown.map((p) => {
              const on = p === current;
              return (
                <li key={p.task.id}>
                  <button type="button" className={s.row} aria-pressed={on} data-tone={p.tone} onClick={() => setPicked(p.task.id)}>
                    <Glyph id={p.task.technique} />
                    <span>
                      <b>{p.task.title}</b>
                      <small>{p.reasons[0] ?? p.state}</small>
                      <i><u style={{ width: `${p.percent}%` }} /></i>
                    </span>
                    <em>{p.percent}%</em>
                  </button>
                  {!wide && on && <Preview project={p} />}
                </li>
              );
            })}
          </ul>
          {!shown.length && (
            <p className={s.muted}>{query ? "No project matches that." : "No projects here yet."}</p>
          )}
        </section>
        {wide && current && <Preview project={current} />}
      </div>
      {setup && <ProjectForm mode="create" onClose={() => setSetup(false)} onSave={create} />}
    </div>
  );
}