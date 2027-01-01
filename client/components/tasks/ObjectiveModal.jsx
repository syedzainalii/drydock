"use client";

import { useState } from "react";
import Modal from "../common/Modal";
import { PRIORITIES, priorityOf } from "./objectiveUtils";

const uid = () => Math.random().toString(36).slice(2, 9);
const words = ["", "Low", "Medium", "High"];

export default function ObjectiveModal({ task, data, objective, onClose, onSaved }) {
  const [draft, setDraft] = useState({
    title: objective?.title ?? "",
    priority: priorityOf(objective?.priority),
    owner: objective?.owner ?? "",
    acceptance: objective?.acceptance ?? "",
    description: objective?.description ?? "",
    dependsOn: objective?.dependsOn ?? [],
    riskText: "",
    chance: 2,
    impact: 2,
  });
  const [error, setError] = useState("");
  const other = task.subtasks.filter((x) => x.id !== objective?.id);
  const set = (key, value) => setDraft((x) => ({ ...x, [key]: value }));
  const save = () => {
    const title = draft.title.trim();
    if (!title) { setError("Objective: enter a name."); return; }
    const id = objective?.id ?? uid();
    const reaches = (from, target, seen = new Set()) => {
      if (from === target) return true;
      if (seen.has(from)) return false;
      seen.add(from);
      const item = task.subtasks.find((x) => x.id === from);
      return (item?.dependsOn ?? []).some((x) => reaches(x, target, seen));
    };
    if (objective && draft.dependsOn.some((from) => reaches(from, objective.id))) {
      setError("Link: that would create a loop."); return;
    }
    const next = {
      ...(objective ?? {}),
      id,
      title,
      priority: draft.priority,
      owner: draft.owner,
      acceptance: draft.acceptance.trim(),
      description: draft.description.trim(),
      dependsOn: draft.dependsOn,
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
  const toggle = (id) => set("dependsOn", draft.dependsOn.includes(id) ? draft.dependsOn.filter((x) => x !== id) : [...draft.dependsOn, id]);
  const remove = () => {
    if (!objective || !window.confirm(`Delete “${objective.title}”? Its risks will be kept.`)) return;
    const subtasks = task.subtasks.filter((x) => x.id !== objective.id).map((x) => ({ ...x, dependsOn: (x.dependsOn ?? []).filter((id) => id !== objective.id) }));
    const riskList = task.riskList ?? (task.risks || "").split(/[;,\n]/).map((x) => x.trim()).filter(Boolean)
      .map((text, i) => ({ id: `setup-${i}`, text, chance: 2, impact: 2, response: "", closed: false }));
    data.updateProject(task.id, { subtasks, riskList: riskList.map((r) => (r.itemId === objective.id ? { ...r, itemId: "" } : r)) });
    onClose();
  };

  return (
    <Modal title={objective ? "Edit objective" : "Add objective"} onClose={onClose} footer={<><button type="button" onClick={onClose}>Cancel</button><button type="button" onClick={save}>Save</button></>}>
      <div>
        <label>Objective<input value={draft.title} onChange={(e) => set("title", e.target.value)} /></label>
        <label>Priority<select value={draft.priority} onChange={(e) => set("priority", e.target.value)}>{PRIORITIES.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label>Owner<input value={draft.owner} onChange={(e) => set("owner", e.target.value)} /></label>
        <label>Acceptance criteria<input value={draft.acceptance} onChange={(e) => set("acceptance", e.target.value)} /></label>
        <label>Description<textarea rows={3} value={draft.description} onChange={(e) => set("description", e.target.value)} /></label>
        <fieldset><legend>Must be done after</legend>{other.map((x) => <label key={x.id}><input type="checkbox" checked={draft.dependsOn.includes(x.id)} onChange={() => toggle(x.id)} /> {x.title}</label>)}</fieldset>
        <fieldset><legend>Optional risk</legend>
          <label>Risk description<input value={draft.riskText} onChange={(e) => set("riskText", e.target.value)} /></label>
          <label>Chance<select value={draft.chance} onChange={(e) => set("chance", Number(e.target.value))}>{[1,2,3].map((n) => <option key={n} value={n}>{words[n]}</option>)}</select></label>
          <label>Impact<select value={draft.impact} onChange={(e) => set("impact", Number(e.target.value))}>{[1,2,3].map((n) => <option key={n} value={n}>{words[n]}</option>)}</select></label>
        </fieldset>
        {error && <p role="alert">{error}</p>}
        {objective && <button type="button" onClick={remove}>Delete objective</button>}
      </div>
    </Modal>
  );
}
