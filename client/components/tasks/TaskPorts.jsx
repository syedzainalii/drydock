"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useDetail } from "../shared";
import HistoryPanel from "./HistoryPanel";
import PersonalTasks from "./personal/PersonalTasks";
import TaskDetail from "./personal/TaskDetail";
import s from "../Daymark.module.css";
import { FolderKanban, History, User, Wrench } from "lucide-react";
import SideRail from "../common/SideRail";
import r from "../common/SideRail.module.css";
import { TodoSkeleton } from "../Skeleton";

const MaintenanceTasks = dynamic(() => import("./maintenance/MaintenanceTasks"), { ssr: false });
const MaintenanceWorkspace = dynamic(() => import("./maintenance/MaintenanceWorkspace"), { ssr: false });
const ProjectGoals = dynamic(() => import("./projects/ProjectGoals"), { ssr: false });
const ProjectWorkspace = dynamic(() => import("./projects/ProjectWorkspace"), { ssr: false });
const MethodWorkspace = dynamic(() => import("./personal/MethodWorkspace"), { ssr: false });

const ports = [
  { id: "personal", name: "Personal Tasks", note: "Your own day", icon: User, Screen: PersonalTasks },
  { id: "project", name: "Projects", note: "Bigger voyages", icon: FolderKanban, Screen: ProjectGoals },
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
    remember(id);
    window.scrollTo(0, 0);
  };

    // "#method-eisenhower" (optionally "-add") opens that method's screen.
  if (openId.startsWith("method-")) {
    const [, method, start] = openId.split("-");
    return <MethodWorkspace key={openId} method={method} start={start} data={data} close={close} />;
  }
  
  if (task) return task.space === "project"
    ? <ProjectWorkspace key={task.id} task={task} data={data} close={close} />
    : task.space === "maintenance"
      ? <MaintenanceWorkspace key={task.id} task={task} data={data} close={close} />
      : <TaskDetail key={task.id} task={task} data={data} close={close} />;
  if (space === null) return <TodoSkeleton />;

  const current = ports.find((p) => p.id === space);
  const items = ports.map((p) => ({ ...p, count: data.tasks.filter((t) => t.space === p.id && !t.done).length }));

  return (
      <div className={`${r.layout} ${r.harbours}`} data-wide>
      <SideRail label="Harbours" items={items} current={space} onPick={choose} footer={{ name: "History", icon: History, onClick: () => setHistory(true) }} />
      <div className={r.content}>
        {current ? <current.Screen key={current.id} data={data} /> : (
          <div className={s.chooser}>
            <h2>Where are we sailing?</h2>
            {items.map(({ id, name, note, icon: Icon, count }) => (
              <button key={id} type="button" className={s.port} onClick={() => choose(id)}>
                <Icon size={24} />
                <span><b>{name}</b><small>{note} · {count} open</small></span>
              </button>
            ))}
          </div>
        )}
      </div>
      {history && <HistoryPanel entries={data.log.tasks} today={data.today} onClose={() => setHistory(false)} />}
    </div>
  );
}