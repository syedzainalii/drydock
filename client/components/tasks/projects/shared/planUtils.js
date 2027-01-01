export const PLAN1_ID = "plan-1";
export const uid = () => Math.random().toString(36).slice(2, 9);

export const defaultStages = {
  dock: { title: "1. Plan", description: "Choose objectives and set this sprint's goal" },
  race: { title: "2. Do the work", description: "Move objectives through the work" },
  port: { title: "3. Check results", description: "Review what was finished" },
  compass: { title: "4. Improve", description: "Learn and choose the next improvement" },
};
export const defaultStageList = [
  { id: "dock", name: "1. Plan", description: "Choose objectives and set this sprint's goal", type: "plan" },
  { id: "race", name: "2. Do the work", description: "Move objectives through the work", type: "work" },
  { id: "port", name: "3. Check results", description: "Review what was finished", type: "review" },
  { id: "compass", name: "4. Improve", description: "Learn and choose the next improvement", type: "improvement" },
];

const retro = () => ({ keep: [], drop: [], try: [] });
const lengthOf = (text) => parseInt(text, 10) || 2;

export function plan1From(task) {
  const old = task.scrum ?? {};
  const config = task.methodConfig ?? {};
  const phase = old.phase ?? "planning";
  const goal = old.goal ?? config.sprintGoal ?? "";
  return {
    id: PLAN1_ID,
    name: "Plan 1",
    sprintName: old.name ?? "",
    goal,
    goals: goal ? [{ id: `goal-${uid()}`, text: goal, done: false }] : [],
    start: old.start ?? "",
    end: old.end ?? "",
    length: lengthOf(config.sprintLength),
    capacity: old.capacityObjectives ? Number(old.capacity) || 8 : 8,
    capacityObjectives: Boolean(old.capacityObjectives),
    number: old.number ?? 1,
    phase,
    stageProgress: old.stageProgress ?? phase,
    checkins: old.standups ?? [],
    standups: old.standups ?? [],
    history: old.history ?? [],
    retro: old.retro ?? retro(),
    actions: old.actions ?? [],
    blockers: old.blockers ?? 0,
    committed: old.committed,
    committedObjectives: old.committedObjectives ?? false,
    stageNames: old.stageNames ?? defaultStages,
    stages: old.stages ?? defaultStageList,
  };
}

export function ensurePlans(task) {
  if (Array.isArray(task.plans) && task.plans.length) {
    const firstPlanId = task.plans[0]?.id ?? PLAN1_ID;
    const plans = task.plans.map((plan) => {
      const goals = Array.isArray(plan.goals) && plan.goals.length
        ? plan.goals.filter((goal) => goal && typeof goal.text === "string").map((goal) => ({ id: goal.id || `goal-${uid()}`, text: goal.text, done: Boolean(goal.done) }))
        : plan.goal ? [{ id: `goal-${uid()}`, text: plan.goal, done: false }] : [];
      return { ...plan, goals, goal: goals.map((goal) => goal.text).join("; ") };
    });
    const needsGoals = task.plans.some((plan) => {
      if (!Array.isArray(plan.goals)) return true;
      if (plan.goals.some((goal) => !goal?.id)) return true;
      const joined = plan.goals.map((goal) => goal.text).join("; ");
      return plan.goal !== joined || (!plan.goals.length && Boolean(plan.goal));
    });
    return {
      plans,
      migrationNeeded: !task.plansMigrated || needsGoals,
      change: (!task.plansMigrated || needsGoals) ? {
        plans,
        plansMigrated: true,
        subtasks: (task.subtasks ?? []).map((x) => (x.planId ? x : { ...x, planId: firstPlanId })),
      } : null,
    };
  }
  const plan = plan1From(task);
  return {
    plans: [plan],
    migrationNeeded: true,
    change: {
      plans: [plan],
      plansMigrated: true,
      subtasks: (task.subtasks ?? []).map((x) => ({ ...x, planId: PLAN1_ID })),
    },
  };
}

export function newPlan(plans, config = {}) {
  const number = Math.max(0, ...plans.map((x) => Number(x.number) || 0)) + 1;
  return {
    id: `plan-${uid()}`,
    name: `Plan ${plans.length + 1}`,
    sprintName: "",
    goal: "",
    goals: [],
    start: "",
    end: "",
    length: lengthOf(config.sprintLength),
    capacity: 8,
    capacityObjectives: true,
    number,
    phase: "planning",
    stageProgress: "planning",
    checkins: [],
    standups: [],
    history: [],
    retro: retro(),
    actions: [],
    blockers: 0,
    committed: undefined,
    committedObjectives: true,
    stageNames: defaultStages,
    stages: defaultStageList,
  };
}
