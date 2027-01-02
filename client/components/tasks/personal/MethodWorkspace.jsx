"use client";

import { useState } from "react";
import { ArrowLeft, BarChart3, BookOpen, CirclePlus, LayoutGrid, RotateCcw, ScrollText } from "lucide-react";
import { Header } from "../../shared";
import { fromKey, shift } from "../../TaskHabitContext";
import SideRail from "../../common/SideRail";
import r from "../../common/SideRail.module.css";
import { techniques } from "../techniques";
import EisenhowerBoard from "./EisenhowerBoard";
import FrogPond from "./FrogPond";
import IvyBoard from "./IvyBoard";
import TaskComposer from "./TaskComposer";
import w from "./Workspace.module.css";

const boards = { eisenhower: EisenhowerBoard, frog: FrogPond, ivylee: IvyBoard };

const guides = {
  eisenhower: {
    steps: [["Sort", "Ask two things: is it urgent, and is it important?"], ["Do now", "Urgent and important goes first."], ["Plan", "Important but not urgent gets a date."], ["Hand off or let go", "Pass on what others can do. Drop the rest."]],
    good: "Busy days where everything feels urgent.", watch: "If everything lands in Do now, be stricter about what is important.",
  },
  frog: {
    steps: [["Choose", "Pick the one task you most want to avoid."], ["Bite", "Break it into small steps and start the first."], ["Finish", "Complete it before anything easier."]],
    good: "Beating procrastination.", watch: "One frog a day. A list of frogs is just a to-do list.",
  },
  ivylee: {
    steps: [["Tonight", "Write down up to six things for tomorrow."], ["Rank", "Put them in order of importance."], ["One at a time", "Finish the first before touching the second."], ["Carry over", "Unfinished ones lead the next day."]],
    good: "Staying focused without juggling.", watch: "Resist adding a seventh.",
  },
};

export default function MethodWorkspace({ method: first, start, data, close }) {
  const [method, setMethod] = useState(boards[first] ? first : "eisenhower");
  const [section, setSection] = useState(start === "add" ? "add" : "board");
  const [preset, setPreset] = useState("");
  const [tag, setTag] = useState("All");
  const [listDay, setListDay] = useState("today");

  const info = techniques.personal.find((t) => t.id === method);
  const mine = data.tasks.filter((t) => t.space === "personal");
  const open = mine.filter((t) => !t.done);
  const log = data.log.tasks.filter((e) => (e.space ?? "personal") === "personal");
  const Board = boards[method];

  const pickMethod = (id) => {
    setMethod(id);
    setPreset("");
    window.history.replaceState(window.history.state, "", `#method-${id}`);
  };
  const go = (id) => {
    setPreset("");
    setSection(id);
  };
  const addFrom = (value) => {
    setPreset(value ?? "");
    setSection("add");
    window.scrollTo(0, 0);
  };

  const sections = [
    { id: "board", name: "Board", icon: LayoutGrid, count: open.length },
    { id: "add", name: "New task", icon: CirclePlus },
    { id: "log", name: "Logbook", icon: ScrollText, count: log.length },
    { id: "report", name: "Tide report", icon: BarChart3 },
    { id: "guide", name: "Guide", icon: BookOpen },
  ];

  // Finished per day over the last week.
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = shift(data.today, i - 6);
    return { day, n: log.filter((e) => e.day === day).length };
  });
  const most = Math.max(1, ...week.map((d) => d.n));
  const late = open.filter((t) => t.due && t.due < data.today).length;
  const tags = data.categories.map((c) => ({ c, n: open.filter((t) => t.category === c).length })).filter((x) => x.n);

  return (
    <div className={r.layout} data-wide>
      <SideRail label="Sections" items={sections} current={section} onPick={go} footer={{ name: "Personal Tasks", icon: ArrowLeft, onClick: close }} />
      <div className={`${r.content} ${w.page}`}>
        <Header eyebrow={`Personal Tasks · ${info.hint}`} title={info.name}>
          <button type="button" className={w.primary} onClick={() => go("add")}><CirclePlus size={18} /> New task</button>
        </Header>
        <div className={w.switch} role="radiogroup" aria-label="Method">
          {techniques.personal.map((t) => <button key={t.id} type="button" role="radio" aria-checked={method === t.id} onClick={() => pickMethod(t.id)}>{t.name}</button>)}
        </div>

        {section === "board" && (
          <>
            <div className={w.chips}>
              {["All", ...data.categories].map((c) => <button key={c} type="button" aria-pressed={tag === c} onClick={() => setTag(c)}>{c}</button>)}
            </div>
            <Board
              tasks={tag === "All" ? mine : mine.filter((t) => t.category === tag)} all={mine} today={data.today}
              listDay={listDay} onListDay={setListDay} onIvy={data.setIvyList} onToggle={data.toggleTask}
              onMove={data.moveTask} onFrog={data.setFrog} onToggleStep={data.toggleSubtask} onAdd={addFrom}
            />
          </>
        )}

        {section === "add" && <TaskComposer key={`${method}-${preset}`} method={method} preset={preset} data={data} onDone={() => go("board")} />}

        {section === "log" && (
          log.length ? (
            <ol className={w.timeline}>
              {[...log].sort((a, b) => b.day.localeCompare(a.day)).map((e) => (
                <li key={e.id}>
                  <time>{fromKey(e.day).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</time>
                  <div><b>{e.title}</b><small>{e.category}</small></div>
                  <button type="button" className={w.ghost} onClick={() => data.restoreTask(e)}><RotateCcw size={15} /> Restore</button>
                </li>
              ))}
            </ol>
          ) : <p className={w.card}>Finished tasks are written in the logbook.</p>
        )}

        {section === "report" && (
          <div className={w.report}>
            {[["Open", open.length], ["Done this week", week.reduce((n, d) => n + d.n, 0)], ["Overdue", late]].map(([name, n]) => (
              <div key={name} className={w.stat}><b>{n}</b><small>{name}</small></div>
            ))}
            <section className={`${w.card} ${w.wide}`}>
              <h2>Your week</h2>
              <div className={w.bars}>
                {week.map((d) => (
                  <div key={d.day}><b>{d.n}</b><i style={{ height: `${(d.n / most) * 100}%` }} /><small>{fromKey(d.day).toLocaleDateString(undefined, { weekday: "short" })}</small></div>
                ))}
              </div>
            </section>
            <section className={`${w.card} ${w.wide}`}>
              <h2>Where your open work sits</h2>
              {tags.map(({ c, n }) => <p key={c} className={w.share}><span>{c}</span><i><u style={{ width: `${(n / open.length) * 100}%` }} /></i><b>{n}</b></p>)}
              {!tags.length && <p>Nothing open. Enjoy the calm.</p>}
            </section>
          </div>
        )}

        {section === "guide" && (
          <>
            <ol className={w.route}>
              {guides[method].steps.map(([name, text], i) => <li key={name}><i>{i + 1}</i><b>{name}</b><span>{text}</span></li>)}
            </ol>
            <div className={w.tips}>
              <p className={w.card}><b>Best for</b>{guides[method].good}</p>
              <p className={w.card}><b>Watch out</b>{guides[method].watch}</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}