"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Check, CirclePlus, Flag, LayoutGrid, Users } from "lucide-react";
import { Header, markOpened } from "../shared";
import { techniques } from "./techniques";
import s from "../Daymark.module.css";

const methods = techniques.project;
const ProjectForm = dynamic(() => import("./ProjectForm"), { ssr: false });
export default function ProjectGoals({ data }) {
  const [method, setMethod] = useState("all");
  const [setup, setSetup] = useState(false);
  const projects = data.tasks.filter((t) => t.space === "project");
  const visible = method === "all" ? projects : projects.filter((t) => t.technique === method);
  const active = projects.filter((t) => t.status === "Active").length;
  const complete = projects.filter((t) => t.done).length;
  const create = (project) => {
    data.addTask({
      title: project.title, category: project.projectType, time: "Anytime", space: "project",
      technique: project.method, raci: Boolean(project.team), ...project,
    });
    setSetup(false);
    setMethod(project.method);
  };

  return (
    <>
      <Header eyebrow="Long voyages" title="Project Goals">
        <button type="button" className={s.primary} onClick={() => setSetup(true)}><CirclePlus size={18} /> New project</button>
      </Header>
      <div className={s.projectStats}>
        <div className={s.glass}><LayoutGrid size={20} /><b>{projects.length}</b><span>Projects</span></div>
        <div className={s.glass}><Flag size={20} /><b>{active}</b><span>Active</span></div>
        <div className={s.glass}><Check size={20} /><b>{complete}</b><span>Completed</span></div>
        <div className={s.glass}><Users size={20} /><b>{projects.filter((t) => t.team).length}</b><span>Team projects</span></div>
      </div>
      <div className={s.chips} role="tablist" aria-label="Delivery method">
        <button type="button" role="tab" aria-selected={method === "all"} onClick={() => setMethod("all")}>All methods</button>
        {methods.map((x) => <button key={x.id} type="button" role="tab" aria-selected={method === x.id} onClick={() => setMethod(x.id)}>{x.name}</button>)}
      </div>
      <p className={s.hint}>{method === "all" ? "Choose a delivery method to focus the project portfolio." : methods.find((x) => x.id === method)?.hint}</p>
      <section className={s.projectGrid}>
        {visible.map((task) => {
          const done = task.subtasks.filter((x) => x.done).length;
          const percent = task.done ? 100 : task.subtasks.length ? Math.round(done / task.subtasks.length * 100) : 0;
          return (
            <a key={task.id} href={`#${task.id}`} onClick={markOpened} className={s.projectCard}>
              <div className={s.projectCardTop}><span>{methods.find((x) => x.id === task.technique)?.name ?? "Project"}</span><b>{task.demo ? "Demo · " : ""}{task.status ?? "Planning"}</b></div>
              <h2>{task.title}</h2>
              <p>{task.outcome || "No desired outcome added yet."}</p>
              <div className={s.projectProgress}><i style={{ width: `${percent}%` }} /></div>
              <small>{percent}% · {task.owner || "No owner"} · {task.endDate ? `Finish ${task.endDate}` : "No target finish"}</small>
            </a>
          );
        })}
      </section>
      {!visible.length && <p className={s.empty}>No projects in this method yet. Start with a guided setup.</p>}
      {setup && <ProjectForm mode="create" onClose={() => setSetup(false)} onSave={create} />}
    </>
  );
}
