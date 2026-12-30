"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { fromKey } from "../TaskHabitContext";
import s from "./WaterfallPassage.module.css";

const DEFAULT_CHECKS = {
  Discovery: ["Requirements agreed", "Scope signed off"],
  Design: ["Design reviewed", "Accessibility checked"],
  Build: ["Features complete", "Code reviewed"],
  Verify: ["Tests passed", "No critical defects"],
  Release: ["Release notes ready", "Handoff accepted"],
};

function start(task) {
  const names = (task.methodConfig?.phases || Object.keys(DEFAULT_CHECKS).join(","))
    .split(",").map((x) => x.trim()).filter(Boolean);
  return {
    current: 0,
    phases: names.map((name) => ({
      name, due: "", approver: "", passedOn: null,
      checks: (DEFAULT_CHECKS[name] ?? ["Deliverable reviewed"]).map((text) => ({ text, done: false })),
    })),
    links: {}, // plan item id -> phase index
    changes: [],
    events: [], // timestamped history for later analysis
  };
}

const daysBetween = (from, to) => Math.round((fromKey(to) - fromKey(from)) / 86400000);

export default function WaterfallPassage({ task, data }) {
  const flow = task.waterfall ?? start(task);
  const { current, phases, links, changes, events } = flow;
  const [picked, setPicked] = useState(null);
  const [check, setCheck] = useState("");
  const [reason, setReason] = useState("");
  const [days, setDays] = useState("");

  const sel = picked ?? Math.min(current, phases.length - 1);
  const phase = phases[sel];
  const passed = sel < current;
  const work = task.subtasks.filter((x) => links[x.id] === sel);
  const unlinked = task.subtasks.filter((x) => links[x.id] === undefined);

  const save = (change, type, detail = {}) =>
    data.updateProject(task.id, {
      waterfall: {
        ...flow, ...change,
        events: [...events, { at: new Date().toISOString(), type, ...detail }],
      },
    });

  const editPhase = (change, type, detail) =>
    save({ phases: phases.map((p, i) => (i === sel ? { ...p, ...change } : p)) }, type, { phase: phase.name, ...detail });

  const late = (p) => (p.due ? Math.max(0, daysBetween(p.due, p.passedOn ?? data.today)) : 0);

  const blockers = [
    ...(sel > current ? ["Earlier gates are still closed"] : []),
    ...(!phase.checks.length ? ["Add at least one exit check"] : []),
    ...phase.checks.filter((c) => !c.done).map((c) => c.text),
    ...work.filter((x) => !x.done).map((x) => `Work: ${x.title}`),
    ...(!phase.approver.trim() ? ["Name the approver"] : []),
  ];

  const approve = () => {
    save({
      current: current + 1,
      phases: phases.map((p, i) => (i === sel ? { ...p, passedOn: data.today } : p)),
    }, "gate_passed", { phase: phase.name, approver: phase.approver, lateDays: late(phase) });
    setPicked(null);
  };

  const addCheck = (event) => {
    event.preventDefault();
    if (!check.trim()) return;
    editPhase({ checks: [...phase.checks, { text: check.trim(), done: false }] }, "check_added");
    setCheck("");
  };

  // Going back reopens this phase and every phase after it.
  const reopen = (event) => {
    event.preventDefault();
    if (!reason.trim()) return;
    const change = { at: new Date().toISOString(), phase: phase.name, reason: reason.trim(), days: Number(days) || 0 };
    save({
      current: sel,
      changes: [...changes, change],
      phases: phases.map((p, i) =>
        i < sel ? p : { ...p, passedOn: null, checks: p.checks.map((c) => ({ ...c, done: false })) }),
    }, "phase_reopened", change);
    setReason("");
    setDays("");
  };

  const added = changes.reduce((n, c) => n + c.days, 0);

  return (
    <div className={s.wrap}>
      <p className={s.summary}>
        {current < phases.length ? `Your ship is in ${phases[current].name}.` : "Voyage complete."}{" "}
        {current} of {phases.length} gates passed. Changes have added {added} days.
      </p>

      <div className={s.canal}>
        {phases.map((p, i) => (
          <div key={i} className={s.step} style={{ "--i": i }}>
            <span className={s.ship} aria-hidden="true">{i === current ? "⛵" : ""}</span>
            <button type="button" className={s.lock} aria-pressed={i === sel}
              data-state={i < current ? "passed" : i === current ? "now" : "closed"}
              onClick={() => { setPicked(i); setReason(""); }}>
              <b>{p.name}</b>
              <span>{i < current ? "Gate passed" : i === current ? "In progress" : "Gate closed"}</span>
              <span>{late(p) ? `${late(p)} days late` : p.due ? `Due ${p.due}` : "No date yet"}</span>
            </button>
          </div>
        ))}
      </div>

      <section className={s.panel}>
        <h2>{phase.name} gate</h2>
        <div className={s.fields}>
          <label>Planned finish
            <input type="date" value={phase.due} disabled={passed}
              onChange={(e) => editPhase({ due: e.target.value }, "date_planned", { due: e.target.value })} />
          </label>
          <label>Approver
            <input value={phase.approver} disabled={passed} placeholder="Who signs off?"
              onChange={(e) => data.updateProject(task.id, {
                waterfall: { ...flow, phases: phases.map((p, i) => (i === sel ? { ...p, approver: e.target.value } : p)) },
              })} />
          </label>
        </div>

        <h3>Exit checks</h3>
        {phase.checks.map((c, j) => (
          <div key={j} className={s.checkRow}>
            <label className={s.item}>
              <input type="checkbox" checked={c.done} disabled={sel !== current}
                onChange={() => editPhase(
                  { checks: phase.checks.map((x, k) => (k === j ? { ...x, done: !x.done } : x)) },
                  c.done ? "check_cleared" : "check_done", { check: c.text })} />
              {c.text}
            </label>
            {!passed && (
              <button
                type="button"
                className={s.delete}
                aria-label={`Delete exit check ${c.text}`}
                title="Delete exit check"
                onClick={() => editPhase(
                  { checks: phase.checks.filter((_, k) => k !== j) },
                  "check_deleted", { check: c.text })}
              ><Trash2 size={17} /></button>
            )}
          </div>
        ))}
        {!passed && (
          <form onSubmit={addCheck} className={s.row}>
            <input aria-label="New exit check" value={check} onChange={(e) => setCheck(e.target.value)} placeholder="Add an exit check" />
            <button type="submit">Add</button>
          </form>
        )}

        <h3>Work in this phase</h3>
        {work.map((x) => (
          <label key={x.id} className={s.item}>
            <input type="checkbox" checked={x.done} disabled={passed} onChange={() => data.toggleSubtask(task.id, x.id)} />
            {x.title}
          </label>
        ))}
        {!passed && unlinked.length > 0 && (
          <select aria-label="Move a plan item into this phase" value=""
            onChange={(e) => save({ links: { ...links, [e.target.value]: sel } }, "work_linked", { phase: phase.name, item: e.target.value })}>
            <option value="" disabled>Add from your plan…</option>
            {unlinked.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
          </select>
        )}

        {passed ? (
          <form onSubmit={reopen} className={s.upstream}>
            <h3>Swim upstream</h3>
            <p>This reopens {current - sel} passed {current - sel === 1 ? "gate" : "gates"} and clears the checks from {phase.name} onwards.</p>
            <input aria-label="Reason for change" required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is the change needed?" />
            <input aria-label="Extra days" type="number" min="0" value={days} onChange={(e) => setDays(e.target.value)} placeholder="Extra days (estimate)" />
            <button type="submit">Approve change and reopen</button>
          </form>
        ) : (
          <>
            {blockers.length > 0 && <p className={s.blockers}>Before the gate opens: {blockers.join(", ")}.</p>}
            <button type="button" className={s.open} disabled={blockers.length > 0 || sel !== current} onClick={approve}>
              Approve and open gate
            </button>
          </>
        )}
      </section>
    </div>
  );
}