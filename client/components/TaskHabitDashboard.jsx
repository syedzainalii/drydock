"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Anchor, Check, ChevronLeft, ChevronRight, Compass, Flame, Plus, Sparkles, Timer, Trophy, Trash2, TowerControl, X,
} from "lucide-react";
import { useTaskHabit, fromKey, toKey, shift } from "./TaskHabitContext";
import { Header, Porthole, Ship, Voyage, markOpened, shipLevel, ships, useDetail } from "./shared";
import Tasks from "./tasks/TaskPorts";
import Departures from "./tasks/Departures";
import s from "./Daymark.module.css";
import SkySwitch, { useSky } from "./SkySwitch";
import Landing from "./landing/Landing";
import Skeleton from "./Skeleton";

const pages = [
  { key: "overview", label: "Harbour", href: "/", icon: Compass },
  { key: "todo", label: "Tasks", href: "/todo", icon: Sparkles },
  { key: "habit", label: "Habits", href: "/habit", icon: TowerControl },
  { key: "focus", label: "Focus", href: "/focus", icon: Timer },
  { key: "cove", label: "Cove", href: "/cove", icon: Trophy },
];

// The viewer's own clock (their time zone) decides the sky. No location access needed.
function useHour() {
  const [hour, setHour] = useState(null);
  useEffect(() => {
    const update = () => setHour(new Date().getHours());
    update();
    const timer = setInterval(update, 60_000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return hour;
}

function phaseFor(hour) {
  if (hour === null) return undefined;
  if (hour >= 5 && hour < 8) return "dawn";
  if (hour >= 8 && hour < 17) return "day";
  if (hour >= 17 && hour < 19) return "dusk";
  return "night";
}

function greetingFor(hour) {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  if (hour >= 17 && hour < 21) return "Good evening";
  return "Good night";
}

export default function TaskHabitDashboard({ view = "overview" }) {
  const data = useTaskHabit();
  const hour = useHour();
    const sky = useSky(phaseFor(hour));

  return (
    <article className={s.root} data-phase={sky.phase}>
      <Scene />
      <SkySwitch mode={sky.mode} choose={sky.choose} />
      <main className={s.page}>
        {!data.loaded ? (
          <Skeleton view={view} />
        ) : view === "todo" ? (
          <>
            <Tasks data={data} />
            <Departures data={data} />
          </>
        ) : view === "habit" ? (
          <Habits data={data} />
        ) : view === "focus" ? (
          <Focus data={data} />
        ) : view === "cove" ? (
          <Cove data={data} />
        ) : (
          <Landing data={data} greeting={greetingFor(hour)} />
        )}
      </main>

      <nav aria-label="Daymark pages" className={s.dock}>
        {pages.map(({ key, label, href, icon: Icon }) => (
          <Link key={key} href={href} aria-current={view === key ? "page" : undefined}>
            <Icon size={22} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </article>
  );
}

// Sun or moon, stars, and three layers of moving water behind everything.
function Scene() {
  const wave = "M0 60 Q 150 10 300 60 T 600 60 T 900 60 T 1200 60 T 1500 60 T 1800 60 T 2100 60 T 2400 60 V 200 H 0 Z";
  return (
    <div className={s.scene} aria-hidden="true">
      <div className={s.stars} />
      <div className={s.orb} />
      {[s.wave1, s.wave2, s.wave3].map((layer) => (
        <svg key={layer} className={`${s.wave} ${layer}`} viewBox="0 0 2400 200" preserveAspectRatio="none">
          <path d={wave} />
        </svg>
      ))}
    </div>
  );
}

/* ---------- Ship, gull and fireworks ---------- */

function Celebration() {
  return (
    <>
      <div className={s.fireworks} aria-hidden="true">
        {[0, 1, 2].map((b) => (
          <div key={b} className={s.burst}>
            {Array.from({ length: 12 }, (_, i) => <i key={i} style={{ "--a": `${i * 30}deg` }} />)}
          </div>
        ))}
      </div>
      <div className={`${s.glass} ${s.gull}`} role="status">
        <svg viewBox="0 0 80 40" aria-hidden="true"><path d="M4 24 Q20 2 40 22 Q60 2 76 24 Q58 14 42 30 H38 Q22 14 4 24 Z" /></svg>
        <p><b>All lights lit, all buoys reached.</b> Your harbour gull is proud of today.</p>
      </div>
    </>
  );
}

/* ---------- Focus Voyage ---------- */

function Focus({ data }) {
  const { tasks, timer, arrived, startFocus, stopFocus, toggleTask } = data;
  const [minutes, setMinutes] = useState(25);
  const [taskId, setTaskId] = useState("");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!timer) return;
    setNow(Date.now());
    const tick = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(tick);
  }, [timer]);

  const open = tasks.filter((t) => !t.done);
  const total = (timer?.minutes ?? minutes) * 60;
  const left = timer ? Math.min(total, Math.max(0, Math.ceil((timer.end - now) / 1000))) : total;
  const progress = 1 - left / total;
  const finishedTask = arrived && open.find((t) => t.id === arrived.taskId);

  const start = () => {
    const task = open.find((t) => t.id === taskId);
    startFocus(minutes, task?.id ?? null, task?.title ?? "Open sea");
  };

  return (
    <>
      <Header eyebrow={timer ? "Under way" : "One task at a time"} title="Focus Voyage" />
      <section className={`${s.glass} ${s.focus}`}>
        <b className={s.clock}>{String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}</b>
        <p>{timer ? timer.title : arrived ? "Land ho! Voyage complete." : "Choose a course and set sail."}</p>

        <div className={s.strait}>
          <span style={{ left: `calc(${progress * 100}% - ${progress * 56}px)` }}>
            <Ship level={shipLevel(data.miles)} size={56} />
          </span>
        </div>

        {timer ? (
          <button type="button" className={s.danger} onClick={stopFocus}><X size={18} /> Abandon voyage</button>
        ) : (
          <>
            <select aria-label="Task to focus on" value={taskId} onChange={(e) => setTaskId(e.target.value)}>
              <option value="">Open sea (no task)</option>
              {open.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
            </select>
            <div className={s.chips}>
              {[15, 25, 45].map((m) => (
                <button key={m} type="button" aria-pressed={minutes === m} onClick={() => setMinutes(m)}>{m} min</button>
              ))}
            </div>
            <button type="button" className={s.primary} onClick={start}><Anchor size={18} /> Set sail</button>
            {finishedTask && (
              <button type="button" className={s.danger} onClick={() => toggleTask(finishedTask.id)}>
                <Check size={18} /> Mark “{finishedTask.title}” done
              </button>
            )}
          </>
        )}
      </section>
    </>
  );
}

/* ---------- Trophy Cove ---------- */

const islands = ["Gull Rock", "Coral Cay", "Palm Reach", "Lantern Isle", "Whale Point", "Treasure Atoll"];

function Cove({ data }) {
  const { miles, log, habits, today } = data;
  const level = shipLevel(miles);
  const next = ships[level + 1];

  const week = [6, 5, 4, 3, 2, 1, 0].map((n) => {
    const day = shift(today, -n);
    const tasks = log.tasks.filter((t) => t.day === day).length;
    const lights = habits.filter((h) => h.days.has(day)).length;
    return { day, tasks, lights, total: tasks + lights };
  });
  const sum = (key) => week.reduce((n, d) => n + d[key], 0);
  const focus = log.focus.filter((f) => f.day >= week[0].day).reduce((n, f) => n + f.minutes, 0);
  const top = Math.max(1, ...week.map((d) => d.total));
  const bestDay = week.find((d) => d.total === top);
  const rank = (h) => week.filter((d) => h.days.has(d.day)).length;
  const strongest = [...habits].sort((a, b) => rank(b) - rank(a))[0];
  const name = (day) => fromKey(day).toLocaleDateString(undefined, { weekday: "short" });

  return (
    <>
      <Header eyebrow={`${miles} miles sailed`} title="Trophy Cove" />

      <section className={`${s.glass} ${s.shipCard}`}>
        <Ship level={level} size={120} />
        <h2>{ships[level].name}</h2>
        <p>{next ? `${next.at - miles} miles until the ${next.name}` : "Your fleet’s finest ship."}</p>
        <div className={s.meter}>
          <i style={{ width: next ? `${((miles - ships[level].at) / (next.at - ships[level].at)) * 100}%` : "100%" }} />
        </div>
        <small>Task 10 · big catch 20 · habit day 3 · 5 focus minutes 1</small>
      </section>

      <section className={s.glass}>
        <h2>Islands</h2>
        <ul className={s.islands}>
          {islands.map((island, i) => {
            const found = miles >= (i + 1) * 50;
            return (
              <li key={island} data-found={found}>
                <span>{found ? "🏝️" : "🌫️"}</span>
                <b>{found ? island : "Uncharted"}</b>
                <small>{(i + 1) * 50} miles</small>
              </li>
            );
          })}
        </ul>
      </section>

      <section className={s.glass}>
        <h2>Last 7 days</h2>
        <div className={s.bars}>
          {week.map((d) => (
            <div key={d.day} aria-label={`${name(d.day)}: ${d.total}`}>
              <b>{d.total}</b>
              <i style={{ height: `${(d.total / top) * 90}px` }} />
              <small>{name(d.day)}</small>
            </div>
          ))}
        </div>
        <p>Tasks: {sum("tasks")} · Habit check-ins: {sum("lights")} · Focus minutes: {focus}</p>
        {sum("total") > 0 && <p>Best day: {name(bestDay.day)}</p>}
        {strongest && rank(strongest) > 0 && <p>Strongest habit: {strongest.icon} {strongest.name} ({rank(strongest)}/7)</p>}
      </section>
    </>
  );
}

/* ---------- The sailing route (overview and subtask pages) ---------- */

/* ---------- Overview ---------- */

function Overview({ data, greeting }) {
  const { tasks, habits, toggleTask, toggleHabit } = data;
  const done = tasks.filter((t) => t.done).length;

  const stops = tasks.map((t) => ({
    id: t.id,
    title: t.big ? `★ ${t.title}` : t.title,
    done: t.done,
    note: t.subtasks.length
      ? `${t.subtasks.filter((x) => x.done).length}/${t.subtasks.length} steps · open`
      : t.time,
    href: `/todo#${t.id}`,
    onToggle: () => toggleTask(t.id),
  }));

  return (
    <>
      <Header
        eyebrow={new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}
        title={greeting}
      >
        <Porthole done={done + habits.filter((h) => h.done).length} total={tasks.length + habits.length} />
      </Header>

      {tasks.length + habits.length > 0 && done === tasks.length && habits.every((h) => h.done) && <Celebration />}

      <div className={s.columns}>
        <section className={s.glass}>
          <h2>Today&apos;s voyage</h2>
          {stops.length ? <Voyage stops={stops} /> : <p className={s.empty}>Open water. Add a task to set sail.</p>}
        </section>

        <section className={s.glass}>
          <h2>Your lights</h2>
          <ul className={s.lights}>
            {habits.map((h) => (
              <li key={h.id}>
                <button type="button" aria-pressed={h.done} onClick={() => toggleHabit(h.id)}>
                  <Lighthouse streak={h.streak} lit={h.done} size={72} />
                  <b>{h.icon} {h.name}</b>
                  <small>{h.done ? `Lit · ${h.streak} day streak` : "Tap to light"}</small>
                </button>
              </li>
            ))}
          </ul>
          {!habits.length && <p className={s.empty}>No habits yet.</p>}
        </section>
      </div>
    </>
  );
}

/* ---------- Habits ---------- */

function Habits({ data }) {
  const [openId, close] = useDetail();
  const habit = data.habits.find((h) => h.id === openId);
  return habit ? <HabitDetail key={habit.id} habit={habit} data={data} close={close} /> : <HabitList data={data} />;
}

function Lighthouse({ streak, lit, size = 96 }) {
  const reach = 24 + Math.min(streak, 14) * 4;
  return (
    <svg className={s.lighthouse} viewBox="0 0 180 120" style={{ width: size * 1.5, height: size }} aria-hidden="true">
      <g className={s.beam} style={{ opacity: lit ? 0.9 : streak ? 0.3 : 0 }}>
        <path d={`M90 34 L${90 - reach} 14 L${90 - reach} 54 Z`} />
        <path d={`M90 34 L${90 + reach} 14 L${90 + reach} 54 Z`} />
      </g>
      <path className={s.tower} d="M78 108 L83 44 H97 L102 108 Z" />
      <path className={s.stripe} d="M81.5 63 H98.5 L99.7 78 H80.3 Z M79.3 92 H100.7 L102 108 H78 Z M79 28 L90 17 L101 28 Z M79 42 H101 V46 H79 Z" />
      <rect className={s.lamp} data-lit={lit} x="82" y="28" width="16" height="14" rx="2" />
      <path className={s.rock} d="M52 118 Q68 102 90 108 Q116 102 130 118 Z" />
    </svg>
  );
}

// A slide switch: the knob sails across and the lamp lights up.
function LampSwitch({ on, name, onToggle }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={`Done today: ${name}`} className={s.lampSwitch} onClick={onToggle}>
      <span className={s.knob}>{on ? <Check size={22} strokeWidth={3} /> : <Flame size={22} />}</span>
      <span className={s.switchText}>{on ? "Lit for today" : "Light today's lamp"}</span>
    </button>
  );
}

function HabitList({ data }) {
  const { habits, today, addHabit, toggleHabit } = data;
  const [name, setName] = useState("");
  const week = [6, 5, 4, 3, 2, 1, 0].map((n) => shift(today, -n));

  const submit = (event) => {
    event.preventDefault();
    addHabit(name);
    setName("");
  };

  return (
    <>
      <Header eyebrow="Keep them burning" title="Habits" />
      <form onSubmit={submit} className={s.row}>
        <input aria-label="Habit name" placeholder="Add a new habit…" value={name} onChange={(e) => setName(e.target.value)} />
        <button type="submit" className={s.primary}><Plus size={18} /> Add</button>
      </form>

      <ul className={s.habits}>
        {habits.map((h) => (
          <li key={h.id} className={s.glass}>
            <a href={`#${h.id}`} onClick={() => { markOpened(); }}>
              <Lighthouse streak={h.streak} lit={h.done} size={68} />
              <span>
                <b>{h.icon} {h.name}</b>
                <small>{h.streak} day streak · view history <ChevronRight size={14} /></small>
                <span className={s.week}>
                  {week.map((day) => (
                    <i key={day} data-state={h.days.has(day) ? "done" : h.sheltered.has(day) ? "storm" : day >= h.start && day < today ? "missed" : "none"} />
                  ))}
                </span>
              </span>
            </a>
            <LampSwitch on={h.done} name={h.name} onToggle={() => toggleHabit(h.id)} />
          </li>
        ))}
      </ul>
      {!habits.length && <p className={s.empty}>A dark coast. Add a habit to light it.</p>}
    </>
  );
}

function HabitDetail({ habit, data, close }) {
  const { today, toggleHabit, deleteHabit } = data;
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const first = fromKey(`${month}-01`);
  const year = first.getFullYear();
  const index = first.getMonth();
  const length = new Date(year, index + 1, 0).getDate();
  const blanks = (first.getDay() + 6) % 7; // weeks start on Monday
  const days = Array.from({ length }, (_, i) => toKey(new Date(year, index, i + 1)));

  const state = (day) => {
    if (habit.days.has(day)) return "done";
    if (habit.sheltered.has(day)) return "storm";
    if (day > today) return "future";
    if (day === today) return "today";
    return day >= habit.start ? "missed" : "none";
  };
  const count = (kind) => days.filter((d) => state(d) === kind).length;
  const move = (n) => setMonth(toKey(new Date(year, index + n, 1)).slice(0, 7));

  const remove = () => {
    if (!window.confirm(`Delete "${habit.name}" and its history?`)) return;
    close();
    deleteHabit(habit.id);
  };

  return (
    <>
      <button type="button" className={s.back} onClick={close}><ChevronLeft size={18} /> All habits</button>
      <Header eyebrow="Ship's log" title={`${habit.icon} ${habit.name}`} />

      <section className={`${s.glass} ${s.hero}`}>
        <Lighthouse streak={habit.streak} lit={habit.done} size={130} />
        <dl>
          <div><dt>Current streak</dt><dd>{habit.streak}</dd></div>
          <div><dt>Best streak</dt><dd>{habit.best}</dd></div>
          <div><dt>Done this month</dt><dd>{count("done")}</dd></div>
          <div><dt>Missed this month</dt><dd>{count("missed")}</dd></div>
        </dl>
      </section>

      <section className={s.glass}>
        <div className={s.month}>
          <button type="button" className={s.icon} aria-label="Previous month" onClick={() => move(-1)}><ChevronLeft /></button>
          <h2>{first.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h2>
          <button type="button" className={s.icon} aria-label="Next month" disabled={month >= today.slice(0, 7)} onClick={() => move(1)}><ChevronRight /></button>
        </div>
        <div className={s.calendar}>
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <small key={i}>{d}</small>)}
          {Array.from({ length: blanks }, (_, i) => <span key={`b${i}`} />)}
          {days.map((day, i) => (
            <button
              key={day}
              type="button"
              data-state={state(day)}
              data-today={day === today}
              disabled={day > today}
              aria-pressed={habit.days.has(day)}
              aria-label={`${day}: ${state(day)}`}
              onClick={() => toggleHabit(habit.id, day)}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <p className={s.legend}><i data-state="done" /> Done <i data-state="missed" /> Missed <i data-state="storm" /> Storm shelter · tap a day to correct it</p>
      </section>

      <div className={s.actions}>
        <LampSwitch on={habit.done} name={habit.name} onToggle={() => toggleHabit(habit.id)} />
        <button type="button" className={s.danger} onClick={remove}><Trash2 size={17} /> Delete</button>
      </div>
    </>
  );
}
