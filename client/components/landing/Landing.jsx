"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, CirclePlay, Flame, FolderKanban, Layers, ListOrdered, Timer, Wrench, Zap } from "lucide-react";
import s from "./Landing.module.css";

// Each struggle points to the tool that answers it.
const struggles = [
  { id: "eisenhower", tab: "All urgent", icon: Zap, ask: "Everything feels urgent", tool: "Eisenhower", answer: "Sort what is urgent from what truly matters.", steps: ["Answer two quick questions", "See where each task lands", "Do, plan, hand off or drop"], cta: "Sort my tasks", href: "/todo/#method-eisenhower-overview", space: "personal", tone: "#e8663d" },
  { id: "frog", tab: "Putting off", icon: CirclePlay, ask: "I keep putting one thing off", tool: "Eat the Frog", answer: "Face the task you are avoiding, one small bite at a time.", steps: ["Name your frog", "Take the first bite", "Finish it before anything else"], cta: "Meet my frog", href: "/todo/#method-frog-overview", space: "personal", tone: "#2f9e62" },
  { id: "ivylee", tab: "Too much", icon: ListOrdered, ask: "I juggle too many things", tool: "Ivy Lee", answer: "Six things, in order. Only one at a time.", steps: ["Choose six tonight", "Rank them", "Work from the top"], cta: "Pick my six", href: "/todo/#method-ivylee-overview", space: "personal", tone: "#e0a21b" },
  { id: "project", tab: "Projects", icon: FolderKanban, ask: "My project has no clear path", tool: "Projects", answer: "Give your project a plan everyone can follow.", steps: ["Choose Scrum, Waterfall or another way", "Add your team and objectives", "Watch the timeline and risks"], cta: "Chart a project", href: "/todo/", space: "project", tone: "#2f8fd6" },
  { id: "maintenance", tab: "Breakdowns", icon: Wrench, ask: "Things break before I notice", tool: "Maintenance", answer: "Catch the service before it becomes a repair.", steps: ["Add the things you look after", "Set when each needs care", "See what is due first"], cta: "Look after my things", href: "/todo/", space: "maintenance", tone: "#8b6fd6" },
  { id: "habits", tab: "Consistency", icon: Flame, ask: "I can't stay consistent", tool: "Habits", answer: "Small daily wins that you can see adding up.", steps: ["Choose a habit", "Tick it each day", "Keep the streak alive"], cta: "Start a habit", href: "/habit/", tone: "#d6568f" },
  { id: "focus", tab: "Distracted", icon: Timer, ask: "I get distracted", tool: "Focus", answer: "One task, one timer, nothing else.", steps: ["Pick a task", "Set 15, 25 or 45 minutes", "Earn miles as you finish"], cta: "Start focusing", href: "/focus/", tone: "#1fa3a3" },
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
const step = (i) => ({ "--i": i });

// Example screens. They show how each tool works, not the visitor's own data.
function Preview({ id }) {
  if (id === "eisenhower") return (
    <div className={s.quads}>
      {[["Do now", "#e8663d", ["Submit the report", "Call the bank"]], ["Plan", "#2f8fd6", ["Learn a new skill", "Book a check-up"]], ["Hand off", "#e0a21b", ["Print the handouts"]], ["Let go", "#7d8aa5", ["Endless scrolling"]]].map(([name, tone, items], i) => (
        <div key={name} className={s.quad} style={{ "--q": tone, ...step(i) }}><b>{name}</b>{items.map((x) => <span key={x}>{x}</span>)}</div>
      ))}
    </div>
  );
  if (id === "frog") return (
    <div className={s.pond}>
      <div className={s.frog}><i>🐸</i><b>Write the difficult email</b><small>Reward: a long tea break</small></div>
      {["Open a blank draft", "Write three honest lines", "Read once and send"].map((x, i) => (
        <p key={x} className={s.row} style={step(i)} data-done={i === 0}><i>{i === 0 ? <Check size={14} /> : i + 1}</i><span>{x}</span></p>
      ))}
    </div>
  );
  if (id === "ivylee") return (
    <div className={s.list}>
      {["Finish the product brief", "Reply to the client", "Review the budget", "Update the slides", "Order supplies", "Plan tomorrow"].map((x, i) => (
        <p key={x} className={s.row} style={step(i)} data-now={i === 0}><i>{i + 1}</i><span>{x}</span>{i === 0 && <em>Now</em>}</p>
      ))}
    </div>
  );
  if (id === "project") return (
    <div className={s.gantt}>
      <div className={s.months}><span>Week 1</span><span>Week 2</span><span>Week 3</span><span>Week 4</span></div>
      {[["Discovery", 0, 30], ["Design", 18, 34], ["Build", 40, 38], ["Testing", 66, 22], ["Release", 86, 14]].map(([name, left, width], i) => (
        <div key={name} className={s.lane} style={step(i)}><small>{name}</small><div><i style={{ left: `${left}%`, width: `${width}%` }} /></div></div>
      ))}
    </div>
  );
  if (id === "maintenance") return (
    <div className={s.list}>
      {[["Air conditioner", "Filter clean", "Due in 2 days", "soon"], ["Car", "Oil change", "Due in 3 weeks", "ok"], ["Water pump", "Making noise", "Repair now", "late"], ["Generator", "Monthly test", "Done", "ok"]].map(([name, what, when, state], i) => (
        <p key={name} className={s.asset} style={step(i)}><span><b>{name}</b><small>{what}</small></span><em data-state={state}>{when}</em></p>
      ))}
    </div>
  );
  if (id === "habits") return (
    <div className={s.list}>
      {[["Read 20 minutes", 12, 2], ["Walk outside", 5, 9], ["Drink water", 8, 5]].map(([name, streak, missed], i) => (
        <div key={name} className={s.habit} style={step(i)}>
          <p><b>{name}</b><em>{streak} day streak</em></p>
          <div>{many(14).map((d) => <i key={d} data-on={d !== missed} style={step(d)} />)}</div>
        </div>
      ))}
    </div>
  );
  return (
    <div className={s.clock}>
      <div><b>25:00</b><small>minutes</small></div>
      <p>Draft the introduction</p>
      <span>{[15, 25, 45].map((m) => <em key={m} data-on={m === 25}>{m} min</em>)}</span>
    </div>
  );
}

export default function Landing({ data, greeting }) {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true); // until the visitor chooses
  const [held, setHeld] = useState(false);
  const tabs = useRef(null);
  const now = struggles[active];
  const Icon = now.icon;

  useEffect(() => {
    if (!auto || held || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setActive((i) => (i + 1) % struggles.length), 6000);
    return () => clearTimeout(timer);
  }, [active, auto, held]);

  // On narrow screens, keep the chosen tab in view without moving the page.
  useEffect(() => {
    const row = tabs.current;
    const tab = row?.children[active];
    if (tab) row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.clientWidth) / 2, behavior: "smooth" });
  }, [active]);

  const pick = (i) => { setActive(i); setAuto(false); };
  const lit = data.habits.filter((h) => h.history.includes(data.today)).length;
  const focused = (data.log?.focus ?? []).filter((f) => f.day === data.today).reduce((n, f) => n + f.minutes, 0);
  const today = [
    ["open tasks", data.tasks.filter((t) => !t.done).length, "/todo/"],
    ["habits lit", `${lit}/${data.habits.length}`, "/habit/"],
    ["focus minutes", focused, "/focus/"],
    ["miles sailed", data.miles, "/cove/"],
  ];

  return (
    <div className={s.landing} data-wide style={{ "--tone": now.tone }}>
      <header className={s.hero}>
        <small>{greeting} · Welcome to Drydock</small>
        <h1>What&apos;s slowing <em>you</em> down?</h1>
        <p>Pick what sounds like you. We&apos;ll show you the way through.</p>
      </header>

      <div className={s.console} onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)}>
        <div className={s.tabs} ref={tabs} role="group" aria-label="What is slowing you down">
          {struggles.map((x, i) => (
            <button key={x.id} type="button" aria-pressed={i === active} aria-label={x.ask} style={{ "--tone": x.tone }} onClick={() => pick(i)}>
              <span><x.icon size={22} /></span>
              <b>{x.tab}</b>
              {i === active && auto && !held && <i />}
            </button>
          ))}
        </div>

        <section className={s.panel} key={now.id} aria-live={auto ? "off" : "polite"}>
          <div className={s.story}>
            <q>{now.ask}</q>
            <h2>{now.answer}</h2>
            <ol>{now.steps.map((x, i) => <li key={x} style={step(i)}><i>{i + 1}</i>{x}</li>)}</ol>
            <div className={s.actions}>
              {/* A full load, so the Tasks page opens straight on this method. */}
              <a href={now.href} onClick={() => remember(now.space)}>{now.cta} <ArrowRight size={18} /></a>
              <button type="button" onClick={() => pick((active + 1) % struggles.length)}>Not me, next</button>
            </div>
          </div>

          <figure className={s.window}>
            <figcaption><span><Icon size={16} /> {now.tool}</span><small><Layers size={13} /> Example</small></figcaption>
            <div aria-hidden="true"><Preview id={now.id} /></div>
          </figure>
        </section>
      </div>

      <nav className={s.today} aria-label="Your harbour today">
        <b>Today</b>
        {today.map(([name, value, href]) => <a key={name} href={href}><strong>{value}</strong> {name}</a>)}
        <small>Saved in this browser · No account needed</small>
      </nav>
    </div>
  );
}