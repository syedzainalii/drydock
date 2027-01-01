export function generatedRaci(initial = {}) {
  const team = (initial.team || "").split(",").map((x) => x.trim()).filter(Boolean).join(", ");
  const stakeholders = (initial.stakeholders || "").split(",").map((x) => x.trim()).filter(Boolean).join(", ");
  const informed = initial.visibility === "Organization" ? "Organization" : "Team";
  const accountable = initial.owner || "Owner";
  return [
    { work: "Plan & scope", responsible: team || "Team", accountable, consulted: stakeholders || "Stakeholders", informed },
    { work: "Execute work", responsible: team || "Team", accountable, consulted: stakeholders || "Stakeholders", informed },
    { work: "Review & approve", responsible: team || "Team", accountable, consulted: stakeholders || "Stakeholders", informed },
    { work: "Release / handoff", responsible: team || "Team", accountable, consulted: stakeholders || "Stakeholders", informed },
  ];
}

export function normalizeProject(initial = {}, existingPhases = null) {
  const method = initial.method ?? initial.technique ?? "scrum";
  const methodConfig = {
    ...(methodDefaults[method] ?? {}),
    ...(initial.methodConfig ?? {}),
  };
  if (existingPhases !== null) methodConfig.phases = existingPhases.join(", ");
  return {
    title: initial.title ?? "",
    outcome: initial.outcome ?? "",
    projectType: initial.projectType ?? initial.category ?? "Software",
    method,
    priority: initial.priority ?? "Normal",
    visibility: initial.visibility ?? "Private",
    owner: initial.owner ?? "",
    shareholders: initial.shareholders ?? "",
    stakeholders: initial.stakeholders ?? "",
    team: initial.team ?? "",
    peopleSections: Array.isArray(initial.peopleSections) ? initial.peopleSections : [],
    jobTitles: initial.jobTitles ?? {},
    startDate: initial.startDate ?? "",
    endDate: initial.endDate ?? "",
    budget: initial.budget ?? "",
    budgetCurrency: initial.budgetCurrency ?? "USD",
    capacity: initial.capacity ?? "",
    economicBuffer: initial.economicBuffer ?? "",
    timeBuffer: initial.timeBuffer ?? "",
    status: initial.status ?? "Planning",
    successCriteria: initial.successCriteria ?? "",
    constraints: initial.constraints ?? "",
    risks: initial.risks ?? "",
    notes: initial.notes ?? "",
    raciData: Array.isArray(initial.raciData) ? initial.raciData : generatedRaci(initial),
    raciHeadings: Array.isArray(initial.raciHeadings) ? initial.raciHeadings : ["Work / decision", "Responsible", "Accountable", "Consulted", "Informed"],
    customChoices: initial.customChoices ?? {},
    choiceLabels: initial.choiceLabels ?? {},
    methodConfig,
  };
}

export const methodDefaults = {
  waterfall: { phases: "Discovery, Design, Build, Verify, Release", approvals: "", changeControl: "", releaseTarget: "" },
  scrum: { sprintLength: "2 weeks", sprintGoal: "", productOwner: "", scrumMaster: "", definitionOfDone: "" },
  apf: { cycleLength: "2 weeks", hypothesis: "", experiment: "", learningGoal: "", decisionGate: "" },
  cpm: { deadline: "", dependencies: "", float: "", criticalMilestone: "", scheduleBasis: "" },
  kanban: { wipLimit: "3", flowColumns: "Backlog, Ready, In progress, Review, Done", cycleTimeGoal: "", cadence: "Weekly", bottleneck: "" },
};
