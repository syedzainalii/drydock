"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Plus, RotateCcw, ShipWheel, Trash2, X } from "lucide-react";
import { fromKey, shift } from "../../../TaskHabitContext";
import s from "./WaterfallPassage.module.css";

const DEFAULT_CHECKS = {
  Discovery: ["Requirements agreed", "Scope signed off"],
  Design: ["Design reviewed", "Accessibility checked"],
  Build: ["Features complete", "Code reviewed"],
  Verify: ["Tests passed", "No critical defects"],
  Release: ["Release notes ready", "Handoff accepted"],
};

// Fixed reasons, so delays can be compared across projects later.
const REASONS = ["Requirements changed", "Waiting for approval", "Underestimated", "People unavailable", "Technical problem", "Other"];
const HOLD = 1200; // how long the wheel must be held to open a gate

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
const amount = (value) => Number(value) || 0;
const money = (value) => (value === undefined || value === "" ? "—" : amount(value).toLocaleString());

export default function WaterfallPassage({ task, data }) {
  const flow = task.waterfall ?? start(task);
  const { current, phases, links, changes, events } = flow;
  const [picked, setPicked] = useState(null);
  const [check, setCheck] = useState("");
  const [upstream, setUpstream] = useState(null); // the reopen form
  const river = useRef(null);

  const finished = current >= phases.length;
  const sel = Math.min(picked ?? current, phases.length - 1);
  const phase = phases[sel];
  const passed = sel < current;
  const workOf = (i) => task.subtasks.filter((x) => links[x.id] === i);
  const work = workOf(sel);
  const unlinked = task.subtasks.filter((x) => links[x.id] === undefined);
  const late = (p) => (p.due ? Math.max(0, daysBetween(p.due, p.passedOn ?? data.today)) : 0);
  const level = (p, i) => {
    if (i < current) return 100;
    const all = [...p.checks, ...workOf(i)];
    return all.length ? Math.round((all.filter((x) => x.done).length / all.length) * 100) : 0;
  };

  const planned = phases.reduce((n, p) => n + amount(p.budget), 0);
  const used = phases.reduce((n, p) => n + amount(p.spent), 0);

  const save = (change, type, detail = {}, extra = {}) =>
    data.updateProject(task.id, {
      ...extra,
      waterfall: {
        ...flow, ...change,
        events: type ? [...events, { at: new Date().toISOString(), type, ...detail }] : events,
      },
    });
  const editPhase = (change, type, detail) =>
    save({ phases: phases.map((p, i) => (i === sel ? { ...p, ...change } : p)) }, type, { phase: phase.name, ...detail });

  const needsReason = !passed && late(phase) > 0 && !phase.delayReason;
  const blockers = [
    ...(sel > current ? [`Complete the ${phases[current].name} phase first`] : []),
    ...(!phase.checks.length ? ["Add at least one exit check"] : []),
    ...phase.checks.filter((c) => !c.done).map((c) => `Tick “${c.text}”`),
    ...work.filter((x) => !x.done).map((x) => `Finish “${x.title}”`),
    ...(!phase.approver.trim() ? ["Name the approver"] : []),
    ...(needsReason ? ["Say why it is late"] : []),
  ];

  const approve = () => {
    save(
      { current: current + 1, phases: phases.map((p, i) => (i === sel ? { ...p, passedOn: data.today } : p)) },
      "gate_passed",
      { phase: phase.name, approver: phase.approver, lateDays: late(phase), delayReason: phase.delayReason ?? "" },
      current + 1 === phases.length ? { status: "Completed" } : {},
    );
    setPicked(null);
  };

  // Going back reopens this gate and every gate after it, and moves their dates.
  const reopen = (event) => {
    event.preventDefault();
    const { note, category, days } = upstream;
    if (!note.trim()) return;
    const change = { at: new Date().toISOString(), phase: phase.name, reason: note.trim(), category, days: Number(days) || 0 };
    save(
      {
        current: sel,
        changes: [...changes, change],
        phases: phases.map((p, i) =>
          i < sel ? p : { ...p, passedOn: null, due: p.due && shift(p.due, change.days), checks: p.checks.map((c) => ({ ...c, done: false })) }),
      },
      "phase_reopened",
      change,
      { status: "Active" },
    );
    setUpstream(null);
  };

  // Starts the phases again. Names, dates, budgets and exit checks are kept.
  const reset = () => {
    if (!window.confirm("Reset progress? All phases reopen and every exit check is cleared. Dates, budgets and plan items are kept.")) return;
    save(
      { current: 0, changes: [], phases: phases.map((p) => ({ ...p, passedOn: null, delayReason: "", checks: p.checks.map((c) => ({ ...c, done: false })) })) },
      "progress_reset",
      {},
      { status: "Active" },
    );
    setPicked(null);
    setUpstream(null);
  };

  const addCheck = (event) => {
    event.preventDefault();
    if (!check.trim()) return;
    editPhase({ checks: [...phase.checks, { text: check.trim(), done: false }] }, "check_added");
    setCheck("");
  };

  const choose = (i) => {
    setPicked(i);
    setUpstream(null);
  };

  // Keep the chosen basin in view on narrow screens.
  useEffect(() => {
    const box = river.current;
    const basin = box?.querySelectorAll("[data-basin]")[sel];
    if (basin) box.scrollTo({ left: basin.offsetLeft - (box.clientWidth - basin.clientWidth) / 2, behavior: "smooth" });
  }, [sel]);

  const added = changes.reduce((n, c) => n + c.days, 0);
  const last = phases[phases.length - 1];
  const forecast = finished ? last.passedOn : last.due ? shift(last.due, late(phases[current])) : "Set dates";
  const ship = Math.min(current, phases.length - 1);

  return (
    <div className={s.wrap}>
      <dl className={s.hud}>
        <div><dt>Phases complete</dt><dd>{Math.min(current, phases.length)}/{phases.length}</dd></div>
        <div data-bad={!finished && late(phases[current]) > 0}><dt>Schedule</dt><dd>{finished ? "Completed" : late(phases[current]) ? `${late(phases[current])}d late` : "On time"}</dd></div>
        <div><dt>{finished ? "Finished" : "Forecast finish"}</dt><dd>{forecast}</dd></div>
        <div><dt>Change requests</dt><dd>{changes.length}{added > 0 && <small> +{added}d</small>}</dd></div>
      </dl>

      <div className={s.river} ref={river}>
        <div className={s.falls} style={{ "--n": phases.length }}>
          <span className={s.ship} style={{ "--at": ship }} aria-hidden="true">⛵</span>
          {phases.map((p, i) => (
            <button
              key={i}
              type="button"
              data-basin
              className={s.basin}
              style={{ "--i": i }}
              data-state={i < current ? "passed" : i === current ? "now" : "closed"}
              data-late={i <= current && late(p) > 0}
              aria-pressed={i === sel}
              aria-label={`${p.name}, ${level(p, i)}% full`}
              onClick={() => choose(i)}
            >
              <span className={s.tank}>
                <i style={{ height: `${level(p, i)}%` }} />
                <em>{i < current ? <Check size={20} strokeWidth={3} /> : `${level(p, i)}%`}</em>
              </span>
              <b>{p.name}</b>
              <small>{p.passedOn ? `Passed ${p.passedOn.slice(5)}` : p.due ? `Due ${p.due.slice(5)}` : "No date"}</small>
              {i < phases.length - 1 && <span className={s.spill} data-flow={i < current} />}
            </button>
          ))}
        </div>
      </div>

      <p className={s.next} role="status">
        <b>Next:</b> {finished ? "All phases are complete." : passed ? "This phase is complete. Select the current phase to continue." : blockers[0] ?? "Hold the wheel to approve this phase."}
      </p>

      <section className={s.panel}>
        <header>
          <h2>{phase.name}</h2>
          <span data-state={passed ? "passed" : sel === current ? "now" : "closed"}>{passed ? "Completed" : sel === current ? "In progress" : "Not started"}</span>
        </header>

        <div className={s.fields}>
          <label>Planned finish
            <input type="date" value={phase.due} disabled={passed} onChange={(e) => editPhase({ due: e.target.value }, "date_planned", { due: e.target.value })} />
          </label>
          <label>Approver
            <input value={phase.approver} disabled={passed} placeholder="Name" onChange={(e) => editPhase({ approver: e.target.value })} />
          </label>
          <label>Phase budget
            <input type="number" min="0" inputMode="decimal" value={phase.budget ?? ""} placeholder="0" onChange={(e) => editPhase({ budget: e.target.value })} />
          </label>
          <label>Budget used
            <input type="number" min="0" inputMode="decimal" value={phase.spent ?? ""} placeholder="0" onChange={(e) => editPhase({ spent: e.target.value })} />
          </label>
        </div>

        <h3>Exit checks <small>all must be ticked to complete the phase</small></h3>
        <div className={s.stones}>
          {phase.checks.map((c, j) => (
            <span key={j} className={s.stone} data-done={c.done}>
              <button type="button" role="checkbox" aria-checked={c.done} disabled={sel !== current}
                onClick={() => editPhase({ checks: phase.checks.map((x, k) => (k === j ? { ...x, done: !x.done } : x)) }, c.done ? "check_cleared" : "check_done", { check: c.text })}>
                <i>{c.done && <Check size={14} strokeWidth={3.5} />}</i> {c.text}
              </button>
              {!passed && (
                <button type="button" aria-label={`Delete exit check ${c.text}`} onClick={() => editPhase({ checks: phase.checks.filter((_, k) => k !== j) }, "check_deleted", { check: c.text })}>
                  <Trash2 size={15} />
                </button>
              )}
            </span>
          ))}
        </div>
        {!passed && (
          <form onSubmit={addCheck} className={s.row}>
            <input aria-label="New exit check" value={check} onChange={(e) => setCheck(e.target.value)} placeholder="Add an exit check" />
            <button type="submit" className={s.solid} aria-label="Add check"><Plus size={18} /></button>
          </form>
        )}

        <h3>Plan items <small>assigned to this phase</small></h3>
        <div className={s.stones}>
          {work.map((x) => (
            <span key={x.id} className={s.stone} data-done={x.done}>
              <button type="button" role="checkbox" aria-checked={x.done} disabled={passed} onClick={() => data.toggleSubtask(task.id, x.id)}>
                <i>{x.done && <Check size={14} strokeWidth={3.5} />}</i> {x.title}
              </button>
              {!passed && (
                <button type="button" aria-label={`Remove ${x.title} from this phase`}
                  onClick={() => { const { [x.id]: gone, ...rest } = links; save({ links: rest }, "work_unlinked", { phase: phase.name, item: x.id }); }}>
                  <X size={15} />
                </button>
              )}
            </span>
          ))}
          {!work.length && <p className={s.muted}>No plan items assigned.</p>}
        </div>
        {!passed && unlinked.length > 0 && (
          <select aria-label="Assign a plan item to this phase" value="" onChange={(e) => save({ links: { ...links, [e.target.value]: sel } }, "work_linked", { phase: phase.name, item: e.target.value })}>
            <option value="" disabled>Assign a plan item…</option>
            {unlinked.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
          </select>
        )}

        {!passed && late(phase) > 0 && (
          <label className={s.reason}>This phase is {late(phase)} days late. Why?
            <select value={phase.delayReason ?? ""} onChange={(e) => editPhase({ delayReason: e.target.value }, "delay_reason", { reason: e.target.value })}>
              <option value="" disabled>Choose a reason</option>
              {REASONS.map((r) => <option key={r}>{r}</option>)}
            </select>
          </label>
        )}

        {!passed && <Wheel key={`${sel}-${current}`} disabled={blockers.length > 0} left={blockers.length} onOpen={approve} />}

        {passed && !upstream && (
          <button type="button" className={s.plain} onClick={() => setUpstream({ note: "", category: REASONS[0], days: "" })}>
            <RotateCcw size={16} /> Reopen phase
          </button>
        )}
        {passed && upstream && (
          <form onSubmit={reopen} className={s.upstream}>
            <p>This reopens {current - sel} {current - sel === 1 ? "phase" : "phases"}, clears the exit checks and moves the planned dates.</p>
            <input aria-label="What needs to change" required placeholder="What needs to change?" value={upstream.note} onChange={(e) => setUpstream({ ...upstream, note: e.target.value })} />
            <div className={s.fields}>
              <label>Reason<select value={upstream.category} onChange={(e) => setUpstream({ ...upstream, category: e.target.value })}>{REASONS.map((r) => <option key={r}>{r}</option>)}</select></label>
              <label>Extra days<input type="number" min="0" value={upstream.days} onChange={(e) => setUpstream({ ...upstream, days: e.target.value })} /></label>
            </div>
            <div className={s.row}>
              <button type="button" className={s.plain} onClick={() => setUpstream(null)}>Cancel</button>
              <button type="submit" className={s.solid}>Reopen</button>
            </div>
          </form>
        )}
      </section>

      <details className={s.log}>
        <summary>Phase report: schedule, budget and changes</summary>
        <div style={{ overflowX: "auto" }}>
          <table style={{ minWidth: 540 }}>
            <thead><tr><th>Phase</th><th>Planned finish</th><th>Actual finish</th><th>Delay</th><th>Budget</th><th>Used</th><th>Remaining</th></tr></thead>
            <tbody>
              {phases.map((p, i) => (
                <tr key={i}>
                  <th>{p.name}</th><td>{p.due || "—"}</td><td>{p.passedOn || "—"}</td><td data-bad={late(p) > 0}>{late(p) ? `${late(p)}d` : "—"}</td>
                  <td>{money(p.budget)}</td><td>{money(p.spent)}</td>
                  <td data-bad={amount(p.spent) > amount(p.budget)}>{p.budget || p.spent ? (amount(p.budget) - amount(p.spent)).toLocaleString() : "—"}</td>
                </tr>
              ))}
              <tr>
                <th>Total</th><td /><td /><td /><th>{planned.toLocaleString()}</th><th>{used.toLocaleString()}</th>
                <td data-bad={used > planned}>{(planned - used).toLocaleString()}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className={s.muted}>Overall project budget: {task.budget || "not set"}</p>
        {changes.map((c) => (
          <p key={c.at}><b>{c.phase}:</b> {c.reason} <span className={s.muted}>({c.category ?? "Change"}, +{c.days}d, {c.at.slice(0, 10)})</span></p>
        ))}
        {!changes.length && <p className={s.muted}>No change requests so far.</p>}
      </details>

      <button type="button" className={s.plain} onClick={reset}><RotateCcw size={16} /> Reset progress</button>
    </div>
  );
}

// Press and hold to turn the wheel, so a gate is never opened by accident.
function Wheel({ disabled, left, onOpen }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef(null);
  const stop = () => {
    clearTimeout(timer.current);
    setHolding(false);
  };
  const begin = () => {
    if (disabled) return;
    setHolding(true);
    timer.current = setTimeout(() => { setHolding(false); onOpen(); }, HOLD);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  const key = (e) => e.key === " " || e.key === "Enter";

  return (
    <button
      type="button"
      className={s.wheel}
      data-holding={holding}
      disabled={disabled}
      onPointerDown={begin}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => { if (key(e)) { e.preventDefault(); if (!e.repeat) begin(); } }}
      onKeyUp={(e) => { if (key(e)) { e.preventDefault(); stop(); } }}
      // Screen readers send a plain click with no pointer or key.
      onClick={(e) => { if (e.detail === 0) onOpen(); }}
    >
      <ShipWheel size={30} />
      <span>{disabled ? `Locked: ${left} ${left === 1 ? "item" : "items"} remaining` : holding ? "Keep holding…" : "Hold to approve phase"}</span>
    </button>
  );
}