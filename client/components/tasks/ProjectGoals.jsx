"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { AlertTriangle, ArrowRight, CirclePlus, Sailboat, Search } from "lucide-react";
import { Header, markOpened } from "../shared";
import { fromKey } from "../TaskHabitContext";
import { techniques } from "./techniques";
import s from "./ProjectGoals.module.css";

const methods = techniques.project;
const ProjectForm = dynamic(() => import("./ProjectForm"), { ssr: false });

const days = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
const methodName = (id) => methods.find((x) => x.id === id)?.name ?? "Project";
const people = (text) => String(text || "").split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);
const initials = (name) => name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

// Everything a card needs to know about one project.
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
  const next = task.subtasks.find((x) => !x.done)?.title;
  return { task, done, percent, left, expected, tone, state, reasons, next, finished };
}

const sorts = {
  attention: ["Needs attention", (a, b) => b.reasons.length - a.reasons.length],
  finish: ["Finishing soonest", (a, b) => (a.left ?? 1e9) - (b.left ?? 1e9)],
  progress: ["Most progress", (a, b) => b.percent - a.percent],
};

export default function ProjectGoals({ data }) {
  const [method, setMethod] = useState("all");
  const [sort, setSort] = useState("attention");
  const [query, setQuery] = useState("");
  const [setup, setSetup] = useState(false);
  const all = data.tasks.filter((t) => t.space === "project").map((t) => read(t, data.today));
  const used = methods.filter((m) => all.some((p) => p.task.technique === m.id));
  const shown = all
    .filter((p) => method === "all" || p.task.technique === method)
    .filter((p) => p.task.title.toLowerCase().includes(query.trim().toLowerCase()))
    .sort(sorts[sort][1]);
  const flagged = all.filter((p) => p.reasons.length);
  const average = all.length ? Math.round(all.reduce((n, p) => n + p.percent, 0) / all.length) : 0;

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
      <Header eyebrow="Your fleet" title="Project Goals">
        <button type="button" className={s.launch} onClick={() => setSetup(true)}><CirclePlus size={18} /> New project</button>
      </Header>

      <section className={s.summary}>
        <div className={s.dial} style={{ "--p": average }}><b>{average}%</b></div>
        <p>
          <b>{all.length} {all.length === 1 ? "project" : "projects"} at sea</b>
          <span>{all.filter((p) => p.finished).length} arrived · {flagged.length} need you</span>
        </p>
        <div className={s.signals}>
          {flagged.slice(0, 3).map((p) => (
            <a key={p.task.id} href={`#${p.task.id}`} onClick={markOpened}>
              <AlertTriangle size={15} />
              <span><b>{p.task.title}</b><small>{p.reasons[0]}</small></span>
              <ArrowRight size={14} />
            </a>
          ))}
          {!flagged.length && all.length > 0 && <p>Calm seas. Nothing needs you right now.</p>}
        </div>
      </section>

      {all.length > 0 && (
        <div className={s.tools}>
          <div className={s.filters} role="group" aria-label="Delivery method">
            <button type="button" aria-pressed={method === "all"} onClick={() => setMethod("all")}>All <em>{all.length}</em></button>
            {used.map((m) => (
              <button key={m.id} type="button" aria-pressed={method === m.id} onClick={() => setMethod(m.id)}>
                {m.name} <em>{all.filter((p) => p.task.technique === m.id).length}</em>
              </button>
            ))}
          </div>
          <label className={s.search}><Search size={15} /><input aria-label="Search projects" placeholder="Search projects" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
          <select aria-label="Sort projects" value={sort} onChange={(e) => setSort(e.target.value)}>
            {Object.entries(sorts).map(([id, [name]]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </div>
      )}

      <ul className={s.voyages}>
        {shown.map(({ task, done, percent, left, expected, tone, state, next }) => {
          const crew = [...new Set([...people(task.owner), ...people(task.team)])];
          return (
            <li key={task.id}>
              <a href={`#${task.id}`} onClick={markOpened} data-tone={tone}>
                <div className={s.top}>
                  <small>{methodName(task.technique)} · {task.category}{task.demo ? " · Demo" : ""}</small>
                  <em>{state}</em>
                </div>
                <h2>{task.title}</h2>
                <p>{task.outcome || "No desired outcome added yet."}</p>
                <div className={s.route} role="img" aria-label={`${percent}% complete`}>
                  <i style={{ width: `${percent}%` }} />
                  {expected !== null && percent < 100 && <u style={{ left: `${expected}%` }} title="Where you should be today" />}
                  <span style={{ left: `${percent}%` }}><Sailboat size={18} /></span>
                </div>
                <div className={s.facts}>
                  <span><b>{done}/{task.subtasks.length}</b> objectives</span>
                  <span>{left === null ? "No finish date" : left < 0 ? <><b>{-left}</b> days over</> : <><b>{left}</b> days left</>}</span>
                  <div className={s.crew}>
                    {crew.slice(0, 4).map((name) => <i key={name} title={name}>{initials(name)}</i>)}
                    {crew.length > 4 && <i>+{crew.length - 4}</i>}
                  </div>
                </div>
                <div className={s.next}><span>{next ? `Next: ${next}` : "Nothing left to do"}</span><ArrowRight size={15} /></div>
              </a>
            </li>
          );
        })}
        <li>
          <button type="button" className={s.blank} onClick={() => setSetup(true)}>
            <CirclePlus size={30} />
            <b>{all.length ? "Start another voyage" : "Start your first project"}</b>
            <span>A guided setup in five short steps</span>
          </button>
        </li>
      </ul>
      {all.length > 0 && !shown.length && <p className={s.none}>No project matches that.</p>}
      {setup && <ProjectForm mode="create" onClose={() => setSetup(false)} onSave={create} />}
    </div>
  );
}