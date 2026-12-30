"use client";

import { useState } from "react";
import { Check, ChevronLeft, ChevronRight, CirclePlus, Flag, LayoutGrid, Users, X } from "lucide-react";
import { Header, markOpened } from "../shared";
import { techniques } from "./techniques";
import s from "../Daymark.module.css";

const methods = techniques.project;
const projectTypes = ["Software", "Marketing", "Operations", "Construction", "Event", "Research", "Personal"];
const statuses = ["Planning", "Active", "On hold", "Completed"];
const priorities = ["Low", "Normal", "High", "Critical"];

const emptyProject = {
  title: "", outcome: "", projectType: "Software", method: "scrum", priority: "Normal", visibility: "Private",
  owner: "", stakeholders: "", team: "", startDate: "", endDate: "", budget: "", status: "Planning",
  successCriteria: "", constraints: "", risks: "", notes: "",
};

function Setup({ onClose, onCreate }) {
  const [step, setStep] = useState(0);
  const [project, setProject] = useState(emptyProject);
  const set = (key, value) => setProject((old) => ({ ...old, [key]: value }));
  const next = () => setStep((x) => Math.min(3, x + 1));
  const back = () => setStep((x) => Math.max(0, x - 1));
  const create = (event) => {
    event.preventDefault();
    if (!project.title.trim() || !project.outcome.trim()) return;
    onCreate(project);
  };
  const stepTitles = ["Foundation", "People", "Schedule & budget", "Success & risk"];

  return (
    <div className={s.projectModal} role="dialog" aria-modal="true" aria-labelledby="project-setup-title">
      <form onSubmit={create} className={`${s.glass} ${s.projectSetup}`}>
        <div className={s.setupTop}>
          <div><p className={s.eyebrow}>New project</p><h2 id="project-setup-title">Project setup</h2></div>
          <button type="button" className={s.icon} aria-label="Close setup" onClick={onClose}><X size={20} /></button>
        </div>
        <div className={s.setupSteps}>
          {stepTitles.map((name, i) => <button key={name} type="button" aria-current={step === i} onClick={() => setStep(i)}><span>{i + 1}</span>{name}</button>)}
        </div>

        {step === 0 && (
          <div className={s.setupGrid}>
            <label className={s.full}>Project name<input autoFocus required value={project.title} onChange={(e) => set("title", e.target.value)} placeholder="What are we building or delivering?" /></label>
            <label className={s.full}>Desired outcome<textarea required rows={3} value={project.outcome} onChange={(e) => set("outcome", e.target.value)} placeholder="What changes when this project succeeds?" /></label>
            <label>Project type<select value={project.projectType} onChange={(e) => set("projectType", e.target.value)}>{projectTypes.map((x) => <option key={x}>{x}</option>)}</select></label>
            <label>Delivery method<select value={project.method} onChange={(e) => set("method", e.target.value)}>{methods.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
            <label>Priority<select value={project.priority} onChange={(e) => set("priority", e.target.value)}>{priorities.map((x) => <option key={x}>{x}</option>)}</select></label>
            <label>Visibility<select value={project.visibility} onChange={(e) => set("visibility", e.target.value)}><option>Private</option><option>Team</option><option>Organization</option></select></label>
          </div>
        )}
        {step === 1 && (
          <div className={s.setupGrid}>
            <label className={s.full}>Project owner<input value={project.owner} onChange={(e) => set("owner", e.target.value)} placeholder="Who is accountable?" /></label>
            <label className={s.full}>Team members<textarea rows={2} value={project.team} onChange={(e) => set("team", e.target.value)} placeholder="Names or roles, separated by commas" /></label>
            <label className={s.full}>Stakeholders<textarea rows={2} value={project.stakeholders} onChange={(e) => set("stakeholders", e.target.value)} placeholder="Who needs updates or approval?" /></label>
          </div>
        )}
        {step === 2 && (
          <div className={s.setupGrid}>
            <label>Start date<input type="date" value={project.startDate} onChange={(e) => set("startDate", e.target.value)} /></label>
            <label>Target finish<input type="date" value={project.endDate} onChange={(e) => set("endDate", e.target.value)} /></label>
            <label>Budget / capacity<input value={project.budget} onChange={(e) => set("budget", e.target.value)} placeholder="e.g. 40 hours or $10,000" /></label>
            <label>Status<select value={project.status} onChange={(e) => set("status", e.target.value)}>{statuses.map((x) => <option key={x}>{x}</option>)}</select></label>
          </div>
        )}
        {step === 3 && (
          <div className={s.setupGrid}>
            <label className={s.full}>Success criteria<textarea rows={3} value={project.successCriteria} onChange={(e) => set("successCriteria", e.target.value)} placeholder="How will we measure success?" /></label>
            <label className={s.full}>Constraints<textarea rows={2} value={project.constraints} onChange={(e) => set("constraints", e.target.value)} placeholder="Deadline, compliance, budget, or resource limits" /></label>
            <label className={s.full}>Known risks<textarea rows={2} value={project.risks} onChange={(e) => set("risks", e.target.value)} placeholder="Risks, assumptions, and dependencies" /></label>
            <label className={s.full}>Notes<textarea rows={2} value={project.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Anything else the team should know" /></label>
          </div>
        )}
        <div className={s.setupActions}>
          <button type="button" className={s.danger} onClick={back} disabled={!step}><ChevronLeft size={18} /> Back</button>
          {step < 3 ? <button type="button" className={s.primary} onClick={next}>Next <ChevronRight size={18} /></button> :
            <button type="submit" className={s.primary}><Check size={18} /> Create project</button>}
        </div>
      </form>
    </div>
  );
}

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
              <div className={s.projectCardTop}><span>{methods.find((x) => x.id === task.technique)?.name ?? "Project"}</span><b>{task.status ?? "Planning"}</b></div>
              <h2>{task.title}</h2>
              <p>{task.outcome || "No desired outcome added yet."}</p>
              <div className={s.projectProgress}><i style={{ width: `${percent}%` }} /></div>
              <small>{percent}% · {task.owner || "No owner"} · {task.endDate ? `Finish ${task.endDate}` : "No target finish"}</small>
            </a>
          );
        })}
      </section>
      {!visible.length && <p className={s.empty}>No projects in this method yet. Start with a guided setup.</p>}
      {setup && <Setup onClose={() => setSetup(false)} onCreate={create} />}
    </>
  );
}
