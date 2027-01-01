"use client";

import { useRef, useState } from "react";
import { Check, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import s from "./Register.module.css";
import Modal from "../../../common/Modal";
import { allPeople } from "../shared/peopleUtils";
import { choiceLabel } from "../shared/choiceUtils";

const LEVELS = ["", "Low", "Medium", "High"];
const BLANK = { text: "", chance: 2, impact: 2, owner: "", response: "", delayImpact: "", budgetImpact: "" };
const names = (text) => (text || "").split(",").map((x) => x.trim()).filter(Boolean);

// Likelihood x impact gives the rating.
const rate = (r) => (r.chance * r.impact >= 6 ? "High" : r.chance * r.impact >= 3 ? "Medium" : "Low");

export function Risks({ task, data }) {
  const risks = task.riskList ?? (task.risks || "").split(/[;,\n]/).map((x) => x.trim()).filter(Boolean)
    .map((text, i) => ({ id: `setup-${i}`, text, chance: 2, impact: 2, owner: "", response: "", delayImpact: "", budgetImpact: "", closed: false }));
  const people = allPeople(task);
  const [draft, setDraft] = useState(BLANK);
  const [popup, setPopup] = useState(false);
  const [cell, setCell] = useState("");
  const form = useRef(null);
  const editing = Boolean(draft.id);

  const save = (riskList) => data.updateProject(task.id, { riskList });
  const keyOf = (r) => `${r.chance}-${r.impact}`;
  const score = (r) => r.chance * r.impact;
  const open = risks.filter((r) => !r.closed);
  // Only the combinations that actually hold a risk get a box.
  const boxes = [...new Set(open.map(keyOf))]
    .map((key) => ({ key, list: open.filter((r) => keyOf(r) === key) }))
    .sort((a, b) => score(b.list[0]) - score(a.list[0]));
  const filter = boxes.some((b) => b.key === cell) ? cell : "";
  const shown = risks.filter((r) => !filter || keyOf(r) === filter).sort((a, b) => a.closed - b.closed || score(b) - score(a));

  const submit = (e) => {
    e.preventDefault();
    if (!draft.text.trim()) return;
    const clean = { ...draft, text: draft.text.trim() };
    save(editing
      ? risks.map((r) => (r.id === draft.id ? clean : r))
      : [...risks, { ...clean, id: Math.random().toString(36).slice(2, 9), closed: false }]);
    setDraft(BLANK);
    setPopup(false);
    setCell("");
  };
  const edit = (risk) => {
    setDraft({ ...BLANK, ...risk });
    setPopup(true);
    form.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  const remove = () => {
    if (!window.confirm(`Delete the risk “${draft.text}”?`)) return;
    save(risks.filter((r) => r.id !== draft.id));
    setDraft(BLANK);
    setPopup(false);
  };
  const set = (key, value) => setDraft({ ...draft, [key]: value });

  return (
    <div className={s.reg}>
      {boxes.length > 0 && (
        <div className={s.boxes}>
          {boxes.map(({ key, list }) => (
            <button key={key} type="button" className={s.box} data-rating={rate(list[0])} aria-pressed={filter === key} onClick={() => setCell(filter === key ? "" : key)}>
              <b>{list.length}</b>
              <span>{rate(list[0])} rating</span>
              <small>Likelihood {LEVELS[list[0].chance]} · Impact {LEVELS[list[0].impact]}</small>
            </button>
          ))}
        </div>
      )}

      <h2>Risk register ({open.length} open)</h2>
      <div className={s.riskGrid}>
      {shown.map((r) => (
        <article key={r.id} className={s.risk} data-rating={rate(r)} data-closed={r.closed}>
          <header>
            <h3>{r.text}</h3>
            <span className={s.badge}>{r.closed ? "Resolved" : rate(r)}</span>
          </header>
          {r.itemId && <p className={s.objective}><small>Objective</small>{task.subtasks.find((x) => x.id === r.itemId)?.title || "Deleted objective"}</p>}
          <div className={s.compactRow}>
            <div><small>Likelihood</small><b>{choiceLabel(task, "riskLevels", r.chance)}</b></div>
            <div><small>Impact</small><b>{choiceLabel(task, "riskLevels", r.impact)}</b></div>
            {r.owner && <div><small>Owner</small><b>{r.owner}</b></div>}
            {r.delayImpact && <div><small>Potential delay</small><b>{r.delayImpact}</b></div>}
            {r.budgetImpact && <div><small>Budget increase</small><b>{r.budgetImpact}</b></div>}
          </div>
          {r.response && <p className={s.mitigation}><small>Mitigation plan</small>{r.response}</p>}
          <div className={s.actions}>
            <button type="button" onClick={() => edit(r)}><Pencil size={15} /> Edit</button>
            <button type="button" onClick={() => save(risks.map((x) => (x.id === r.id ? { ...x, closed: !x.closed } : x)))}>
              {r.closed ? <RotateCcw size={15} /> : <Check size={15} />} {r.closed ? "Reopen" : "Mark resolved"}
            </button>
          </div>
        </article>
      ))}
      </div>
      {!shown.length && <p className={s.empty}>No risks recorded yet.</p>}
      <button type="button" className={s.solid} onClick={() => { setDraft(BLANK); setPopup(true); }}><Plus size={16} /> Add risk</button>

      {popup && <Modal title={editing ? "Edit Risk & Impact Assessment" : "Add Risk & Impact Assessment"} onClose={() => setPopup(false)}><form ref={form} onSubmit={submit} className={s.form}>
        <h2>{editing ? "Edit Risk & Impact Assessment" : "Add Risk & Impact Assessment"}</h2>
        <label className={s.wide}>Risk event
          <input value={draft.text} onChange={(e) => set("text", e.target.value)} placeholder="What could increase the budget or delay the task?" />
        </label>
        <label>Likelihood<select value={draft.chance} onChange={(e) => set("chance", Number(e.target.value))}>{[1, 2, 3].map((n) => <option key={n} value={n}>{choiceLabel(task, "riskLevels", n)}</option>)}</select></label>
        <label>Impact<select value={draft.impact} onChange={(e) => set("impact", Number(e.target.value))}>{[1, 2, 3].map((n) => <option key={n} value={n}>{choiceLabel(task, "riskLevels", n)}</option>)}</select></label>
        <label className={s.wide}>Risk owner<select value={draft.owner} onChange={(e) => set("owner", e.target.value)}>
          <option value="">Unassigned</option>
          {people.map((p) => <option key={p}>{p}</option>)}
        </select></label>
        <label>Potential delay<input value={draft.delayImpact} onChange={(e) => set("delayImpact", e.target.value)} placeholder="e.g. 5 working days" /></label>
        <label>Potential budget increase<input value={draft.budgetImpact} onChange={(e) => set("budgetImpact", e.target.value)} placeholder="e.g. $10,000 or 15%" /></label>
        <label className={s.wide}>Mitigation plan<textarea rows={3} value={draft.response} onChange={(e) => set("response", e.target.value)} /></label>
        <div className={`${s.wide} ${s.actions}`}>
          <button type="submit" className={s.solid}>{editing ? <Check size={16} /> : <Plus size={16} />} {editing ? "Save changes" : "Add risk"}</button>
          {editing && <button type="button" onClick={() => { setDraft(BLANK); setPopup(false); }}>Cancel</button>}
          {editing && <button type="button" onClick={remove}><Trash2 size={15} /> Delete</button>}
        </div>
      </form></Modal>}
    </div>
  );
}