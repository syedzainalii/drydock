"use client";

import { LifeBuoy } from "lucide-react";
import TaskSpace from "./TaskSpace";
import s from "../Daymark.module.css";
import HistoryPanel from "./HistoryPanel";

export default function MaintenanceTasks({ data }) {
  return (
    <TaskSpace
      space="maintenance"
      data={data}
      eyebrow="Keep her shipshape"
      title="Maintenance"
      placeholder="What needs care or repair?"
      emptyText="All shipshape. Nothing to maintain."
      listClass={s.care}
      renderCard={(task, { done, total, method }) => (
        <>
          <span className={s.ring}><LifeBuoy size={30} /></span>
          <span>
            <b>{task.big ? "★ " : ""}{task.title}</b>
            <small>{method} · {task.category} · {task.time}{total > 0 && ` · ${done}/${total} checks`}</small>
          </span>
        </>
      )}
    />
  );
}
