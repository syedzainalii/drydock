"use client";

import { useState } from "react";
import { Plus, Send, X } from "lucide-react";
import { shift } from "../../TaskHabitContext";
import TimePicker from "../../TimePicker";
import { DEFAULT_QUADRANT, IVY_LIMIT, ivyLists } from "../techniques";
import QuadrantPicker from "./QuadrantPicker";
import w from "./Workspace.module.css";

// A new task written as a note, with its "bottle label" building up beside it.
export default function TaskComposer({ method, preset, data, onDone }) {
  const [title, setTitle] = useState("");
  const [tag, setTag] = useState(data.categories[0]);
  const [due, setDue] = useState("");
  const [time, setTime] = useState("");
  const [quadrant, setQuadrant] = useState(method === "eisenhower" && preset ? preset : DEFAULT_QUADRANT);
  const [list, setList] = useState(preset === "tomorrow" ? "tomorrow" : "today");
  const [frog, setFrog] = useState(method === "frog");
  const [step, setStep] = useState("");
  const [steps, setSteps] = useState([]);
  const [newTag, setNewTag] = useState(null);

  const ivy = ivyLists(data.tasks.filter((t) => t.space === "personal"), data.today);
  const full = { today: ivy.today.length >= IVY_LIMIT, tomorrow: ivy.carried + ivy.tomorrow.length >= IVY_LIMIT };
  const ivyDay = list === "waiting" || full[list] ? null : list === "today" ? data.today : shift(data.today, 1);

  const addStep = () => {
    if (!step.trim()) return;
    setSteps([...steps, step.trim()]);
    setStep("");
  };
  const saveTag = () => {
    const added = data.addCategory(newTag ?? "");
    if (added) setTag(added);
    setNewTag(null);
  };
  const onEnter = (action) => (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    action();
  };

  const submit = (event) => {
    event.preventDefault();
    if (!title.trim()) return;
    data.addTask({
      title, category: tag, time, due, space: "personal", technique: method, quadrant, big: frog,
      ...(method === "ivylee" && { ivyDay }),
      subtasks: steps.map((name, i) => ({ id: `${Date.now()}-${i}`, title: name, done: false })),
    });
    onDone();
  };

  return (
    <form className={w.composer} onSubmit={submit}>
      <div className={w.card}>
        <label className={w.headline}>
          <small>What needs doing?</small>
          <input autoFocus placeholder="Write it here…" value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>

        {method === "eisenhower" && (
          <fieldset><legend>Where does it belong?</legend><QuadrantPicker value={quadrant} onChange={setQuadrant} /></fieldset>
        )}
        {method === "ivylee" && (
          <fieldset>
            <legend>Which tide?</legend>
            <div className={w.chips}>
              {[["today", "Today's six"], ["tomorrow", "Tomorrow's six"], ["waiting", "Keep on shore"]].map(([id, name]) => (
                <button key={id} type="button" aria-pressed={list === id} disabled={full[id]} onClick={() => setList(id)}>{name}{full[id] ? " (full)" : ""}</button>
              ))}
            </div>
          </fieldset>
        )}

        <fieldset>
          <legend>Tag</legend>
          <div className={w.chips}>
            {data.categories.map((c) => <button key={c} type="button" aria-pressed={tag === c} onClick={() => setTag(c)}>{c}</button>)}
            {newTag === null ? (
              <button type="button" onClick={() => setNewTag("")}><Plus size={14} /> New</button>
            ) : (
              <input autoFocus aria-label="New tag" className={w.tagInput} maxLength={24} value={newTag} onChange={(e) => setNewTag(e.target.value)} onKeyDown={onEnter(saveTag)} onBlur={saveTag} />
            )}
          </div>
        </fieldset>

        <fieldset>
          <legend>When is it due?</legend>
          <div className={w.chips}>
            {[["", "No date"], [data.today, "Today"], [shift(data.today, 1), "Tomorrow"], [shift(data.today, 7), "In a week"]].map(([key, name]) => (
              <button key={name} type="button" aria-pressed={due === key} onClick={() => setDue(key)}>{name}</button>
            ))}
          </div>
          <div className={w.pair}>
            <input type="date" aria-label="Pick a date" value={due} onChange={(e) => setDue(e.target.value)} />
            <TimePicker value={time} onChange={setTime} />
          </div>
        </fieldset>

        <fieldset>
          <legend>First steps (optional)</legend>
          {steps.map((name, i) => (
            <p key={i} className={w.stepChip}><i>{i + 1}</i><span>{name}</span><button type="button" aria-label={`Remove ${name}`} onClick={() => setSteps(steps.filter((_, n) => n !== i))}><X size={15} /></button></p>
          ))}
          <div className={w.addRow}>
            <input aria-label="Step" placeholder="Add a small step…" value={step} onChange={(e) => setStep(e.target.value)} onKeyDown={onEnter(addStep)} />
            <button type="button" className={w.ghost} onClick={addStep}><Plus size={16} /> Step</button>
          </div>
        </fieldset>
      </div>

      <aside className={w.label} data-q={quadrant}>
        <small>Your task</small>
        <h2>{title || "Untitled"}</h2>
        <p>{[tag, due && `due ${due}`, time].filter(Boolean).join(" · ")}</p>
        {steps.length > 0 && <p>{steps.length} {steps.length === 1 ? "step" : "steps"}</p>}
        <label className={w.frogSwitch}><input type="checkbox" checked={frog} onChange={(e) => setFrog(e.target.checked)} /> 🐸 Make it today&apos;s frog</label>
        <button type="submit" className={w.primary} disabled={!title.trim()}><Send size={18} /> Launch task</button>
      </aside>
    </form>
  );
}