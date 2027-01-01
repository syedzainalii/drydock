"use client";

import { useState } from "react";
import { Link2, Search } from "lucide-react";
import Modal from "../../../common/Modal";
import { PRIORITIES, priorityOf } from "./objectiveUtils";
import { ensurePlans, PLAN1_ID } from "./planUtils";
import { allPeople } from "./peopleUtils";
import { choiceLabel } from "./choiceUtils";
import s from "./ObjectiveModal.module.css";

const uid = () => Math.random().toString(36).slice(2, 9);
const words = ["", "Low", "Medium", "High"];
const names = (text) => (text || "").split(",").map((x) => x.trim()).filter(Boolean);

export default function ObjectiveModal({ task, data, objective, onClose, onSaved, planId = "", initialPatch = {} }) {
  const [draft, setDraft] = useState({
    title: objective?.title ?? "",
    priority: priorityOf(objective?.priority),
    owner: objective?.owner ?? "",
    acceptance: objective?.acceptance ?? "",
    dependsOn: objective?.dependsOn ?? [],
    startDate: objective?.startDate ?? objective?.startTime ?? "",
    dueDate: objective?.dueDate ?? objective?.endDate ?? objective?.endTime ?? "",
    riskText: "",
    chance: 2,
    impact: 2,
  });
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const people = allPeople(task);
  const assigned = objective?.owner && !people.includes(objective.owner) ? [objective.owner] : [];
  const other = task.subtasks.filter((x) => x.id !== objective?.id);
  const plans = ensurePlans(task).plans;
  const unfinished = other.filter((x) => !x.done && x.title.toLowerCase().includes(search.toLowerCase()));
  const finishedLinked = other.filter((x) => x.done && draft.dependsOn.includes(x.id) && x.title.toLowerCase().includes(search.toLowerCase()));
  const planOf = (x) => plans.find((p) => p.id === x.planId) ?? plans[0] ?? { id: PLAN1_ID, name: "Plan 1" };
  const set = (key, value) => setDraft((x) => ({ ...x, [key]: value }));
  const reaches = (from, target, seen = new Set()) => {
    if (from === target) return true;
    if (seen.has(from)) return false;
    seen.add(from);
    const item = task.subtasks.find((x) => x.id === from);
    return (item?.dependsOn ?? []).some((x) => reaches(x, target, seen));
  };
  const loopReason = (id) => objective && reaches(id, objective.id) ? "Would create a loop" : "";
  const toggle = (id) => {
    if (!draft.dependsOn.includes(id) && loopReason(id)) return;
    set("dependsOn", draft.dependsOn.includes(id) ? draft.dependsOn.filter((x) => x !== id) : [...draft.dependsOn, id]);
  };
  const save = () => {
    const title = draft.title.trim();
    if (!title) { setError("Objective: enter a title."); return; }
    if (draft.startDate && draft.dueDate && draft.dueDate < draft.startDate) { setError("Dates: due date cannot be before start date."); return; }
    const id = objective?.id ?? uid();
    if (objective && draft.dependsOn.some((from) => reaches(from, objective.id))) {
      setError("Order of work: that link would create a loop."); return;
    }
    const next = {
      ...(objective ?? {}),
      ...(objective ? {} : { planId }),
      ...initialPatch,
      id,
      title,
      priority: draft.priority,
      owner: draft.owner.trim(),
      acceptance: draft.acceptance.trim(),
      dependsOn: draft.dependsOn,
      startDate: draft.startDate,
      startTime: "",
      dueDate: draft.dueDate,
      endDate: draft.dueDate,
      endTime: "",
      done: objective?.done ?? false,
      sprint: objective?.sprint ?? null,
    };
    const subtasks = objective ? task.subtasks.map((x) => (x.id === objective.id ? next : x)) : [...task.subtasks, next];
    const riskList = task.riskList ?? (task.risks || "").split(/[;,\n]/).map((x) => x.trim()).filter(Boolean)
      .map((text, i) => ({ id: `setup-${i}`, text, chance: 2, impact: 2, response: "", closed: false }));
    const change = { subtasks };
    if (draft.riskText.trim()) change.riskList = [...riskList, {
      id: uid(), text: draft.riskText.trim(), chance: draft.chance, impact: draft.impact,
      itemId: id, response: "", closed: false,
    }];
    data.updateProject(task.id, change);
    onSaved?.(next);
    onClose();
  };
  const remove = () => {
    if (!objective || !window.confirm(`Delete “${objective.title}”? Its risks will be kept.`)) return;
    const subtasks = task.subtasks.filter((x) => x.id !== objective.id).map((x) => ({ ...x, dependsOn: (x.dependsOn ?? []).filter((id) => id !== objective.id) }));
    const riskList = task.riskList ?? (task.risks || "").split(/[;,\n]/).map((x) => x.trim()).filter(Boolean)
      .map((text, i) => ({ id: `setup-${i}`, text, chance: 2, impact: 2, response: "", closed: false }));
    data.updateProject(task.id, { subtasks, riskList: riskList.map((r) => (r.itemId === objective.id ? { ...r, itemId: "" } : r)) });
    onClose();
  };

  return (
    <Modal title={objective ? "Edit objective" : "Add objective"} onClose={onClose} fullScreenMobile footer={
      <><button type="button" onClick={onClose}>Cancel</button><button type="button" className={s.save} onClick={save}>Save</button></>
    }>
      <div className={s.form}>
        <section><h3>What needs to be done</h3><label>Objective title<input value={draft.title} onChange={(e) => set("title", e.target.value)} /></label><label>Acceptance criteria<textarea rows={3} value={draft.acceptance} onChange={(e) => set("acceptance", e.target.value)} /></label><label>Start date<input type="date" value={draft.startDate} onChange={(e) => set("startDate", e.target.value)} /></label><label>Due date<input type="date" min={draft.startDate || undefined} value={draft.dueDate} onChange={(e) => set("dueDate", e.target.value)} /></label></section>
        <section><h3>Priority and owner</h3><div className={s.priorities}>{PRIORITIES.map((p) => <button key={p} type="button" aria-pressed={draft.priority === p} data-priority={p} onClick={() => set("priority", p)}>{choiceLabel(task, "objectivePriority", p)}</button>)}</div><label>Assignee<select value={draft.owner} onChange={(e) => set("owner", e.target.value)}><option value="">Unassigned</option>{[...assigned, ...people].map((p) => <option key={p}>{p}</option>)}</select></label>{!people.length && <button type="button" onClick={() => { window.dispatchEvent(new Event("open-project-team")); onClose(); }}>Add person</button>}</section>
        <section><h3>Order of work</h3><p>Press a link when this objective must be done after that one.</p>
          {other.length > 6 && <label className={s.search}><Search size={16} /><input aria-label="Search objectives" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search objectives" /></label>}
          <div className={s.links}>{plans.map((plan) => {
            const items = unfinished.filter((x) => planOf(x).id === plan.id);
            if (!items.length) return null;
            return <div key={plan.id} className={s.planGroup}><b>{plan.name}</b>{items.map((x) => {
            const pressed = draft.dependsOn.includes(x.id);
            const reason = loopReason(x.id);
            const disabled = !pressed && Boolean(reason);
            return <div key={x.id} className={s.linkRow}>
              <button type="button" className={s.linkButton} aria-pressed={pressed} disabled={disabled} title={reason || (pressed ? "Remove link" : "Done after this")} onClick={() => toggle(x.id)}><Link2 size={18} /></button>
              <span><b>{x.title}</b><small>{x.sprint ? "In sprint" : "Waiting"}{pressed ? " · Done after this" : ""}</small>{disabled && <small>{reason}</small>}</span>
            </div>;
            })}</div>;
          })}{!unfinished.length && <p>No unfinished objectives found.</p>}</div>
          {!!finishedLinked.length && <div className={s.finished}><h4>Already finished</h4>{finishedLinked.map((x) => <div key={x.id} className={s.linkRow}><button type="button" className={s.linkButton} aria-pressed="true" title="Remove finished link" onClick={() => toggle(x.id)}><Link2 size={18} /></button><span><b>{x.title}</b><small>Finished · Remove link</small></span></div>)}</div>}
        </section>
        <details className={s.risk}><summary>Risk (optional)</summary><div><label>Risk description<input value={draft.riskText} onChange={(e) => set("riskText", e.target.value)} /></label><label>Chance<select value={draft.chance} onChange={(e) => set("chance", Number(e.target.value))}>{[1,2,3].map((n) => <option key={n} value={n}>{words[n]}</option>)}</select></label><label>Impact<select value={draft.impact} onChange={(e) => set("impact", Number(e.target.value))}>{[1,2,3].map((n) => <option key={n} value={n}>{words[n]}</option>)}</select></label></div></details>
        {error && <p role="alert" className={s.error}>{error}</p>}
        {objective && <button type="button" className={s.delete} onClick={remove}>Delete objective</button>}
      </div>
    </Modal>
  );
}
