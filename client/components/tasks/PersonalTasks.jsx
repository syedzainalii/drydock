"use client";

import Constellation from "./Constellation";
import EisenhowerBoard from "./EisenhowerBoard";
import FrogPond from "./FrogPond";
import TaskSpace from "./TaskSpace";
import s from "../Daymark.module.css";

export default function PersonalTasks({ data }) {
  return (
    <TaskSpace
      space="personal"
      data={data}
      boards={{ eisenhower: EisenhowerBoard, frog: FrogPond }}
      eyebrow="Your constellations"
      title="Personal Tasks"
      placeholder="Something for yourself…"
      emptyText="A clear sky. Add your first personal task."
      listClass={s.sky}
      renderCard={(task, { done, total, method }) => (
        <>
          <Constellation task={task} />
          <b>{task.big ? "★ " : ""}{task.title}</b>
          <small>{method} · {task.category} · {task.time}{total > 0 && ` · ${done}/${total}`}</small>
        </>
      )}
    />
  );
}