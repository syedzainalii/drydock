"use client";

import { useState } from "react";
import { CalendarDays, Check, ChevronLeft, CircleDot, ClipboardList, FileText, Gauge, Plus, ShieldAlert, Wrench } from "lucide-react";
import { Header, Porthole } from "../../shared";
import { techniques } from "../techniques";
import s from "../../Daymark.module.css";

const tabs = [
  ["overview", "Overview", CircleDot], ["method", "Maintenance", Wrench], ["work", "Work", ClipboardList],
  ["schedule", "Schedule", CalendarDays], ["parts", "Parts", Plus], ["costs", "Costs", FileText],
  ["safety", "Safety", ShieldAlert], ["history", "History", Gauge],
];

export default function MaintenanceWorkspace({ task, data, close }) {
  const [tab, setTab] = useState("overview");
  const [work, setWork] = useState("");
  const method = techniques.maintenance.find((x) => x.id === task.technique)?.name ?? "Maintenance";
  const config = task.methodConfig ?? {};
  const checklist = (config.checklist || "").split(",").map((x) => x.trim()).filter(Boolean);
  const done = task.subtasks.filter((x) => x.done).length;
  const percent = task.done ? 100 : task.subtasks.length ? Math.round(done / task.subtasks.length * 100) : 0;
  const current = tabs.find((x) => x[0] === tab);
  const addWork = (event) => {
    event.preventDefault();
    if (!work.trim()) return;
    data.addSubtask(task.id, work);
    setWork("");
  };
  return <>
    <button type="button" className={s.back} onClick={close}><ChevronLeft size={18} /> All maintenance</button>
    <Header eyebrow={`${method} · ${task.category}`} title={task.title}><Porthole done={done} total={task.subtasks.length || 1} /></Header>
    <div className={s.projectTabs} role="tablist">{tabs.map(([id, name, Icon]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}><Icon size={17} />{name}</button>)}</div>
    <section className={s.projectWorkspace}>
      {tab === "overview" && <>
        <div className={s.projectHero}><span>{task.status ?? "Planning"}</span><b>{task.priority ?? "Normal"} priority</b><small>{task.assetType ?? task.category} · {task.location || "No location"} · {task.serial || "No asset tag"}</small></div>
        <div className={s.projectDetailGrid}>
          <div className={s.glass}><h2>Asset</h2><p>{task.manufacturer || "Unknown manufacturer"} · {task.model || "Unknown model"}</p></div>
          <div className={s.glass}><h2>Owner</h2><p>{task.owner || "No owner"} · Technician: {task.technician || "Unassigned"}</p></div>
          <div className={s.glass}><h2>Schedule</h2><p>Last: {task.lastService || "Not recorded"} → Next: {task.nextDue || "Not set"}</p></div>
          <div className={s.glass}><h2>Warranty</h2><p>{task.warranty || "Not recorded"}</p></div>
          <div className={s.glass}><h2>Vendor</h2><p>{task.vendor || "No vendor / contractor"}</p></div>
          <div className={s.glass}><h2>Notes</h2><p>{task.notes || "No notes."}</p></div>
        </div>
      </>}
      {tab === "method" && task.technique === "preventive" && <div className={s.methodView}>
        <div className={s.methodLead}><b>Scheduled care</b><p>Service before failure. The due date and interval protect availability and warranty conditions.</p></div>
        <div className={s.flowStats}><div><b>{config.frequency || "Monthly"}</b><span>Frequency</span></div><div><b>{task.interval || "Not set"}</b><span>Interval</span></div><div><b>{task.leadTime || "Not set"}</b><span>Lead time</span></div></div>
        <div className={s.planList}>{checklist.length ? checklist.map((x, i) => <button key={x} type="button" aria-pressed={task.subtasks.some((s) => s.title === x && s.done)} onClick={() => { const item = task.subtasks.find((s) => s.title === x); item ? data.toggleSubtask(task.id, item.id) : data.addSubtask(task.id, x); }}><span>{i + 1}</span><b>{x}</b><Check size={18} /></button>) : <p className={s.empty}>Add a service checklist in setup.</p>}</div>
        <div className={s.glass}><h2>Seasonal / usage trigger</h2><p>{config.seasonal || "No seasonal trigger."}</p></div>
      </div>}
      {tab === "method" && task.technique === "condition" && <div className={s.methodView}>
        <div className={s.methodLead}><b>Condition monitor</b><p>Inspect a measurable condition, compare it with the trigger rule, and act only when evidence requires it.</p></div>
        <div className={s.conditionGauge}><div><b>{config.currentReading || "—"}</b><span>{config.unit || ""}</span></div><p>{config.measurement || "Condition"} current reading</p></div>
        <div className={s.projectDetailGrid}><div className={s.glass}><h2>Threshold</h2><p>{config.threshold || "Not set"}</p></div><div className={s.glass}><h2>Trigger rule</h2><p>{config.trigger || "Threshold exceeded"}</p></div><div className={s.glass}><h2>Inspection frequency</h2><p>{config.inspectionFrequency || "Weekly"}</p></div><div className={s.glass}><h2>Next inspection</h2><p>{task.nextDue || "Not set"}</p></div></div>
      </div>}
      {tab === "method" && task.technique === "corrective" && <div className={s.methodView}>
        <div className={s.methodLead}><b>Incident repair</b><p>Capture the failure, protect service, diagnose the cause, repair, test, and close with evidence.</p></div>
        <div className={s.projectDetailGrid}><div className={s.glass}><h2>Failure symptom</h2><p>{config.failureSymptom || "No symptom recorded."}</p></div><div className={s.glass}><h2>Fault code</h2><p>{config.faultCode || "None"}</p></div><div className={s.glass}><h2>Downtime / impact</h2><p>{config.downtime || "Not recorded"}</p></div><div className={s.glass}><h2>Suspected cause</h2><p>{config.cause || "Not yet diagnosed."}</p></div></div>
        <div className={s.glass}><h2>Workaround</h2><p>{config.workaround || "No workaround recorded."}</p></div>
        <div className={s.projectDetailGrid}><div className={s.glass}><h2>Repair action</h2><p>{config.repair || "No repair action recorded."}</p></div><div className={s.glass}><h2>Test / acceptance</h2><p>{config.test || "No acceptance test recorded."}</p></div></div>
        <div className={s.repairFlow}><b>Diagnose</b><span>→</span><b>Repair</b><span>→</span><b>Test</b><span>→</span><b>Close</b></div>
      </div>}
      {tab === "work" && <>
        <form onSubmit={addWork} className={s.row}><input aria-label="Work step" placeholder="Add a checklist or work step…" value={work} onChange={(e) => setWork(e.target.value)} /><button type="submit" className={s.primary}><Plus size={18} /> Add</button></form>
        <div className={s.planList}>{task.subtasks.map((x, i) => <button key={x.id} type="button" aria-pressed={x.done} onClick={() => data.toggleSubtask(task.id, x.id)}><span>{i + 1}</span><b>{x.title}</b><Check size={18} /></button>)}</div>
        {!task.subtasks.length && <p className={s.empty}>Add work steps, inspection checks, or repair tasks.</p>}
      </>}
      {tab === "schedule" && <div className={s.timeline}><div><span>Last service</span><b>{task.lastService || "Not recorded"}</b></div><div><span>Next due</span><b>{task.nextDue || "Not set"}</b></div><div><span>Interval</span><b>{task.interval || "Not set"}</b></div><div><span>Lead time</span><b>{task.leadTime || "Not set"}</b></div></div>}
      {tab === "parts" && <div className={s.projectDetailGrid}><div className={s.glass}><h2>Parts / spares</h2><p>{task.parts || "No parts listed."}</p></div><div className={s.glass}><h2>Tools / test equipment</h2><p>{task.tools || "No tools listed."}</p></div></div>}
      {tab === "costs" && <div className={s.projectDetailGrid}><div className={s.glass}><h2>Estimated hours</h2><p>{task.estimatedHours || "Not set"}</p></div><div className={s.glass}><h2>Estimated cost</h2><p>{task.estimatedCost || "Not set"}</p></div></div>}
      {tab === "safety" && <div className={s.projectDetailGrid}><div className={s.glass}><h2>Safety / lockout</h2><p>{task.safety || "No safety instructions."}</p></div><div className={s.glass}><h2>Permit / approval</h2><p>{task.permit || "Not required / not recorded"}</p></div><div className={s.glass}><h2>Warranty</h2><p>{task.warranty || "Not recorded"}</p></div></div>}
      {tab === "history" && <div className={s.glass}><h2>Service history</h2><p>Last service: {task.lastService || "Not recorded"}<br />Current status: {task.status ?? "Planning"}<br />Completed work steps: {done} / {task.subtasks.length}</p></div>}
    </section>
    <p className={s.hint}>{current?.[1]} · {percent}% complete · {task.subtasks.length} work steps</p>
  </>;
}
