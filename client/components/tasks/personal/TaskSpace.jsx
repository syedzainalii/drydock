"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { Header, markOpened } from "../../shared";
import { DEFAULT_QUADRANT, IVY_LIMIT, ivyLists, quadrants, techniqueName, techniques } from "../techniques";
import { shift } from "../../TaskHabitContext";
import MethodGuide from "./MethodGuide";
import TimePicker from "../../TimePicker";
import s from "../../Daymark.module.css";


// The parts every category shares: technique picker, add form, tags and list.
// Each category file passes its own wording and its own card design.
export default function TaskSpace({ space, data, title, eyebrow, placeholder, emptyText, listClass, renderCard, allowRaci, boards }) {
  const { categories: tags, addTask, addCategory, deleteCategory } = data;
  const list = techniques[space];
  const storageKey = `daymark-technique-${space}`;
  const [technique, setTechnique] = useState(list[0].id);
  const [name, setName] = useState("");
  const [time, setTime] = useState("");
  const [tag, setTag] = useState(tags[0]);
  const [raci, setRaci] = useState(false);
  const [filter, setFilter] = useState("All");
  const [newTag, setNewTag] = useState(null);
  const [quadrant, setQuadrant] = useState(DEFAULT_QUADRANT);
  const [due, setDue] = useState("");
  const [isFrog, setIsFrog] = useState(false);
  const [listDay, setListDay] = useState("today"); // Ivy Lee: today, tomorrow or waiting
  const nameInput = useRef(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (list.some((t) => t.id === saved)) setTechnique(saved);
    } catch {
      // Use the first technique.
    }
  }, [storageKey, list]);

  const pick = (id) => {
    setTechnique(id);
    try {
      localStorage.setItem(storageKey, id);
    } catch {
      // The choice still works for this visit.
    }
  };

  const chosenTag = tags.includes(tag) ? tag : tags[0];
  const mine = data.tasks.filter((t) => t.space === space);
  const visible = filter === "All" ? mine : mine.filter((t) => t.category === filter);

  // Some techniques have their own board instead of the card list.
  const Board = boards?.[technique];

  const addTo = (id) => {
    if (technique === "frog") setIsFrog(true);
    else if (technique === "ivylee") setListDay(id);
    else setQuadrant(id);
    nameInput.current.focus({ preventScroll: true });
    nameInput.current.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  // The date a new Ivy Lee task belongs to, or nothing if it should wait.
  const ivyDate = () => {
    if (listDay === "waiting") return null;
    const lists = ivyLists(mine, data.today);
    const used = listDay === "today" ? lists.today.length : lists.carried + lists.tomorrow.length;
    if (used >= IVY_LIMIT) return null;
    return listDay === "today" ? data.today : shift(data.today, 1);
  };

  const submit = (event) => {
    event.preventDefault();
    if (!name.trim()) return;
    addTask({
      title: name, category: chosenTag, time, space, technique, raci,
      ...(Board && { due }),
      ...(technique === "eisenhower" && { quadrant }),
      ...(Board && { big: isFrog }),
      ...(technique === "ivylee" && { ivyDay: ivyDate() }),
    });
    setName("");
    setTime("");
    setDue("");
    setIsFrog(false);
    setFilter("All");
  };

  const submitTag = (event) => {
    event.preventDefault();
    const added = addCategory(newTag);
    if (added) setTag(added);
    setNewTag(null);
  };

  const removeTag = () => {
    if (!window.confirm(`Delete the "${filter}" tag? Its tasks get another tag.`)) return;
    deleteCategory(filter);
    setFilter("All");
  };

  return (
    <>
      <Header eyebrow={eyebrow} title={title} />

      <div className={s.techniques} role="radiogroup" aria-label="Technique">
        {list.map((t) => (
          <button key={t.id} type="button" role="radio" aria-checked={technique === t.id} onClick={() => pick(t.id)}>
            {t.name}
          </button>
        ))}
      </div>
      <p className={s.hint}>{list.find((t) => t.id === technique).hint}</p>

      {(() => {
        const form = (
          <form onSubmit={submit} className={`${s.glass} ${s.form} ${Board ? s.boardForm : ""}`}>
            <input ref={nameInput} className={s.full} aria-label="Task name" placeholder={placeholder} value={name} onChange={(e) => setName(e.target.value)} />
            <select aria-label="Tag" value={chosenTag} onChange={(e) => setTag(e.target.value)}>
              {tags.map((c) => <option key={c}>{c}</option>)}
            </select>
            <TimePicker value={time} onChange={setTime} />
            {technique === "eisenhower" && Board && (
              <select aria-label="Board" value={quadrant} onChange={(e) => setQuadrant(e.target.value)}>
                {quadrants.map((q) => <option key={q.id} value={q.id}>{q.numeral}. {q.name}</option>)}
              </select>
            )}
            {technique === "ivylee" && Board && (
              <select className={s.full} aria-label="Ivy Lee list" value={listDay} onChange={(e) => setListDay(e.target.value)}>
                <option value="today">Add to today&apos;s six</option>
                <option value="tomorrow">Add to tomorrow&apos;s six</option>
                <option value="waiting">Keep it waiting</option>
              </select>
            )}
            {Board && (
              <label className={`${s.full} ${s.check}`}>
                <input type="checkbox" checked={isFrog} onChange={(e) => setIsFrog(e.target.checked)} /> Eat the frog: make this today&apos;s frog 🐸
              </label>
            )}
            {Board && <input aria-label="Due date (optional)" type="date" value={due} onChange={(e) => setDue(e.target.value)} />}
            <button type="submit" className={s.primary}><Plus size={18} /> Add</button>
            {allowRaci && (
              <label className={`${s.full} ${s.check}`}>
                <input type="checkbox" checked={raci} onChange={(e) => setRaci(e.target.checked)} /> Team project (add a RACI chart)
              </label>
            )}
          </form>
        );
        const tagRow = (
          <>
            <div className={s.chips}>
              {["All", ...tags].map((c) => (
                <button key={c} type="button" aria-pressed={filter === c} onClick={() => setFilter(c)}>{c}</button>
              ))}
              {newTag === null ? (
                <button type="button" className={s.dashed} onClick={() => setNewTag("")}><Plus size={14} /> Tag</button>
              ) : (
                <form onSubmit={submitTag} className={s.inline}>
                  <input autoFocus aria-label="Tag name" placeholder="Tag name" maxLength={24} value={newTag} onChange={(e) => setNewTag(e.target.value)} />
                  <button type="submit" aria-label="Save tag"><Check size={16} /></button>
                  <button type="button" aria-label="Cancel" onClick={() => setNewTag(null)}><X size={16} /></button>
                </form>
              )}
            </div>
            {filter !== "All" && tags.length > 1 && (
              <button type="button" className={s.link} onClick={removeTag}>Delete “{filter}” tag</button>
            )}
          </>
        );
        return Board ? (
          <>
            {tagRow}
            <div className={s.boardLayout}>
              <Board tasks={visible} all={mine} listDay={listDay} onListDay={setListDay} onIvy={data.setIvyList} today={data.today} onToggle={data.toggleTask} onMove={data.moveTask} onFrog={data.setFrog} onToggleStep={data.toggleSubtask} onAdd={addTo} />
              <div className={s.side}>
                {form}
                <MethodGuide space={space} technique={technique} />
              </div>
            </div>
          </>
        ) : (
          <>
            {form}
            <MethodGuide space={space} technique={technique} />
            {tagRow}
            <ul className={listClass}>
              {visible.map((t) => (
                <li key={t.id}>
                  <a href={`#${t.id}`} onClick={markOpened} data-done={t.done}>
                    {renderCard(t, {
                      done: t.subtasks.filter((x) => x.done).length,
                      total: t.subtasks.length,
                      method: techniqueName(t),
                    })}
                  </a>
                </li>
              ))}
            </ul>
            {!visible.length && <p className={s.empty}>{emptyText}</p>}
          </>
        );
      })()}
    </>
  );
}