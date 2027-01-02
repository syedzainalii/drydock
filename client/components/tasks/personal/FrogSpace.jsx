"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, CirclePlus, Compass, Heart, ListChecks, ScrollText, Target, Timer, Waves } from "lucide-react";
import { shift } from "../../TaskHabitContext";
import TimePicker from "../../TimePicker";
import FrogPond from "./FrogPond";
import { Logbook, NextStep, Shell, Steps, TaskLink, TitleAndDelete, logOf, mineOf } from "./methodKit";
import w from "./Workspace.module.css";

const eatenToday = (data) => data.tasks.some((t) => t.big && t.done && t.doneOn === data.today);

function NewFrog({ data, onDone }) {
  const locked = eatenToday(data);
  const [title, setTitle] = useState("");
  const [why, setWhy] = useState("");
  const [bite, setBite] = useState("");
  const [time, setTime] = useState("");
  const [reward, setReward] = useState("");
  const [today, setToday] = useState(!locked);
  const submit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    data.addTask({
      title, category: data.categories[0], time, space: "personal", technique: "frog", big: today, why, reward,
      subtasks: bite.trim() ? [{ id: `${Date.now()}-1`, title: bite.trim(), done: false }] : [],
    });
    onDone();
  };
  const ask = (n, label, value, set, placeholder) => (
    <label className={w.prompt}><i>{n}</i><span><b>{label}</b><input value={value} placeholder={placeholder} onChange={(e) => set(e.target.value)} /></span></label>
  );
  return (
    <form className={w.card} onSubmit={submit}>
      {ask(1, "What is your frog?", title, setTitle, "The task you least want to do")}
      {ask(2, "Why are you putting it off?", why, setWhy, "Too big, boring, unclear…")}
      {ask(3, "What is the first small bite?", bite, setBite, "Something you can do in 5 minutes")}
      <div className={w.prompt}><i>4</i><span><b>When will you eat it?</b><TimePicker value={time} onChange={setTime} /></span></div>
      {ask(5, "Your reward afterwards", reward, setReward, "Tea, a walk, an episode…")}
      <label className={w.frogSwitch}><input type="checkbox" checked={today} disabled={locked} onChange={(e) => setToday(e.target.checked)} /> {locked ? "Today's frog is already eaten. This one waits." : "🐸 This is today's frog"}</label>
      <button type="submit" className={w.primary} disabled={!title.trim()}>Put it on the lily pad</button>
    </form>
  );
}

export function FrogSpace({ data, section, go, close }) {
  const mine = mineOf("frog", data);
  const frog = mine.find((t) => t.big);
  const tadpoles = mine.filter((t) => !t.done && !t.big);
  const log = logOf("frog", data);
  const days = new Set(log.filter((e) => e.big).map((e) => e.day));
  let streak = 0;
  for (let d = days.has(data.today) ? data.today : shift(data.today, -1); days.has(d); d = shift(d, -1)) streak += 1;

  const sections = [
    { id: "overview", name: "Overview", icon: Compass },
    { id: "board", name: "Today's frog", icon: Target },
    { id: "add", name: "New frog", icon: CirclePlus },
    { id: "queue", name: "Tadpoles", icon: Waves, count: tadpoles.length },
    { id: "log", name: "Frog diary", icon: ScrollText },
  ];

  return (
    <Shell label="Eat the Frog" sections={sections} section={section} onSection={go} backName="Personal Tasks" onBack={close}
      eyebrow="Hardest thing first" title="Eat the Frog"
      action={<button type="button" className={w.primary} onClick={() => go("add")}><CirclePlus size={18} /> New frog</button>}>

      {section === "overview" && (
        <>
          <section className={w.pond}>
            <span aria-hidden="true">🐸</span>
            <small>{!frog ? "No frog chosen" : frog.done ? "Eaten today" : "Today's frog"}</small>
            <h2>{frog ? <TaskLink task={frog} /> : "What are you avoiding?"}</h2>
            <button type="button" className={w.primary} onClick={() => go(frog ? "board" : "add")}>{frog ? "Go to the pond" : "Choose a frog"}</button>
          </section>
          <div className={w.card}>
            <h2>{streak} {streak === 1 ? "day" : "days"} in a row</h2>
            <ol className={w.dots} aria-label="Last 14 days">
              {Array.from({ length: 14 }, (_, i) => shift(data.today, i - 13)).map((d) => <li key={d} data-on={days.has(d)} title={d} />)}
            </ol>
            <small>Each green pad is a day you ate your frog. {tadpoles.length} waiting in the queue.</small>
          </div>
        </>
      )}

      {section === "board" && <FrogPond tasks={mine} today={data.today} onToggle={data.toggleTask} onToggleStep={data.toggleSubtask} onFrog={data.setFrog} onAdd={() => go("add")} />}
      {section === "add" && <NewFrog data={data} onDone={() => go("board")} />}

      {section === "queue" && (tadpoles.length ? tadpoles.map((t) => (
        <div key={t.id} className={w.row}>
          <TaskLink task={t} />
          <small>{t.why || "No reason noted"}</small>
          <button type="button" className={w.ghost} disabled={eatenToday(data)} onClick={() => data.setFrog(t.id)}>🐸 Make it today&apos;s</button>
        </div>
      )) : <p className={w.card}>No tadpoles. Frogs you add for later wait here.</p>)}

      {section === "log" && <Logbook entries={log} data={data} empty="Eaten frogs appear here." />}
    </Shell>
  );
}

export function FrogTask({ task, data, close }) {
  const [section, setSection] = useState("overview");
  const done = task.subtasks.filter((x) => x.done).length;
  const change = (patch) => data.updateProject(task.id, patch);
  const sections = [
    { id: "overview", name: "The frog", icon: Target },
    { id: "bites", name: "Bites", icon: ListChecks, count: task.subtasks.length - done },
    { id: "why", name: "Why & reward", icon: Heart },
  ];
  return (
    <Shell label="This frog" sections={sections} section={section} onSection={setSection} backName="Eat the Frog" onBack={close}
      eyebrow={task.done ? "Eaten" : task.big ? "Today's frog" : "Waiting in the queue"} title={task.title}
      action={<button type="button" className={w.primary} onClick={() => data.toggleTask(task.id)}><Check size={18} /> {task.done ? "Undo" : "I ate it"}</button>}>

      {section === "overview" && (
        <>
          <section className={w.pond}>
            <span aria-hidden="true">{task.done ? "😌" : "🐸"}</span>
            <small>{task.subtasks.length ? `${done} of ${task.subtasks.length} bites` : "Break it into bites"}</small>
            <h2>{task.done ? task.reward ? `Enjoy: ${task.reward}` : "The rest of today is easy." : task.time !== "Anytime" ? `Eat it at ${task.time}` : "Eat it before anything else."}</h2>
            {!task.done && <Link href="/focus" className={w.primary}><Timer size={17} /> Start focusing</Link>}
          </section>
          <NextStep task={task} data={data} word="bite" />
          <div className={w.actions}>
            {!task.done && !task.big && <button type="button" className={w.ghost} disabled={eatenToday(data)} onClick={() => data.setFrog(task.id)}>🐸 Make it today&apos;s frog</button>}
          </div>
          <TitleAndDelete task={task} data={data} close={close} />
        </>
      )}

      {section === "bites" && <Steps task={task} data={data} word="bite" />}

      {section === "why" && (
        <div className={w.card}>
          <fieldset><legend>Why you are putting it off</legend><textarea rows={3} aria-label="Why" value={task.why ?? ""} onChange={(e) => change({ why: e.target.value })} /></fieldset>
          <fieldset><legend>Reward</legend><input aria-label="Reward" value={task.reward ?? ""} onChange={(e) => change({ reward: e.target.value })} /></fieldset>
          <fieldset><legend>Time</legend><TimePicker value={task.time === "Anytime" ? "" : task.time} onChange={(t) => change({ time: t || "Anytime" })} /></fieldset>
        </div>
      )}
    </Shell>
  );
}