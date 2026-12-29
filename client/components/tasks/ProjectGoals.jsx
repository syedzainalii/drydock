"use client";

import TaskSpace from "./TaskSpace";
import s from "../Daymark.module.css";

export default function ProjectGoals({ data }) {
  return (
    <TaskSpace
      space="project"
      data={data}
      eyebrow="Long voyages"
      title="Project Goals"
      placeholder="Name your project…"
      emptyText="No voyages charted. Add your first project."
      listClass={s.voyages}
      allowRaci
      renderCard={(task, { done, total, method }) => {
        const percent = task.done ? 100 : total ? Math.round((done / total) * 100) : 0;
        return (
          <>
            <span className={s.badge}>{method}{task.raci && " + RACI"}</span>
            <b>{task.big ? "★ " : ""}{task.title}</b>
            <span className={s.course}><i style={{ width: `${percent}%` }} /><em style={{ left: `${percent}%` }}>⛵</em></span>
            <small>{total ? `${done} of ${total} milestones` : "No milestones yet"} · {task.category} · {task.time}</small>
          </>
        );
      }}
    />
  );
}
