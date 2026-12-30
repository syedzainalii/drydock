"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Plus, Trash2, X } from "lucide-react";
import { techniques } from "./techniques";
import s from "../Daymark.module.css";

const methods = techniques.project;
const projectTypes = ["Software", "Marketing", "Operations", "Construction", "Event", "Research", "Personal"];
const statuses = ["Planning", "Active", "On hold", "Completed"];
const priorities = ["Low", "Normal", "High", "Critical"];
export const methodDefaults = {
  waterfall: { phases: "Discovery, Design, Build, Verify, Release", approvals: "", changeControl: "", releaseTarget: "" },
  scrum: { sprintLength: "2 weeks", sprintGoal: "", productOwner: "", scrumMaster: "", definitionOfDone: "" },
  apf: { cycleLength: "2 weeks", hypothesis: "", experiment: "", learningGoal: "", decisionGate: "" },
  cpm: { deadline: "", dependencies: "", float: "", criticalMilestone: "", scheduleBasis: "" },
  kanban: { wipLimit: "3", flowColumns: "Backlog, Ready, In progress, Review, Done", cycleTimeGoal: "", cadence: "Weekly", bottleneck: "" },
};

export function generatedRaci(initial = {}) {
  const team = (initial.team || "").split(",").map((x) => x.trim()).filter(Boolean).join(", ");
  const stakeholders = (initial.stakeholders || "").split(",").map((x) => x.trim()).filter(Boolean).join(", ");
  const informed = initial.visibility === "Organization" ? "Organization" : "Team";
  const accountable = initial.owner || "Owner";
  return [
    { work: "Plan & scope", responsible: team || "Team", accountable, consulted: stakeholders || "Stakeholders", informed },
    { work: "Execute work", responsible: team || "Team", accountable, consulted: stakeholders || "Stakeholders", informed },
    { work: "Review & approve", responsible: team || "Team", accountable, consulted: stakeholders || "Stakeholders", informed },
    { work: "Release / handoff", responsible: team || "Team", accountable, consulted: stakeholders || "Stakeholders", informed },
  ];
}

export function normalizeProject(initial = {}, existingPhases = null) {
  const method = initial.method ?? initial.technique ?? "scrum";
  const methodConfig = { ...(methodDefaults[method] ?? {}), ...(initial.methodConfig ?? {}) };
  if (existingPhases !== null) methodConfig.phases = existingPhases.join(", ");
  return {
    title: initial.title ?? "",
    outcome: initial.outcome ?? "",
    projectType: initial.projectType ?? initial.category ?? "Software",
    method,
    priority: initial.priority ?? "Normal",
    visibility: initial.visibility ?? "Private",
    owner: initial.owner ?? "",
    stakeholders: initial.stakeholders ?? "",
    team: initial.team ?? "",
    startDate: initial.startDate ?? "",
    endDate: initial.endDate ?? "",
    budget: initial.budget ?? "",
    capacity: initial.capacity ?? "",
    economicBuffer: initial.economicBuffer ?? "",
    timeBuffer: initial.timeBuffer ?? "",
    status: initial.status ?? "Planning",
    successCriteria: initial.successCriteria ?? "",
    constraints: initial.constraints ?? "",
    risks: initial.risks ?? "",
    notes: initial.notes ?? "",
    raciData: Array.isArray(initial.raciData) ? initial.raciData : generatedRaci(initial),
    methodConfig,
  };
}

const stepTitles = ["Foundation", "People", "Schedule & budget", "Success & risk", "RACI"];

export default function ProjectForm({ mode = "create", initialProject, editWaterfall, onSave, onClose }) {
  const isEdit = mode === "edit";
  const existingPhaseNames = editWaterfall?.existingPhases ?? null;
  const initial = useState(() => normalizeProject(initialProject, existingPhaseNames))[0];
  const [project, setProject] = useState(initial);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [phaseEntries, setPhaseEntries] = useState(
    existingPhaseNames?.map((name, oldIndex) => ({ name, oldIndex })) ?? [],
  );
  const initialPhaseEntries = useState(
    existingPhaseNames?.map((name, oldIndex) => ({ name, oldIndex })) ?? [],
  )[0];
  const modal = useRef(null);
  const confirm = useRef(null);
  const initialSnapshot = JSON.stringify(initial);
  const dirty = JSON.stringify(project) !== initialSnapshot ||
    (existingPhaseNames !== null && JSON.stringify(phaseEntries) !== JSON.stringify(initialPhaseEntries));
  const set = (key, value) => {
    setProject((old) => ({ ...old, [key]: value }));
    setErrors((old) => ({ ...old, [key]: undefined }));
  };
  const setMethod = (method) => {
    setProject((old) => ({
      ...old,
      method,
      methodConfig: { ...(methodDefaults[method] ?? {}) },
    }));
    if (method === "waterfall") {
      setPhaseEntries(methodDefaults.waterfall.phases.split(",").map((name) => ({
        name: name.trim(), oldIndex: null,
      })));
    }
  };
  const setConfig = (key, value) => {
    setProject((old) => ({ ...old, methodConfig: { ...old.methodConfig, [key]: value } }));
    setErrors((old) => ({ ...old, [key]: undefined }));
  };
  const next = () => setStep((x) => Math.min(3, x + 1));
  const back = () => setStep((x) => Math.max(0, x - 1));
  const requestClose = () => {
    if (dirty) setConfirmDiscard(true);
    else onClose();
  };
  const discard = () => {
    setConfirmDiscard(false);
    onClose();
  };
  const validate = () => {
    const nextErrors = {};
    if (!project.title.trim()) nextErrors.title = "Project name is required.";
    if (!project.outcome.trim()) nextErrors.outcome = "Desired outcome is required.";
    if (project.startDate && project.endDate && project.endDate < project.startDate)
      nextErrors.endDate = "Target finish can't be before the start date.";
    setErrors(nextErrors);
    if (nextErrors.title || nextErrors.outcome) setStep(0);
    else if (nextErrors.endDate) setStep(2);
    return !Object.keys(nextErrors).length;
  };
  const save = (event) => {
    event.preventDefault();
    if (!validate()) return;
    if (isEdit) onSave(project, existingPhaseNames !== null ? phaseEntries : undefined);
    else onSave(project);
  };
  const submit = (event) => {
    event.preventDefault();
    if (!isEdit && step < 4) {
      next();
      return;
    }
    save(event);
  };
  const updatePhaseName = (index, value) => {
    const entries = phaseEntries.map((entry, i) => (i === index ? { ...entry, name: value } : entry));
    setPhaseEntries(entries);
    const names = entries.map((entry) => entry.name);
    setProject((old) => ({ ...old, methodConfig: { ...old.methodConfig, phases: names.join(", ") } }));
  };
  const addPhase = () => {
    const entries = [...phaseEntries, { name: "", oldIndex: null }];
    setPhaseEntries(entries);
    const names = entries.map((entry) => entry.name);
    setProject((old) => ({ ...old, methodConfig: { ...old.methodConfig, phases: names.join(", ") } }));
  };
  const removePhase = (index) => {
    if (phaseEntries.length <= 1) return;
    const entries = phaseEntries.filter((_, i) => i !== index);
    setPhaseEntries(entries);
    const names = entries.map((entry) => entry.name);
    setProject((old) => ({ ...old, methodConfig: { ...old.methodConfig, phases: names.join(", ") } }));
  };
  const setRaci = (index, key, value) => setProject((old) => ({
    ...old,
    raciData: old.raciData.map((row, i) => (i === index ? { ...row, [key]: value } : row)),
  }));
  const addRaci = () => setProject((old) => ({
    ...old,
    raciData: [...old.raciData, { work: "", responsible: "", accountable: "", consulted: "", informed: "" }],
  }));
  const removeRaci = (index) => setProject((old) => ({
    ...old,
    raciData: old.raciData.filter((_, i) => i !== index),
  }));

  useEffect(() => {
    const focus = window.setTimeout(() => {
      modal.current?.querySelector("input:not([readonly]), textarea, select, button")?.focus();
    }, 0);
    return () => window.clearTimeout(focus);
  }, []);

  useEffect(() => {
    if (confirmDiscard) confirm.current?.querySelector("button")?.focus();
  }, [confirmDiscard]);

  useEffect(() => {
    const key = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (confirmDiscard) setConfirmDiscard(false);
        else requestClose();
        return;
      }
      if (event.key !== "Tab") return;
      const root = confirmDiscard ? confirm.current : modal.current;
      const items = [...(root?.querySelectorAll(
        "button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex='-1'])",
      ) ?? [])];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [confirmDiscard, dirty, onClose]);

  const methodName = methods.find((x) => x.id === project.method)?.name ?? project.method;

  return (
    <div
      ref={modal}
      className={s.projectModal}
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-setup-title"
      onMouseDown={(event) => event.target === event.currentTarget && requestClose()}
    >
      <form noValidate onSubmit={submit} className={`${s.glass} ${s.projectSetup}`}>
        <div className={s.setupTop}>
          <div><p className={s.eyebrow}>{isEdit ? "Edit project" : "New project"}</p><h2 id="project-setup-title">{isEdit ? "Edit project" : "Project setup"}</h2></div>
          <button type="button" className={s.icon} aria-label={isEdit ? "Close edit project" : "Close setup"} onClick={requestClose}><X size={20} /></button>
        </div>
        <div className={s.setupSteps}>
          {stepTitles.map((name, i) => <button key={name} type="button" aria-current={step === i} onClick={() => setStep(i)}><span>{i + 1}</span>{name}</button>)}
        </div>

        {step === 0 && (
          <div className={s.setupGrid}>
            <label className={s.full}>Project name
              <input autoFocus aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? "project-title-error" : undefined} value={project.title} onChange={(e) => set("title", e.target.value)} placeholder="What are we building or delivering?" />
              {errors.title && <small id="project-title-error" className={s.fieldError}>{errors.title}</small>}
            </label>
            <label className={s.full}>Desired outcome
              <textarea aria-invalid={Boolean(errors.outcome)} aria-describedby={errors.outcome ? "project-outcome-error" : undefined} rows={3} value={project.outcome} onChange={(e) => set("outcome", e.target.value)} placeholder="What changes when this project succeeds?" />
              {errors.outcome && <small id="project-outcome-error" className={s.fieldError}>{errors.outcome}</small>}
            </label>
            <label>Project type<select value={project.projectType} onChange={(e) => set("projectType", e.target.value)}>{projectTypes.map((x) => <option key={x}>{x}</option>)}</select></label>
            <label>Delivery method
              {isEdit ? <>
                <input readOnly value={methodName} className={s.readOnly} />
                <small className={s.fieldHint}>Delivery method is read-only in edit mode.</small>
              </> : <select value={project.method} onChange={(e) => setMethod(e.target.value)}>{methods.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>}
            </label>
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
            <label>Target finish
              <input type="date" aria-invalid={Boolean(errors.endDate)} aria-describedby={errors.endDate ? "project-end-error" : undefined} value={project.endDate} onChange={(e) => set("endDate", e.target.value)} />
              {errors.endDate && <small id="project-end-error" className={s.fieldError}>{errors.endDate}</small>}
            </label>
            <label>Budget<input value={project.budget} onChange={(e) => set("budget", e.target.value)} placeholder="e.g. $10,000" /></label>
            <label>Capacity<input value={project.capacity} onChange={(e) => set("capacity", e.target.value)} placeholder="e.g. 40 hours" /></label>
            <label>Economic buffer<input value={project.economicBuffer} onChange={(e) => set("economicBuffer", e.target.value)} placeholder="e.g. $1,000 or 10%" /></label>
            <label>Time buffer<input value={project.timeBuffer} onChange={(e) => set("timeBuffer", e.target.value)} placeholder="e.g. 3 days or 1 week" /></label>
            <label>Status<select value={project.status} onChange={(e) => set("status", e.target.value)}>{statuses.map((x) => <option key={x}>{x}</option>)}</select></label>
          </div>
        )}
        {step === 3 && (
          <div className={s.setupGrid}>
            <label className={s.full}>Success criteria<textarea rows={3} value={project.successCriteria} onChange={(e) => set("successCriteria", e.target.value)} placeholder="How will we measure success?" /></label>
            <label className={s.full}>Constraints<textarea rows={2} value={project.constraints} onChange={(e) => set("constraints", e.target.value)} placeholder="Deadline, compliance, budget, or resource limits" /></label>
            <label className={s.full}>Known risks<textarea rows={2} value={project.risks} onChange={(e) => set("risks", e.target.value)} placeholder="Risks, assumptions, and dependencies" /></label>
            <label className={s.full}>Notes<textarea rows={2} value={project.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Anything else the team should know" /></label>
            {project.method === "waterfall" && <>
              {existingPhaseNames !== null || !isEdit ? (
                <div className={`${s.full} ${s.phaseEditor}`}>
                  <div className={s.phaseEditorTop}><b>Waterfall phases</b><small>{isEdit ? "Existing phases can be deleted. Work links and gate positions are remapped safely." : "Add or delete phases before creating the project."}</small></div>
                  {phaseEntries.map((entry, i) => (
                    <div key={i} className={s.phaseEditorRow}>
                      <label>{entry.oldIndex !== null ? `Phase ${entry.oldIndex + 1}` : isEdit ? "New phase" : `Phase ${i + 1}`}
                        <input value={entry.name} onChange={(e) => updatePhaseName(i, e.target.value)} />
                      </label>
                      {phaseEntries.length > 1 && <button type="button" className={s.icon} aria-label={`Delete phase ${i + 1}`} onClick={() => removePhase(i)}><Trash2 size={18} /></button>}
                    </div>
                  ))}
                  <button type="button" className={s.danger} onClick={addPhase}><Plus size={18} /> Add phase</button>
                </div>
              ) : null}
              <label>Approvals<textarea rows={2} value={project.methodConfig.approvals} onChange={(e) => setConfig("approvals", e.target.value)} placeholder="Who approves each phase?" /></label>
              <label>Change control<textarea rows={2} value={project.methodConfig.changeControl} onChange={(e) => setConfig("changeControl", e.target.value)} placeholder="How are scope changes approved?" /></label>
              <label>Release target<input type="date" value={project.methodConfig.releaseTarget} onChange={(e) => setConfig("releaseTarget", e.target.value)} /></label>
            </>}
            {project.method === "scrum" && <>
              <label>Sprint length<select value={project.methodConfig.sprintLength} onChange={(e) => setConfig("sprintLength", e.target.value)}><option>1 week</option><option>2 weeks</option><option>3 weeks</option><option>4 weeks</option></select></label>
              <label>Product owner<input value={project.methodConfig.productOwner} onChange={(e) => setConfig("productOwner", e.target.value)} placeholder="Product owner" /></label>
              <label>Scrum master<input value={project.methodConfig.scrumMaster} onChange={(e) => setConfig("scrumMaster", e.target.value)} placeholder="Scrum master" /></label>
              <label className={s.full}>Sprint goal<textarea rows={2} value={project.methodConfig.sprintGoal} onChange={(e) => setConfig("sprintGoal", e.target.value)} placeholder="What should this sprint achieve?" /></label>
              <label className={s.full}>Definition of done<textarea rows={2} value={project.methodConfig.definitionOfDone} onChange={(e) => setConfig("definitionOfDone", e.target.value)} placeholder="When is work truly finished?" /></label>
            </>}
            {project.method === "apf" && <>
              <label>Cycle length<select value={project.methodConfig.cycleLength} onChange={(e) => setConfig("cycleLength", e.target.value)}><option>1 week</option><option>2 weeks</option><option>1 month</option></select></label>
              <label>Decision gate<input value={project.methodConfig.decisionGate} onChange={(e) => setConfig("decisionGate", e.target.value)} placeholder="When do we decide to continue?" /></label>
              <label className={s.full}>Hypothesis<textarea rows={2} value={project.methodConfig.hypothesis} onChange={(e) => setConfig("hypothesis", e.target.value)} placeholder="What do we believe will work?" /></label>
              <label className={s.full}>Experiment<textarea rows={2} value={project.methodConfig.experiment} onChange={(e) => setConfig("experiment", e.target.value)} placeholder="What will we test this cycle?" /></label>
              <label className={s.full}>Learning goal<textarea rows={2} value={project.methodConfig.learningGoal} onChange={(e) => setConfig("learningGoal", e.target.value)} placeholder="What evidence must we learn?" /></label>
            </>}
            {project.method === "cpm" && <>
              <label>Deadline<input type="date" value={project.methodConfig.deadline} onChange={(e) => setConfig("deadline", e.target.value)} /></label>
              <label>Schedule basis<input value={project.methodConfig.scheduleBasis} onChange={(e) => setConfig("scheduleBasis", e.target.value)} placeholder="Working days, calendar days…" /></label>
              <label className={s.full}>Dependencies<textarea rows={2} value={project.methodConfig.dependencies} onChange={(e) => setConfig("dependencies", e.target.value)} placeholder="Task A must finish before task B…" /></label>
              <label>Float / buffer<input value={project.methodConfig.float} onChange={(e) => setConfig("float", e.target.value)} placeholder="e.g. 3 days" /></label>
              <label>Critical milestone<input value={project.methodConfig.criticalMilestone} onChange={(e) => setConfig("criticalMilestone", e.target.value)} placeholder="The most time-sensitive milestone" /></label>
            </>}
            {project.method === "kanban" && <>
              <label>WIP limit<input type="number" min="1" value={project.methodConfig.wipLimit} onChange={(e) => setConfig("wipLimit", e.target.value)} /></label>
              <label>Review cadence<select value={project.methodConfig.cadence} onChange={(e) => setConfig("cadence", e.target.value)}><option>Daily</option><option>Weekly</option><option>Biweekly</option></select></label>
              <label className={s.full}>Flow columns<input value={project.methodConfig.flowColumns} onChange={(e) => setConfig("flowColumns", e.target.value)} placeholder="Comma-separated workflow columns" /></label>
              <label>Cycle-time goal<input value={project.methodConfig.cycleTimeGoal} onChange={(e) => setConfig("cycleTimeGoal", e.target.value)} placeholder="e.g. 5 days" /></label>
              <label>Bottleneck<textarea rows={2} value={project.methodConfig.bottleneck} onChange={(e) => setConfig("bottleneck", e.target.value)} placeholder="Known flow constraint" /></label>
            </>}
          </div>
        )}
        {step === 4 && (
          <div className={s.raciEditor}>
            <p className={s.fieldHint}>Assign people or roles to each work/decision row. Leave a cell blank when no one is assigned.</p>
            <div className={s.raciEditorTable}>
              <table className={s.raci}>
                <thead><tr><th>Work / decision</th><th>Responsible</th><th>Accountable</th><th>Consulted</th><th>Informed</th><th><span className={s.srOnly}>Actions</span></th></tr></thead>
                <tbody>
                  {project.raciData.map((row, i) => (
                    <tr key={i}>
                      <td><input aria-label={`Work or decision row ${i + 1}`} value={row.work} onChange={(e) => setRaci(i, "work", e.target.value)} placeholder="Work / decision" /></td>
                      <td><input aria-label={`Responsible for row ${i + 1}`} value={row.responsible} onChange={(e) => setRaci(i, "responsible", e.target.value)} /></td>
                      <td><input aria-label={`Accountable for row ${i + 1}`} value={row.accountable} onChange={(e) => setRaci(i, "accountable", e.target.value)} /></td>
                      <td><input aria-label={`Consulted for row ${i + 1}`} value={row.consulted} onChange={(e) => setRaci(i, "consulted", e.target.value)} /></td>
                      <td><input aria-label={`Informed for row ${i + 1}`} value={row.informed} onChange={(e) => setRaci(i, "informed", e.target.value)} /></td>
                      <td><button type="button" className={s.icon} aria-label={`Delete RACI row ${i + 1}`} onClick={() => removeRaci(i)}><Trash2 size={17} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!project.raciData.length && <p className={s.empty}>No RACI rows yet. Add one below.</p>}
            <button type="button" className={s.danger} onClick={addRaci}><Plus size={18} /> Add RACI row</button>
          </div>
        )}
        <div className={s.setupActions}>
          <button type="button" className={s.danger} onClick={back} disabled={!step}><ChevronLeft size={18} /> Back</button>
          <div className={s.editActions}>
            {isEdit && <button type="button" className={s.danger} onClick={requestClose}>Cancel</button>}
            {isEdit ? <button type="submit" className={s.primary}><Check size={18} /> Save changes</button> :
              step < 4 ? <button type="button" className={s.primary} onClick={next}>Next <ChevronRight size={18} /></button> :
                <button type="submit" className={s.primary}><Check size={18} /> Create project</button>}
          </div>
        </div>
      </form>
      {confirmDiscard && (
        <div ref={confirm} className={s.discardConfirm} role="alertdialog" aria-modal="true" aria-labelledby="discard-title">
          <h3 id="discard-title">Discard unsaved changes?</h3>
          <p>Your edits haven't been saved.</p>
          <div>
            <button type="button" className={s.danger} onClick={() => setConfirmDiscard(false)}>Keep editing</button>
            <button type="button" className={s.primary} onClick={discard}>Discard changes</button>
          </div>
        </div>
      )}
    </div>
  );
}
