import s from "../../Daymark.module.css";

export default function Constellation({ task }) {
  const stars = task.subtasks.length ? task.subtasks : [task];
  const seed = [...task.id].reduce((n, c) => n + c.charCodeAt(0), 0);
  const points = stars.map((star, i) => ({
    x: stars.length === 1 ? 110 : 16 + (i * 188) / (stars.length - 1),
    y: 18 + ((seed + i * 37) % 46),
    lit: star.done,
  }));

  return (
    <svg viewBox="0 0 220 82" className={s.constellation} aria-hidden="true">
      {points.slice(1).map((p, i) => (
        <line key={i} x1={points[i].x} y1={points[i].y} x2={p.x} y2={p.y} data-lit={p.lit && points[i].lit} />
      ))}
      {points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={p.lit ? 6 : 4} data-lit={p.lit} style={{ animationDelay: `${i * 0.4}s` }} />
      ))}
    </svg>
  );
}

