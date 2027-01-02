"use client";

import Link from "next/link";
import { Check, Plus, RotateCcw, Timer } from "lucide-react";
import { markOpened } from "../../shared";
import b from "./Boards.module.css";

function Frog({ eaten }) {
  return (
    <svg viewBox="0 0 120 100" aria-hidden="true">
      <path className={b.skin} d="M16 86 Q12 40 36 34 Q33 12 50 14 Q60 16 60 30 Q60 16 70 14 Q87 12 84 34 Q108 40 104 86 Q60 100 16 86 Z" />
      <circle cx="46" cy="28" r="9" fill="#fff" />
      <circle cx="74" cy="28" r="9" fill="#fff" />
      {eaten ? (
        <path className={b.face} d="M40 29 Q46 22 52 29 M68 29 Q74 22 80 29" />
      ) : (
        <>
          <circle cx="47" cy="30" r="4.5" fill="#102a43" />
          <circle cx="73" cy="30" r="4.5" fill="#102a43" />
        </>
      )}
      <path className={b.face} d={eaten ? "M34 54 Q60 82 86 54" : "M40 64 Q60 56 80 64"} />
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
  const eaten = Boolean(frog?.done);

  // Subtasks are the bites that fill the ring.
  const bites = owner && !step ? owner.subtasks : [];
  const bitten = bites.filter((x) => x.done).length;
  const fill = eaten ? 100 : bites.length ? (bitten / bites.length) * 100 : 0;
  const stage = !frog ? 0 : eaten ? 3 : bitten ? 2 : 1;

  const rest = tasks
    .filter((t) => !t.big || step)
    .sort((a, c) => Number(a.done) - Number(c.done) || (a.due ?? "9999").localeCompare(c.due ?? "9999"));

  return (
    <div className={b.board} data-wide>
      <ol className={b.trail}>
        {["Choose your frog", "Take the first bite", "Finish it"].map((name, i) => (
          <li key={name} data-done={stage > i} data-now={stage === i}><i>{stage > i ? <Check size={13} strokeWidth={3} /> : i + 1}</i>{name}</li>
        ))}
      </ol>

      <section className={b.catch} data-eaten={eaten} aria-label="Today's frog">
        <div className={b.ring} style={{ "--p": fill }}>
          <div><Frog eaten={eaten} /></div>
          {eaten && ["✦", "✧", "★", "✦", "✧", "★"].map((x, i) => <span key={i} style={{ "--a": `${i * 60}deg` }}>{x}</span>)}
        </div>

        <div className={b.story}>
          {frog ? (
            <>
              <small className={b.kicker}>{eaten ? "Frog eaten. The rest of today is easy." : "Your one hard thing today"}</small>
              <a href={`#${owner.id}`} className={b.big} onClick={markOpened}>{frog.title}</a>
              <small data-late={Boolean(frog.due && frog.due < today && !eaten)}>{step && `Part of ${owner.title} · `}{info(frog)}</small>

              {bites.length > 0 && (
                <div className={b.bites}>
                  <small>Bites: {bitten} of {bites.length}</small>
                  {bites.map((x) => (
                    <button key={x.id} type="button" role="checkbox" aria-checked={x.done} onClick={() => onToggleStep(owner.id, x.id)}>
                      {x.done && <Check size={14} strokeWidth={3} />} {x.title}
                    </button>
                  ))}
                </div>
              )}

              <div className={b.actions}>
                <button type="button" className={b.main} onClick={eat}>
                  {eaten ? <><RotateCcw size={17} /> Undo</> : <><Check size={18} /> I ate it</>}
                </button>
                {!eaten && <Link href="/focus" className={b.ghost}><Timer size={18} /> Focus on it</Link>}
              </div>
            </>
          ) : (
            <>
              <small className={b.kicker}>No frog yet</small>
              <p className={b.big}>What are you avoiding?</p>
              <small>Pick the hardest, most important thing and do it first.</small>
              <div className={b.actions}><button type="button" className={b.main} onClick={onAdd}><Plus size={18} /> Add my frog</button></div>
            </>
          )}
        </div>
      </section>

      <section className={b.shore} aria-label="After the frog">
        <header><h2>{frog && !eaten ? "After the frog" : "Next up"}</h2><small>{rest.filter((t) => !t.done).length} waiting</small></header>
        {rest.length ? (
          <ul className={b.pads}>
            {rest.map((t) => (
              <li key={t.id} className={b.ticket} data-done={t.done}>
                <button type="button" className={b.tick} role="checkbox" aria-checked={t.done} aria-label={`Done: ${t.title}`} onClick={() => onToggle(t.id)}>
                  {t.done && <Check size={14} strokeWidth={3.5} />}
                </button>
                <a href={`#${t.id}`} onClick={markOpened}><b>{t.title}</b><small>{info(t)}</small></a>
                {!t.done && !eaten && (
                  <button type="button" className={b.crown} aria-label={`Make ${t.title} the frog`} title="Make this the frog" onClick={() => onFrog(t.id)}>🐸</button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className={b.blank}>Nothing else waiting.</p>
        )}
      </section>
    </div>
  );
}