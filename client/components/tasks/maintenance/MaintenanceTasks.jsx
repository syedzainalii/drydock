"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { CalendarDays, CirclePlus, Gauge, ShieldAlert, Wrench } from "lucide-react";
import { Header, markOpened } from "../../shared";
import { techniques } from "../techniques";
import s from "../../Daymark.module.css";
import MaintenanceOverview from "./MaintenanceOverview";

const methods = techniques.maintenance;
const MaintenanceSetup = dynamic(() => import("./MaintenanceSetup"), { ssr: false });

export default function MaintenanceTasks({ data }) {
  const [setup, setSetup] = useState(false);
  const create = (record) => {
    data.addTask({
      title: record.title, category: record.assetType, time: "Anytime", space: "maintenance",
      technique: record.method, raci: Boolean(record.technician), ...record,
    });
    setSetup(false);
  };
  return <><MaintenanceOverview data={data} onNew={() => setSetup(true)} />{setup && <MaintenanceSetup onClose={() => setSetup(false)} onCreate={create} />}</>;
}
