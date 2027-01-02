"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Check, CirclePlus, Compass, ListChecks, ListOrdered, Moon, ScrollText, Sun } from "lucide-react";
import { shift } from "../../TaskHabitContext";
import { IVY_LIMIT, ivyLists } from "../techniques";
import IvyBoard from "./IvyBoard";
import { Logbook, NextStep, Shell, Steps, TaskLink, TitleAndDelete, logOf, mineOf } from "./methodKit";
import w from "./Workspace.module.css";

const ids = (list) => list.map((t) => t.id);

function NewLantern({ preset, data, onDone }) {
  const lists = ivyLists(mineOf("ivylee", data), data.today);
  const full = { today: lists.today.length >= IVY_LIMIT, tomorrow: lists.carried + lists.tomorrow.length >= IVY_LIMIT };
  const [title, setTitle] = useState("");
  const [finish, setFinish] = useState("");
  const [list, setList] = useState(preset === "tomorrow" ? "tomorrow" : "today");
  const where = full[list] ? "shore" : list;
  const submit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    data.addTask({
      title, category: data.categories[0], space: "personal", technique: "ivylee", acceptance: finish,
      ivyDay: where === "shore" ? null : where === "today" ? data.today : shift(data.today, 1),
    });
    onDone(where);
  };
  return (
    <form className={w.card} onSubmit={submit}>
      <label className={w.headline}><small>One thing you must get done</small><input autoFocus value={title} placeholder="Write it here…" onChange={(e) => setTitle(e.target.value)} /></label>
      <label className={w.headline}><small>It is finished when…</small><input value={finish} placeholder="Optional" onChange={(e) => setFinish(e.target.value)} /></label>
      <fieldset>
        <legend>Which list?</legend>
        <div className={w.tides}>
          {[["today", "Today", Sun, lists.today.length], ["tomorrow", "Tomorrow", Moon, lists.carried + lists.tomorrow.length], ["shore", "Later", Compass, null]].map(([id, name, Icon, n]) => (
            <button key={id} type="button" aria-pressed={where === id} disabled={full[id]} onClick={() => setList(id)}>
              <Icon size={22} /><b>{name}</b><small>{n === null ? "No limit" : `${n} of ${IVY_LIMIT}`}</small>
            </button>
          ))}
        </div>
      </fieldset>
      <button type="submit" className={w.primary} disabled={!title.trim()}>Light the lantern</button>
    </form>
  );
}

export function IvySpace({ data, section, preset, go, addFrom, close }) {
  const mine = mineOf("ivylee", data);
  const lists = ivyLists(mine, data.today);
  const done = lists.today.filter((t) => t.done).length;
  const current = lists.today.find((t) => !t.done);
  const board = (day) => (
    <IvyBoard tasks={mine} all={mine} today={data.today} listDay={day} onListDay={(d) => go(d === "tomorrow" ? "plan" : "board")}
      onToggle={data.toggleTask} onIvy={data.setIvyList} onAdd={addFrom} />
  );

  const sections = [
    { id: "overview", name: "Overview", icon: Compass },
    { id: "board", name: "Today's six", icon: ListOrdered, count: lists.today.length - done },
    { id: "plan", name: "Tonight's plan", icon: Moon, count: lists.tomorrow.length },
    { id: "add", name: "New task", icon: CirclePlus },
    { id: "log", name: "Voyage log", icon: ScrollText },
  ];

  return (
    <Shell label="Ivy Lee" sections={sections} section={section} onSection={go} backName="Personal Tasks" onBack={close}
      eyebrow="Six things, in order" title="Ivy Lee"
      action={<button type="button" className={w.primary} onClick={() => go("add")}><CirclePlus size={18} /> New task</button>}>

      {section === "overview" && (
        <>
          <ol className={w.lanterns}>
            {Array.from({ length: IVY_LIMIT }, (_, i) => {
              const t = lists.today[i];
              return (
                <li key={i} data-state={!t ? "empty" : t.done ? "done" : t === current ? "now" : "wait"}>
                  <i>{t?.done ? <Check size={18} /> : i + 1}</i>
                  {t ? <TaskLink task={t} /> : <button type="button" onClick={() => addFrom("today")}>Empty lantern</button>}
                </li>
              );
            })}
          </ol>
          <div className={w.card}>
            <h2>{done} of {lists.today.length} lit</h2>
            <p>{current ? `Work only on “${current.title}” until it is done.` : lists.today.length ? "Today's voyage is complete." : "Choose up to six things, most important first."}</p>
            <button type="button" className={w.ghost} onClick={() => go("plan")}><Moon size={16} /> Plan tomorrow ({lists.tomorrow.length} set)</button>
          </div>
        </>
      )}

      {section === "board" && board("today")}
      {section === "plan" && board("tomorrow")}
      {section === "add" && <NewLantern key={preset} preset={preset} data={data} onDone={(where) => go(where === "tomorrow" ? "plan" : "board")} />}
      {section === "log" && <Logbook entries={logOf("ivylee", data)} data={data} empty="Finished tasks appear here." />}
    </Shell>
  );
}

export function IvyTask({ task, data, close }) {
  const [section, setSection] = useState("overview");
  const lists = ivyLists(mineOf("ivylee", data), data.today);
  const tomorrow = shift(data.today, 1);
  const inToday = lists.today.some((t) => t.id === task.id);
  const inTomorrow = lists.tomorrow.some((t) => t.id === task.id);
  const list = inToday ? lists.today : inTomorrow ? lists.tomorrow : [];
  const day = inToday ? data.today : tomorrow;
  const at = list.findIndex((t) => t.id === task.id);
  const current = lists.today.find((t) => !t.done);
  const waiting = inToday && !task.done && current?.id !== task.id;

  const move = (to) => {
    const next = ids(list);
    next.splice(to, 0, ...next.splice(at, 1));
    data.setIvyList(next, day);
  };
  const send = (where) => {
    if (list.length) data.setIvyList(ids(list).filter((id) => id !== task.id), day);
    if (where === "today") data.setIvyList([...ids(lists.today), task.id], data.today);
    if (where === "tomorrow") data.setIvyList([...ids(lists.tomorrow), task.id], tomorrow);
  };

  const sections = [
    { id: "overview", name: "Lantern", icon: Sun },
    { id: "rank", name: "Order", icon: ListOrdered },
    { id: "steps", name: "Steps", icon: ListChecks, count: task.subtasks.filter((x) => !x.done).length },
  ];

  return (
    <Shell label="This task" sections={sections} section={section} onSection={setSection} backName="Ivy Lee" onBack={close}
      eyebrow={inToday ? "Today's six" : inTomorrow ? "Tomorrow's six" : "Waiting for a lantern"} title={task.title}
      action={<button type="button" className={w.primary} disabled={waiting} onClick={() => data.toggleTask(task.id)}><Check size={18} /> {task.done ? "Reopen" : "Complete"}</button>}>

      {section === "overview" && (
        <>
          <section className={w.lamp} data-lit={!waiting}>
            <b>{at >= 0 ? at + 1 : "–"}</b>
            <h2>{task.done ? "Done." : waiting ? "Not its turn yet" : inToday ? "Only this one, now" : "Waiting"}</h2>
            <p>{waiting ? `Finish “${current?.title}” first.` : task.acceptance ? `Finished when: ${task.acceptance}` : "Give it your full attention."}</p>
          </section>
          <NextStep task={task} data={data} />
          <TitleAndDelete task={task} data={data} close={close} />
        </>
      )}

      {section === "rank" && (
        <div className={w.card}>
          {at >= 0 && (
            <div className={w.actions}>
              <button type="button" className={w.ghost} disabled={at === 0} onClick={() => move(at - 1)}><ArrowUp size={16} /> Move up</button>
              <button type="button" className={w.ghost} disabled={at === list.length - 1} onClick={() => move(at + 1)}><ArrowDown size={16} /> Move down</button>
            </div>
          )}
          <fieldset>
            <legend>Move to</legend>
            <div className={w.chips}>
              <button type="button" aria-pressed={inToday} disabled={task.done || (!inToday && lists.today.length >= IVY_LIMIT)} onClick={() => !inToday && send("today")}>Today</button>
              <button type="button" aria-pressed={inTomorrow} disabled={task.done || (!inTomorrow && lists.carried + lists.tomorrow.length >= IVY_LIMIT)} onClick={() => !inTomorrow && send("tomorrow")}>Tomorrow</button>
              <button type="button" aria-pressed={!inToday && !inTomorrow} disabled={task.done} onClick={() => send("shore")}>Later</button>
            </div>
          </fieldset>
          <fieldset><legend>Finished when</legend><input aria-label="Finished when" value={task.acceptance ?? ""} onChange={(e) => data.updateProject(task.id, { acceptance: e.target.value })} /></fieldset>
        </div>
      )}

      {section === "steps" && <Steps task={task} data={data} />}
    </Shell>
  );
}