"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { CalendarDays, CirclePlus, Gauge, ShieldAlert, Wrench } from "lucide-react";
import { Header, markOpened } from "../../shared";
import { techniques } from "../techniques";
import s from "../../Daymark.module.css";

const methods = techniques.maintenance;
const MaintenanceSetup = dynamic(() => import("./MaintenanceSetup"), { ssr: false });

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
      {setup && <MaintenanceSetup onClose={() => setSetup(false)} onCreate={create} />}
    </>
  );
}
