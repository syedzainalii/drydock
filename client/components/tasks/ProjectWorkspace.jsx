"use client";

import { useState } from "react";
import { CalendarDays, Check, ChevronLeft, CircleDot, ClipboardList, FileText, Info, Pencil, Plus, ShieldAlert, Users } from "lucide-react";
import { Header, Porthole } from "../shared";
import { techniques } from "./techniques";
import WaterfallPassage from "./WaterfallPassage";
import ProjectForm, { generatedRaci, normalizeProject } from "./ProjectForm";
import s from "../Daymark.module.css";
import { Notes, Overview, Plan, Raci, Risks, Team, Timeline } from "./ProjectTabs";

const tabs = [
  ["overview", "Overview", CircleDot], ["method", "Method", ClipboardList], ["plan", "Plan", ClipboardList], ["timeline", "Timeline", CalendarDays],
  ["team", "Team", Users], ["risks", "Risks", ShieldAlert], ["raci", "RACI", Check], ["notes", "Notes", FileText],
];

export default function ProjectWorkspace({ task, data, close }) {
  const [tab, setTab] = useState("overview");
  const [step, setStep] = useState("");
  const [stepDetails, setStepDetails] = useState(false);
  const [stepDescription, setStepDescription] = useState("");
  const [stepStartDate, setStepStartDate] = useState("");
  const [stepEndDate, setStepEndDate] = useState("");
  const [stepBudget, setStepBudget] = useState("");
  const [planDraft, setPlanDraft] = useState(null);
  const [planView, setPlanView] = useState(null);
  const [edit, setEdit] = useState(false);
  const done = task.subtasks.filter((x) => x.done).length;
  const percent = task.done ? 100 : task.subtasks.length ? Math.round(done / task.subtasks.length * 100) : 0;
  const method = techniques.project.find((x) => x.id === task.technique)?.name ?? "Project";
  const team = (task.team || "").split(",").map((x) => x.trim()).filter(Boolean);
  const stakeholders = (task.stakeholders || "").split(",").map((x) => x.trim()).filter(Boolean);
  const raciRows = task.raciData ?? generatedRaci(task);
  const addStep = (event) => {
    event.preventDefault();
    if (!step.trim()) return;
    data.addSubtask(task.id, step, {
      description: stepDescription,
      startDate: stepStartDate,
      endDate: stepEndDate,
      budget: stepBudget,
    });
    setStep("");
    setStepDescription("");
    setStepStartDate("");
    setStepEndDate("");
    setStepBudget("");
    setStepDetails(false);
  };
  const openPlanDetails = (item) => {
    if (planView === item.id) {
      setPlanView(null);
      return;
    }
    setPlanDraft(null);
    setPlanView(item.id);
  };
  const editPlanDetails = (item) => {
    setPlanDraft({
      id: item.id,
      description: item.description ?? "",
      startDate: item.startDate ?? item.startTime ?? "",
      endDate: item.endDate ?? item.endTime ?? "",
      budget: item.budget ?? "",
    });
    setPlanView(null);
  };
  const savePlanDetails = (event) => {
    event.preventDefault();
    if (!planDraft) return;
    data.updateProject(task.id, {
      subtasks: task.subtasks.map((item) => (
        item.id === planDraft.id ? {
          ...item,
          description: planDraft.description,
          startDate: planDraft.startDate,
          endDate: planDraft.endDate,
          budget: planDraft.budget,
        } : item
      )),
    });
    setPlanDraft(null);
  };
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
        {tab === "overview" && (
          <>
            <div className={s.projectHero}><span>{task.status ?? "Planning"}</span><b>{task.priority ?? "Normal"} priority</b><small>{task.visibility ?? "Private"} · {task.projectType ?? task.category}</small></div>
            <div className={s.projectDetailGrid}>
              <div className={s.glass}><h2>Desired outcome</h2><p>{task.outcome || "No desired outcome added."}</p></div>
              <div className={s.glass}><h2>Success criteria</h2><p>{task.successCriteria || "No success criteria added."}</p></div>
              <div className={s.glass}><h2>Schedule</h2><p>{task.startDate || "No start"} → {task.endDate || "No target finish"}</p></div>
              <div className={s.glass}><h2>Budget / capacity</h2><p>Budget: {task.budget || "Not set"} · Capacity: {task.capacity || "Not set"} · Economic buffer: {task.economicBuffer || "Not set"} · Time buffer: {task.timeBuffer || "Not set"}</p></div>
              <div className={s.glass}><h2>Constraints</h2><p>{task.constraints || "No constraints added."}</p></div>
              <div className={s.glass}><h2>Owner</h2><p>{task.owner || "No owner assigned."}</p></div>
            </div>
          </>
        )}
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
        {tab === "plan" && (
          <>
            <form onSubmit={addStep} className={s.planAddForm}>
              <div className={s.row}><input aria-label="Plan step" placeholder="Add a milestone or work item…" value={step} onChange={(e) => setStep(e.target.value)} /><button type="submit" className={s.primary}><Plus size={18} /> Add</button></div>
              <button type="button" className={s.planDetailsToggle} aria-expanded={stepDetails} onClick={() => setStepDetails((open) => !open)}>
                <Info size={16} /> {stepDetails ? "Hide plan details" : "Add plan details"}
              </button>
              {stepDetails && (
                <div className={s.planDetailsGrid}>
                  <label className={s.full}>Description<textarea rows={3} value={stepDescription} onChange={(e) => setStepDescription(e.target.value)} placeholder="What is this plan item for?" /></label>
                  <label>Starting date<input type="date" value={stepStartDate} onChange={(e) => setStepStartDate(e.target.value)} /></label>
                  <label>Ending date<input type="date" value={stepEndDate} onChange={(e) => setStepEndDate(e.target.value)} /></label>
                  <label>Budget<input value={stepBudget} onChange={(e) => setStepBudget(e.target.value)} placeholder="e.g. $500 or 5 hours" /></label>
                </div>
              )}
            </form>
            <div className={s.planList}>
              {task.subtasks.map((x, i) => (
                <div key={x.id} className={s.planItem}>
                  <div className={s.planRow}>
                    <span>{i + 1}</span>
                    <button type="button" className={s.planComplete} aria-pressed={x.done} onClick={() => data.toggleSubtask(task.id, x.id)}>
                      <b>{x.title}</b><Check size={18} />
                    </button>
                    <button type="button" className={s.planInfo} aria-label={`Details for ${x.title}`} title="Plan details" onClick={() => openPlanDetails(x)}>
                      <Info size={16} />
                    </button>
                  </div>
                  {planView === x.id && (
                    <div className={s.planView}>
                      <div><span>Description</span><p>{x.description || "No description added."}</p></div>
                      <div className={s.planViewGrid}>
                        <div><span>Starting date</span><b>{x.startDate ?? x.startTime ?? "Not set"}</b></div>
                        <div><span>Ending date</span><b>{x.endDate ?? x.endTime ?? "Not set"}</b></div>
                        <div><span>Budget</span><b>{x.budget || "Not set"}</b></div>
                      </div>
                      <div className={s.planDetailsActions}>
                        <button type="button" className={s.danger} onClick={() => setPlanView(null)}>Close</button>
                        <button type="button" className={s.primary} onClick={() => editPlanDetails(x)}><Pencil size={16} /> Edit details</button>
                      </div>
                    </div>
                  )}
                  {planDraft?.id === x.id && (
                    <form onSubmit={savePlanDetails} className={s.planDetails}>
                      <label>Description<textarea rows={3} value={planDraft.description} onChange={(e) => setPlanDraft((old) => ({ ...old, description: e.target.value }))} placeholder="No description added." /></label>
                      <div className={s.planDetailsGrid}>
                        <label>Starting date<input type="date" value={planDraft.startDate} onChange={(e) => setPlanDraft((old) => ({ ...old, startDate: e.target.value }))} /></label>
                        <label>Ending date<input type="date" value={planDraft.endDate} onChange={(e) => setPlanDraft((old) => ({ ...old, endDate: e.target.value }))} /></label>
                        <label>Budget<input value={planDraft.budget} onChange={(e) => setPlanDraft((old) => ({ ...old, budget: e.target.value }))} placeholder="e.g. $500 or 5 hours" /></label>
                      </div>
                      <div className={s.planDetailsActions}>
                        <button type="button" className={s.danger} onClick={() => setPlanDraft(null)}>Cancel</button>
                        <button type="submit" className={s.primary}><Check size={17} /> Save details</button>
                      </div>
                    </form>
                  )}
                </div>
              ))}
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
                {raciRows.map((row, i) => <tr key={`${row.work}-${i}`}><th>{row.work || "Untitled work"}</th><td>{row.responsible || "—"}</td><td>{row.accountable || "—"}</td><td>{row.consulted || "—"}</td><td>{row.informed || "—"}</td></tr>)}
              </tbody>
            </table>
            <p className={s.hint}>{task.raciData ? "Saved RACI assignments." : "The initial RACI is generated from the setup information."}</p>
          </div>
        )}
        {tab === "notes" && <div className={s.glass}><h2>Project notes</h2><p>{task.notes || "No notes added."}</p></div>}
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