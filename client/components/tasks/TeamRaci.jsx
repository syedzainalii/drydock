"use client";

import { useRef, useState } from "react";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import s from "./Register.module.css";
import Modal from "../common/Modal";

const GROUPS = [
  { key: "owner", label: "Project manager", note: "Leads the project and is answerable for delivery" },
  { key: "team", label: "Team members", note: "Carry out the work" },
  { key: "stakeholders", label: "Stakeholders", note: "Affected by the project; consulted and updated" },
  { key: "shareholders", label: "Shareholders", note: "Fund or own the business; kept informed" },
];
const names = (text) => (text || "").split(",").map((x) => x.trim()).filter(Boolean);
const initials = (name) => name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
const everyone = (source) => [...new Set(GROUPS.flatMap((g) => names(source[g.key])))];

/* ---------- Team directory ---------- */

const BLANK = { name: "", group: "team", title: "", old: null };

export function Team({ task, data }) {
  const [draft, setDraft] = useState(BLANK);
  const [popup, setPopup] = useState(false);
  const form = useRef(null);
  const titles = task.jobTitles ?? {};

  // Keeps plan items and the RACI matrix in step when someone is renamed or removed.
  const commit = (next, from, to) => {
    const change = { ...next, raci: names(next.team ?? task.team).length > 0 };
    const gone = from && (from !== to) && !everyone({ ...task, ...next }).includes(from);
    if (gone) {
      const swap = (text) => names(text).map((n) => (n === from ? to : n)).filter(Boolean).join(", ");
      change.subtasks = task.subtasks.map((x) => (x.owner === from ? { ...x, owner: to } : x));
      if (task.raciData) {
        change.raciData = task.raciData.map((r) => ({
          ...r, responsible: swap(r.responsible), accountable: swap(r.accountable), consulted: swap(r.consulted), informed: swap(r.informed),
        }));
      }
    }
    data.updateProject(task.id, change);
  };

  const submit = (e) => {
    e.preventDefault();
    const name = draft.name.replaceAll(",", " ").trim();
    if (!name) return;
    const next = {};
    const list = (key) => names(next[key] ?? task[key]);
    if (draft.old) next[draft.old.group] = list(draft.old.group).filter((n) => n !== draft.old.name).join(", ");
    next[draft.group] = (draft.group === "owner" ? [name] : [...new Set([...list(draft.group), name])]).join(", ");
    next.jobTitles = { ...titles, [name]: draft.title.trim() };
    commit(next, draft.old?.name, name);
    setDraft(BLANK);
    setPopup(false);
  };

  const edit = (name, group) => {
    setDraft({ name, group, title: titles[name] ?? "", old: { name, group } });
    setPopup(true);
    form.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  const remove = (name, group) => {
    if (!window.confirm(`Remove ${name}?`)) return;
    commit({ [group]: names(task[group]).filter((n) => n !== name).join(", ") }, name, "");
    setDraft(BLANK);
    setPopup(false);
  };

  return (
    <div className={s.reg}>
      {GROUPS.map((g) => (
        <section key={g.key} className={s.group} data-role={g.key}>
          <header>
            <h2>{g.label} <span>{names(task[g.key]).length}</span></h2>
            <small>{g.note}</small>
          </header>
          {names(task[g.key]).map((name) => {
            const count = task.subtasks.filter((x) => x.owner === name).length;
            return (
              <div key={name} className={s.person}>
                <i>{initials(name)}</i>
                <span><b>{name}</b><small>{titles[name] || "Job title not set"} · {count} assigned {count === 1 ? "task" : "tasks"}</small></span>
                <button type="button" aria-label={`Edit ${name} in ${g.label}`} onClick={() => edit(name, g.key)}><Pencil size={15} /></button>
                <button type="button" aria-label={`Remove ${name} from ${g.label}`} onClick={() => remove(name, g.key)}><Trash2 size={15} /></button>
              </div>
            );
          })}
          {!names(task[g.key]).length && <p className={s.none}>No one added.</p>}
        </section>
      ))}
      <button type="button" className={s.solid} onClick={() => { setDraft(BLANK); setPopup(true); }}><Plus size={16} /> Add person</button>

      {popup && <Modal title={draft.old ? "Edit person" : "Add a person"} onClose={() => setPopup(false)}><form ref={form} onSubmit={submit} className={s.form}>
        <h2>{draft.old ? "Edit person" : "Add a person"}</h2>
        <label className={s.wide}>Full name<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
        <label>Project role<select value={draft.group} onChange={(e) => setDraft({ ...draft, group: e.target.value })}>{GROUPS.map((g) => <option key={g.key} value={g.key}>{g.label}</option>)}</select></label>
        <label>Job title<input value={draft.title} placeholder="e.g. QA engineer" onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></label>
        <div className={`${s.wide} ${s.actions}`}>
          <button type="submit" className={s.solid}>{draft.old ? <Check size={16} /> : <Plus size={16} />} {draft.old ? "Save changes" : "Add person"}</button>
          {draft.old && <button type="button" onClick={() => { setDraft(BLANK); setPopup(false); }}>Cancel</button>}
        </div>
      </form></Modal>}
    </div>
  );
}

/* ---------- RACI matrix ---------- */

const COLUMNS = { R: "responsible", A: "accountable", C: "consulted", I: "informed" };
const MEANING = { R: "Responsible: does the work", A: "Accountable: approves it (one person only)", C: "Consulted: gives input", I: "Informed: receives updates" };
const PLACEHOLDERS = ["Team", "Owner", "Stakeholders", "Organization"];
const ACTIVITIES = ["Plan and scope", "Execute work", "Review and approve", "Release and handover"];

function rowsOf(task) {
  if (task.raciData) return task.raciData;
  const manager = names(task.owner);
  const team = names(task.team).filter((n) => !manager.includes(n));
  return ACTIVITIES.map((work) => ({
    work,
    responsible: (team.length ? team : manager).join(", "),
    accountable: manager.join(", "),
    consulted: names(task.stakeholders).join(", "),
    informed: names(task.shareholders).join(", "),
  }));
}

export function Raci({ task, data }) {
  const [editing, setEditing] = useState(false);
  const [work, setWork] = useState("");
  const [rowPopup, setRowPopup] = useState(false);
  const crew = everyone(task);
  const real = (n) => crew.includes(n) || !PLACEHOLDERS.includes(n);
  const rows = rowsOf(task).map((r) => ({
    ...r, ...Object.fromEntries(Object.values(COLUMNS).map((k) => [k, names(r[k]).filter(real).join(", ")])),
  }));
  const people = [...new Set([...crew, ...rows.flatMap((r) => Object.values(COLUMNS).flatMap((k) => names(r[k])))])];
  const save = (raciData) => data.updateProject(task.id, { raciData });
  const roleOf = (row, person) => ["R", "A", "C", "I"].filter((l) => names(row[COLUMNS[l]]).includes(person)).join("");

  const assign = (index, person, value) => save(rows.map((row, i) => {
    if (i !== index) return row;
    const out = { ...row };
    Object.entries(COLUMNS).forEach(([letter, key]) => {
      let list = names(row[key]).filter((n) => n !== person);
      if (value.includes(letter)) list = letter === "A" ? [person] : [...list, person];
      out[key] = list.join(", ");
    });
    return out;
  }));

  const issues = rows.flatMap((r) => [
    !r.accountable && `“${r.work}” has no Accountable person.`,
    names(r.accountable).length > 1 && `“${r.work}” has more than one Accountable person.`,
    !r.responsible && `“${r.work}” has no Responsible person.`,
  ].filter(Boolean));

  const add = (e) => {
    e.preventDefault();
    if (!work.trim()) return;
    save([...rows, { work: work.trim(), responsible: "", accountable: "", consulted: "", informed: "" }]);
    setWork("");
    setRowPopup(false);
    setEditing(true);
  };

  return (
    <div className={s.reg}>
      <div className={s.bar}>
        <h2>Responsibility matrix</h2>
        <button type="button" onClick={() => setEditing(!editing)}>{editing ? <Check size={15} /> : <Pencil size={15} />} {editing ? "Done" : "Edit matrix"}</button>
      </div>
      <ul className={s.legend}>
        {Object.entries(MEANING).map(([letter, text]) => <li key={letter}><i data-role={letter}>{letter}</i>{text}</li>)}
      </ul>

      {!people.length ? <p className={s.empty}>Add people in the Team tab to build the matrix.</p> : (
        <div className={s.scroll}>
          <table className={s.matrix}>
            <thead>
              <tr><th scope="col">Activity</th>{people.map((p) => <th key={p} scope="col">{p}<small>{task.jobTitles?.[p]}</small></th>)}</tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i}>
                  <th scope="row">
                    {row.work}
                    {editing && <button type="button" aria-label={`Delete activity ${row.work}`} onClick={() => save(rows.filter((_, j) => j !== i))}><Trash2 size={14} /></button>}
                  </th>
                  {people.map((p) => {
                    const role = roleOf(row, p);
                    return (
                      <td key={p}>
                        {editing ? (
                          <select aria-label={`${p} on ${row.work}`} value={role} onChange={(e) => assign(i, p, e.target.value)}>
                            {!["", "R", "A", "RA", "C", "I"].includes(role) && <option value={role}>{role}</option>}
                            <option value="">–</option><option value="R">R</option><option value="A">A</option><option value="RA">R/A</option><option value="C">C</option><option value="I">I</option>
                          </select>
                        ) : role ? <i data-role={role[0]}>{role.split("").join("/")}</i> : <span>–</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {people.length > 0 && (
        <div className={s.check} data-ok={!issues.length} role="status">
          <b>{issues.length ? `${issues.length} ${issues.length === 1 ? "issue" : "issues"} to fix` : "Matrix is complete"}</b>
          {issues.map((x, i) => <p key={i}>{x}</p>)}
        </div>
      )}

      <button type="button" className={s.solid} onClick={() => setRowPopup(true)}><Plus size={16} /> Add activity</button>
      {rowPopup && <Modal title="Add activity" onClose={() => setRowPopup(false)}><form onSubmit={add} className={s.form}>
        <label className={s.wide}>New activity or deliverable<input value={work} onChange={(e) => setWork(e.target.value)} /></label>
        <div className={`${s.wide} ${s.actions}`}><button type="submit" className={s.solid}><Plus size={16} /> Add activity</button></div>
      </form></Modal>}
    </div>
  );
}