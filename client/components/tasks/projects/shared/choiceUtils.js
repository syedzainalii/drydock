export const DEFAULT_CHOICES = {
  projectTypes: ["Software", "Marketing", "Operations", "Construction", "Event", "Research", "Personal"],
  sprintLengths: ["1 week", "2 weeks", "3 weeks", "4 weeks"],
  cycleLengths: ["1 week", "2 weeks", "1 month"],
  reviewCadences: ["Daily", "Weekly", "Biweekly"],
  logKinds: ["Note", "Decision", "Meeting", "Problem"],
  currencies: ["USD", "EUR", "GBP", "CAD", "AUD", "JPY", "INR"],
};
export const DEFAULT_LABELS = {
  projectPriority: { Low: "Low", Normal: "Normal", High: "High", Critical: "Critical" },
  status: { Planning: "Planning", Active: "Active", "On hold": "On hold", Completed: "Completed" },
  objectivePriority: { Urgent: "Urgent", High: "High", Medium: "Medium", Low: "Low" },
  riskLevels: { 1: "Low", 2: "Medium", 3: "High" },
};
export const choiceOptions = (source, key) => {
  const custom = source?.customChoices?.[key] ?? [];
  return [...new Set([...DEFAULT_CHOICES[key], ...custom])];
};
export const choiceLabel = (source, key, value) => source?.choiceLabels?.[key]?.[value] ?? DEFAULT_LABELS[key]?.[value] ?? value;
export const addCustomChoice = (source, key, value) => ({
  ...(source?.customChoices ?? {}),
  [key]: [...new Set([...(source?.customChoices?.[key] ?? []), value])],
});
