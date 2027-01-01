export const DEFAULT_PEOPLE_SECTIONS = [
  { id: "owner", key: "owner", label: "Project manager", description: "Leads the project and is answerable for delivery", color: "#f2a65a", lead: true },
  { id: "team", key: "team", label: "Team members", description: "Carry out the work", color: "#2fa9b5" },
  { id: "stakeholders", key: "stakeholders", label: "Stakeholders", description: "Affected by the project; consulted and updated", color: "#e0a51e" },
  { id: "shareholders", key: "shareholders", label: "Shareholders", description: "Fund or own the business; kept informed", color: "#9b7bd5" },
];
const names = (text) => (text || "").split(",").map((x) => x.trim()).filter(Boolean);
const uid = () => `section-${Math.random().toString(36).slice(2, 9)}`;

export function ensurePeopleSections(source = {}) {
  const saved = Array.isArray(source.peopleSections) ? source.peopleSections : [];
  const defaults = DEFAULT_PEOPLE_SECTIONS.map((section) => {
    const found = saved.find((x) => x.id === section.id || x.key === section.key);
    const people = Array.isArray(found?.people) ? found.people : names(source[section.key]);
    return { ...section, ...found, id: section.id, key: section.key, people: [...new Set(people)] };
  });
  const custom = saved.filter((section) => !DEFAULT_PEOPLE_SECTIONS.some((x) => x.id === section.id || x.key === section.key))
    .map((section) => ({ ...section, id: section.id || uid(), key: section.key || section.id || uid(), people: Array.isArray(section.people) ? section.people : [] }));
  return [...defaults, ...custom];
}

export function syncLegacyPeople(sections) {
  const get = (key) => sections.find((x) => x.key === key)?.people ?? [];
  return {
    owner: get("owner").join(", "),
    team: get("team").join(", "),
    stakeholders: get("stakeholders").join(", "),
    shareholders: get("shareholders").join(", "),
  };
}

export function allPeople(source = {}) {
  return [...new Set(ensurePeopleSections(source).flatMap((section) => section.people ?? []))];
}

export function savePeopleSections(source, sections) {
  return { peopleSections: sections, ...syncLegacyPeople(sections), jobTitles: source.jobTitles ?? {} };
}
