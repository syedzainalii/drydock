export const PRIORITIES = ["Urgent", "High", "Medium", "Low"];

export const priorityOf = (value) => {
  if (value === "Must") return "High";
  if (value === "Should") return "Medium";
  if (value === "Could") return "Low";
  return PRIORITIES.includes(value) ? value : "Medium";
};

export const sortObjectives = (list) => {
  const rank = Object.fromEntries(PRIORITIES.map((x, i) => [x, i]));
  return list.map((x, i) => ({ x, i })).sort((a, b) => rank[priorityOf(a.x.priority)] - rank[priorityOf(b.x.priority)] || a.i - b.i).map(({ x }) => x);
};

export const objectiveCount = (list) => list.length;
export const objectiveDoneCount = (list) => list.filter((x) => x.done).length;
