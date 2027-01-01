"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import Modal from "../../../common/Modal";
import s from "./PeopleEditor.module.css";

const uid = () => `section-${Math.random().toString(36).slice(2, 9)}`;
const JOBS = ["Program manager", "Project director", "Product owner", "Scrum master", "Project manager", "QA engineer", "Developer", "Designer", "Business analyst"];

export default function PeopleEditor({ sections, jobTitles = {}, onChange }) {
  const [popup, setPopup] = useState(false);
  const [draft, setDraft] = useState({ name: "", title: "", sectionId: "", oldName: "" });
  const [sectionPopup, setSectionPopup] = useState(false);
  const [sectionDraft, setSectionDraft] = useState({ id: "", label: "", description: "", color: "#2fa9b5" });
  const openPerson = (sectionId, person = "") => {
    setDraft({ name: person, title: person ? jobTitles[person] ?? "" : "", sectionId, oldName: person });
    setPopup(true);
  };
  const savePerson = (e) => {
    e.preventDefault();
    const name = draft.name.replaceAll(",", " ").trim();
    if (!name) return;
    let next = sections.map((section) => ({ ...section, people: [...(section.people ?? [])] }));
    if (draft.oldName) next = next.map((section) => ({ ...section, people: section.people.filter((x) => x !== draft.oldName) }));
    next = next.map((section) => section.id === draft.sectionId ? { ...section, people: [...new Set([...section.people.filter((x) => x !== name), name])] } : section);
    const titles = { ...jobTitles, [name]: draft.title.trim() };
    if (draft.oldName && draft.oldName !== name) delete titles[draft.oldName];
    onChange(next, titles, { oldName: draft.oldName, name });
    setPopup(false);
  };
  const removePerson = (sectionId, name) => {
    if (!window.confirm(`Remove ${name}?`)) return;
    onChange(sections.map((section) => section.id === sectionId ? { ...section, people: section.people.filter((x) => x !== name) } : section), jobTitles, { removedName: name });
  };
  const openSection = (section = null) => {
    setSectionDraft(section ? { id: section.id, label: section.label, description: section.description ?? "", color: section.color ?? "#2fa9b5" } : { id: "", label: "", description: "", color: "#2fa9b5" });
    setSectionPopup(true);
  };
  const saveSection = (e) => {
    e.preventDefault();
    if (!sectionDraft.label.trim()) return;
    const next = sectionDraft.id
      ? sections.map((section) => section.id === sectionDraft.id ? { ...section, label: sectionDraft.label.trim(), description: sectionDraft.description.trim(), color: sectionDraft.color } : section)
      : [...sections, { id: uid(), key: uid(), label: sectionDraft.label.trim(), description: sectionDraft.description.trim(), color: sectionDraft.color, people: [] }];
    onChange(next, jobTitles);
    setSectionPopup(false);
  };
  const deleteSection = (section) => {
    const targets = sections.filter((x) => x.id !== section.id);
    if (!targets.length) return;
    const target = section.people?.length ? window.prompt(`Move ${section.people.length} people to which section?\n${targets.map((x, i) => `${i + 1}. ${x.label}`).join("\n")}`) : "1";
    const index = Number(target) - 1;
    if (section.people?.length && (!targets[index])) return;
    const moved = section.people?.length ? targets[index].people ?? [] : [];
    const next = targets.map((x) => x.id === targets[index]?.id ? { ...x, people: [...new Set([...moved, ...section.people])] } : x);
    onChange(next, jobTitles);
  };
  return (
    <div className={s.editor}>
      {sections.map((section) => (
        <section key={section.id} style={{ "--section": section.color }}>
          <header><div><h3>{section.label}</h3><small>{section.description}</small></div><button type="button" aria-label={`Edit ${section.label}`} onClick={() => openSection(section)}><Pencil size={15} /></button>{!["owner", "team", "stakeholders", "shareholders"].includes(section.key) && <button type="button" aria-label={`Delete ${section.label}`} onClick={() => deleteSection(section)}><Trash2 size={15} /></button>}</header>
          {(section.people ?? []).map((name) => <div key={name} className={s.person}><i>{name.split(/\s+/).map((x) => x[0]).join("").slice(0,2).toUpperCase()}</i><span><b>{name}</b><small>{jobTitles[name] || "Job title not set"}</small></span><button type="button" aria-label={`Edit ${name}`} onClick={() => openPerson(section.id, name)}><Pencil size={15} /></button><button type="button" aria-label={`Delete ${name}`} onClick={() => removePerson(section.id, name)}><Trash2 size={15} /></button></div>)}
          <button type="button" className={s.add} onClick={() => openPerson(section.id)}><Plus size={16} /> Add person</button>
        </section>
      ))}
      <button type="button" className={s.addSection} onClick={() => openSection()}><Plus size={16} /> Add section</button>
      {popup && <Modal title={draft.oldName ? "Edit person" : "Add person"} onClose={() => setPopup(false)} footer={<><button type="button" onClick={() => setPopup(false)}>Cancel</button><button type="button" onClick={savePerson}>Save</button></>}><form onSubmit={savePerson} className={s.form}><label>Full name<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label><label>Job title<input list="job-titles" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /><datalist id="job-titles">{JOBS.map((x) => <option key={x} value={x} />)}</datalist></label><label>Section<select value={draft.sectionId} onChange={(e) => setDraft({ ...draft, sectionId: e.target.value })}>{sections.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></label></form></Modal>}
      {sectionPopup && <Modal title={sectionDraft.id ? "Edit section" : "Add section"} onClose={() => setSectionPopup(false)} footer={<><button type="button" onClick={() => setSectionPopup(false)}>Cancel</button><button type="button" onClick={saveSection}>Save</button></>}><form onSubmit={saveSection} className={s.form}><label>Name<input value={sectionDraft.label} onChange={(e) => setSectionDraft({ ...sectionDraft, label: e.target.value })} /></label><label>Description<input value={sectionDraft.description} onChange={(e) => setSectionDraft({ ...sectionDraft, description: e.target.value })} /></label><label>Colour<input type="color" value={sectionDraft.color} onChange={(e) => setSectionDraft({ ...sectionDraft, color: e.target.value })} /></label></form></Modal>}
    </div>
  );
}
