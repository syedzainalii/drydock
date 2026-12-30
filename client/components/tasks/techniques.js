// Each category has its own techniques. Step 1 only records the choice.
export const techniques = {
  personal: [
    { id: "eisenhower", name: "Eisenhower", hint: "Sort by what is urgent and what is important." },
    { id: "frog", name: "Eat the Frog", hint: "Do your hardest important task first." },
    { id: "ivylee", name: "Ivy Lee", hint: "Rank six tasks and work through them in order." },
  ],
  project: [
    { id: "waterfall", name: "Waterfall", hint: "Fixed steps, one after another." },
    { id: "scrum", name: "Scrum", hint: "Short sprints from a backlog, with a review." },
    { id: "apf", name: "Adaptive (APF)", hint: "Clear goal, unclear solution. Revise each cycle." },
    { id: "cpm", name: "Critical Path", hint: "Dependent steps with a deadline." },
    { id: "kanban", name: "Kanban", hint: "A steady flow with limited work in progress." },
  ],
  maintenance: [
    { id: "preventive", name: "Preventive", hint: "Service on a schedule, before it fails." },
    { id: "condition", name: "Condition-based", hint: "Check it, then act when it needs it." },
    { id: "corrective", name: "Corrective", hint: "Repair something that is already broken." },
  ],
};

export const techniqueName = (task) =>
  techniques[task.space]?.find((t) => t.id === task.technique)?.name ?? "";

// The four Eisenhower boards. Unsorted tasks start on board II.
export const quadrants = [
  { id: "q1", numeral: "I", name: "Urgent & Important" },
  { id: "q2", numeral: "II", name: "Not Urgent & Important" },
  { id: "q3", numeral: "III", name: "Urgent & Unimportant" },
  { id: "q4", numeral: "IV", name: "Not Urgent & Unimportant" },
];
export const DEFAULT_QUADRANT = "q2";

// Ivy Lee: up to six ranked tasks. Unfinished ones carry into the next day.
export const IVY_LIMIT = 6;

export function ivyLists(tasks, today) {
  const ranked = (a, b) => a.ivyDay.localeCompare(b.ivyDay) || a.ivyRank - b.ivyRank;
  const now = tasks.filter((t) => t.ivyDay && t.ivyDay <= today).sort(ranked).slice(0, IVY_LIMIT);
  const carried = now.filter((t) => !t.done).length;
  const next = tasks
    .filter((t) => t.ivyDay > today && !t.done)
    .sort(ranked)
    .slice(0, IVY_LIMIT - carried);
  return { today: now, tomorrow: next, carried };
}