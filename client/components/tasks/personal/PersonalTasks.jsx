"use client";

import { useEffect } from "react";
import { markOpened } from "../../shared";
import { cameFrom } from "./methodKit";
import PersonalOverview from "./PersonalOverview";

// Each method has its own screen, kept in the address so Back works.
const openMethod = (id) => {
  markOpened();
  window.location.hash = `method-${id}`;
};

export default function PersonalTasks({ data }) {
  useEffect(() => { cameFrom(""); }, []);
  return <PersonalOverview data={data} onOpen={openMethod} onNew={() => openMethod("choose")} />;
}