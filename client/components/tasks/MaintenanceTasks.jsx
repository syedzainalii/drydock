"use client";

import { useState } from "react";
import { CalendarDays, Check, ChevronLeft, ChevronRight, CirclePlus, Gauge, LifeBuoy, ShieldAlert, Wrench, X } from "lucide-react";
import { Header, markOpened } from "../shared";
import { techniques } from "./techniques";
import s from "../Daymark.module.css";

const methods = techniques.maintenance;
const assetTypes = ["Equipment", "Facility", "Vehicle", "IT / Software", "Home", "Other"];
const priorities = ["Low", "Normal", "High", "Critical"];
const statuses = ["Planning", "Scheduled", "In progress", "On hold", "Completed"];
const empty = {
  title: "", assetType: "Equipment", method: "preventive", priority: "Normal", status: "Planning",
  location: "", serial: "", manufacturer: "", model: "", owner: "", technician: "", vendor: "",
  lastService: "", nextDue: "", interval: "", leadTime: "", estimatedHours: "", estimatedCost: "",
  safety: "", permit: "", warranty: "", parts: "", tools: "", instructions: "", notes: "",
  methodConfig: { frequency: "Monthly", checklist: "", seasonal: "", trigger: "" },
};

function Setup({ onClose, onCreate }) {
  const [step, setStep] = useState(0);
  const [record, setRecord] = useState(empty);
  const set = (key, value) => setRecord((old) => ({ ...old, [key]: value }));
  const setMethod = (method) => setRecord((old) => ({
    ...old,
    method,
    methodConfig: method === "preventive"
      ? { frequency: "Monthly", checklist: "", seasonal: "", trigger: "" }
      : method === "condition"
        ? { measurement: "Vibration", unit: "mm/s", threshold: "", currentReading: "", inspectionFrequency: "Weekly", trigger: "Threshold exceeded" }
        : { failureSymptom: "", faultCode: "", downtime: "", cause: "", workaround: "", repair: "", test: "" },
  }));
  const setConfig = (key, value) => setRecord((old) => ({ ...old, methodConfig: { ...old.methodConfig, [key]: value } }));
  const create = (event) => {
    event.preventDefault();
    if (!record.title.trim()) return;
    onCreate(record);
  };
  const titles = ["Asset", "Maintenance", "People & schedule", "Work & safety"];
  return (
    <div className={s.projectModal} role="dialog" aria-modal="true" aria-label="Maintenance setup">
      <form onSubmit={create} className={`${s.glass} ${s.projectSetup}`}>
        <div className={s.setupTop}><div><p className={s.eyebrow}>New maintenance record</p><h2>Maintenance setup</h2></div><button type="button" className={s.icon} aria-label="Close" onClick={onClose}><X size={20} /></button></div>
        <div className={s.setupSteps}>{titles.map((name, i) => <button key={name} type="button" aria-current={step === i} onClick={() => setStep(i)}><span>{i + 1}</span>{name}</button>)}</div>
        {step === 0 && <div className={s.setupGrid}>
          <label className={s.full}>Asset / system name<input autoFocus required value={record.title} onChange={(e) => set("title", e.target.value)} placeholder="What needs care or repair?" /></label>
          <label>Asset type<select value={record.assetType} onChange={(e) => set("assetType", e.target.value)}>{assetTypes.map((x) => <option key={x}>{x}</option>)}</select></label>
          <label>Maintenance type<select value={record.method} onChange={(e) => setMethod(e.target.value)}>{methods.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          <label>Location<input value={record.location} onChange={(e) => set("location", e.target.value)} placeholder="Room, site, vehicle, or system" /></label>
          <label>Serial / tag<input value={record.serial} onChange={(e) => set("serial", e.target.value)} placeholder="Asset ID" /></label>
          <label>Manufacturer<input value={record.manufacturer} onChange={(e) => set("manufacturer", e.target.value)} /></label>
          <label>Model<input value={record.model} onChange={(e) => set("model", e.target.value)} /></label>
        </div>}
        {step === 1 && <div className={s.setupGrid}>
          <label>Priority<select value={record.priority} onChange={(e) => set("priority", e.target.value)}>{priorities.map((x) => <option key={x}>{x}</option>)}</select></label>
          <label>Status<select value={record.status} onChange={(e) => set("status", e.target.value)}>{statuses.map((x) => <option key={x}>{x}</option>)}</select></label>
          {record.method === "preventive" && <>
            <label>Frequency<select value={record.methodConfig.frequency} onChange={(e) => setConfig("frequency", e.target.value)}><option>Daily</option><option>Weekly</option><option>Monthly</option><option>Quarterly</option><option>Biannual</option><option>Annual</option><option>Hours / usage</option></select></label>
            <label>Lead time<input value={record.leadTime} onChange={(e) => set("leadTime", e.target.value)} placeholder="e.g. 3 days" /></label>
            <label className={s.full}>Service checklist<textarea rows={3} value={record.methodConfig.checklist} onChange={(e) => setConfig("checklist", e.target.value)} placeholder="Inspection and service steps, separated by commas" /></label>
            <label className={s.full}>Seasonal / usage trigger<input value={record.methodConfig.seasonal} onChange={(e) => setConfig("seasonal", e.target.value)} placeholder="Before winter, after 500 hours…" /></label>
          </>}
          {record.method === "condition" && <>
            <label>Measurement<select value={record.methodConfig.measurement} onChange={(e) => setConfig("measurement", e.target.value)}><option>Vibration</option><option>Temperature</option><option>Pressure</option><option>Noise</option><option>Visual wear</option><option>Performance</option><option>Custom</option></select></label>
            <label>Unit<input value={record.methodConfig.unit} onChange={(e) => setConfig("unit", e.target.value)} /></label>
            <label>Threshold<input value={record.methodConfig.threshold} onChange={(e) => setConfig("threshold", e.target.value)} placeholder="Act when above/below…" /></label>
            <label>Current reading<input value={record.methodConfig.currentReading} onChange={(e) => setConfig("currentReading", e.target.value)} /></label>
            <label>Inspection frequency<select value={record.methodConfig.inspectionFrequency} onChange={(e) => setConfig("inspectionFrequency", e.target.value)}><option>Daily</option><option>Weekly</option><option>Monthly</option><option>Quarterly</option></select></label>
            <label>Trigger rule<input value={record.methodConfig.trigger} onChange={(e) => setConfig("trigger", e.target.value)} /></label>
          </>}
          {record.method === "corrective" && <>
            <label className={s.full}>Failure symptom<textarea rows={2} value={record.methodConfig.failureSymptom} onChange={(e) => setConfig("failureSymptom", e.target.value)} placeholder="What is happening?" /></label>
            <label>Fault code<input value={record.methodConfig.faultCode} onChange={(e) => setConfig("faultCode", e.target.value)} /></label>
            <label>Downtime<input value={record.methodConfig.downtime} onChange={(e) => setConfig("downtime", e.target.value)} placeholder="Hours or service impact" /></label>
            <label className={s.full}>Suspected cause<textarea rows={2} value={record.methodConfig.cause} onChange={(e) => setConfig("cause", e.target.value)} /></label>
            <label className={s.full}>Workaround<input value={record.methodConfig.workaround} onChange={(e) => setConfig("workaround", e.target.value)} placeholder="Temporary safe workaround" /></label>
            <label className={s.full}>Repair action<textarea rows={2} value={record.methodConfig.repair} onChange={(e) => setConfig("repair", e.target.value)} placeholder="Diagnose and repair steps" /></label>
            <label className={s.full}>Test / acceptance<textarea rows={2} value={record.methodConfig.test} onChange={(e) => setConfig("test", e.target.value)} placeholder="How to prove the repair worked" /></label>
          </>}
        </div>}
        {step === 2 && <div className={s.setupGrid}>
          <label>Owner<input value={record.owner} onChange={(e) => set("owner", e.target.value)} placeholder="Accountable person" /></label>
          <label>Technician<input value={record.technician} onChange={(e) => set("technician", e.target.value)} placeholder="Assigned technician" /></label>
          <label>Vendor / contractor<input value={record.vendor} onChange={(e) => set("vendor", e.target.value)} /></label>
          <label>Last service<input type="date" value={record.lastService} onChange={(e) => set("lastService", e.target.value)} /></label>
          <label>Next due<input type="date" value={record.nextDue} onChange={(e) => set("nextDue", e.target.value)} /></label>
          <label>Interval<input value={record.interval} onChange={(e) => set("interval", e.target.value)} placeholder="e.g. 90 days / 500 hours" /></label>
          <label>Estimated hours<input value={record.estimatedHours} onChange={(e) => set("estimatedHours", e.target.value)} /></label>
          <label>Estimated cost<input value={record.estimatedCost} onChange={(e) => set("estimatedCost", e.target.value)} /></label>
        </div>}
        {step === 3 && <div className={s.setupGrid}>
          <label className={s.full}>Work instructions<textarea rows={3} value={record.instructions} onChange={(e) => set("instructions", e.target.value)} placeholder="Procedure, sequence, and acceptance checks" /></label>
          <label>Parts / spares<textarea rows={2} value={record.parts} onChange={(e) => set("parts", e.target.value)} /></label>
          <label>Tools / test equipment<textarea rows={2} value={record.tools} onChange={(e) => set("tools", e.target.value)} /></label>
          <label className={s.full}>Safety / lockout<textarea rows={2} value={record.safety} onChange={(e) => set("safety", e.target.value)} placeholder="PPE, isolation, lockout/tagout, hazards" /></label>
          <label>Permit / approval<input value={record.permit} onChange={(e) => set("permit", e.target.value)} /></label>
          <label>Warranty<input value={record.warranty} onChange={(e) => set("warranty", e.target.value)} /></label>
          <label className={s.full}>Notes<textarea rows={2} value={record.notes} onChange={(e) => set("notes", e.target.value)} /></label>
        </div>}
        <div className={s.setupActions}><button type="button" className={s.danger} onClick={() => setStep((x) => Math.max(0, x - 1))} disabled={!step}><ChevronLeft size={18} /> Back</button>{step < 3 ? <button type="button" className={s.primary} onClick={() => setStep((x) => Math.min(3, x + 1))}>Next <ChevronRight size={18} /></button> : <button type="submit" className={s.primary}><Check size={18} /> Create record</button>}</div>
      </form>
    </div>
  );
}

export default function MaintenanceTasks({ data }) {
  const [method, setMethod] = useState("all");
  const [setup, setSetup] = useState(false);
  const records = data.tasks.filter((t) => t.space === "maintenance");
  const visible = method === "all" ? records : records.filter((t) => t.technique === method);
  const due = records.filter((t) => t.nextDue && t.nextDue <= data.today).length;
  const critical = records.filter((t) => t.priority === "Critical").length;
  const create = (record) => {
    data.addTask({
      title: record.title, category: record.assetType, time: "Anytime", space: "maintenance",
      technique: record.method, raci: Boolean(record.technician), ...record,
    });
    setSetup(false);
    setMethod(record.method);
  };
  return (
    <>
      <Header eyebrow="Keep her shipshape" title="Maintenance"><button type="button" className={s.primary} onClick={() => setSetup(true)}><CirclePlus size={18} /> New record</button></Header>
      <div className={s.projectStats}>
        <div className={s.glass}><Wrench size={20} /><b>{records.length}</b><span>Assets / records</span></div>
        <div className={s.glass}><CalendarDays size={20} /><b>{due}</b><span>Due / overdue</span></div>
        <div className={s.glass}><ShieldAlert size={20} /><b>{critical}</b><span>Critical</span></div>
        <div className={s.glass}><Gauge size={20} /><b>{records.filter((t) => t.technique === "condition").length}</b><span>Condition checks</span></div>
      </div>
      <div className={s.chips} role="tablist" aria-label="Maintenance type"><button type="button" role="tab" aria-selected={method === "all"} onClick={() => setMethod("all")}>All types</button>{methods.map((x) => <button key={x.id} type="button" role="tab" aria-selected={method === x.id} onClick={() => setMethod(x.id)}>{x.name}</button>)}</div>
      <p className={s.hint}>{method === "all" ? "Choose a maintenance type to focus the asset register." : methods.find((x) => x.id === method)?.hint}</p>
      <section className={s.projectGrid}>{visible.map((task) => <a key={task.id} href={`#${task.id}`} onClick={markOpened} className={s.projectCard}>
        <div className={s.projectCardTop}><span>{methods.find((x) => x.id === task.technique)?.name}</span><b>{task.status ?? "Planning"}</b></div><h2>{task.title}</h2><p>{task.location || "No location"} · {task.serial || "No asset tag"}</p>
        <small>{task.priority ?? "Normal"} priority · {task.nextDue ? `Due ${task.nextDue}` : task.methodConfig?.currentReading ? `Reading ${task.methodConfig.currentReading}` : "No due date"} · {task.owner || "No owner"}</small>
      </a>)}</section>
      {!visible.length && <p className={s.empty}>No maintenance records in this type yet. Create one with the guided setup.</p>}
      {setup && <Setup onClose={() => setSetup(false)} onCreate={create} />}
    </>
  );
}
