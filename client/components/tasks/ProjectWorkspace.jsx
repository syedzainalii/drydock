"use client";

import { useState } from "react";
import { CalendarDays, Check, ChevronLeft, CircleDot, ClipboardList, FileText, Pencil, ShieldAlert, Users } from "lucide-react";
import { Header, Porthole } from "../shared";
import { techniques } from "./techniques";
import WaterfallPassage from "./WaterfallPassage";
import { Notes, Overview, Plan, Timeline } from "./ProjectTabs";
import { Raci, Team } from "./TeamRaci";
import { Risks } from "./RiskRegister";
import ProjectForm, { normalizeProject } from "./ProjectForm";
import s from "../Daymark.module.css";

const tabs = [
  ["overview", "Overview", CircleDot], ["method", "Method", ClipboardList], ["plan", "Plan", ClipboardList], ["timeline", "Timeline", CalendarDays],
  ["team", "Team", Users], ["risks", "Risks", ShieldAlert], ["raci", "RACI", Check], ["notes", "Notes", FileText],
];

export default function ProjectWorkspace({ task, data, close }) {
  const [tab, setTab] = useState("overview");
  const [edit, setEdit] = useState(false);
  const done = task.subtasks.filter((x) => x.done).length;
  const percent = task.done ? 100 : task.subtasks.length ? Math.round(done / task.subtasks.length * 100) : 0;
  const method = techniques.project.find((x) => x.id === task.technique)?.name ?? "Project";
  const current = tabs.find((x) => x[0] === tab);
  const config = task.methodConfig ?? {};
  const kanbanColumns = (config.flowColumns || "Backlog, Ready, In progress, Review, Done").split(",").map((x) => x.trim()).filter(Boolean);
  const existingPhases = task.waterfall?.phases?.map((x) => x.name) ?? null;
  const saveEdit = (project, phaseEntries) => {
    const initial = normalizeProject(task, existingPhases);
    const fields = ["title", "outcome", "projectType", "priority", "visibility", "owner", "stakeholders", "team",
      "startDate", "endDate", "budget", "capacity", "economicBuffer", "timeBuffer", "status",
      "successCriteria", "constraints", "risks", "notes", "raciData"];
    const change = {};
    const history = [];
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    fields.forEach((field) => {
      if (!same(initial[field], project[field])) {
        change[field] = project[field];
        history.push({ field, old: initial[field], new: project[field] });
      }
    });
    if (initial.projectType !== project.projectType) {
      change.category = project.projectType;
      history.push({ field: "category", old: task.category ?? "", new: project.projectType });
    }
    if (initial.team !== project.team) change.raci = Boolean(project.team);
    const configKeys = new Set([...Object.keys(initial.methodConfig), ...Object.keys(project.methodConfig)]);
    configKeys.forEach((key) => {
      if (!same(initial.methodConfig[key], project.methodConfig[key])) {
        history.push({ field: `methodConfig.${key}`, old: initial.methodConfig[key], new: project.methodConfig[key] });
      }
    });
    if (!same(initial.methodConfig, project.methodConfig)) change.methodConfig = project.methodConfig;

    const savedEntries = phaseEntries ?? project.methodConfig.phases.split(",").map((name) => ({
      name: name.trim(), oldIndex: null,
    })).filter((entry) => entry.name);
    const savedNames = savedEntries.map((entry) => entry.name);
    const currentNames = task.waterfall?.phases?.map((x) => x.name) ?? [];
    const phaseChanged = savedEntries.length !== currentNames.length ||
      savedEntries.some((entry, i) =>
        entry.oldIndex !== i || entry.name !== currentNames[entry.oldIndex ?? i]);
    if (existingPhases !== null && phaseChanged) {
      const oldIndices = savedEntries.filter((entry) => entry.oldIndex !== null).map((entry) => entry.oldIndex);
      const remainingOld = oldIndices.filter((index, i) => oldIndices.indexOf(index) === i);
      const nextFor = (oldIndex) => {
        const next = remainingOld.find((index) => index > oldIndex);
        const previous = [...remainingOld].reverse().find((index) => index < oldIndex);
        return next ?? previous ?? 0;
      };
      const oldToNew = new Map();
      remainingOld.forEach((oldIndex, newIndex) => oldToNew.set(oldIndex, newIndex));
      const mapOldIndex = (oldIndex) => oldToNew.get(oldIndex) ?? oldToNew.get(nextFor(oldIndex)) ?? 0;
      const phases = savedEntries.map((entry, newIndex) => {
        if (entry.oldIndex !== null) return { ...task.waterfall.phases[entry.oldIndex], name: entry.name };
        return { name: entry.name, due: "", approver: "", passedOn: null,
          checks: [{ text: "Deliverable reviewed", done: false }] };
      });
      const links = Object.fromEntries(Object.entries(task.waterfall.links ?? {})
        .map(([item, oldIndex]) => [item, mapOldIndex(Number(oldIndex))]));
      const current = mapOldIndex(task.waterfall.current ?? 0);
      change.waterfall = { ...task.waterfall, phases, links, current };
      change.methodConfig = { ...project.methodConfig, phases: savedNames.join(", ") };
      savedEntries.forEach((entry) => {
        if (entry.oldIndex !== null && entry.name !== currentNames[entry.oldIndex])
          history.push({ field: `waterfall.phases[${entry.oldIndex}].name`, old: currentNames[entry.oldIndex], new: entry.name });
        if (entry.oldIndex === null)
          history.push({ field: "waterfall.phases.add", old: null, new: entry.name });
      });
      currentNames.forEach((name, oldIndex) => {
        if (!oldIndices.includes(oldIndex))
          history.push({ field: `waterfall.phases[${oldIndex}].delete`, old: name, new: null });
      });
    }
    if (history.length) {
      change.editHistory = [
        ...(task.editHistory ?? []),
        { at: new Date().toISOString(), changes: history },
      ];
      data.updateProject(task.id, change);
    }
    setEdit(false);
  };

  return (
    <>
      <button type="button" className={s.back} onClick={close}><ChevronLeft size={18} /> All projects</button>
      <Header eyebrow={`${task.demo ? "Demo project · " : ""}${method} · ${task.category}`} title={task.title}>
        <div className={s.workspaceHeaderActions}>
          <button type="button" className={s.primary} onClick={() => setEdit(true)}><Pencil size={18} /> Edit project</button>
          <Porthole done={done} total={task.subtasks.length || 1} />
        </div>
      </Header>
      <div className={s.projectTabs} role="tablist">
        {tabs.map(([id, name, Icon]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}><Icon size={17} />{name}</button>)}
      </div>
      <section className={s.projectWorkspace}>
        {tab === "overview" && <Overview task={task} data={data} go={setTab} />}
        {tab === "method" && task.technique === "waterfall" && (
          <WaterfallPassage key={task.id} task={task} data={data} />
        )}
        {tab === "method" && task.technique === "scrum" && (
          <div className={s.methodView}>
            <div className={s.methodLead}><b>Sprint command center</b><p>Keep the sprint goal visible, protect the backlog, and end with a review and retrospective.</p></div>
            <div className={s.scrumGrid}><div className={s.glass}><h2>Sprint goal</h2><p>{config.sprintGoal || "No sprint goal added."}</p></div><div className={s.glass}><h2>Sprint length</h2><p>{config.sprintLength || "2 weeks"}</p></div><div className={s.glass}><h2>Product owner</h2><p>{config.productOwner || task.owner || "Not assigned"}</p></div><div className={s.glass}><h2>Scrum master</h2><p>{config.scrumMaster || "Not assigned"}</p></div></div>
            <div className={s.glass}><h2>Definition of done</h2><p>{config.definitionOfDone || "No definition of done added."}</p></div>
            <div className={s.planList}>{task.subtasks.map((x, i) => <button key={x.id} type="button" aria-pressed={x.done} onClick={() => data.toggleSubtask(task.id, x.id)}><span>{i + 1}</span><b>{x.title}</b><Check size={18} /></button>)}</div>
          </div>
        )}
        {tab === "method" && task.technique === "apf" && (
          <div className={s.methodView}>
            <div className={s.methodLead}><b>Adaptive cycle</b><p>Test a hypothesis, capture evidence, and decide whether to continue, change, or stop.</p></div>
            <div className={s.cycleGrid}><div className={s.glass}><h2>Hypothesis</h2><p>{config.hypothesis || "No hypothesis added."}</p></div><div className={s.glass}><h2>Experiment</h2><p>{config.experiment || "No experiment added."}</p></div><div className={s.glass}><h2>Learning goal</h2><p>{config.learningGoal || "No learning goal added."}</p></div><div className={s.glass}><h2>Decision gate</h2><p>{config.decisionGate || "No decision gate added."}</p></div></div>
            <div className={s.methodSignal}><b>{config.cycleLength || "2 weeks"} cycle</b><span>Evidence → Learn → Decide → Adapt</span></div>
          </div>
        )}
        {tab === "method" && task.technique === "cpm" && (
          <div className={s.methodView}>
            <div className={s.methodLead}><b>Critical-path schedule</b><p>Protect the longest dependency chain. Changes to critical work immediately affect the finish date.</p></div>
            <div className={s.projectDetailGrid}><div className={s.glass}><h2>Deadline</h2><p>{config.deadline || task.endDate || "Not set"}</p></div><div className={s.glass}><h2>Float / buffer</h2><p>{config.float || "Not set"}</p></div><div className={s.glass}><h2>Critical milestone</h2><p>{config.criticalMilestone || "Not set"}</p></div><div className={s.glass}><h2>Schedule basis</h2><p>{config.scheduleBasis || "Not set"}</p></div></div>
            <div className={s.glass}><h2>Dependencies</h2><p>{config.dependencies || "No dependency chain added."}</p></div>
            <div className={s.timeline}>{task.subtasks.map((x, i) => <div key={x.id} data-done={x.done}><span>Dependency {i + 1}</span><b>{x.title}</b><small>{x.done ? "Complete" : "Critical-path work"}</small></div>)}</div>
          </div>
        )}
        {tab === "method" && task.technique === "kanban" && (
          <div className={s.methodView}>
            <div className={s.methodLead}><b>Flow board</b><p>Limit work in progress, expose bottlenecks, and improve cycle time continuously.</p></div>
            <div className={s.flowStats}><div><b>{config.wipLimit || "3"}</b><span>WIP limit</span></div><div><b>{config.cycleTimeGoal || "Not set"}</b><span>Cycle-time goal</span></div><div><b>{config.cadence || "Weekly"}</b><span>Review cadence</span></div></div>
            <div className={s.flowColumns}>{kanbanColumns.map((name) => <div key={name}><b>{name}</b>{task.subtasks.map((x) => <button key={x.id} type="button" onClick={() => data.toggleSubtask(task.id, x.id)}>{x.title}</button>)}</div>)}</div>
            <div className={s.glass}><h2>Known bottleneck</h2><p>{config.bottleneck || "No bottleneck identified."}</p></div>
          </div>
        )}
        {tab === "plan" && <Plan task={task} data={data} />}
        {tab === "timeline" && <Timeline task={task} data={data} />}
        {tab === "team" && <Team task={task} data={data} />}
        {tab === "risks" && <Risks task={task} data={data} />}
        {tab === "raci" && <Raci task={task} data={data} />}
        {tab === "notes" && <Notes task={task} data={data} onEdit={() => setEdit(true)} />}
      </section>
      <p className={s.hint}>{current?.[1]} · {percent}% complete · {task.subtasks.length} plan items</p>
      {edit && <ProjectForm
        mode="edit"
        initialProject={task}
        editWaterfall={existingPhases !== null ? { existingPhases } : null}
        onSave={saveEdit}
        onClose={() => setEdit(false)}
      />}
    </>
  );
}