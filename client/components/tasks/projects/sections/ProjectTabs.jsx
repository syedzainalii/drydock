"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Check, ChevronDown, Pencil, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { fromKey } from "../../../TaskHabitContext";
import { generatedRaci } from "../shared/projectUtils";
import s from "./ProjectTabs.module.css";
import Modal from "../../../common/Modal";
import ObjectiveModal from "../shared/ObjectiveModal";
import { choiceOptions, addCustomChoice } from "../shared/choiceUtils";
import { allPeople } from "../shared/peopleUtils";

const names = (text) => (text || "").split(",").map((x) => x.trim()).filter(Boolean);
const uid = () => Math.random().toString(36).slice(2, 9);
const daysBetween = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
const initials = (name) => name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

const startOf = (x) => x.startDate || x.startTime || "";
const endOf = (x) => x.endDate || x.endTime || "";
const crewOf = (task) => allPeople(task);
const rowsOf = (task) => task.raciData ?? generatedRaci(task);
const risksOf = (task) =>
  task.riskList ?? (task.risks || "").split(/[;,\n]/).map((x) => x.trim()).filter(Boolean)
    .map((text, i) => ({ id: `setup-${i}`, text, chance: 2, impact: 2, response: "", closed: false }));

const editItem = (task, data, id, change) =>
  data.updateProject(task.id, { subtasks: task.subtasks.map((x) => (x.id === id ? { ...x, ...change } : x)) });

/* ---------- Overview: the bridge ---------- */

export function Overview({ task, data, go }) {
  const done = task.subtasks.filter((x) => x.done).length;
  const percent = task.done ? 100 : task.subtasks.length ? Math.round((done / task.subtasks.length) * 100) : 0;
  const left = task.endDate ? daysBetween(data.today, task.endDate) : null;

  const overdue = task.subtasks.filter((x) => !x.done && endOf(x) && endOf(x) < data.today).length;
  const storms = risksOf(task).filter((r) => !r.closed && r.chance * r.impact >= 6).length;
  const unowned = rowsOf(task).filter((r) => !r.accountable?.trim()).length;
  const alerts = [
    !task.owner && ["team", "No project owner yet"],
    !task.endDate && ["timeline", "No target finish date"],
    left !== null && left < 0 && percent < 100 && ["timeline", `Target finish passed ${-left} days ago`],
    !task.subtasks.length && ["plan", "The plan is empty"],
    overdue > 0 && ["plan", `${overdue} plan ${overdue === 1 ? "item is" : "items are"} overdue`],
    storms > 0 && ["risks", `${storms} serious ${storms === 1 ? "risk" : "risks"} open`],
    unowned > 0 && ["raci", `${unowned} RACI ${unowned === 1 ? "row has" : "rows have"} nobody accountable`],
  ].filter(Boolean);

  return (
    <div className={s.pt}>
      <div className={s.card}>
        <div className={s.sea} aria-label={`${percent}% complete`} role="img">
          <span style={{ left: `calc(${percent}% - ${percent * 0.62}px)` }}>⛵</span>
          <em>🏝️</em>
        </div>
        <div className={s.stats}>
          <div><b>{percent}%</b><small>complete</small></div>
          <div><b>{done}/{task.subtasks.length}</b><small>plan items</small></div>
          <div data-bad={left < 0}><b>{left === null ? "—" : Math.abs(left)}</b><small>{left < 0 ? "days over" : "days left"}</small></div>
          <div><b>{task.priority ?? "Normal"}</b><small>{task.status ?? "Planning"}</small></div>
        </div>
      </div>

      <div className={`${s.card} ${s.goal}`}>
        <small>Destination</small>
        <p>{task.outcome || "No desired outcome added."}</p>
        <small>We have arrived when</small>
        <p>{task.successCriteria || "No success criteria added."}</p>
      </div>

      <div className={s.card}>
        <h2>Needs your attention</h2>
        {alerts.map(([tab, text]) => (
          <button key={text} type="button" className={s.alert} onClick={() => go(tab)}>{text}<span>Fix →</span></button>
        ))}
        {!alerts.length && <p className={s.muted}>Calm waters. Nothing needs you right now.</p>}
      </div>

      <dl className={s.tiles}>
        {[["Start", task.startDate], ["Finish", task.endDate], ["Budget", task.budget], ["Capacity", task.capacity], ["Money buffer", task.economicBuffer], ["Time buffer", task.timeBuffer], ["Visibility", task.visibility], ["Constraints", task.constraints]].map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value || "Not set"}</dd></div>
        ))}
      </dl>
    </div>
  );
}

/* ---------- Plan: the cargo manifest ---------- */

export function Plan({ task, data }) {
  const [popup, setPopup] = useState(null);
  const [open, setOpen] = useState("");
  const [filter, setFilter] = useState("All");
  const people = crewOf(task);
  const show = (x) => filter === "All" || (filter === "Done") === x.done;

  return (
    <div className={s.pt}>
      <button type="button" className={s.solid} onClick={() => setPopup("add")}><Plus size={18} /> Add objective</button>
      <div className={s.pills}>
        {["All", "To do", "Done"].map((f) => <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>)}
      </div>

      {task.subtasks.map((x, i) => show(x) && (
        <div key={x.id} className={s.crate} data-done={x.done}>
          <div className={s.crateTop}>
            <button type="button" role="checkbox" aria-checked={x.done} aria-label={`Done: ${x.title}`} className={s.tick} onClick={() => data.toggleSubtask(task.id, x.id)}>
              {x.done && <Check size={16} strokeWidth={3} />}
            </button>
            <button type="button" className={s.crateName} aria-expanded={open === x.id} onClick={() => setOpen(open === x.id ? "" : x.id)}>
              <span>
                <b>{i + 1}. {x.title}</b>
                <small data-late={!x.done && endOf(x) !== "" && endOf(x) < data.today}>
                  {[x.owner, endOf(x) && `due ${endOf(x)}`, x.budget].filter(Boolean).join(" · ") || "Tap to add details"}
                </small>
              </span>
              <ChevronDown size={18} />
            </button>
          </div>
          {open === x.id && (
            <div className={s.crateBody}>
              <label className={s.wide}>Description<textarea rows={2} value={x.description ?? ""} onChange={(e) => editItem(task, data, x.id, { description: e.target.value })} /></label>
              <label>Who<select value={x.owner ?? ""} onChange={(e) => editItem(task, data, x.id, { owner: e.target.value })}>
                <option value="">Nobody yet</option>
                {people.map((p) => <option key={p}>{p}</option>)}
              </select></label>
              <label>Budget<input value={x.budget ?? ""} onChange={(e) => editItem(task, data, x.id, { budget: e.target.value })} /></label>
              <label>Starts<input type="date" value={startOf(x)} onChange={(e) => editItem(task, data, x.id, { startDate: e.target.value, startTime: "" })} /></label>
              <label>Ends<input type="date" value={endOf(x)} onChange={(e) => editItem(task, data, x.id, { endDate: e.target.value, endTime: "" })} /></label>
              <div className={`${s.wide} ${s.row}`}>
                <button type="button" className={s.plain} disabled={i === 0} onClick={() => data.moveSubtask(task.id, i, i - 1)}><ArrowUp size={16} /> Up</button>
                <button type="button" className={s.plain} disabled={i === task.subtasks.length - 1} onClick={() => data.moveSubtask(task.id, i, i + 1)}><ArrowDown size={16} /> Down</button>
                <button type="button" className={s.plain} onClick={() => window.confirm(`Delete “${x.title}”?`) && data.deleteSubtask(task.id, x.id)}><Trash2 size={16} /> Delete</button>
              </div>
            </div>
          )}
        </div>
      ))}
      {!task.subtasks.length && <p className={s.empty}>The hold is empty. Add your first work item.</p>}
      {popup && <ObjectiveModal task={task} data={data} objective={popup === "add" ? null : popup} onClose={() => setPopup(null)} />}
    </div>
  );
}

/* ---------- Timeline: the Gantt chart ---------- */

export function Timeline({ task, data }) {
  const dated = task.subtasks.filter((x) => startOf(x) || endOf(x));
  const loose = task.subtasks.filter((x) => !startOf(x) && !endOf(x));
  const all = [task.startDate, task.endDate, data.today, ...dated.flatMap((x) => [startOf(x), endOf(x)])].filter(Boolean).sort();
  const first = all[0];
  const span = Math.max(1, daysBetween(first, all[all.length - 1]));
  const at = (day) => (daysBetween(first, day) / span) * 100;
  const projectFrom = task.startDate || task.endDate || data.today;
  const projectTo = task.endDate || task.startDate || data.today;
  const projectA = Math.min(at(projectFrom), at(projectTo));
  const projectWidth = Math.abs(at(projectTo) - at(projectFrom));
  const progressOf = (x) => Number.isFinite(Number(x.progress)) ? Number(x.progress) : (x.done ? 100 : 0);
  const changeDate = (x, key, value) => {
    const change = key === "start" ? { startDate: value, startTime: "" } : { endDate: value, endTime: "" };
    if (x.milestone) change[key === "start" ? "endDate" : "startDate"] = value;
    editItem(task, data, x.id, change);
  };
  const toggleMilestone = (x) => {
    const date = endOf(x) || startOf(x) || data.today;
    editItem(task, data, x.id, {
      milestone: !x.milestone,
      ...(x.milestone ? {} : { startDate: date, endDate: date, startTime: "", endTime: "" }),
    });
  };
  // Removes dates only. The plan items themselves stay.
  const clearDates = (ids) =>
    data.updateProject(task.id, {
      subtasks: task.subtasks.map((x) => (ids.includes(x.id) ? { ...x, startDate: "", endDate: "", startTime: "", endTime: "", milestone: false } : x)),
    });
  const reset = () => window.confirm("Reset the timeline? This removes the dates from every plan item.") && clearDates(dated.map((x) => x.id));

  return (
    <div className={s.pt}>
      <div className={s.card}>
        <h2>Gantt chart</h2>
        <p className={s.muted}>The red line is today. Edit dates, milestones, progress, and dependencies directly on the chart.</p>
        {(task.startDate || task.endDate) && (
          <div className={`${s.lane} ${s.projectLane}`}>
            <span>Project</span>
            <div>
              <i data-project="true" style={{ left: `min(${projectA}%, 100% - 10px)`, width: `max(10px, ${projectWidth}%)` }} title={`${projectFrom} to ${projectTo}`} />
              <u style={{ left: `${at(data.today)}%` }} />
            </div>
            <small>{task.startDate || "no start"} → {task.endDate || "no target finish"}</small>
          </div>
        )}
        {dated.map((x) => {
          const from = startOf(x) || endOf(x);
          const to = endOf(x) || startOf(x);
          const a = Math.min(at(from), at(to));
          const progress = progressOf(x);
          const predecessor = task.subtasks.find((item) => item.id === x.dependency);
          const milestoneDate = endOf(x) || startOf(x);
          return (
            <div key={x.id} className={s.lane}>
              <span>{x.title}</span>
              <div>
                {x.milestone ? (
                  <em className={s.milestone} style={{ left: `min(${at(milestoneDate)}%, 100% - 10px)` }} title={`Milestone: ${milestoneDate}`} />
                ) : (
                  <i data-done={x.done} data-late={!x.done && to < data.today} style={{ left: `min(${a}%, 100% - 10px)`, width: `max(10px, ${Math.abs(at(to) - at(from))}%)` }} title={`${from} to ${to}`}>
                    <b className={s.progress} style={{ width: `${progress}%` }} />
                  </i>
                )}
                <u style={{ left: `${at(data.today)}%` }} />
              </div>
              <div className={s.ganttTools}>
                <label><input type="checkbox" checked={Boolean(x.milestone)} onChange={() => toggleMilestone(x)} /> Milestone</label>
                {x.milestone ? (
                  <label>Milestone date<input type="date" value={milestoneDate} onChange={(e) => changeDate(x, "end", e.target.value)} /></label>
                ) : (
                  <>
                    <label>Start<input type="date" value={startOf(x)} onChange={(e) => changeDate(x, "start", e.target.value)} /></label>
                    <label>End<input type="date" value={endOf(x)} onChange={(e) => changeDate(x, "end", e.target.value)} /></label>
                  </>
                )}
                <label>Progress<input type="range" min="0" max="100" value={progress} onChange={(e) => editItem(task, data, x.id, { progress: Number(e.target.value) })} /> <small>{progress}%</small></label>
                <label>Depends on<select value={x.dependency ?? ""} onChange={(e) => editItem(task, data, x.id, { dependency: e.target.value })}>
                  <option value="">None</option>
                  {task.subtasks.filter((item) => item.id !== x.id).map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
                </select></label>
                {predecessor && <span className={s.dependencyArrow}>→ depends on {predecessor.title}</span>}
                <button type="button" className={s.plain} aria-label={`Clear dates for ${x.title}`} onClick={() => clearDates([x.id])}><X size={14} /></button>
              </div>
            </div>
          );
        })}
        {!dated.length && <p className={s.empty}>Give a plan item a date to put it on the chart.</p>}
        <p className={s.axis}><span>{first}</span><span>{all[all.length - 1]}</span></p>
        <button type="button" className={s.plain} disabled={!dated.length} onClick={reset}><RotateCcw size={16} /> Reset timeline</button>
      </div>

      {loose.length > 0 && (
        <div className={s.card}>
          <h2>Not on the chart yet</h2>
          {loose.map((x) => (
            <label key={x.id} className={s.loose}>
              <span>{x.title}</span>
              <input type="date" aria-label={`End date for ${x.title}`} value="" onChange={(e) => editItem(task, data, x.id, { startDate: data.today < e.target.value ? data.today : e.target.value, endDate: e.target.value })} />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- Team: the crew ---------- */

export function Team({ task, data }) {
  const [picked, setPicked] = useState("");
  const [drafts, setDrafts] = useState({});
  const groups = [["owner", "Captain", "Owns the result"], ["team", "Crew", "Does the work"], ["stakeholders", "On shore", "Needs updates or approves"]];
  const save = (key, list) => data.updateProject(task.id, { [key]: list.join(", "), ...(key === "team" && { raci: list.length > 0 }) });

  const add = (e, key) => {
    e.preventDefault();
    const name = (drafts[key] || "").replaceAll(",", " ").trim();
    if (!name) return;
    save(key, key === "owner" ? [name] : [...new Set([...names(task[key]), name])]);
    setDrafts({ ...drafts, [key]: "" });
  };

  const items = task.subtasks.filter((x) => x.owner === picked);
  const roles = rowsOf(task).flatMap((r) =>
    ["responsible", "accountable", "consulted", "informed"].filter((k) => names(r[k]).includes(picked)).map((k) => `${r.work || "Untitled"}: ${k}`));

  return (
    <div className={s.pt}>
      {groups.map(([key, label, note]) => (
        <div key={key} className={s.card}>
          <h2>{label} <small>{note}</small></h2>
          <div className={s.crew}>
            {names(task[key]).map((name) => (
              <span key={name} className={s.mate} data-on={picked === name}>
                <button type="button" aria-pressed={picked === name} onClick={() => setPicked(picked === name ? "" : name)}><i>{initials(name)}</i>{name}</button>
                <button type="button" aria-label={`Remove ${name} from ${label}`} onClick={() => save(key, names(task[key]).filter((n) => n !== name))}><X size={14} /></button>
              </span>
            ))}
          </div>
          <form onSubmit={(e) => add(e, key)} className={s.row}>
            <input aria-label={`Add to ${label}`} placeholder={key === "owner" ? "Set the captain…" : "Add a name or role…"} value={drafts[key] || ""} onChange={(e) => setDrafts({ ...drafts, [key]: e.target.value })} />
            <button type="submit" className={s.solid} aria-label={`Add to ${label}`}><Plus size={18} /></button>
          </form>
        </div>
      ))}
      {picked && (
        <div className={`${s.card} ${s.goal}`} role="status">
          <h2>{picked}</h2>
          <small>Plan items</small>
          <p>{items.map((x) => x.title).join(" · ") || "None assigned. Pick a person in the Plan tab."}</p>
          <small>RACI roles</small>
          <p>{roles.join(" · ") || "No roles yet."}</p>
        </div>
      )}
    </div>
  );
}

/* ---------- Risks: the storm radar ---------- */

const words = ["", "Low", "Medium", "High"];

export function Risks({ task, data }) {
  const risks = risksOf(task);
  const [cell, setCell] = useState("");
  const [draft, setDraft] = useState({ text: "", chance: 2, impact: 2 });
  const save = (riskList) => data.updateProject(task.id, { riskList });
  const edit = (id, change) => save(risks.map((r) => (r.id === id ? { ...r, ...change } : r)));
  const shown = risks.filter((r) => !cell || `${r.chance}-${r.impact}` === cell).sort((a, b) => a.closed - b.closed || b.chance * b.impact - a.chance * a.impact);

  const add = (e) => {
    e.preventDefault();
    if (!draft.text.trim()) return;
    save([...risks, { ...draft, text: draft.text.trim(), id: uid(), response: "", closed: false }]);
    setDraft({ text: "", chance: 2, impact: 2 });
    setCell("");
  };
  const level = (key, value, onChange, label) => (
    <label>{label}<select value={value} onChange={(e) => onChange({ [key]: Number(e.target.value) })}>{[1, 2, 3].map((n) => <option key={n} value={n}>{words[n]}</option>)}</select></label>
  );

  return (
    <div className={s.pt}>
      <div className={s.card}>
        <h2>Storm radar</h2>
        <p className={s.muted}>Up is more damage, right is more likely. Tap a square to filter.</p>
        <div className={s.radar}>
          {[3, 2, 1].flatMap((impact) => [1, 2, 3].map((chance) => {
            const key = `${chance}-${impact}`;
            const count = risks.filter((r) => !r.closed && `${r.chance}-${r.impact}` === key).length;
            return (
              <button key={key} type="button" data-heat={chance * impact >= 6 ? 3 : chance * impact >= 3 ? 2 : 1} aria-pressed={cell === key}
                aria-label={`${words[chance]} chance, ${words[impact]} damage: ${count} open`} onClick={() => setCell(cell === key ? "" : key)}>
                {count ? `⛈ ${count}` : ""}
              </button>
            );
          }))}
        </div>
      </div>

      <form onSubmit={add} className={`${s.card} ${s.fields}`}>
        <label className={s.wide}>What could go wrong?<input value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} /></label>
        {level("chance", draft.chance, (c) => setDraft({ ...draft, ...c }), "How likely?")}
        {level("impact", draft.impact, (c) => setDraft({ ...draft, ...c }), "How damaging?")}
        <button type="submit" className={`${s.solid} ${s.wide}`}><Plus size={18} /> Add risk</button>
      </form>

      {shown.map((r) => (
        <div key={r.id} className={`${s.card} ${s.fields}`} data-closed={r.closed}>
          <b className={s.wide}>{r.text}</b>
          {level("chance", r.chance, (c) => edit(r.id, c), "Likely")}
          {level("impact", r.impact, (c) => edit(r.id, c), "Damage")}
          <label className={s.wide}>Our plan<input value={r.response} placeholder="What will we do about it?" onChange={(e) => edit(r.id, { response: e.target.value })} /></label>
          <div className={`${s.wide} ${s.row}`}>
            <button type="button" className={s.plain} onClick={() => edit(r.id, { closed: !r.closed })}><Check size={16} /> {r.closed ? "Reopen" : "Mark handled"}</button>
            <button type="button" className={s.plain} onClick={() => save(risks.filter((x) => x.id !== r.id))}><Trash2 size={16} /> Delete</button>
          </div>
        </div>
      ))}
      {!shown.length && <p className={s.empty}>{cell ? "No risks in this square." : "Clear skies. No risks recorded."}</p>}
    </div>
  );
}

/* ---------- RACI: tap a person to change their role ---------- */

const columns = { R: "responsible", A: "accountable", C: "consulted", I: "informed" };
const cycle = ["", "R", "A", "AR", "C", "I"];

export function Raci({ task, data }) {
  const rows = rowsOf(task);
  const [work, setWork] = useState("");
  const people = [...new Set([...crewOf(task), ...rows.flatMap((r) => Object.values(columns).flatMap((k) => names(r[k])))])];
  const save = (raciData) => data.updateProject(task.id, { raciData });
  const roleOf = (row, person) => ["A", "R", "C", "I"].filter((l) => names(row[columns[l]]).includes(person)).join("");

  const tap = (index, person) => {
    const next = cycle[(cycle.indexOf(roleOf(rows[index], person)) + 1) % cycle.length];
    save(rows.map((row, i) => {
      if (i !== index) return row;
      const out = { ...row };
      Object.entries(columns).forEach(([letter, key]) => {
        const others = names(row[key]).filter((n) => n !== person);
        // Only one person can be accountable for a piece of work.
        out[key] = (next.includes(letter) ? (letter === "A" ? [person] : [...others, person]) : others).join(", ");
      });
      return out;
    }));
  };

  const add = (e) => {
    e.preventDefault();
    if (!work.trim()) return;
    save([...rows, { work: work.trim(), responsible: "", accountable: "", consulted: "", informed: "" }]);
    setWork("");
  };

  return (
    <div className={s.pt}>
      <p className={s.legend}><span><i data-role="R">R</i> does it</span><span><i data-role="A">A</i> answers for it</span><span><i data-role="C">C</i> is asked</span><span><i data-role="I">I</i> is told</span></p>
      <p className={s.muted}>Tap a person to cycle their role.</p>
      {rows.map((row, i) => (
        <div key={i} className={s.card}>
          <div className={s.cardTop}>
            <h2>{row.work || "Untitled work"}</h2>
            <button type="button" aria-label={`Delete ${row.work}`} className={s.plain} onClick={() => save(rows.filter((_, j) => j !== i))}><Trash2 size={16} /></button>
          </div>
          <div className={s.crew}>
            {people.map((p) => {
              const role = roleOf(row, p);
              return (
                <button key={p} type="button" className={s.role} data-set={Boolean(role)} onClick={() => tap(i, p)} aria-label={`${p}: ${role || "no role"}`}>
                  <i data-role={role[0]}>{role || "–"}</i>{p}
                </button>
              );
            })}
          </div>
          {(!row.accountable?.trim() || !row.responsible?.trim()) && (
            <p className={s.warn}>{!row.accountable?.trim() ? "Nobody is accountable yet." : "Nobody is doing this work yet."}</p>
          )}
        </div>
      ))}
      <form onSubmit={add} className={s.row}>
        <input aria-label="New work or decision" placeholder="Add work or a decision…" value={work} onChange={(e) => setWork(e.target.value)} />
        <button type="submit" className={s.solid}><Plus size={18} /> Add</button>
      </form>
      {!people.length && <p className={s.empty}>Add people in the Team tab first.</p>}
    </div>
  );
}

/* ---------- Notes: the captain's log ---------- */


export function Notes({ task, data }) {
  const [text, setText] = useState("");
  const kinds = choiceOptions(task, "logKinds");
  const [kind, setKind] = useState(kinds[0]);
  const [popup, setPopup] = useState(false);
  const entries = task.noteList ?? [];
  const save = (noteList) => data.updateProject(task.id, { noteList });

  const add = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    save([{ id: uid(), at: data.today, kind, text: text.trim(), pinned: false }, ...entries]);
    setText("");
    setPopup(false);
  };

  return (
    <div className={s.pt}>
      <ol className={s.log}>
        {[...entries].sort((a, b) => b.pinned - a.pinned).map((n) => (
          <li key={n.id} className={s.card} data-pinned={n.pinned}>
            <small>{n.at} · {n.kind}</small>
            <p>{n.text}</p>
            <div className={s.row}>
              <button type="button" className={s.plain} aria-pressed={n.pinned} onClick={() => save(entries.map((x) => (x.id === n.id ? { ...x, pinned: !x.pinned } : x)))}>{n.pinned ? "Unpin" : "Pin"}</button>
              <button type="button" className={s.plain} aria-label="Delete entry" onClick={() => save(entries.filter((x) => x.id !== n.id))}><Trash2 size={16} /></button>
            </div>
          </li>
        ))}
      </ol>
      <button type="button" className={s.solid} onClick={() => setPopup(true)}><Plus size={18} /> Add to log</button>
      {popup && <Modal title="Add to log" onClose={() => setPopup(false)}><form onSubmit={add} className={s.card}>
        <textarea rows={2} aria-label="New log entry" placeholder="What happened or was decided?" value={text} onChange={(e) => setText(e.target.value)} />
        <div className={s.pills}>
          {kinds.map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{k}</button>)}
          <button type="button" onClick={() => { const value = window.prompt("Add custom log entry type"); if (value?.trim()) data.updateProject(task.id, { customChoices: addCustomChoice(task, "logKinds", value.trim()) }); }}>+ Add custom</button>
          <button type="button" onClick={() => { const customChoices = { ...(task.customChoices ?? {}) }; delete customChoices.logKinds; data.updateProject(task.id, { customChoices }); }}>Reset to default</button>
        </div>
        <button type="submit" className={s.solid}><Plus size={18} /> Add to log</button>
      </form></Modal>}
    </div>
  );
}