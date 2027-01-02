"use client";

import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Header } from "../../shared";
import { techniques } from "../techniques";
import { EisenhowerSpace } from "./EisenhowerSpace";
import { FrogSpace } from "./FrogSpace";
import { IvySpace } from "./IvySpace";
import { cameFrom } from "./methodKit";
import w from "./Workspace.module.css";

const spaces = { eisenhower: EisenhowerSpace, frog: FrogSpace, ivylee: IvySpace };

export default function MethodWorkspace({ method: first, start, data, close }) {
  const [method, setMethod] = useState(spaces[first] ? first : "");
  const [section, setSection] = useState(start || "overview");
  const [preset, setPreset] = useState("");

  useEffect(() => { cameFrom(method); }, [method]);

  // The address remembers the section, so Back from a task returns to it.
  const show = (m, s) => {
    setMethod(m);
    setSection(s);
    window.history.replaceState(window.history.state, "", `#method-${m}-${s}`);
    window.scrollTo(0, 0);
  };
  const go = (id) => { setPreset(""); show(method, id); };
  const addFrom = (value) => { setPreset(typeof value === "string" ? value : ""); show(method, "add"); };

  // "New task" from the overview first asks which method.
  if (!method) {
    return (
      <div className={w.page}>
        <Header eyebrow="New task" title="How will you tackle it?">
          <button type="button" className={w.ghost} onClick={close}><ArrowLeft size={16} /> Back</button>
        </Header>
        <div className={w.pick}>
          {techniques.personal.map((t) => (
            <button key={t.id} type="button" onClick={() => show(t.id, "add")}><b>{t.name}</b><small>{t.hint}</small></button>
          ))}
        </div>
      </div>
    );
  }

  const Space = spaces[method];
  return <Space data={data} section={section} preset={preset} go={go} addFrom={addFrom} close={close} />;
}