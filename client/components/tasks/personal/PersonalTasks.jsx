"use client";

import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import Constellation from "./Constellation";
import EisenhowerBoard from "./EisenhowerBoard";
import FrogPond from "./FrogPond";
import TaskSpace from "./TaskSpace";
import s from "../../Daymark.module.css";
import IvyBoard from "./IvyBoard";
import PersonalOverview from "./PersonalOverview";

export default function PersonalTasks({ data }) {
  const [adding, setAdding] = useState(false);
  if (adding) return (
    <div>
      <button type="button" className={s.back} onClick={() => setAdding(false)}><ChevronLeft size={18} /> Back to Personal Tasks overview</button>
      <TaskSpace
        space="personal"
        data={data}
        boards={{ eisenhower: EisenhowerBoard, frog: FrogPond, ivylee: IvyBoard }}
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
    </div>
  );
  return <PersonalOverview data={data} onNew={() => setAdding(true)} />;
}