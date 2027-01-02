import { quadrants } from "../techniques";
import w from "./Workspace.module.css";

const names = { q1: "Do now", q2: "Plan", q3: "Hand off", q4: "Let go" };

export default function QuadrantPicker({ value, onChange }) {
  return (
    <div className={w.quads} role="radiogroup" aria-label="Where on the compass">
      {quadrants.map((q) => (
        <button key={q.id} type="button" role="radio" aria-checked={value === q.id} data-q={q.id} onClick={() => onChange(q.id)}>
          <b>{names[q.id]}</b>
          <small>{q.name}</small>
        </button>
      ))}
    </div>
  );
}