"use client";

import { useState } from "react";
import { CalendarDays, Check, ChevronLeft, CircleDot, ClipboardList, FileText, Plus, ShieldAlert, Users } from "lucide-react";
import { Header, Porthole } from "../shared";
import { techniques } from "./techniques";
import s from "../Daymark.module.css";

const tabs = [
  ["overview", "Overview", CircleDot], ["plan", "Plan", ClipboardList], ["timeline", "Timeline", CalendarDays],
  ["team", "Team", Users], ["risks", "Risks", ShieldAlert], ["raci", "RACI", Check], ["notes", "Notes", FileText],
];

export default function ProjectWorkspace({ task, data, close }) {
  const [tab, setTab] = useState("overview");
  const [step, setStep] = useState("");
  const done = task.subtasks.filter((x) => x.done).length;
  const percent = task.done ? 100 : task.subtasks.length ? Math.round(done / task.subtasks.length * 100) : 0;
  const method = techniques.project.find((x) => x.id === task.technique)?.name ?? "Project";
  const team = (task.team || "").split(",").map((x) => x.trim()).filter(Boolean);
  const stakeholders = (task.stakeholders || "").split(",").map((x) => x.trim()).filter(Boolean);
  const addStep = (event) => {
    event.preventDefault();
    if (!step.trim()) return;
    data.addSubtask(task.id, step);
    setStep("");
  };
  const current = tabs.find((x) => x[0] === tab);

  return (
    <>
      <button type="button" className={s.back} onClick={close}><ChevronLeft size={18} /> All projects</button>
      <Header eyebrow={`${method} · ${task.category}`} title={task.title}>
        <Porthole done={done} total={task.subtasks.length || 1} />
      </Header>
      <div className={s.projectTabs} role="tablist">
        {tabs.map(([id, name, Icon]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}><Icon size={17} />{name}</button>)}
      </div>
      <section className={s.projectWorkspace}>
        {tab === "overview" && (
          <>
            <div className={s.projectHero}><span>{task.status ?? "Planning"}</span><b>{task.priority ?? "Normal"} priority</b><small>{task.visibility ?? "Private"} · {task.projectType ?? task.category}</small></div>
            <div className={s.projectDetailGrid}>
              <div className={s.glass}><h2>Desired outcome</h2><p>{task.outcome || "No desired outcome added."}</p></div>
              <div className={s.glass}><h2>Success criteria</h2><p>{task.successCriteria || "No success criteria added."}</p></div>
              <div className={s.glass}><h2>Schedule</h2><p>{task.startDate || "No start"} → {task.endDate || "No target finish"}</p></div>
              <div className={s.glass}><h2>Budget / capacity</h2><p>{task.budget || "Not set"}</p></div>
              <div className={s.glass}><h2>Constraints</h2><p>{task.constraints || "No constraints added."}</p></div>
              <div className={s.glass}><h2>Owner</h2><p>{task.owner || "No owner assigned."}</p></div>
            </div>
          </>
        )}
        {tab === "plan" && (
          <>
            <form onSubmit={addStep} className={s.row}><input aria-label="Plan step" placeholder="Add a milestone or work item…" value={step} onChange={(e) => setStep(e.target.value)} /><button type="submit" className={s.primary}><Plus size={18} /> Add</button></form>
            <div className={s.planList}>
              {task.subtasks.map((x, i) => <button key={x.id} type="button" aria-pressed={x.done} onClick={() => data.toggleSubtask(task.id, x.id)}><span>{i + 1}</span><b>{x.title}</b><Check size={18} /></button>)}
            </div>
            {!task.subtasks.length && <p className={s.empty}>Add milestones or work items to build the delivery plan.</p>}
          </>
        )}
        {tab === "timeline" && (
          <div className={s.timeline}>
            <div><span>Start</span><b>{task.startDate || "Not set"}</b></div>
            {task.subtasks.map((x, i) => <div key={x.id} data-done={x.done}><span>Milestone {i + 1}</span><b>{x.title}</b><small>{x.done ? "Complete" : "Pending"}</small></div>)}
            <div><span>Target finish</span><b>{task.endDate || "Not set"}</b></div>
          </div>
        )}
        {tab === "team" && (
          <div className={s.projectDetailGrid}>
            <div className={s.glass}><h2>Owner</h2><p>{task.owner || "No owner assigned."}</p></div>
            <div className={s.glass}><h2>Team</h2><p>{team.length ? team.join(" · ") : "No team members added."}</p></div>
            <div className={s.glass}><h2>Stakeholders</h2><p>{stakeholders.length ? stakeholders.join(" · ") : "No stakeholders added."}</p></div>
          </div>
        )}
        {tab === "risks" && (
          <div className={s.projectDetailGrid}>
            <div className={s.glass}><h2>Known risks</h2><p>{task.risks || "No risks added."}</p></div>
            <div className={s.glass}><h2>Constraints</h2><p>{task.constraints || "No constraints added."}</p></div>
          </div>
        )}
        {tab === "raci" && (
          <div className={s.raciWrap}>
            <table className={s.raci}>
              <thead><tr><th>Work / decision</th><th>Responsible</th><th>Accountable</th><th>Consulted</th><th>Informed</th></tr></thead>
              <tbody>
                {["Plan & scope", "Execute work", "Review & approve", "Release / handoff"].map((x) => <tr key={x}><th>{x}</th><td>{team.join(", ") || "Team"}</td><td>{task.owner || "Owner"}</td><td>{stakeholders.join(", ") || "Stakeholders"}</td><td>{task.visibility === "Organization" ? "Organization" : "Team"}</td></tr>)}
              </tbody>
            </table>
            <p className={s.hint}>The initial RACI is generated from the setup information.</p>
          </div>
        )}
        {tab === "notes" && <div className={s.glass}><h2>Project notes</h2><p>{task.notes || "No notes added."}</p></div>}
      </section>
      <p className={s.hint}>{current?.[1]} · {percent}% complete · {task.subtasks.length} plan items</p>
    </>
  );
}
