
"use client";

import { useEffect, useRef, useState } from "react";
import { Check, X, RotateCcw } from "lucide-react";
import { fromKey, shift, useTaskHabit } from "../TaskHabitContext";
import { techniqueName } from "./techniques";
import s from "../Daymark.module.css";

const labels = {
  personal: "Personal",
  project: "Project",
  maintenance: "Maintenance",
};

export default function HistoryPanel({ entries, today, onClose }) {
  const [filter, setFilter] = useState("all");
  const dialog = useRef(null);

  const { restoreTask } = useTaskHabit();

  useEffect(() => {
    if (!dialog.current?.open) {
      dialog.current?.showModal();
    }
  }, []);

  const spaceOf = (e) => e.space ?? "personal";

  const shown = entries.filter(
    (e) => filter === "all" || spaceOf(e) === filter
  );

  const days = [...new Set(shown.map((e) => e.day))]
    .sort()
    .reverse();

  const dayName = (day) => {
    if (day === today) return "Today";
    if (day === shift(today, -1)) return "Yesterday";

    return fromKey(day).toLocaleDateString(undefined, {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const handleRestore = (entry) => {
    restoreTask(entry);
  };

  return (
    <dialog
      ref={dialog}
      className={s.history}
      aria-labelledby="history-title"
      onClose={onClose}
      onClick={(e) =>
        e.target === dialog.current && dialog.current.close()
      }
    >
      <div className={s.historyBody}>
        <header>
          <h2 id="history-title">History</h2>

          <button
            type="button"
            aria-label="Close history"
            onClick={() => dialog.current.close()}
          >
            <X size={20} />
          </button>
        </header>

        <div className={s.historyFilters}>
          {[["all", "All"], ...Object.entries(labels)].map(
            ([id, name]) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                onClick={() => setFilter(id)}
              >
                {name}
                <small>
                  {
                    entries.filter(
                      (e) => id === "all" || spaceOf(e) === id
                    ).length
                  }
                </small>
              </button>
            )
          )}
        </div>

        {!shown.length && (
          <p className={s.historyEmpty}>
            No completed tasks here yet.
          </p>
        )}

        {days.map((day) => (
          <section key={day}>
            <h3>{dayName(day)}</h3>

            <ul>
              {shown
                .filter((e) => e.day === day)
                .map((e) => (
                  <li
                    key={e.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                    }}
                  >
                    <Check
                      size={18}
                      strokeWidth={3}
                      aria-hidden="true"
                      style={{
                        flexShrink: 0,
                        color: "var(--success, #22c55e)",
                      }}
                    />

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <b>
                        {e.big ? "🐸 " : ""}
                        {e.title}
                      </b>

                      <p>
                        <span data-space={spaceOf(e)}>
                          {labels[spaceOf(e)]}
                        </span>

                        {e.category && (
                          <span>{e.category}</span>
                        )}

                        {e.technique && (
                          <span>
                            {techniqueName({
                              space: spaceOf(e),
                              technique: e.technique,
                            })}
                          </span>
                        )}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRestore(e)}
                      title="Restore task"
                      aria-label={`Restore ${e.title}`}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                        flexShrink: 0,
                        padding: "7px 10px",
                        borderRadius: "8px",
                        border: "1px solid var(--border, #d1d5db)",
                        background: "transparent",
                        cursor: "pointer",
                        fontSize: "12px",
                      }}
                    >
                      <RotateCcw size={14} />
                      Restore
                    </button>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </dialog>
  );
}
