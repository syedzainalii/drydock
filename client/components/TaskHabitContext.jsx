"use client";

import { createContext, useContext, useEffect, useState } from "react";

const TaskHabitContext = createContext(null);
const pad = (n) => String(n).padStart(2, "0");

// Local calendar dates (not UTC), so the day changes at your midnight.
export const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromKey = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const shift = (key, n) => {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
};
const todayKey = () => toKey(new Date());
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

const defaultCategories = ["Work", "Personal", "Wellness"];

const demoProject = (id, title, technique, outcome, subtasks, methodConfig, extra = {}) => ({
  id, title, space: "project", technique, category: "Software", time: "Anytime", done: false, doneOn: null,
  subtasks: subtasks.map((x, i) => ({ id: `${id}-s${i + 1}`, title: x, done: false })),
  demo: true, demoMethod: technique, outcome, projectType: "Software", priority: "High", visibility: "Team",
  owner: "Alex Morgan", stakeholders: "Product Lead, Customer Success", team: "Alex Morgan, Jamie Chen, Sam Rivera",
  startDate: "2026-01-05", endDate: "2026-04-30", budget: "240 hours", status: "Active",
  successCriteria: "The release is usable by the target team, measured by onboarding completion and a successful pilot.",
  constraints: "Must remain accessible, protect customer data, and fit the approved release window.",
  risks: "Integration delays, unclear acceptance criteria, and limited availability from reviewers.",
  notes: "Demo project. Replace the sample names and dates with your own project details.",
  methodConfig, ...extra,
});

const demoProjects = () => [
  demoProject("demo-waterfall", "Client portal redesign", "waterfall",
    "Launch a clear, accessible client portal that reduces support requests.",
    ["Discovery & requirements", "Information architecture", "Visual design", "Build & integration", "QA & approval", "Release"],
    { phases: "Discovery, Design, Build, Verify, Release", approvals: "Product lead approves design; Engineering lead approves build.", changeControl: "Scope changes require written approval from the owner.", releaseTarget: "2026-04-30" },
    { projectType: "Software" }),
  demoProject("demo-scrum", "Mobile onboarding sprint", "scrum",
    "Improve first-session activation with a focused mobile onboarding experience.",
    ["Define sprint goal", "Map onboarding events", "Build first-run flow", "Add progress feedback", "Run usability review", "Release sprint increment"],
    { sprintLength: "2 weeks", sprintGoal: "A first-time user can complete setup without support.", productOwner: "Alex Morgan", scrumMaster: "Jamie Chen", definitionOfDone: "Reviewed, tested, accessible, documented, and deployable." }),
  demoProject("demo-apf", "AI assistant pilot", "apf",
    "Learn whether an AI assistant can reduce repetitive support work without lowering answer quality.",
    ["Define hypothesis", "Prepare pilot cohort", "Run controlled experiment", "Measure answer quality", "Interview users", "Decision gate"],
    { cycleLength: "2 weeks", hypothesis: "Suggested answers will reduce handling time by 20%.", experiment: "Compare assisted and unassisted support sessions.", learningGoal: "Evidence of time saved, answer quality, and user trust.", decisionGate: "Continue only if quality stays above 90%." }),
  demoProject("demo-cpm", "Data center move", "cpm",
    "Move critical services to the new data center with no unplanned downtime.",
    ["Approve migration plan", "Inventory dependencies", "Prepare target environment", "Migrate noncritical services", "Test failover", "Cut over critical services", "Validate and close"],
    { deadline: "2026-04-30", dependencies: "Target environment → migration → failover test → cutover.", float: "3 days", criticalMilestone: "Critical-service cutover", scheduleBasis: "Working days" }),
  demoProject("demo-kanban", "Support workflow improvement", "kanban",
    "Create a predictable support workflow that reduces queue age and exposes bottlenecks.",
    ["Triage incoming requests", "Define response standards", "Create escalation rule", "Automate tagging", "Review queue age", "Improve bottleneck"],
    { wipLimit: "3", flowColumns: "Backlog, Ready, In progress, Review, Done", cycleTimeGoal: "5 days", cadence: "Weekly", bottleneck: "Review queue has the longest wait." }),
];

const demoPersonalTasks = () => [
  {
    id: "demo-eisenhower", title: "Review quarterly priorities", space: "personal", technique: "eisenhower",
    category: "Work", time: "09:00", done: false, doneOn: null, demo: true, demoMethod: "eisenhower",
    quadrant: "q1", due: todayKey(), subtasks: [
      { id: "demo-eisenhower-s1", title: "List the four most important outcomes", done: true },
      { id: "demo-eisenhower-s2", title: "Choose one urgent decision", done: false },
      { id: "demo-eisenhower-s3", title: "Schedule the next review", done: false },
    ],
  },
  {
    id: "demo-frog", title: "Write the difficult proposal", space: "personal", technique: "frog",
    category: "Work", time: "08:30", done: false, doneOn: null, demo: true, demoMethod: "frog",
    big: true, due: shift(todayKey(), 1), subtasks: [
      { id: "demo-frog-s1", title: "Outline the decision and evidence", done: true },
      { id: "demo-frog-s2", title: "Draft the hard section first", done: false },
      { id: "demo-frog-s3", title: "Send it for one early review", done: false },
    ],
  },
  {
    id: "demo-ivylee", title: "Prepare the product brief", space: "personal", technique: "ivylee",
    category: "Work", time: "10:00", done: false, doneOn: null, demo: true, demoMethod: "ivylee",
    ivyDay: todayKey(), ivyRank: 0, subtasks: [
      { id: "demo-ivylee-s1", title: "Write the user problem", done: true },
      { id: "demo-ivylee-s2", title: "Define the desired outcome", done: false },
      { id: "demo-ivylee-s3", title: "List open questions for review", done: false },
    ],
  },
];

const demoMaintenanceRecords = () => [
  {
    id: "demo-preventive", title: "Office HVAC quarterly service", space: "maintenance", technique: "preventive",
    category: "Equipment", assetType: "Equipment", time: "Anytime", done: false, doneOn: null,
    demo: true, demoMethod: "preventive", priority: "Normal", status: "Scheduled",
    location: "Head office · Roof", serial: "HVAC-004", manufacturer: "Carrier", model: "AquaSnap 30",
    owner: "Facilities", technician: "Jamie Chen", vendor: "Northside HVAC",
    lastService: shift(todayKey(), -76), nextDue: shift(todayKey(), 14), interval: "90 days", leadTime: "3 days",
    notes: "Demo preventive record. Replace the sample asset and dates with your own.",
    methodConfig: { frequency: "Quarterly", checklist: "Inspect filters, Check belts, Clean coils, Test thermostat", seasonal: "Before summer", trigger: "Every 90 days" },
    subtasks: [
      { id: "demo-preventive-s1", title: "Inspect filters", done: true },
      { id: "demo-preventive-s2", title: "Check belts", done: false },
      { id: "demo-preventive-s3", title: "Clean coils", done: false },
    ],
  },
  {
    id: "demo-condition", title: "Conveyor vibration check", space: "maintenance", technique: "condition",
    category: "Equipment", assetType: "Equipment", time: "Anytime", done: false, doneOn: null,
    demo: true, demoMethod: "condition", priority: "Critical", status: "In progress",
    location: "Warehouse · Line 2", serial: "CV-212", manufacturer: "Siemens", model: "Drive 4",
    owner: "Operations", technician: "Sam Rivera", vendor: "Industrial Controls",
    lastService: shift(todayKey(), -18), nextDue: shift(todayKey(), -2), interval: "Weekly", leadTime: "1 day",
    notes: "Demo condition-based record. Replace the sample readings and thresholds.",
    methodConfig: { measurement: "Vibration", unit: "mm/s", threshold: "5.0 mm/s", currentReading: "5.8", inspectionFrequency: "Weekly", trigger: "Act when vibration exceeds 5.0 mm/s" },
    subtasks: [
      { id: "demo-condition-s1", title: "Measure vibration at each bearing", done: true },
      { id: "demo-condition-s2", title: "Compare reading with threshold", done: false },
      { id: "demo-condition-s3", title: "Inspect the drive alignment", done: false },
    ],
  },
  {
    id: "demo-corrective", title: "Warehouse door motor repair", space: "maintenance", technique: "corrective",
    category: "Vehicle", assetType: "Vehicle", time: "Anytime", done: false, doneOn: null,
    demo: true, demoMethod: "corrective", priority: "High", status: "In progress",
    location: "Warehouse · Loading bay 4", serial: "DOOR-044", manufacturer: "Hormann", model: "Supramatic",
    owner: "Facilities", technician: "Alex Morgan", vendor: "Bay Door Service",
    lastService: shift(todayKey(), -240), nextDue: shift(todayKey(), -5), interval: "As needed", leadTime: "2 days",
    notes: "Demo corrective record. Replace the sample failure and repair details.",
    methodConfig: {
      failureSymptom: "Door stops halfway and reports a motor overload.",
      faultCode: "MOTOR-OVERLOAD", downtime: "Loading bay unavailable for 4 hours",
      cause: "Suspected worn drive gear and blocked track.",
      workaround: "Use the adjacent bay and keep the door isolated.",
      repair: "Inspect drive gear, clear the track, replace worn parts.",
      test: "Run five full open-close cycles without overload.",
    },
    subtasks: [
      { id: "demo-corrective-s1", title: "Isolate and lock out the door", done: true },
      { id: "demo-corrective-s2", title: "Inspect the drive gear and track", done: false },
      { id: "demo-corrective-s3", title: "Replace worn parts and test", done: false },
    ],
  },
];

const starterTasks = () => [
  {
    id: "t1", title: "Finish the landing page wireframe", space: "project", technique: "waterfall", category: "Work", time: "11:00", done: false,
    subtasks: [
      { id: "s1", title: "Sketch the hero section", done: true },
      { id: "s2", title: "Lay out the project grid", done: false },
      { id: "s3", title: "Check it on a phone", done: false },
    ],
  },
  { id: "t2", title: "Take a proper lunch break", category: "Wellness", time: "12:30", done: false, subtasks: [] },
];

const starterHabits = () => [
  { id: "water", name: "Drink 8 glasses of water", icon: "💧", history: [], created: todayKey() },
  { id: "reading", name: "Read for 20 minutes", icon: "📖", history: [], created: todayKey() },
];

function upgradeTask(task) {
  const upgraded = {
    ...task,
    // Older saved tasks used number IDs; everything now expects text.
    id: String(task.id),
    // Tasks saved before the three categories existed are personal ones.
    space: task.space ?? "personal",
    technique: task.technique ?? "eisenhower",
    subtasks: (task.subtasks ?? []).map((s) => ({ ...s, id: String(s.id) })),
    doneOn: task.done ? task.doneOn ?? todayKey() : null,
  };
  if (task.id === "t1" && task.space === "project") {
    return {
      ...upgraded,
      demo: true,
      demoMethod: "waterfall",
      outcome: task.outcome ?? "Deliver a clear landing-page wireframe that aligns the team before visual design.",
      projectType: task.projectType ?? "Software",
      priority: task.priority ?? "High",
      visibility: task.visibility ?? "Team",
      owner: task.owner ?? "Alex Morgan",
      stakeholders: task.stakeholders ?? "Product Lead, Customer Success",
      team: task.team ?? "Alex Morgan, Jamie Chen, Sam Rivera",
      startDate: task.startDate ?? "2026-01-05",
      endDate: task.endDate ?? "2026-02-14",
      budget: task.budget ?? "40 hours",
      status: task.status ?? "Active",
      successCriteria: task.successCriteria ?? "The wireframe is approved by product and engineering and covers mobile and desktop.",
      constraints: task.constraints ?? "Keep the wireframe focused on the primary conversion journey.",
      risks: task.risks ?? "Unclear page priority and delayed stakeholder feedback.",
      notes: task.notes ?? "Demo project. Replace the sample names and dates with your own project details.",
      methodConfig: task.methodConfig ?? {
        phases: "Discovery, Design, Build, Verify, Release",
        approvals: "Product lead approves discovery; Engineering lead approves build.",
        changeControl: "Scope changes require written approval from the owner.",
        releaseTarget: task.endDate ?? "2026-02-14",
      },
    };
  }
  return upgraded;
}

function upgradeHabit(habit) {
  let next = habit;
  if (!Array.isArray(habit.history)) {
    // Oldest format: only a streak number and a done flag.
    const { streak = 0, done = false, ...rest } = habit;
    const start = done ? 0 : 1;
    next = { ...rest, history: Array.from({ length: streak }, (_, i) => shift(todayKey(), -(i + start))) };
  }
  return { ...next, id: String(next.id), created: next.created ?? [...next.history].sort()[0] ?? todayKey() };
}

function read(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be full or blocked; the app still works for this visit.
  }
}

const weekOf = (day) => shift(day, -((fromKey(day).getDay() + 6) % 7));

// One missed day a week is sheltered from the storm, so the streak survives it.
function sail(days, start, today) {
  let streak = 0;
  let best = 0;
  const used = new Set();
  const sheltered = new Set();
  for (let day = start; day <= today; day = shift(day, 1)) {
    if (days.has(day)) {
      streak += 1;
      best = Math.max(best, streak);
    } else if (day !== today) {
      if (days.has(shift(day, -1)) && !used.has(weekOf(day))) {
        used.add(weekOf(day));
        sheltered.add(day);
      } else {
        streak = 0;
      }
    }
  }
  return { streak, best, sheltered };
}

// A task with subtasks is done exactly when all of them are done.
function settle(task, subtasks) {
  const done = subtasks.length ? subtasks.every((s) => s.done) : task.done;
  return { ...task, subtasks, done, doneOn: done ? task.doneOn ?? todayKey() : null };
}

export function TaskHabitProvider({ children }) {
  const [tasks, setTasks] = useState([]);
  const [habits, setHabits] = useState([]);
  const [categories, setCategories] = useState(defaultCategories);
  const [today, setToday] = useState("");
  const [log, setLog] = useState({ tasks: [], focus: [] });
  const [timer, setTimer] = useState(null);
  const [arrived, setArrived] = useState(null);

  useEffect(() => {
    const saved = read("daymark-tasks");
    const loadedTasks = (saved ?? starterTasks()).map(upgradeTask);
    const demos = [...demoProjects(), ...demoPersonalTasks(), ...demoMaintenanceRecords()];
    const missingDemos = demos.filter((demo) => !loadedTasks.some((task) => task.demoMethod === demo.demoMethod));
    setTasks([...loadedTasks, ...missingDemos]);
    setHabits((read("daymark-habits") ?? starterHabits()).map(upgradeHabit));
    setCategories(read("daymark-categories") ?? defaultCategories);
    try {
      const savedLog = JSON.parse(localStorage.getItem("daymark-log"));
      if (savedLog?.tasks && savedLog?.focus) setLog(savedLog);
      const savedTimer = JSON.parse(localStorage.getItem("daymark-timer"));
      if (savedTimer?.end) setTimer(savedTimer);
    } catch {
      // Start with an empty log.
    }
    setToday(todayKey());

    const refresh = () => setToday(todayKey());
    const timer = setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  const loaded = today !== "";

  useEffect(() => { if (loaded) write("daymark-tasks", tasks); }, [tasks, loaded]);
  useEffect(() => { if (loaded) write("daymark-habits", habits); }, [habits, loaded]);
  useEffect(() => { if (loaded) write("daymark-categories", categories); }, [categories, loaded]);

  useEffect(() => { if (loaded) write("daymark-log", log); }, [log, loaded]);
  useEffect(() => { if (loaded) write("daymark-timer", timer); }, [timer, loaded]);


  // Remember finished tasks, including their original task data and position.
  useEffect(() => {
    if (!loaded) return;

    setLog((old) => {
      const known = new Set(tasks.map((t) => t.id));

      const finished = tasks
        .map((t, index) => ({
          ...t,
          id: t.id,
          title: t.title,
          day: t.doneOn,
          big: Boolean(t.big),
          space: t.space,
          category: t.category,
          technique: t.technique,

          // Save the complete original task and its position.
          taskSnapshot: { ...t },
          originalIndex: index,
        }))
        .filter((t) => t.done);

      return {
        ...old,
        tasks: [
          ...old.tasks.filter((e) => !known.has(e.id)),
          ...finished,
        ],
      };
    });
  }, [tasks, loaded]);


    // Note the moment each task was finished, for the 5 second window.
  useEffect(() => {
    if (!loaded || !tasks.some((t) => t.done !== Boolean(t.doneAt))) return;
    setTasks((all) => all.map((t) => ({ ...t, doneAt: t.done ? t.doneAt ?? Date.now() : null })));
  }, [tasks, loaded]);

  // Finish the focus session even if you are on another Daymark page.
  useEffect(() => {
    if (!timer) return;
    const check = () => {
      if (Date.now() < timer.end) return;
      setLog((old) =>
        old.focus.some((f) => f.id === timer.end)
          ? old
          : { ...old, focus: [...old.focus, { id: timer.end, day: toKey(new Date(timer.end)), minutes: timer.minutes }] },
      );
      setArrived(timer);
      setTimer(null);
    };
    const wait = setTimeout(check, Math.max(0, timer.end - Date.now()));
    document.addEventListener("visibilitychange", check);
    return () => {
      clearTimeout(wait);
      document.removeEventListener("visibilitychange", check);
    };
  }, [timer]);

  const editTask = (id, change) => setTasks((all) => all.map((t) => (t.id === id ? change(t) : t)));

  const actions = {
    // Only one big catch a day.
    toggleBig(id) {
      setTasks((all) => {
        if (all.some((t) => t.big && t.done && t.doneOn === todayKey())) return all;
        return all.map((t) => (t.done ? t : { ...t, big: t.id === id ? !t.big : false }));
      });
    },
    startFocus(minutes, taskId, title) {
      setArrived(null);
      setTimer({ end: Date.now() + minutes * 60_000, minutes, taskId, title });
    },
    stopFocus() {
      setTimer(null);
    },
    addTask({ title, category, time, space, technique, raci, quadrant, due, big, ivyDay, ...project }) {
      if (!title.trim()) return;
      // Only one frog / big catch a day.
      const eaten = tasks.some((t) => t.big && t.done && t.doneOn === todayKey());
      const isBig = Boolean(big) && !eaten;
      setTasks((all) => [
        ...(isBig ? all.map((t) => ({ ...t, big: t.done ? t.big : false })) : all),
        { big: isBig, id: newId(), title: title.trim(), category, time: time || "Anytime", done: false, doneOn: null, subtasks: [], space, technique, raci: Boolean(raci), quadrant, due: due || null, ivyDay: ivyDay || null, ivyRank: Date.now(), ...project },
      ]);
    },
    // Saves one Ivy Lee list (today's or a future one) in the given order.
    setIvyList(ids, day) {
      const future = day > todayKey();
      setTasks((all) =>
        all.map((t) => {
          const rank = ids.indexOf(t.id);
          if (rank >= 0) return { ...t, ivyDay: day, ivyRank: rank };
          const sameList = t.ivyDay && t.ivyDay > todayKey() === future;
          return sameList ? { ...t, ivyDay: null } : t;
        }),
      );
    },
    moveTask(id, quadrant) {
      editTask(id, (t) => ({ ...t, quadrant }));
    },
    toggleTask(id) {
      editTask(id, (t) => ({
        ...t,
        done: !t.done,
        doneOn: t.done ? null : todayKey(),
        subtasks: t.subtasks.map((s) => ({ ...s, done: !t.done })),
      }));
    },

    // Restore a completed task to its original position.
    restoreTask(historyEntry) {
      const snapshot = historyEntry.taskSnapshot;

      if (!snapshot) {
        // Fallback for older history entries.
        editTask(historyEntry.id, (t) => ({
          ...t,
          done: false,
          doneOn: null,
          doneAt: null,
          subtasks: t.subtasks.map((s) => ({
            ...s,
            done: false,
          })),
        }));
        return;
      }

      const restoredTask = {
        ...snapshot,
        done: false,
        doneOn: null,
        doneAt: null,
        subtasks: (snapshot.subtasks ?? []).map((s) => ({
          ...s,
          done: false,
        })),
      };

      setTasks((all) => {
        const existingIndex = all.findIndex(
          (t) => t.id === restoredTask.id
        );

        // If the task still exists, restore it in place.
        if (existingIndex !== -1) {
          return all.map((t, index) =>
            index === existingIndex ? restoredTask : t
          );
        }

        // If it was deleted, insert it at its original position.
        const next = [...all];

        const position = Math.max(
          0,
          Math.min(historyEntry.originalIndex ?? next.length, next.length)
        );

        next.splice(position, 0, restoredTask);

        return next;
      });
    },

    deleteTask(id) {
      setTasks((all) => all.filter((t) => t.id !== id));
    },
    addSubtask(taskId, title, details = {}) {
      if (!title.trim()) return;
      editTask(taskId, (t) => settle(t, [...t.subtasks, {
        id: newId(),
        title: title.trim(),
        done: false,
        description: details.description ?? "",
        startDate: details.startDate ?? "",
        endDate: details.endDate ?? "",
        budget: details.budget ?? "",
      }]));
    },
    toggleSubtask(taskId, id) {
      editTask(taskId, (t) => settle(t, t.subtasks.map((s) => (s.id === id ? { ...s, done: !s.done } : s))));
    },

        // The frog can be a whole task (stepId null) or one of its subtasks.
    setFrog(taskId, stepId = null) {
      setTasks((all) => {
        if (all.some((t) => t.big && t.done && t.doneOn === todayKey())) return all;
        const target = all.find((t) => t.id === taskId);
        const remove = target?.big && (target.frogStep ?? null) === stepId;
        return all.map((t) => {
          if (t.id === taskId) return { ...t, big: !remove, frogStep: remove ? null : stepId };
          return t.done ? t : { ...t, big: false, frogStep: null };
        });
      });
    },
    renameTask(id, title) {
      if (!title.trim()) return;
      editTask(id, (t) => ({ ...t, title: title.trim() }));
    },
    updateProject(id, change) {
      editTask(id, (t) => ({ ...t, ...change }));
    },
    renameSubtask(taskId, id, title) {
      editTask(taskId, (t) => ({
        ...t,
        subtasks: t.subtasks.map((s) => (s.id === id ? { ...s, title } : s)),
      }));
    },
    moveSubtask(taskId, from, to) {
      editTask(taskId, (t) => {
        const subtasks = [...t.subtasks];
        subtasks.splice(to, 0, ...subtasks.splice(from, 1));
        return { ...t, subtasks };
      });
    },
    
    deleteSubtask(taskId, id) {
      editTask(taskId, (t) => {
        const subtasks = t.subtasks.filter((s) => s.id !== id).map((s) => ({ ...s, dependsOn: (s.dependsOn ?? []).filter((x) => x !== id) }));
        const riskList = (t.riskList ?? []).map((r) => (r.itemId === id ? { ...r, itemId: "" } : r));
        return settle({ ...t, riskList }, subtasks);
      });
    },
    addCategory(name) {
      const clean = name.trim();
      if (!clean) return null;
      const existing = categories.find((c) => c.toLowerCase() === clean.toLowerCase());
      if (existing) return existing;
      setCategories((all) => [...all, clean]);
      return clean;
    },
    deleteCategory(name) {
      const rest = categories.filter((c) => c !== name);
      if (!rest.length) return;
      setCategories(rest);
      setTasks((all) => all.map((t) => (t.category === name ? { ...t, category: rest[0] } : t)));
    },
    addHabit(name) {
      if (!name.trim()) return;
      setHabits((all) => [...all, { id: newId(), name: name.trim(), icon: "✦", history: [], created: todayKey() }]);
    },
    toggleHabit(id, day = todayKey()) {
      setHabits((all) =>
        all.map((h) =>
          h.id === id
            ? { ...h, history: h.history.includes(day) ? h.history.filter((d) => d !== day) : [...h.history, day] }
            : h,
        ),
      );
    },
    deleteHabit(id) {
      setHabits((all) => all.filter((h) => h.id !== id));
    },
  };

  const time = (t) => (/^\d{2}:\d{2}$/.test(t.time) ? t.time : "99:99");
  // Unfinished tasks carry over; finished ones leave the next day.
  const todayTasks = tasks
    .filter((t) => !t.done || t.doneOn === today)
    .sort((a, b) => time(a).localeCompare(time(b)));

  const viewHabits = habits.map((h) => {
    const days = new Set(h.history);
    return {
      ...h,
      days,
      done: days.has(today),
      start: [h.created, ...h.history].sort()[0],
      ...sail(days, [h.created, ...h.history].sort()[0], today || todayKey()),
    };
  });

  // 10 miles a task (20 for the big catch), 3 a habit day, 1 per 5 focus minutes.
  const miles =
    log.tasks.reduce((n, t) => n + (t.big ? 20 : 10), 0) +
    habits.reduce((n, h) => n + h.history.length * 3, 0) +
    log.focus.reduce((n, f) => n + Math.floor(f.minutes / 5), 0);

  return (
    <TaskHabitContext.Provider
      value={{ loaded, today, log, timer, arrived, miles, tasks: todayTasks, habits: viewHabits, categories, ...actions }}
    >
      {children}
    </TaskHabitContext.Provider>
  );
}

export function useTaskHabit() {
  const context = useContext(TaskHabitContext);
  if (!context) throw new Error("useTaskHabit must be used within TaskHabitProvider");
  return context;
}
