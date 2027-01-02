"use client";

import { useState } from "react";
import { ArrowLeft, Check, Plus, RotateCcw } from "lucide-react";
import { Header, markOpened } from "../../shared";
import { fromKey } from "../../TaskHabitContext";
import SideRail from "../../common/SideRail";
import r from "../../common/SideRail.module.css";
import SubtaskEditor from "./SubtaskEditor";
import w from "./Workspace.module.css";

// Which tasks belong to which method.
export const inMethod = (method, t) => {
  if (method === "frog") return t.technique === "frog" || Boolean(t.big);
  if (method === "ivylee") return t.technique === "ivylee" || Boolean(t.ivyDay);
  return !t.technique || t.technique === "eisenhower";
};

// The method screen a task was opened from, so its task page matches.
let origin = "";
export const cameFrom = (method) => { if (method !== undefined) origin = method; return origin; };

export const mineOf = (method, data) => data.tasks.filter((t) => t.space === "personal" && inMethod(method, t));

export const logOf = (method, data) =>
  data.log.tasks.filter((e) => (e.space ?? "personal") === "personal" &&
    (method === "frog" ? e.technique === "frog" || e.big
      : method === "ivylee" ? e.technique === "ivylee" || e.taskSnapshot?.ivyDay
        : !e.technique || e.technique === "eisenhower"));

export function Shell({ label, sections, section, onSection, eyebrow, title, action, backName, onBack, children }) {
  return (
    <div className={`${r.layout} ${w.lowered}`} data-wide>
      <SideRail label={label} items={sections} current={section} onPick={onSection} footer={{ name: backName, icon: ArrowLeft, onClick: onBack }} />
      <div className={`${r.content} ${w.page}`}>
        <Header eyebrow={eyebrow} title={title}>{action}</Header>
        {children}
      </div>
    </div>
  );
}

export const TaskLink = ({ task, children }) => <a href={`#${task.id}`} onClick={markOpened}>{children ?? task.title}</a>;

export function Logbook({ entries, data, empty }) {
  if (!entries.length) return <p className={w.card}>{empty}</p>;
  return (
    <ol className={w.timeline}>
      {[...entries].sort((a, b) => b.day.localeCompare(a.day)).map((e) => (
        <li key={e.id}>
          <time>{fromKey(e.day).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</time>
          <div><b>{e.title}</b><small>{e.category}</small></div>
          <button type="button" className={w.ghost} onClick={() => data.restoreTask(e)}><RotateCcw size={15} /> Restore</button>
        </li>
      ))}
    </ol>
  );
}

export function Steps({ task, data, word = "step" }) {
  const [text, setText] = useState("");
  const add = (e) => {
    e.preventDefault();
    data.addSubtask(task.id, text);
    setText("");
  };
  return (
    <>
      <form className={w.addRow} onSubmit={add}>
        <input aria-label={`New ${word}`} placeholder={`Add a ${word}…`} value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" className={w.primary}><Plus size={17} /> Add</button>
      </form>
      {task.subtasks.length ? <SubtaskEditor task={task} data={data} /> : <p className={w.card}>No {word}s yet.</p>}
    </>
  );
}

export function TitleAndDelete({ task, data, close }) {
  const remove = () => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    close();
    data.deleteTask(task.id);
  };
  const rename = () => {
    const next = window.prompt("Task title", task.title);
    if (next) data.renameTask(task.id, next);
  };
  return (
    <div className={w.actions}>
      <button type="button" className={w.ghost} onClick={rename}>Rename</button>
      <button type="button" className={w.ghost} onClick={remove}>Delete</button>
    </div>
  );
}

export function NextStep({ task, data, word = "step" }) {
  const next = task.subtasks.find((x) => !x.done);
  if (task.done || !next) return null;
  return (
    <section className={w.next}>
      <div><small>Your next {word}</small><h2>{next.title}</h2></div>
      <button type="button" className={w.primary} onClick={() => data.toggleSubtask(task.id, next.id)}><Check size={18} /> Done</button>
    </section>
  );
}