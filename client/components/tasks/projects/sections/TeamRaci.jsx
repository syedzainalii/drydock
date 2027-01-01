"use client";

import { useRef, useState } from "react";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import s from "./Register.module.css";
import Modal from "../../../common/Modal";
import PeopleEditor from "../shared/PeopleEditor";
import { ensurePeopleSections, allPeople, savePeopleSections } from "../shared/peopleUtils";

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
  const sections = ensurePeopleSections(task);
  const save = (next, titles, rename) => {
    const change = { ...savePeopleSections(task, next), jobTitles: titles };
    if (rename?.oldName && rename.oldName !== rename.name) {
      const swap = (text) => names(text).map((n) => (n === rename.oldName ? rename.name : n)).filter(Boolean).join(", ");
      change.subtasks = task.subtasks.map((x) => (x.owner === rename.oldName ? { ...x, owner: rename.name } : x));
      if (task.raciData) change.raciData = task.raciData.map((r) => ({
        ...r, responsible: swap(r.responsible), accountable: swap(r.accountable), consulted: swap(r.consulted), informed: swap(r.informed),
      }));
    }
    if (rename?.removedName) {
      const remove = (text) => names(text).filter((n) => n !== rename.removedName).join(", ");
      change.subtasks = task.subtasks.map((x) => (x.owner === rename.removedName ? { ...x, owner: "" } : x));
      if (task.raciData) change.raciData = task.raciData.map((r) => ({
        ...r, responsible: remove(r.responsible), accountable: remove(r.accountable), consulted: remove(r.consulted), informed: remove(r.informed),
      }));
    }
    data.updateProject(task.id, change);
  };
  return (
    <PeopleEditor sections={sections} jobTitles={task.jobTitles ?? {}} onChange={save} />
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
  const crew = allPeople(task);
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
                      <td key={p} data-label={p}>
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