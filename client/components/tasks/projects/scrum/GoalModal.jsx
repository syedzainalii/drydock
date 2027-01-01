"use client";

import { useState } from "react";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import Modal from "../../../common/Modal";
import s from "./GoalModal.module.css";

const uid = () => `goal-${Math.random().toString(36).slice(2, 9)}`;

export default function GoalModal({ plan, onClose, onSave }) {
  const [goals, setGoals] = useState(() => (plan.goals ?? []).map((goal) => ({ ...goal })));
  const [text, setText] = useState("");
  const [editing, setEditing] = useState(null);
  const [editText, setEditText] = useState("");
  const commit = (next) => {
    setGoals(next);
    onSave({ goals: next, goal: next.map((goal) => goal.text).join("; ") });
  };
  const add = (e) => {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    commit([...goals, { id: uid(), text: value, done: false }]);
    setText("");
  };
  const edit = (goal) => { setEditing(goal.id); setEditText(goal.text); };
  const saveEdit = (id) => {
    const value = editText.trim();
    if (!value) return;
    commit(goals.map((goal) => (goal.id === id ? { ...goal, text: value } : goal)));
    setEditing(null);
  };
  return (
    <Modal title="Sprint goals" onClose={onClose}>
      <div className={s.goalModal}>
        <form onSubmit={add} className={s.add}>
          <label>New goal<input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add one goal" /></label>
          <button type="submit"><Plus size={16} /> Add goal</button>
        </form>
        <div className={s.list}>
          {goals.map((goal) => (
            <div key={goal.id} className={s.row} data-done={goal.done}>
              <button type="button" aria-label={goal.done ? `Reopen ${goal.text}` : `Complete ${goal.text}`} onClick={() => commit(goals.map((x) => (x.id === goal.id ? { ...x, done: !x.done } : x)))}>
                {goal.done && <Check size={15} />}
              </button>
              {editing === goal.id ? (
                <input value={editText} onChange={(e) => setEditText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && saveEdit(goal.id)} />
              ) : <span>{goal.text}</span>}
              {editing === goal.id
                ? <button type="button" aria-label="Save goal" onClick={() => saveEdit(goal.id)}><Check size={15} /></button>
                : <button type="button" aria-label={`Edit ${goal.text}`} onClick={() => edit(goal)}><Pencil size={15} /></button>}
              <button type="button" aria-label={`Delete ${goal.text}`} onClick={() => commit(goals.filter((x) => x.id !== goal.id))}><Trash2 size={15} /></button>
            </div>
          ))}
          {!goals.length && <p>No goals added yet.</p>}
        </div>
      </div>
    </Modal>
  );
}
