"use client";

import { useState } from "react";
import { BarChart3, Check, CirclePlus, Compass, LayoutGrid, ListChecks, ScrollText, Send, SlidersHorizontal, Wind } from "lucide-react";
import { DEFAULT_QUADRANT } from "../techniques";
import EisenhowerBoard from "./EisenhowerBoard";
import { Logbook, NextStep, Shell, Steps, TaskLink, TitleAndDelete, logOf, mineOf } from "./methodKit";
import w from "./Workspace.module.css";

const names = { q1: "Do now", q2: "Plan", q3: "Hand off", q4: "Let go" };
const advice = {
  q1: "Urgent and important. Do it yourself, today.",
  q2: "Important, not urgent. Give it a date and protect that time.",
  q3: "Urgent, not important. Pass it on and follow up.",
  q4: "Neither. Drop it, or prove it matters.",
};
const zone = (t) => t.quadrant ?? DEFAULT_QUADRANT;
const quadrantFor = (urgent, important) => (important ? (urgent ? "q1" : "q2") : urgent ? "q3" : "q4");

// Two plain questions decide the quadrant.
function Questions({ quadrant, onChange }) {
  const urgent = quadrant === "q1" || quadrant === "q3";
  const important = quadrant === "q1" || quadrant === "q2";
  const ask = (text, value, set) => (
    <div className={w.question}>
      <b>{text}</b>
      <div role="radiogroup" aria-label={text}>
        {[["Yes", true], ["No", false]].map(([name, answer]) => (
          <button key={name} type="button" role="radio" aria-checked={value === answer} onClick={() => set(answer)}>{name}</button>
        ))}
      </div>
    </div>
  );
  return (
    <>
      {ask("Is it urgent?", urgent, (v) => onChange(quadrantFor(v, important)))}
      {ask("Is it important?", important, (v) => onChange(quadrantFor(urgent, v)))}
      <p className={w.verdict} data-q={quadrant} aria-live="polite"><b>{names[quadrant]}</b><span>{advice[quadrant]}</span></p>
    </>
  );
}

function NewTask({ preset, data, onDone }) {
  const [title, setTitle] = useState("");
  const [quadrant, setQuadrant] = useState(names[preset] ? preset : DEFAULT_QUADRANT);
  const [due, setDue] = useState("");
  const [delegate, setDelegate] = useState("");
  const [tag, setTag] = useState(data.categories[0]);
  const submit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    data.addTask({ title, category: tag, due, space: "personal", technique: "eisenhower", quadrant, ...(quadrant === "q3" && { delegate }) });
    onDone();
  };
  return (
    <form className={w.card} onSubmit={submit}>
      <label className={w.headline}><small>What has come up?</small><input autoFocus value={title} placeholder="Write it here…" onChange={(e) => setTitle(e.target.value)} /></label>
      <Questions quadrant={quadrant} onChange={setQuadrant} />
      {(quadrant === "q1" || quadrant === "q2") && (
        <fieldset><legend>{quadrant === "q1" ? "Deadline" : "Schedule it for"}</legend><input type="date" aria-label="Date" value={due} onChange={(e) => setDue(e.target.value)} /></fieldset>
      )}
      {quadrant === "q3" && (
        <fieldset><legend>Who will do it?</legend><input aria-label="Who will do it" value={delegate} placeholder="Name" onChange={(e) => setDelegate(e.target.value)} /></fieldset>
      )}
      <fieldset><legend>Tag</legend><div className={w.chips}>{data.categories.map((c) => <button key={c} type="button" aria-pressed={tag === c} onClick={() => setTag(c)}>{c}</button>)}</div></fieldset>
      <button type="submit" className={w.primary} disabled={!title.trim()}>Place on the compass</button>
    </form>
  );
}

export function EisenhowerSpace({ data, section, preset, go, addFrom, close }) {
  const mine = mineOf("eisenhower", data);
  const open = mine.filter((t) => !t.done);
  const in_ = (q) => open.filter((t) => zone(t) === q);
  const log = logOf("eisenhower", data);
  const planned = open.length ? Math.round((in_("q2").length / open.length) * 100) : 0;
  const late = open.filter((t) => t.due && t.due < data.today).length;

  const sections = [
    { id: "overview", name: "Overview", icon: Compass },
    { id: "board", name: "Matrix", icon: LayoutGrid, count: open.length },
    { id: "add", name: "New task", icon: CirclePlus },
    { id: "handoff", name: "Delegation", icon: Send, count: in_("q3").length },
    { id: "clear", name: "Clear-out", icon: Wind, count: in_("q4").length },
    { id: "log", name: "Log", icon: ScrollText },
  ];

  return (
    <Shell label="Eisenhower" sections={sections} section={section} onSection={go} backName="Personal Tasks" onBack={close}
      eyebrow="Urgent and important" title="Eisenhower"
      action={<button type="button" className={w.primary} onClick={() => go("add")}><CirclePlus size={18} /> New task</button>}>

      {section === "overview" && (
        <>
          <div className={w.matrix}>
            {Object.keys(names).map((q) => (
              <section key={q} className={w.tile} data-q={q}>
                <header><h2>{names[q]}</h2><b>{in_(q).length}</b></header>
                {in_(q).slice(0, 3).map((t) => <TaskLink key={t.id} task={t} />)}
                {!in_(q).length && <small>Empty</small>}
              </section>
            ))}
          </div>
          <div className={w.card}>
            <h2>Your balance</h2>
            <p className={w.share}><span>In Plan</span><i><u style={{ width: `${planned}%` }} /></i><b>{planned}%</b></p>
            <p>{!open.length ? "Add a task to see your balance." : in_("q1").length > in_("q2").length ? "You are firefighting. Move important work to Plan before it becomes urgent." : "Good. Important work is being planned ahead."}{late > 0 && ` ${late} overdue.`}</p>
          </div>
        </>
      )}

      {section === "board" && <EisenhowerBoard tasks={mine} today={data.today} onToggle={data.toggleTask} onMove={data.moveTask} onAdd={addFrom} />}
      {section === "add" && <NewTask key={preset} preset={preset} data={data} onDone={() => go("board")} />}

      {section === "handoff" && (in_("q3").length ? in_("q3").map((t) => (
        <div key={t.id} className={w.row}>
          <TaskLink task={t} />
          <input aria-label={`Who will do ${t.title}`} placeholder="Handed to…" value={t.delegate ?? ""} onChange={(e) => data.updateProject(t.id, { delegate: e.target.value })} />
          <input type="date" aria-label={`Follow up on ${t.title}`} value={t.followUp ?? ""} onChange={(e) => data.updateProject(t.id, { followUp: e.target.value })} />
          <button type="button" className={w.ghost} onClick={() => data.toggleTask(t.id)}><Check size={16} /> Done</button>
        </div>
      )) : <p className={w.card}>Nothing to hand off. Tasks marked urgent but not important appear here.</p>)}

      {section === "clear" && (in_("q4").length ? in_("q4").map((t) => (
        <div key={t.id} className={w.row}>
          <TaskLink task={t} />
          <button type="button" className={w.ghost} onClick={() => data.moveTask(t.id, "q2")}>It matters, plan it</button>
          <button type="button" className={w.primary} onClick={() => data.deleteTask(t.id)}><Wind size={16} /> Drop it</button>
        </div>
      )) : <p className={w.card}>No distractions. Your deck is clear.</p>)}

      {section === "log" && <Logbook entries={log} data={data} empty="Finished tasks appear here." />}
    </Shell>
  );
}

export function EisenhowerTask({ task, data, close }) {
  const [section, setSection] = useState("overview");
  const q = zone(task);
  const sections = [
    { id: "overview", name: "Position", icon: Compass },
    { id: "priority", name: "Priority", icon: SlidersHorizontal },
    { id: "steps", name: "Actions", icon: ListChecks, count: task.subtasks.filter((x) => !x.done).length },
  ];
  return (
    <Shell label="This task" sections={sections} section={section} onSection={setSection} backName="Eisenhower" onBack={close}
      eyebrow={`${names[q]} · ${task.category}`} title={task.title}
      action={<button type="button" className={w.primary} onClick={() => data.toggleTask(task.id)}><Check size={18} /> {task.done ? "Reopen" : "Complete"}</button>}>

      {section === "overview" && (
        <>
          <div className={w.mini} role="img" aria-label={`Placed in ${names[q]}`}>
            {Object.keys(names).map((x) => <div key={x} data-q={x} data-on={x === q}>{names[x]}</div>)}
          </div>
          <p className={w.verdict} data-q={q}><b>{names[q]}</b><span>{advice[q]}</span></p>
          <p className={w.card}>{[task.due && `Due ${task.due}`, task.delegate && `Handed to ${task.delegate}`, task.followUp && `Follow up ${task.followUp}`].filter(Boolean).join(" · ") || "No date or owner set."}</p>
          <NextStep task={task} data={data} />
          <TitleAndDelete task={task} data={data} close={close} />
        </>
      )}

      {section === "priority" && (
        <div className={w.card}>
          <Questions quadrant={q} onChange={(next) => data.moveTask(task.id, next)} />
          <fieldset><legend>Due date</legend><input type="date" aria-label="Due date" value={task.due ?? ""} onChange={(e) => data.updateProject(task.id, { due: e.target.value || null })} /></fieldset>
          <fieldset><legend>Handed to</legend><input aria-label="Handed to" value={task.delegate ?? ""} placeholder="Name" onChange={(e) => data.updateProject(task.id, { delegate: e.target.value })} /></fieldset>
        </div>
      )}

      {section === "steps" && <Steps task={task} data={data} word="action" />}
    </Shell>
  );
}