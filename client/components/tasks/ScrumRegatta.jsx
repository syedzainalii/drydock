"use client";

import { useEffect, useRef, useState } from "react";
import { Anchor, Bell, Check, ChevronLeft, ChevronRight, ClipboardList, Compass, Flag, Package, Pencil, Plus, RotateCcw, Sailboat, Trash2, Trophy } from "lucide-react";
import { fromKey, shift } from "../TaskHabitContext";
import s from "./Scrum.module.css";
import SprintPlanner from "./SprintPlanner";
import { priorityOf } from "./objectiveUtils";
import Modal from "../common/Modal";
import ObjectiveModal from "./ObjectiveModal";
import { ensurePlans, newPlan, PLAN1_ID, defaultStageList } from "./planUtils";

const COLUMNS = [["todo", "To do"], ["doing", "In progress"], ["review", "In review"], ["done", "Done"]];
const POINTS = [1, 2, 3, 5, 8, 13];
const PRIORITY = ["Must", "Should", "Could"];
const STAGES = [
  ["dock", "1. Plan", Package, "Choose objectives and set this sprint's goal"],
  ["race", "2. Do the work", Sailboat, "Move objectives through the work"],
  ["port", "3. Check results", Flag, "Review what was finished"],
  ["compass", "4. Improve", Compass, "Learn and choose the next improvement"],
];
const DEFAULT_STAGE_NAMES = {
  dock: { title: "1. Plan", description: "Choose objectives and set this sprint's goal" },
  race: { title: "2. Do the work", description: "Move objectives through the work" },
  port: { title: "3. Check results", description: "Review what was finished" },
  compass: { title: "4. Improve", description: "Learn and choose the next improvement" },
};
const STAGE_OF = { planning: "dock", active: "race", review: "port", retro: "compass" };
const BLANK = { title: "", points: 3, priority: "Should", owner: "", acceptance: "" };
const START = { number: 1, phase: "planning", capacity: 8, standups: [], history: [], retro: { keep: [], drop: [], try: [] }, actions: [], blockers: 0 };

const uid = () => Math.random().toString(36).slice(2, 9);
const names = (text) => (text || "").split(",").map((x) => x.trim()).filter(Boolean);
const daysBetween = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
const statusOf = (x) => (x.done ? "done" : x.status === "done" ? "todo" : x.status ?? "todo");
const pts = (list) => list.reduce((n, x) => n + (Number(x.points) || 0), 0);

export default function ScrumRegatta({ task, data }) {
  const config = task.methodConfig ?? {};
  const ensured = ensurePlans(task);
  const plans = ensured.plans;
  const [selectedPlanId, setSelectedPlanId] = useState(plans[0]?.id ?? PLAN1_ID);
  const migrationStarted = useRef(false);
  useEffect(() => {
    if (ensured.migrationNeeded && !migrationStarted.current) {
      migrationStarted.current = true;
      data.updateProject(task.id, ensured.change);
    }
  }, [task.id, ensured.migrationNeeded, task.plansMigrated]);
  useEffect(() => {
    if (!plans.some((x) => x.id === selectedPlanId)) setSelectedPlanId(plans[0]?.id ?? PLAN1_ID);
  }, [plans, selectedPlanId]);
  const selectedPlan = plans.find((x) => x.id === selectedPlanId) ?? plans[0] ?? ensurePlans(task).plans[0];
  const sprint = { ...START, goal: config.sprintGoal ?? "", ...selectedPlan,
    capacity: selectedPlan.capacityObjectives ? selectedPlan.capacity : 8,
    standups: selectedPlan.checkins ?? selectedPlan.standups ?? [] };
  const [view, setView] = useState(null);
  const [goalPopup, setGoalPopup] = useState(false);
  const [donePopup, setDonePopup] = useState(false);
  const [editSprintPopup, setEditSprintPopup] = useState(false);
  const [stagePopup, setStagePopup] = useState(false);
  const [editPlanPopup, setEditPlanPopup] = useState(false);
  const [stageNames, setStageNames] = useState(selectedPlan.stageNames ?? DEFAULT_STAGE_NAMES);
  useEffect(() => setStageNames(selectedPlan.stageNames ?? DEFAULT_STAGE_NAMES), [selectedPlan.id, selectedPlan.stageNames]);
  const stages = selectedPlan.stages?.length ? selectedPlan.stages : defaultStageList;
  const stageProgress = selectedPlan.stageProgress ?? STAGE_OF[sprint.phase] ?? "dock";
  const stage = view ?? (stages.some((x) => x.id === stageProgress) ? stageProgress : stages[0]?.id ?? "dock");
  const reached = stages.findIndex((x) => x.id === (stages.some((y) => y.id === stageProgress) ? stageProgress : STAGE_OF[sprint.phase]));

  const stories = task.subtasks.filter((x) => x.planId ? x.planId === selectedPlan.id : selectedPlan.id === PLAN1_ID);
  const inSprint = stories.filter((x) => x.sprint === sprint.number);
  // Finished stories from earlier sprints leave the backlog.
  const backlog = stories.filter((x) => x.sprint !== sprint.number && !x.done);
  const people = [...new Set([...names(task.owner), ...names(task.team)])];
  const past = sprint.history.slice(-3);
  const velocity = past.length ? Math.round(past.reduce((n, h) => n + (h.completedObjectives ?? h.completed), 0) / past.length) : null;

  const save = (scrum, subtasks) =>
    data.updateProject(task.id, {
      plans: plans.map((x) => (x.id === selectedPlan.id ? { ...x, ...scrum } : x)),
      ...(subtasks && { subtasks }),
    });
  const change = (id, patch) => task.subtasks.map((x) => (x.id === id ? { ...x, ...patch } : x));
  const move = (id, status) => {
    const done = status === "done";
    save({}, change(id, { status, done, doneOn: done ? data.today : null }));
  };
  const goTo = (phase, extra = {}, subtasks) => {
    save({ ...extra, phase }, subtasks);
    setView(null);
  };

  const shared = { task, data, sprint, stories, inSprint, backlog, people, velocity, config, save, change, move, goTo, selectedPlan };
  const addPlan = () => {
    const plan = newPlan(plans, config);
    data.updateProject(task.id, { plans: [...plans, plan] });
    setSelectedPlanId(plan.id);
  };
  const editPlan = (change) => data.updateProject(task.id, { plans: plans.map((x) => (x.id === selectedPlan.id ? { ...x, ...change } : x)) });
  const deletePlan = (targetId) => {
    const target = plans.find((x) => x.id === targetId);
    if (!target) return;
    data.updateProject(task.id, {
      plans: plans.filter((x) => x.id !== selectedPlan.id),
      subtasks: task.subtasks.map((x) => ((x.planId === selectedPlan.id || (!x.planId && selectedPlan.id === PLAN1_ID)) ? { ...x, planId: target.id, sprint: null, status: "todo", blocker: "" } : x)),
    });
    setSelectedPlanId(target.id);
  };
  const finishPlan = () => {
    if (!window.confirm(`Finish “${selectedPlan.name}”? It will be added to past records.`)) return;
    const accepted = inSprint.filter((x) => x.done);
    const record = {
      number: sprint.number, goal: sprint.goal, start: sprint.start, end: sprint.end,
      committed: sprint.committed, completed: accepted.length, completedObjectives: accepted.length,
      committedObjectives: true, stories: inSprint.length, accepted: accepted.length,
      blockers: sprint.blockers, standups: sprint.standups.length, retro: sprint.retro,
    };
    data.updateProject(task.id, {
      plans: plans.map((x) => (x.id === selectedPlan.id ? {
        ...x, number: sprint.number + 1, phase: "planning", stageProgress: "planning", goal: "",
        history: [...(x.history ?? []), record], standups: [], checkins: [], blockers: 0,
        actions: x.retro?.try?.map((a) => ({ ...a, done: false })) ?? [],
        retro: START.retro,
      } : x)),
      subtasks: task.subtasks.map((x) => (x.planId === selectedPlan.id && x.sprint === sprint.number && !x.done ? { ...x, sprint: null, status: "todo", blocker: "" } : x)),
    });
    setView(null);
  };
  const iconFor = (type) => type === "plan" ? Package : type === "work" ? Sailboat : type === "review" ? Flag : type === "improvement" ? Compass : ClipboardList;
  const currentStages = stages.map((x) => [x.id, x.name ?? stageNames[x.id]?.title ?? x.id, iconFor(x.type), x.description ?? stageNames[x.id]?.description ?? ""]);
  const preview = currentStages.findIndex(([id]) => id === stage) > reached;
  const goBack = () => {
    const index = currentStages.findIndex(([id]) => id === stage);
    if (index <= 0) return;
    if (!window.confirm("Go back to the previous stage? Objectives, check-ins and notes will be kept.")) return;
    const previous = currentStages[index - 1][0];
    const phase = { dock: "planning", race: "active", port: "review", compass: "retro" }[previous];
    if (phase) goTo(phase);
    setView(previous);
  };
  const saveDefinition = (value) => data.updateProject(task.id, { methodConfig: { ...task.methodConfig, definitionOfDone: value } });

  return (
    <div className={s.scrum}>
      <div className={s.topRow}>
      <div className={s.planTabs}>
        {plans.map((p) => <button key={p.id} type="button" aria-pressed={p.id === selectedPlan.id} onClick={() => setSelectedPlanId(p.id)}>{p.name}</button>)}
        <button type="button" className={s.addPlan} onClick={addPlan}>+ Plan</button>
        <button type="button" className={s.editPlan} onClick={() => setEditPlanPopup(true)}>Edit</button>
      </div>
      <div className={s.definitionCard}><b>Definition of done</b><p>{config.definitionOfDone || "No definition of done yet."}</p></div>
      </div>
      <div className={s.goalLine}><b>Sprint goal</b><span>{sprint.goal || "No sprint goal yet."}</span></div>
      <nav className={s.course} aria-label="Sprint stages">
        {currentStages.map(([id, label, Icon, explanation], i) => (
          <button key={id} type="button" aria-current={stage === id} data-passed={i < reached} onClick={() => setView(id)}>
            <i><Icon size={18} /></i>
            {label}
            <small>{explanation}</small>
          </button>
        ))}
      </nav>
      <div className={s.stageTools}>
        {(sprint.phase === "planning" || sprint.phase === "active") && <button type="button" onClick={() => setEditSprintPopup(true)}>Edit sprint</button>}
        <button type="button" onClick={() => setStagePopup(true)}>Edit stages</button>
        {stage !== "dock" && <button type="button" onClick={goBack}>Go back to previous stage</button>}
      </div>
      <div className={s.definitionCard}><b>Definition of done</b><p>{config.definitionOfDone || "No definition of done yet."}</p></div>
      {preview && <p className={s.preview}>Preview: this stage has not been reached yet. It is read-only.</p>}
      <div className={preview ? s.previewStage : ""}>
        {stages.find((x) => x.id === stage)?.type === "plan" && <SprintPlanner {...shared} onGoal={() => setGoalPopup(true)} selectedStageId={stage} />}
        {stages.find((x) => x.id === stage)?.type === "work" && <Race {...shared} isLast={stages.at(-1)?.id === stage} onFinish={finishPlan} />}
        {stages.find((x) => x.id === stage)?.type === "review" && <Port {...shared} isLast={stages.at(-1)?.id === stage} onFinish={finishPlan} />}
        {stages.find((x) => x.id === stage)?.type === "improvement" && <Retro {...shared} />}
        {stages.find((x) => x.id === stage)?.type === "custom" && <CustomStage {...shared} stage={stages.find((x) => x.id === stage)} isLast={stages.at(-1)?.id === stage} onFinish={finishPlan} />}
      </div>
      {goalPopup && <Modal title="Edit sprint goal" onClose={() => setGoalPopup(false)} footer={<><button type="button" onClick={() => setGoalPopup(false)}>Cancel</button><button type="button" onClick={() => { save({ goal: document.querySelector('[aria-label="Sprint goal"]').value }); setGoalPopup(false); }}>Save</button></>}><label>Sprint goal<textarea aria-label="Sprint goal" rows={3} defaultValue={sprint.goal} /></label></Modal>}
      {donePopup && <Modal title="Edit definition of done" onClose={() => setDonePopup(false)} footer={<><button type="button" onClick={() => setDonePopup(false)}>Cancel</button><button type="button" onClick={() => { saveDefinition(document.querySelector('[aria-label="Definition of done"]').value); setDonePopup(false); }}>Save</button></>}><label>Definition of done<textarea aria-label="Definition of done" rows={4} defaultValue={config.definitionOfDone ?? ""} /></label></Modal>}
      {editSprintPopup && <EditSprint task={task} sprint={sprint} data={data} save={save} onClose={() => setEditSprintPopup(false)} />}
      {stagePopup && <EditStages task={task} plan={selectedPlan} stages={stages} onClose={() => setStagePopup(false)} onSave={(next, subtasks) => {
        data.updateProject(task.id, { plans: plans.map((x) => (x.id === selectedPlan.id ? { ...x, stages: next } : x)), ...(subtasks && { subtasks }) });
      }} />}
      {editPlanPopup && <EditPlan plan={selectedPlan} plans={plans} onClose={() => setEditPlanPopup(false)} onSave={editPlan} onDelete={deletePlan} />}
    </div>
  );
}

function EditSprint({ task, sprint, data, save, onClose }) {
  const [draft, setDraft] = useState({ name: sprint.name ?? "", goal: sprint.goal ?? "", start: sprint.start ?? "", end: sprint.end ?? "", length: parseInt(task.methodConfig?.sprintLength, 10) || 2, capacity: sprint.capacity ?? 8 });
  const submit = () => {
    save({ name: draft.name.trim(), goal: draft.goal.trim(), start: draft.start, end: draft.end, capacity: Number(draft.capacity) || 8, capacityObjectives: true });
    data.updateProject(task.id, { methodConfig: { ...task.methodConfig, sprintLength: `${draft.length} weeks` } });
    onClose();
  };
  return <Modal title="Edit sprint" onClose={onClose} footer={<><button type="button" onClick={onClose}>Cancel</button><button type="button" onClick={submit}>Save</button></>}><div className={s.editSprint}><label>Name<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label><label>Goal<textarea rows={3} value={draft.goal} onChange={(e) => setDraft({ ...draft, goal: e.target.value })} /></label><label>Start date<input type="date" value={draft.start} onChange={(e) => setDraft({ ...draft, start: e.target.value })} /></label><label>End date<input type="date" value={draft.end} onChange={(e) => setDraft({ ...draft, end: e.target.value })} /></label><label>Length<select value={draft.length} onChange={(e) => setDraft({ ...draft, length: Number(e.target.value) })}>{[1,2,3,4].map((n) => <option key={n} value={n}>{n} week{n > 1 ? "s" : ""}</option>)}</select></label><label>Capacity<input type="number" min="1" value={draft.capacity} onChange={(e) => setDraft({ ...draft, capacity: e.target.value })} /></label></div></Modal>;
}

function EditPlan({ plan, plans, onClose, onSave, onDelete }) {
  const [draft, setDraft] = useState({
    name: plan.name ?? "",
    goal: plan.goal ?? "",
    start: plan.start ?? "",
    end: plan.end ?? "",
    length: plan.length ?? 2,
    capacity: plan.capacity ?? 8,
  });
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [target, setTarget] = useState(plans.find((x) => x.id !== plan.id)?.id ?? "");
  const save = () => {
    onSave({
      name: draft.name.trim() || plan.name,
      goal: draft.goal.trim(),
      start: draft.start,
      end: draft.end,
      length: Number(draft.length) || 2,
      capacity: Number(draft.capacity) || 8,
      capacityObjectives: true,
    });
    onClose();
  };
  return (
    <>
      <Modal title="Edit plan" onClose={onClose} footer={<><button type="button" onClick={onClose}>Cancel</button><button type="button" onClick={save}>Save</button></>}>
        <div className={s.editSprint}>
          <label>Name<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
          <label>Goal<textarea rows={3} value={draft.goal} onChange={(e) => setDraft({ ...draft, goal: e.target.value })} /></label>
          <label>Start date<input type="date" value={draft.start} onChange={(e) => setDraft({ ...draft, start: e.target.value })} /></label>
          <label>End date<input type="date" value={draft.end} onChange={(e) => setDraft({ ...draft, end: e.target.value })} /></label>
          <label>Length<select value={draft.length} onChange={(e) => setDraft({ ...draft, length: Number(e.target.value) })}>{[1,2,3,4].map((n) => <option key={n} value={n}>{n} week{n > 1 ? "s" : ""}</option>)}</select></label>
          <label>Capacity<input type="number" min="1" value={draft.capacity} onChange={(e) => setDraft({ ...draft, capacity: e.target.value })} /></label>
          <button type="button" className={s.danger} disabled={plans.length <= 1} onClick={() => setDeleteOpen(true)}>Delete plan</button>
          {plans.length <= 1 && <small>At least one plan is required.</small>}
        </div>
      </Modal>
      {deleteOpen && <Modal title="Delete plan" onClose={() => setDeleteOpen(false)} footer={<><button type="button" onClick={() => setDeleteOpen(false)}>Cancel</button><button type="button" onClick={() => {
        if (!target || !window.confirm(`Delete “${plan.name}”? Its objectives will move to the selected plan.`)) return;
        onDelete(target);
        setDeleteOpen(false);
        onClose();
      }}>Delete and move objectives</button></>}>
        <p>Move objectives from “{plan.name}” to:</p>
        <label>Destination plan<select value={target} onChange={(e) => setTarget(e.target.value)}>{plans.filter((x) => x.id !== plan.id).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
      </Modal>}
    </>
  );
}

function EditStages({ task, plan, stages, onClose, onSave }) {
  const [draft, setDraft] = useState(stages);
  const [removed, setRemoved] = useState([]);
  const set = (id, key, value) => setDraft((all) => all.map((x) => (x.id === id ? { ...x, [key]: value } : x)));
  const move = (index, to) => {
    if (index === 0 || to === 0 || to < 0 || to >= draft.length) return;
    const next = [...draft];
    next.splice(to, 0, ...next.splice(index, 1));
    setDraft(next);
  };
  const remove = (index) => {
    if (index === 0) return;
    const removed = draft[index];
    const previous = draft[index - 1];
    const next = draft.filter((_, i) => i !== index);
    setRemoved((all) => [...all, { removed: removed.id, previous: previous.id }]);
    setDraft(next);
  };
  const add = () => setDraft([...draft, { id: `stage-${uid()}`, name: "New stage", description: "", type: "custom" }]);
  const save = () => onSave(draft, task.subtasks.map((x) => {
    const move = removed.find((r) => r.removed === x.stageId);
    return move ? { ...x, stageId: move.previous } : x;
  }));
  return <Modal title="Edit stages" onClose={onClose} footer={<>  <button type="button" onClick={() => { setDraft(defaultStageList); setRemoved([]); }}>Reset to default</button><button type="button" onClick={onClose}>Cancel</button><button type="button" onClick={() => { save(); onClose(); }}>Save</button></>}><div className={s.stageEditor}>{draft.map((x, i) => <div key={x.id}><label>Name<input value={x.name} onChange={(e) => set(x.id, "name", e.target.value)} /></label><label>Description<input value={x.description} onChange={(e) => set(x.id, "description", e.target.value)} /></label><div><button type="button" disabled={i === 0 || i === 1} onClick={() => move(i, i - 1)}>↑</button><button type="button" disabled={i === 0 || i === draft.length - 1} onClick={() => move(i, i + 1)}>↓</button><button type="button" disabled={i === 0} onClick={() => remove(i)}>Remove</button></div></div>)}</div><button type="button" onClick={add}>+ Stage</button></Modal>;
}

function CustomStage({ task, data, stage, selectedPlan, isLast, onFinish }) {
  const [popup, setPopup] = useState(false);
  const objectives = task.subtasks.filter((x) => x.planId === selectedPlan.id && x.stageId === stage.id);
  return <section className={s.panel}><h2>{stage.name}</h2><p>{stage.description}</p><h3>Objectives ({objectives.length})</h3><ul className={s.list}>{objectives.map((x) => <li key={x.id} className={s.story}><b>{x.title}</b><small>{x.owner || "Unassigned"}</small></li>)}</ul>{!objectives.length && <p className={s.empty}>Add an objective to this stage.</p>}<button type="button" className={s.solid} onClick={() => setPopup(true)}><Plus size={16} /> Add objective</button>{isLast && <button type="button" className={s.launch} onClick={onFinish}><Check size={18} /> Finish plan</button>}{popup && <ObjectiveModal task={task} data={data} objective={null} planId={selectedPlan.id} initialPatch={{ planId: selectedPlan.id, stageId: stage.id, sprint: null }} onClose={() => setPopup(false)} />}</section>;
}

/* ---------- The boat: sits lower as points are loaded ---------- */

function Boat({ stories, capacity, onDrop }) {
  const load = pts(stories);
  const ratio = capacity ? Math.min(load / capacity, 1.5) : 0;
  const over = load > capacity;
  let x = 0;
  let row = 0;
  const crates = stories.map((story) => {
    const width = 18 + (Number(story.points) || 0) * 3.5;
    if (x + width > 190) {
      x = 0;
      row += 1;
    }
    const crate = { id: story.id, x: 85 + x, y: -22 - row * 22, width, points: story.points || "?" };
    x += width + 3;
    return crate;
  });

  return (
    <div className={s.harbour} data-over={over} onDragOver={(e) => onDrop && e.preventDefault()} onDrop={(e) => onDrop?.(e.dataTransfer.getData("text/plain"))}>
      <svg viewBox="0 0 360 200" role="img" aria-label={`Boat loaded with ${load} of ${capacity} points`}>
        <g className={s.hullGroup} style={{ transform: `translateY(${76 + 38 * ratio}px)` }}>
          <line className={s.mast} x1="70" y1="0" x2="70" y2="-70" />
          <path className={s.sail} d="M74 -68 L74 -10 L112 -10 Z" />
          {crates.map((c) => (
            <g key={c.id} className={s.cargo}>
              <rect x={c.x} y={c.y} width={c.width} height="20" rx="3" />
              <text x={c.x + c.width / 2} y={c.y + 14}>{c.points}</text>
            </g>
          ))}
          <path className={s.hull} d="M30 0 H330 L292 62 Q286 70 274 70 H90 Q78 70 72 62 Z" />
          <line className={s.plimsoll} x1="44" y1="22" x2="316" y2="22" />
        </g>
        <path className={s.sea} d="M0 136 q30 -8 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 V200 H0 Z" />
      </svg>
      <p role="status">
        <b>{load} / {capacity} points</b>
        {over ? ` Overloaded by ${load - capacity}` : load ? ` Room for ${capacity - load} more` : " The boat is empty"}
      </p>
    </div>
  );
}

/* ---------- Stage 1: backlog and sprint planning ---------- */

function Dock({ data, task, sprint, stories, inSprint, backlog, people, velocity, save, change, goTo }) {
  const [draft, setDraft] = useState(BLANK);
  const form = useRef(null);
  const planning = sprint.phase === "planning";
  const capacity = Number(sprint.capacity) || 0;
  const ready = sprint.goal.trim() && inSprint.length > 0 && inSprint.every((x) => x.points);
  const need = !sprint.goal.trim() ? "Write a sprint goal" : !inSprint.length ? "Load at least one story" : "Give every loaded story points";

  const load = (id) => save({}, change(id, { sprint: sprint.number, status: "todo" }));
  const unload = (id) => save({}, change(id, { sprint: null }));

  const submit = (e) => {
    e.preventDefault();
    const title = draft.title.trim();
    if (!title) return;
    const story = { ...draft, title, points: Number(draft.points) };
    save({}, draft.id ? change(draft.id, story) : [...stories, { ...story, id: uid(), done: false, sprint: null }]);
    setDraft(BLANK);
  };
  const edit = (story) => {
    setDraft({ ...BLANK, ...story, points: story.points ?? 3 });
    form.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  const remove = () => {
    if (!window.confirm(`Delete “${draft.title}”?`)) return;
    save({}, stories.filter((x) => x.id !== draft.id));
    setDraft(BLANK);
  };
  // Order in the list is the priority order.
  const raise = (i) => {
    const from = task.subtasks.findIndex((x) => x.id === backlog[i].id);
    const to = task.subtasks.findIndex((x) => x.id === backlog[i - 1].id);
    data.moveSubtask(task.id, from, to);
  };
  const start = () => {
    if (pts(inSprint) > capacity && !window.confirm("The boat is overloaded. Start the sprint anyway?")) return;
    const weeks = parseInt(task.methodConfig?.sprintLength, 10) || 2;
    goTo("active", { start: data.today, end: shift(data.today, weeks * 7 - 1), committed: pts(inSprint), standups: [], blockers: 0 });
  };

  const card = (story, i, loaded) => (
    <li key={story.id} className={s.story} data-priority={story.priority} draggable={planning && !loaded}
      onDragStart={(e) => e.dataTransfer.setData("text/plain", story.id)}>
      <span className={s.weight}>{story.points || "?"}</span>
      <div>
        <b>{story.title}</b>
        <small>{[story.priority ?? "Unprioritised", story.owner || "Unassigned"].join(" · ")}</small>
        {story.acceptance && <small>Accept when: {story.acceptance}</small>}
      </div>
      <div className={s.storyActions}>
        <button type="button" aria-label={`Edit ${story.title}`} onClick={() => edit(story)}><Pencil size={15} /></button>
        {!loaded && i > 0 && <button type="button" aria-label={`Move ${story.title} up`} onClick={() => raise(i)}>↑</button>}
        {planning && (loaded
          ? <button type="button" onClick={() => unload(story.id)}>Unload</button>
          : <button type="button" className={s.solid} onClick={() => load(story.id)}>Load</button>)}
      </div>
    </li>
  );

  return (
    <>
      {planning ? (
        <>
          <section className={s.panel}>
            <h2>Sprint {sprint.number} planning</h2>
            <label>Sprint goal
              <input value={sprint.goal} placeholder="What should this sprint achieve?" onChange={(e) => save({ goal: e.target.value })} />
            </label>
            <label>Team capacity in points
              <input type="number" min="1" value={sprint.capacity} onChange={(e) => save({ capacity: e.target.value })} />
            </label>
            {velocity !== null && (
              <p className={s.muted}>Average velocity is {velocity} points. <button type="button" className={s.link} onClick={() => save({ capacity: velocity })}>Use it</button></p>
            )}
          </section>

          <Boat stories={inSprint} capacity={capacity} onDrop={(id) => backlog.some((x) => x.id === id) && load(id)} />

          {sprint.actions.length > 0 && (
            <section className={s.panel}>
              <h3>Improvements from last retrospective</h3>
              {sprint.actions.map((a) => (
                <label key={a.id} className={s.tickRow}>
                  <input type="checkbox" checked={a.done} onChange={() => save({ actions: sprint.actions.map((x) => (x.id === a.id ? { ...x, done: !x.done } : x)) })} />
                  {a.text}
                </label>
              ))}
            </section>
          )}

          <h3>On board ({inSprint.length})</h3>
          <ul className={s.list}>{inSprint.map((x, i) => card(x, i, true))}</ul>
          {!inSprint.length && <p className={s.empty}>Load stories from the backlog below.</p>}
          <button type="button" className={s.launch} disabled={!ready} onClick={start}>
            <Sailboat size={20} /> {ready ? `Start sprint ${sprint.number}` : need}
          </button>
        </>
      ) : (
        <p className={s.note}>A sprint is in progress. New stories wait here until the next planning.</p>
      )}

      <h3>Product backlog ({backlog.length})</h3>
      <ul className={s.list}>{backlog.map((x, i) => card(x, i, false))}</ul>
      {!backlog.length && <p className={s.empty}>The dock is clear.</p>}

      <form ref={form} onSubmit={submit} className={`${s.panel} ${s.fields}`}>
        <h3>{draft.id ? "Edit story" : "Add a story"}</h3>
        <label className={s.wide}>Story<input value={draft.title} placeholder="As a user, I can…" onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></label>
        <label>Story points<select value={draft.points} onChange={(e) => setDraft({ ...draft, points: e.target.value })}>{POINTS.map((p) => <option key={p}>{p}</option>)}</select></label>
        <label>Priority<select value={draft.priority} onChange={(e) => setDraft({ ...draft, priority: e.target.value })}>{PRIORITY.map((p) => <option key={p}>{p}</option>)}</select></label>
        <label className={s.wide}>Assignee<select value={draft.owner} onChange={(e) => setDraft({ ...draft, owner: e.target.value })}>
          <option value="">Unassigned</option>
          {people.map((p) => <option key={p}>{p}</option>)}
        </select></label>
        <label className={s.wide}>Acceptance criteria<input value={draft.acceptance} onChange={(e) => setDraft({ ...draft, acceptance: e.target.value })} /></label>
        <div className={`${s.wide} ${s.row}`}>
          <button type="submit" className={s.solid}>{draft.id ? <Check size={16} /> : <Plus size={16} />} {draft.id ? "Save story" : "Add story"}</button>
          {draft.id && <button type="button" onClick={() => setDraft(BLANK)}>Cancel</button>}
          {draft.id && <button type="button" onClick={remove}><Trash2 size={15} /> Delete</button>}
        </div>
      </form>

      {sprint.history.length > 0 && (
        <section className={s.panel}>
          <h3>Past sprints</h3>
          {sprint.history.map((h) => (
            <div key={h.number} className={s.past}>
              <span>Sprint {h.number}</span>
              <div><i style={{ width: `${h.committed ? Math.min(100, (h.completed / h.committed) * 100) : 0}%` }} /></div>
              <b>{h.completed}/{h.committed}</b>
            </div>
          ))}
        </section>
      )}
    </>
  );
}

/* ---------- Stage 2: the sprint ---------- */

function Race({ data, sprint, inSprint, people, config, task, save, change, move, goTo, isLast, onFinish }) {
  const [over, setOver] = useState("");
  const [blocking, setBlocking] = useState("");
  const [reason, setReason] = useState("");
  const [objectivePopup, setObjectivePopup] = useState(false);
  const total = inSprint.length;
  const done = inSprint.filter((x) => x.done).length;
  const percent = total ? Math.round((done / total) * 100) : 0;
  const blocked = inSprint.filter((x) => x.blocker && !x.done);
  const left = daysBetween(data.today, sprint.end);
  const live = sprint.phase === "active";

  const block = (e, id) => {
    e.preventDefault();
    if (!reason.trim()) return;
    save({ blockers: sprint.blockers + 1 }, change(id, { blocker: reason.trim() }));
    setBlocking("");
    setReason("");
  };
  const reset = () => {
    if (!window.confirm("Reset this sprint? It returns to planning. Your stories are kept.")) return;
    goTo("planning", { standups: [], blockers: 0 }, task.subtasks.map((x) => (x.sprint === sprint.number ? { ...x, status: "todo", done: false, doneOn: null, blocker: "" } : x)));
  };

  return (
    <>
      <section className={s.panel}>
        <div className={s.top}>
          <h2>Sprint {sprint.number}</h2>
          <span data-late={left < 0}>{left < 0 ? `${-left} days over` : left === 0 ? "Last day" : `${left} days left`}</span>
        </div>
        <p className={s.goal}>{sprint.goal}</p>
        <div className={s.progress} role="img" aria-label={`${percent}% of objectives done`}><i style={{ width: `${percent}%` }} /></div>
        <p className={s.muted}>{done} of {total} objectives done · Product owner: {config.productOwner || task.owner || "not set"} · Scrum master: {config.scrumMaster || "not set"}</p>
        {blocked.map((x) => (
          <p key={x.id} className={s.blocker}><Anchor size={15} /> <b>{x.title}:</b> {x.blocker}</p>
        ))}
      </section>

      {live && <button type="button" className={s.solid} onClick={() => window.confirm("Add an objective to this running sprint?") && setObjectivePopup(true)}><Plus size={16} /> Add objective</button>}
      <div className={s.board}>
        {COLUMNS.map(([id, label], c) => {
          const list = inSprint.filter((x) => statusOf(x) === id);
          return (
            <section key={id} data-col={id} data-over={over === id}
              onDragOver={(e) => { e.preventDefault(); setOver(id); }}
              onDragLeave={() => setOver("")}
              onDrop={(e) => {
                setOver("");
                const story = e.dataTransfer.getData("text/plain");
                if (live && inSprint.some((x) => x.id === story)) move(story, id);
              }}>
              <h3>{label} <span>{list.length}</span></h3>
              {list.map((x) => (
                <article key={x.id} draggable={live} data-blocked={Boolean(x.blocker && !x.done)} onDragStart={(e) => e.dataTransfer.setData("text/plain", x.id)}>
                  <div><span className={s.priority} data-priority={priorityOf(x.priority)}>{priorityOf(x.priority)}</span><b>{x.title}</b></div>
                  <small>{x.owner || "Unassigned"}</small>
                  {live && (
                    <div className={s.storyActions}>
                      <button type="button" aria-label={`Move ${x.title} back`} disabled={c === 0} onClick={() => move(x.id, COLUMNS[c - 1][0])}><ChevronLeft size={16} /></button>
                      {!x.done && (x.blocker
                        ? <button type="button" onClick={() => save({}, change(x.id, { blocker: "" }))}>Unblock</button>
                        : <button type="button" aria-label={`Add blocker to ${x.title}`} onClick={() => { setBlocking(x.id); setReason(""); }}><Anchor size={15} /></button>)}
                      <button type="button" aria-label={`Move ${x.title} forward`} disabled={c === 3} onClick={() => move(x.id, COLUMNS[c + 1][0])}><ChevronRight size={16} /></button>
                      {live && <button type="button" aria-label={`Remove ${x.title} from sprint`} onClick={() => window.confirm(`Remove “${x.title}” from this running sprint?`) && save({}, change(x.id, { sprint: null, status: "todo", blocker: "" }))}><Trash2 size={15} /></button>}
                    </div>
                  )}
                  {isLast && <button type="button" className={s.launch} onClick={onFinish}><Check size={18} /> Finish plan</button>}
                  {blocking === x.id && (
                    <form onSubmit={(e) => block(e, x.id)} className={s.row}>
                      <input aria-label="What is blocking this?" placeholder="What is blocking this?" value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
                      <button type="submit" className={s.solid}>Add</button>
                    </form>
                  )}
                </article>
              ))}
              {!list.length && <p>Drop stories here</p>}
            </section>
          );
        })}
      </div>

      <div className={s.split}>
        <Tide sprint={sprint} stories={inSprint} today={data.today} />
        <Standup sprint={sprint} people={people} today={data.today} save={save} live={live} />
      </div>

      {live && (
        <>
          <button type="button" className={s.launch} onClick={() => window.confirm("End the sprint and start the review?") && goTo("review")}>
            <Flag size={20} /> End sprint and review
          </button>
          <button type="button" onClick={reset}><RotateCcw size={16} /> Reset sprint</button>
        </>
      )}
      {objectivePopup && <ObjectiveModal task={task} data={data} objective={null} planId={selectedPlan.id} initialPatch={{ planId: selectedPlan.id, sprint: sprint.number, status: "todo" }} onClose={() => setObjectivePopup(false)} onSaved={() => setObjectivePopup(false)} />}
    </>
  );
}

// Burndown chart: the tide should fall as points are finished.
function Tide({ sprint, stories, today }) {
  const days = Math.max(1, daysBetween(sprint.start, sprint.end) + 1);
  const total = stories.length;
  const shown = Math.min(days, daysBetween(sprint.start, today) + 1);
  const x = (day) => 30 + (day / days) * 300;
  const y = (points) => 10 + (1 - (total ? points / total : 0)) * 100;
  const actual = [[0, total], ...Array.from({ length: shown }, (_, i) => {
    const key = shift(sprint.start, i);
    return [i + 1, total - stories.filter((s2) => s2.done && s2.doneOn <= key).length];
  })];
  const line = actual.map(([d, p]) => `${x(d)},${y(p)}`).join(" ");

  return (
    <section className={s.panel}>
      <h3>Work remaining <small>How many objectives are left each day</small></h3>
      <svg className={s.tide} viewBox="0 0 340 130" role="img" aria-label={`${actual[actual.length - 1][1]} of ${total} objectives remaining`}>
        <polygon points={`${x(0)},110 ${line} ${x(shown)},110`} />
        <line x1={x(0)} y1={y(total)} x2={x(days)} y2={y(0)} />
        <polyline points={line} />
        <text x="2" y="14">{total}</text>
        <text x="12" y="113">0</text>
        <text x="30" y="126">Day 1</text>
        <text x="330" y="126" textAnchor="end">Day {days}</text>
      </svg>
      <p className={s.muted}>Dashed line: ideal pace. Solid line: objectives remaining.</p>
    </section>
  );
}

function Standup({ sprint, people, today, save, live }) {
  const [entry, setEntry] = useState({ name: "", yesterday: "", today: "", blocker: "" });
  const [rung, setRung] = useState(0);
  const [popup, setPopup] = useState(false);
  const todays = sprint.standups.filter((x) => x.day === today);

  const submit = (e) => {
    e.preventDefault();
    if (!entry.name.trim() || !(entry.yesterday.trim() || entry.today.trim())) return;
    save({ standups: [...sprint.standups, { ...entry, id: uid(), day: today }] });
    setEntry({ name: "", yesterday: "", today: "", blocker: "" });
    setRung(rung + 1);
  };
  const field = (key, label) => (
    <label className={s.wide}>{label}<input value={entry[key]} onChange={(e) => setEntry({ ...entry, [key]: e.target.value })} /></label>
  );

  return (
    <section className={s.panel}>
      <div className={s.top}>
        <h3>Daily check-in <small>A short update on yesterday, today, and blockers</small></h3>
        <span key={rung} className={s.bell}><Bell size={22} /></span>
      </div>
      {todays.map((x) => (
        <div key={x.id} className={s.update}>
          <b>{x.name}</b>
          {x.yesterday && <p><small>Yesterday</small>{x.yesterday}</p>}
          {x.today && <p><small>Today</small>{x.today}</p>}
          {x.blocker && <p data-bad="true"><small>Blocker</small>{x.blocker}</p>}
          {live && <button type="button" aria-label={`Delete ${x.name}'s update`} onClick={() => save({ standups: sprint.standups.filter((u) => u.id !== x.id) })}><Trash2 size={14} /></button>}
        </div>
      ))}
      {!todays.length && <p className={s.muted}>No updates yet today.</p>}
      {live && <button type="button" className={s.solid} onClick={() => setPopup(true)}><Bell size={16} /> Add update</button>}
      {popup && <Modal title="Add update" onClose={() => setPopup(false)} footer={<><button type="button" onClick={() => setPopup(false)}>Cancel</button><button type="button" className={s.solid} onClick={() => submit({ preventDefault() {} })}>Save update</button></>}><form onSubmit={submit} className={s.checkinFields}>
          <label className={s.wide}>Who is speaking?
            <input list="crew" value={entry.name} onChange={(e) => setEntry({ ...entry, name: e.target.value })} />
            <datalist id="crew">{people.map((p) => <option key={p} value={p} />)}</datalist>
          </label>
          {field("yesterday", "What did you finish?")}
          {field("today", "What will you do today?")}
          {field("blocker", "Anything in your way?")}
        </form></Modal>}
    </section>
  );
}

/* ---------- Stage 3: sprint review ---------- */

function Port({ sprint, inSprint, move, goTo, config, isLast, onFinish }) {
  const open = sprint.phase === "review";
  const done = inSprint.filter((x) => x.done).length;

  return (
    <>
      <section className={`${s.panel} ${s.score}`}>
        <Trophy size={34} />
        <h2>{done} of {sprint.committed} {sprint.committedObjectives ? "objectives" : "points"} delivered</h2>
        <p className={s.muted}>Show the work, then mark what was accepted. The rest returns to the backlog.</p>
      </section>
      <section className={s.panel}><h3>Definition of done</h3><p>{config.definitionOfDone || "No definition of done yet."}</p></section>
      <ul className={s.list}>
        {inSprint.map((x) => (
          <li key={x.id} className={s.story} data-accepted={x.done}>
            <span className={s.priority} data-priority={priorityOf(x.priority)}>{priorityOf(x.priority)}</span>
            <div><b>{x.title}</b><small>{x.acceptance ? `Accept when: ${x.acceptance}` : "No acceptance criteria"}</small><small>Definition: {config.definitionOfDone || "Not set"}</small></div>
            <div className={s.storyActions}>
              <button type="button" aria-pressed={x.done} disabled={!open} onClick={() => move(x.id, x.done ? "review" : "done")}>
                {x.done ? <><Check size={15} /> Accepted</> : "Accept"}
              </button>
            </div>
          </li>
        ))}
      </ul>
      {open && <button type="button" className={s.launch} onClick={() => goTo("retro")}><Compass size={20} /> Continue to retrospective</button>}
      {isLast && <button type="button" className={s.launch} onClick={onFinish}><Check size={18} /> Finish plan</button>}
    </>
  );
}

/* ---------- Stage 4: retrospective ---------- */

const LANES = [["keep", "What went well", "Keep doing what helped"], ["drop", "What slowed us down", "Name the blockers"], ["try", "What to try next", "Choose a small improvement"]];

function Retro({ task, sprint, inSprint, save, goTo }) {
  const [drafts, setDrafts] = useState({});

  const add = (e, key) => {
    e.preventDefault();
    const text = (drafts[key] || "").trim();
    if (!text) return;
    save({ retro: { ...sprint.retro, [key]: [...sprint.retro[key], { id: uid(), text }] } });
    setDrafts({ ...drafts, [key]: "" });
  };
  const finish = () => {
    const accepted = inSprint.filter((x) => x.done);
    const record = {
      number: sprint.number, goal: sprint.goal, start: sprint.start, end: sprint.end,
      committed: sprint.committed, completed: sprint.committedObjectives ? accepted.length : pts(accepted), completedObjectives: accepted.length,
      committedObjectives: sprint.committedObjectives ?? false, stories: inSprint.length, accepted: accepted.length,
      blockers: sprint.blockers, standups: sprint.standups.length, retro: sprint.retro,
    };
    goTo(
      "planning",
      {
        number: sprint.number + 1, goal: "", history: [...sprint.history, record], standups: [], blockers: 0,
        actions: sprint.retro.try.map((x) => ({ ...x, done: false })), retro: START.retro,
      },
      task.subtasks.map((x) => (x.sprint === sprint.number && !x.done ? { ...x, sprint: null, status: "todo", blocker: "" } : x)),
    );
  };

  return (
    <>
      {LANES.map(([key, label, hint]) => (
        <section key={key} className={`${s.panel} ${s.lesson}`} data-lane={key}>
          <h3>{label} <small>{hint}</small></h3>
          {sprint.retro[key].map((x) => (
            <p key={x.id}>
              {x.text}
              <button type="button" aria-label={`Delete ${x.text}`} onClick={() => save({ retro: { ...sprint.retro, [key]: sprint.retro[key].filter((i) => i.id !== x.id) } })}><Trash2 size={14} /></button>
            </p>
          ))}
          <form onSubmit={(e) => add(e, key)} className={s.row}>
            <input aria-label={`Add to ${label}`} value={drafts[key] || ""} onChange={(e) => setDrafts({ ...drafts, [key]: e.target.value })} />
            <button type="submit" className={s.solid} aria-label={`Add ${label} item`}><Plus size={16} /></button>
          </form>
        </section>
      ))}
      <button type="button" className={s.launch} onClick={finish}><Check size={20} /> Finish sprint {sprint.number}</button>
    </>
  );
}