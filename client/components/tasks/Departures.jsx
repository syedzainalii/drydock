"use client";

import { useEffect, useRef, useState } from "react";
import s from "../Daymark.module.css";

const WINDOW = 5000; // how long a finished task stays before it leaves
const rowOf = (id) => `li:has(> a[href="#${id}"])`;

// A finished task stays for 5 seconds, then flies into History.
export default function Departures({ data }) {
  const { tasks, restoreTask } = data;
  const [now, setNow] = useState(() => Date.now());
  const before = useRef(new Map()); // each task as it was before being finished
  tasks.forEach((t) => !t.done && before.current.set(t.id, t));

  const done = tasks.filter((t) => t.done);
  const waiting = done.filter((t) => !t.doneAt || now - t.doneAt < WINDOW);
  const gone = done.filter((t) => !waiting.includes(t));
  const latest = [...waiting].sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0))[0];
  const next = Math.min(...waiting.filter((t) => t.doneAt).map((t) => t.doneAt + WINDOW));

  useEffect(() => {
    if (next === Infinity) return;
    let second;
    const first = setTimeout(() => {
      const leaving = waiting.filter((t) => t.doneAt && t.doneAt + WINDOW <= Date.now() + 50);
      const moves = leaving.flatMap(fly);
      second = setTimeout(() => {
        setNow(Date.now());
        // Undo the collapse once React has hidden the row.
        requestAnimationFrame(() => requestAnimationFrame(() => moves.forEach((m) => m.cancel())));
      }, moves.length ? 650 : 0);
    }, Math.max(0, next - Date.now()));
    return () => {
      clearTimeout(first);
      clearTimeout(second);
    };
  }, [next]);

  return (
    <>
      {gone.length > 0 && <style>{`${gone.map((t) => rowOf(t.id)).join(",")}{display:none!important}`}</style>}
      {latest && (
        <div className={s.toast} role="status">
          <p>
            <b>{latest.title}</b>
            {waiting.length > 1 && ` +${waiting.length - 1} more`} will move to History.
          </p>
          <button type="button" onClick={() => restoreTask(before.current.get(latest.id) ?? { ...latest, done: false, doneOn: null })}>
            Undo
          </button>
          <i key={`${latest.id}-${latest.doneAt}`} />
        </div>
      )}
    </>
  );
}

// Sends a small copy of the task to the History button and closes the gap it leaves.
function fly(task) {
  const row = document.querySelector(rowOf(task.id));
  const target = document.querySelector('button[aria-label="History"]');
  if (!row || !target || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return [];

  const from = row.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const ghost = document.createElement("div");
  ghost.className = s.ghost;
  ghost.textContent = `✓ ${task.title}`;
  ghost.style.left = `${from.left}px`;
  ghost.style.top = `${from.top}px`;
  row.closest("article").appendChild(ghost);

  const x = to.left + to.width / 2 - from.left - ghost.offsetWidth / 2;
  const y = to.top + to.height / 2 - from.top - ghost.offsetHeight / 2;
  ghost.animate(
    [
      { transform: "none", opacity: 1 },
      { transform: `translate(${x * 0.5}px, ${y * 0.5 - 40}px) scale(0.8)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${x}px, ${y}px) scale(0.1)`, opacity: 0.2 },
    ],
    { duration: 800, easing: "ease-in-out" },
  ).onfinish = () => {
    ghost.remove();
    target.animate([{ transform: "scale(1)" }, { transform: "scale(1.35)" }, { transform: "scale(1)" }], 350);
  };

  // The rows below slide up into the empty space.
  row.style.overflow = "hidden";
  const collapse = row.animate(
    [
      { height: `${from.height}px`, minHeight: 0, opacity: 0.4 },
      { height: "0px", minHeight: 0, opacity: 0, paddingTop: 0, paddingBottom: 0, marginBottom: "-4px" },
    ],
    { duration: 600, easing: "ease-in-out", fill: "forwards" },
  );
  return [collapse];
}