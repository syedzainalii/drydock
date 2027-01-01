"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useDetail } from "../shared";
import HistoryPanel from "./HistoryPanel";
import PersonalTasks from "./PersonalTasks";
import TaskDetail from "./TaskDetail";
import s from "../Daymark.module.css";
import { FolderKanban, History, ShipWheel, User, Wrench, X } from "lucide-react";
import { TodoSkeleton } from "../Skeleton";

const MaintenanceTasks = dynamic(() => import("./MaintenanceTasks"), { ssr: false });
const MaintenanceWorkspace = dynamic(() => import("./MaintenanceWorkspace"), { ssr: false });
const ProjectGoals = dynamic(() => import("./ProjectGoals"), { ssr: false });
const ProjectWorkspace = dynamic(() => import("./ProjectWorkspace"), { ssr: false });

const ports = [
  { id: "personal", name: "Personal Tasks", note: "Your own day", icon: User, Screen: PersonalTasks },
  { id: "project", name: "Project Goals", note: "Bigger voyages", icon: FolderKanban, Screen: ProjectGoals },
  { id: "maintenance", name: "Maintenance", note: "Care and repairs", icon: Wrench, Screen: MaintenanceTasks },
];

const remember = (id) => {
  try {
    localStorage.setItem("daymark-space", id);
  } catch {
    // Not essential.
  }
};

export default function TaskPorts({ data }) {
  const [openId, close] = useDetail();
  const [space, setSpace] = useState(null); // null: still reading the saved choice
  const [helm, setHelm] = useState(false);
  const [history, setHistory] = useState(false);
  const task = data.tasks.find((t) => t.id === openId);

  useEffect(() => {
    let saved = "";
    try {
      saved = localStorage.getItem("daymark-space") ?? "";
    } catch {
      // Show the chooser.
    }
    setSpace(ports.some((p) => p.id === saved) ? saved : "");
  }, []);

  // Going back from a task returns to that task's own category.
  useEffect(() => {
    if (!task) return;
    setSpace(task.space);
    remember(task.space);
  }, [task?.id, task?.space]);

  const choose = (id) => {
    setSpace(id);
    setHelm(false);
    remember(id);
    window.scrollTo(0, 0);
  };

  if (task) return task.space === "project"
    ? <ProjectWorkspace key={task.id} task={task} data={data} close={close} />
    : task.space === "maintenance"
      ? <MaintenanceWorkspace key={task.id} task={task} data={data} close={close} />
      : <TaskDetail key={task.id} task={task} data={data} close={close} />;
  if (space === null) return <TodoSkeleton />;

  const current = ports.find((p) => p.id === space);
  const open = helm || !current;

  return (
    <>
      {current && (
        <>
          <div className={s.helmRow}>
            <button type="button" className={s.helm} onClick={() => setHelm(true)} aria-haspopup="dialog">
              <ShipWheel size={22} />
              <span>Switch category</span>
            </button>
            <button type="button" className={s.historyButton} onClick={() => setHistory(true)} aria-haspopup="dialog" aria-label="History" title="History">
              <History size={20} />
            </button>
          </div>
          <current.Screen key={current.id} data={data} />
        </>
      )}

            {history && <HistoryPanel entries={data.log.tasks} today={data.today} onClose={() => setHistory(false)} />}

      {open && (
        <div
          className={current ? s.chartTable : s.chooser}
          role={current ? "dialog" : undefined}
          aria-modal={current ? true : undefined}
          aria-label="Choose a task category"
          onKeyDown={(e) => e.key === "Escape" && setHelm(false)}
        >
          <ShipWheel className={s.bigWheel} size={110} strokeWidth={1.2} aria-hidden="true" />
          <h2>Where are we sailing?</h2>
          {ports.map(({ id, name, note, icon: Icon }) => (
            <button key={id} type="button" className={s.port} aria-current={space === id} autoFocus={space === id} onClick={() => choose(id)}>
              <Icon size={24} />
              <span><b>{name}</b><small>{note} · {data.tasks.filter((t) => t.space === id && !t.done).length} open</small></span>
            </button>
          ))}
          {current && (
            <button type="button" className={s.back} onClick={() => setHelm(false)}><X size={18} /> Close</button>
          )}
        </div>
      )}
    </>
  );
}
