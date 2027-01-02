"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import s from "./Landing.module.css";

// Each struggle points to the tool that answers it.
const struggles = [
  { id: "eisenhower", ask: "Everything feels urgent", tool: "Eisenhower", answer: "Sort what is urgent from what truly matters, and see what to do first.", cta: "Sort my tasks", href: "/todo/#method-eisenhower-overview", space: "personal", tone: "#e8663d" },
  { id: "frog", ask: "I keep putting one thing off", tool: "Eat the Frog", answer: "Name the task you are avoiding, take one small bite, and finish it first.", cta: "Meet my frog", href: "/todo/#method-frog-overview", space: "personal", tone: "#2f9e62" },
  { id: "ivylee", ask: "I juggle too many things", tool: "Ivy Lee", answer: "Pick six, put them in order, and work on only one at a time.", cta: "Pick my six", href: "/todo/#method-ivylee-overview", space: "personal", tone: "#e0a21b" },
  { id: "project", ask: "My project has no clear path", tool: "Projects", answer: "Plan it with Scrum, Waterfall and more, with your team, risks and timeline in one place.", cta: "Chart a project", href: "/todo/", space: "project", tone: "#2f8fd6" },
  { id: "maintenance", ask: "Things break before I notice", tool: "Maintenance", answer: "Schedule services and track repairs before they become expensive.", cta: "Look after my things", href: "/todo/", space: "maintenance", tone: "#8b6fd6" },
  { id: "habits", ask: "I can't stay consistent", tool: "Habits", answer: "Light a lighthouse each day and watch your streak grow.", cta: "Start a habit", href: "/habit/", tone: "#d6568f" },
  { id: "focus", ask: "I get distracted", tool: "Focus", answer: "Set a timer, choose one task, and sail until it rings.", cta: "Start focusing", href: "/focus/", tone: "#1fa3a3" },
];

const remember = (space) => {
  if (!space) return;
  try {
    localStorage.setItem("daymark-space", space);
  } catch {
    // The Tasks page will ask instead.
  }
};

const many = (n) => Array.from({ length: n }, (_, i) => i);
const dots = (n) => many(n).map((i) => <i key={i} style={{ "--i": i }} />);

// A small moving picture of how each tool works.
function Art({ id }) {
  return (
    <div className={`${s.art} ${s[id]}`} aria-hidden="true">
      {id === "eisenhower" && ["Do now", "Plan", "Hand off", "Let go"].map((name, i) => <div key={name} style={{ "--i": i }}><b>{name}</b>{dots(3 - Math.min(i, 2))}</div>)}
      {id === "frog" && <><span>🐸</span>{dots(3)}</>}
      {id === "ivylee" && many(6).map((i) => <div key={i} style={{ "--i": i }}><b>{i + 1}</b><i /></div>)}
      {id === "project" && many(5).map((i) => <i key={i} style={{ "--i": i }} />)}
      {id === "maintenance" && <>{dots(12)}<span>🔧</span></>}
      {id === "habits" && dots(28)}
      {id === "focus" && <><span>25:00</span><i /></>}
    </div>
  );
}

export default function Landing({ data, greeting }) {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true); // until the visitor chooses
  const [held, setHeld] = useState(false);
  const now = struggles[active];

  useEffect(() => {
    if (!auto || held || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setActive((i) => (i + 1) % struggles.length), 5000);
    return () => clearTimeout(timer);
  }, [active, auto, held]);

  const open = (space) => data.tasks.filter((t) => t.space === space && !t.done).length;
  const focused = (data.log?.focus ?? []).filter((f) => f.day === data.today).reduce((n, f) => n + f.minutes, 0);
  const note = {
    project: `${open("project")} open`,
    maintenance: `${open("maintenance")} open`,
    habits: `${data.habits.filter((h) => h.history.includes(data.today)).length}/${data.habits.length} lit today`,
    focus: `${focused} min today`,
  }[now.id] ?? `${open("personal")} personal tasks open`;

  const today = [
    ["Tasks open", data.tasks.filter((t) => !t.done).length, "/todo/"],
    ["Habits lit", `${data.habits.filter((h) => h.history.includes(data.today)).length}/${data.habits.length}`, "/habit/"],
    ["Focus minutes", focused, "/focus/"],
    ["Miles sailed", data.miles, "/cove/"],
  ];

  return (
    <div className={s.landing} data-wide style={{ "--tone": now.tone }}>
      <header className={s.hero}>
        <small>{greeting} · Welcome to Drydock</small>
        <h1>What&apos;s slowing you down?</h1>
        <p>Choose what sounds like you. Drydock brings the right way to fix it.</p>
      </header>

      <div className={s.main} onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)}>
        <ul className={s.asks}>
          {struggles.map((x, i) => (
            <li key={x.id} style={{ "--tone": x.tone }}>
              <button type="button" aria-pressed={i === active} onClick={() => { setActive(i); setAuto(false); }}>
                <span>{x.ask}</span>
                <ArrowRight size={18} />
                {i === active && auto && !held && <i />}
              </button>
            </li>
          ))}
        </ul>

        <section className={s.stage} key={now.id} aria-live={auto ? "off" : "polite"}>
          <Art id={now.id} />
          <div className={s.answer}>
            <small>{now.tool} · {note}</small>
            <h2>{now.answer}</h2>
            {/* A full load, so the Tasks page opens straight on this method. */}
            <a href={now.href} onClick={() => remember(now.space)}>{now.cta} <ArrowRight size={18} /></a>
          </div>
        </section>
      </div>

      <footer className={s.today}>
        <p><b>Your harbour today</b><span>Saved in this browser. No account needed.</span></p>
        {today.map(([name, value, href]) => (
          <a key={name} href={href}><b>{value}</b><span>{name}</span></a>
        ))}
      </footer>
    </div>
  );
}