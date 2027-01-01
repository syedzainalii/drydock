"use client";

import Link from "next/link";
import { Check, Plus, Timer } from "lucide-react";
import { markOpened } from "../../shared";
import s from "../../Daymark.module.css";

function Frog({ eaten }) {
  return (
    <svg className={s.frog} data-eaten={eaten} viewBox="0 0 160 110" aria-hidden="true">
      <ellipse className={s.pad} cx="80" cy="92" rx="74" ry="16" />
      <path className={s.skin} d="M38 88 Q34 48 58 42 Q56 22 72 24 Q80 26 80 38 Q80 26 88 24 Q104 22 102 42 Q126 48 122 88 Q80 100 38 88 Z" />
      <circle cx="68" cy="36" r="8" fill="#fff" />
      <circle cx="92" cy="36" r="8" fill="#fff" />
      {eaten ? (
        <path className={s.face} d="M63 37 Q68 31 73 37 M87 37 Q92 31 97 37" />
      ) : (
        <>
          <circle cx="68" cy="37" r="4" fill="#102a43" />
          <circle cx="92" cy="37" r="4" fill="#102a43" />
        </>
      )}
      <path className={s.face} d={eaten ? "M58 60 Q80 84 102 60" : "M62 66 Q80 72 98 66"} />
    </svg>
  );
}

const info = (t) =>
  [t.time !== "Anytime" && t.time, t.due && `due ${t.due}`, t.category].filter(Boolean).join(" · ");

export default function FrogPond({ tasks, today, onToggle, onToggleStep, onFrog, onAdd }) {
  const owner = tasks.find((t) => t.big);
  const step = owner?.subtasks.find((x) => x.id === owner.frogStep);
  // A subtask frog borrows its parent's time, date and tag.
  const frog = step ? { ...owner, title: step.title, done: step.done } : owner;
  const eat = () => (step ? onToggleStep(owner.id, step.id) : onToggle(owner.id));
  
  const rest = tasks
    .filter((t) => !t.big || step)
    .sort((a, b) => Number(a.done) - Number(b.done) || (a.due ?? "9999").localeCompare(b.due ?? "9999"));
  const eaten = Boolean(frog?.done);

  return (
    <div className={`${s.matrix} ${s.pond}`}>
      <section className={`${s.quad} ${s.lily}`} data-eaten={eaten} aria-label="Today's frog">
        <Frog eaten={eaten} />
        {frog ? (
          <>
            <p className={s.frogLabel}>{eaten ? "Frog eaten!" : "Today's frog"}</p>
            <a href={`#${frog.id}`} className={s.frogTitle} onClick={markOpened}>{frog.title}</a>
            <small className={s.frogInfo} data-late={Boolean(frog.due && frog.due < today && !eaten)}>{step && `part of ${owner.title} · `}{info(frog)}</small>
            <div className={s.frogActions}>
              <button type="button" className={s.primary} onClick={eat}>
                <Check size={18} /> {eaten ? "Undo" : "I ate it"}
              </button>
              {!eaten && <Link href="/focus" className={s.danger}><Timer size={18} /> Focus on it</Link>}
            </div>
          </>
        ) : (
          <>
            <p className={s.frogTitle}>No frog yet</p>
            <small className={s.frogInfo}>Pick the hardest, most important thing you have to do.</small>
            <button type="button" className={s.primary} onClick={onAdd}><Plus size={18} /> Add my frog</button>
          </>
        )}
      </section>

      <section className={s.quad} data-q="q4" aria-label="After the frog">
        <header>
          <h2>{frog && !eaten ? "After the frog" : "Next up"}</h2>
          <small>{rest.filter((t) => !t.done).length} waiting</small>
        </header>
        {rest.length ? (
          <ul>
            {rest.map((t) => (
              <li key={t.id} data-done={t.done}>
                <button type="button" role="checkbox" aria-checked={t.done} aria-label={`Done: ${t.title}`} onClick={() => onToggle(t.id)}>
                  <span>{t.done && <Check size={14} strokeWidth={3.5} />}</span>
                </button>
                <a href={`#${t.id}`} onClick={markOpened}>
                  <b>{t.title}</b>
                  <small>{info(t)}</small>
                </a>
                {!t.done && !eaten && (
                  <button type="button" className={s.makeFrog} aria-label={`Make ${t.title} the frog`} onClick={() => onFrog(t.id)}>
                    🐸
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p>No Tasks</p>
        )}
      </section>
    </div>
  );
}