const METHOD_SHADES = {
  waterfall: "#2fa9b5",
  scrum: "#4b72d8",
  apf: "#9b7bd5",
  cpm: "#e0a51e",
  kanban: "#2f9e62",
  eisenhower: "#e8663d",
  frog: "#9b7bd5",
  ivylee: "#2fa9b5",
  preventive: "#2f9e62",
  condition: "#e0a51e",
  corrective: "#e8663d",
};

const hash = (text) => [...String(text || "Other")].reduce((value, letter) => ((value << 5) - value + letter.charCodeAt(0)) | 0, 0);

export const methodShade = (method) => METHOD_SHADES[method] ?? "#4b72d8";
export const categoryShade = (category) => {
  const hue = Math.abs(hash(category)) % 360;
  return `hsl(${hue} 55% 55%)`;
};
export const previewStyle = (method, category) => ({
  "--method": methodShade(method),
  "--category": categoryShade(category),
});
