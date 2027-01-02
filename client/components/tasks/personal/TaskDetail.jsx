"use client";

import Link from "next/link";
import { useState } from "react";
import { Anchor, ArrowLeft, Check, Compass, ListChecks, Pencil, Plus, Settings2, Timer, Trash2 } from "lucide-react";
import SideRail from "../../common/SideRail";
import r from "../../common/SideRail.module.css";
import TimePicker from "../../TimePicker";
import { DEFAULT_QUADRANT, techniqueName, techniques } from "../techniques";
import QuadrantPicker from "./QuadrantPicker";
import SubtaskEditor from "./SubtaskEditor";
import w from "./Workspace.module.css";

export default function TaskDetail({ task, data, close }) {
  const [section, setSection] = useState("overview");
  const [step, setStep] = useState("");
  const [draft, setDraft] = useState(null); // the title while editing
  const total = task.subtasks.length;
  const done = task.subtasks.filter((x) => x.done).length;
  const percent = task.done ? 100 : total ? Math.round((done / total) * 100) : 0;
  const next = task.subtasks.find((x) => !x.done);
  const isFrog = Boolean(task.big && !task.frogStep);
  const change = (patch) => data.updateProject(task.id, patch);

  const addStep = (e) => {
    e.preventDefault();
    data.addSubtask(task.id, step);
    setStep("");
  };
  const saveTitle = (e) => {
    e.preventDefault();
    data.renameTask(task.id, draft);
    setDraft(null);
  };
  const remove = () => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    close();
    data.deleteTask(task.id);
  };

  const adder = (
    <form className={w.addRow} onSubmit={addStep}>
      <input aria-label="Step name" placeholder="Add a step…" value={step} onChange={(e) => setStep(e.target.value)} />
      <button type="submit" className={w.primary}><Plus size={17} /> Add</button>
    </form>
  );

  return (
    <div className={r.layout} data-wide>
      <SideRail
        label="Task"
        current={section}
        onPick={setSection}
        items={[
          { id: "overview", name: "Overview", icon: Compass },
          { id: "steps", name: "Steps", icon: ListChecks, count: total - done },
          { id: "details", name: "Details", icon: Settings2 },
        ]}
        footer={{ name: "Back", icon: ArrowLeft, onClick: close }}
      />
      <div className={`${r.content} ${w.page}`}>
        <header className={w.hero} data-q={task.quadrant ?? DEFAULT_QUADRANT}>
          <div className={w.ring} style={{ "--p": percent }} role="img" aria-label={`${percent}% complete`}><b>{percent}%</b></div>
          <div>
            <small>{[techniqueName(task), task.category, task.due && `due ${task.due}`, task.time !== "Anytime" && task.time].filter(Boolean).join(" · ")}</small>
            {draft === null ? (
              <h1>{task.title} <button type="button" aria-label="Edit title" onClick={() => setDraft(task.title)}><Pencil size={17} /></button></h1>
            ) : (
              <form className={w.addRow} onSubmit={saveTitle}>
                <input autoFocus aria-label="Task title" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setDraft(null)} />
                <button type="submit" className={w.primary} aria-label="Save title"><Check size={17} /></button>
              </form>
            )}
          </div>
        </header>

        {section === "overview" && (
          <>
            <section className={w.next}>
              <div>
                <small>{task.done ? "Docked" : next ? "Your next step" : total ? "All steps done" : "No steps yet"}</small>
                <h2>{task.done ? "This task is complete." : next?.title ?? (total ? "Bring it into harbour." : "Break it into small steps.")}</h2>
              </div>
              {!task.done && next && <button type="button" className={w.primary} onClick={() => data.toggleSubtask(task.id, next.id)}><Check size={18} /> Done</button>}
            </section>

            {total > 0 && (
              <ol className={w.stones} aria-label="Steps">
                {task.subtasks.map((x, i) => (
                  <li key={x.id} data-done={x.done} data-now={x === next}>
                    <button type="button" role="checkbox" aria-checked={x.done} onClick={() => data.toggleSubtask(task.id, x.id)}>
                      <i>{x.done ? <Check size={18} strokeWidth={3} /> : i + 1}</i><span>{x.title}</span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
            {adder}
            {task.notes && <p className={w.card}>{task.notes}</p>}

            <div className={w.actions}>
              <button type="button" className={w.primary} onClick={() => data.toggleTask(task.id)}><Anchor size={18} /> {task.done ? "Mark as not done" : "Complete task"}</button>
              {!task.done && <Link href="/focus" className={w.ghost}><Timer size={17} /> Focus</Link>}
              <button type="button" className={w.ghost} aria-pressed={isFrog} disabled={task.done} onClick={() => data.setFrog(task.id)}>🐸 {isFrog ? "Today's frog" : "Make it the frog"}</button>
              <button type="button" className={w.ghost} onClick={remove}><Trash2 size={17} /> Delete</button>
            </div>
          </>
        )}

        {section === "steps" && (
          <>
            {adder}
            {total ? <SubtaskEditor task={task} data={data} /> : <p className={w.card}>Add your first step above.</p>}
          </>
        )}

        {section === "details" && (
          <div className={w.card}>
            <fieldset><legend>Compass position</legend><QuadrantPicker value={task.quadrant ?? DEFAULT_QUADRANT} onChange={(q) => data.moveTask(task.id, q)} /></fieldset>
            <fieldset>
              <legend>Method</legend>
              <div className={w.chips}>{techniques.personal.map((t) => <button key={t.id} type="button" aria-pressed={task.technique === t.id} onClick={() => change({ technique: t.id })}>{t.name}</button>)}</div>
            </fieldset>
            <fieldset>
              <legend>Tag</legend>
              <div className={w.chips}>{data.categories.map((c) => <button key={c} type="button" aria-pressed={task.category === c} onClick={() => change({ category: c })}>{c}</button>)}</div>
            </fieldset>
            <fieldset>
              <legend>Due date and time</legend>
              <div className={w.pair}>
                <input type="date" aria-label="Due date" value={task.due ?? ""} onChange={(e) => change({ due: e.target.value || null })} />
                <TimePicker value={task.time === "Anytime" ? "" : task.time} onChange={(t) => change({ time: t || "Anytime" })} />
              </div>
            </fieldset>
            <fieldset><legend>Notes</legend><textarea rows={4} aria-label="Notes" placeholder="Anything worth remembering…" value={task.notes ?? ""} onChange={(e) => change({ notes: e.target.value })} /></fieldset>
          </div>
        )}
      </div>
    </div>
  );
}