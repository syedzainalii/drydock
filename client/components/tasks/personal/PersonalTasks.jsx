"use client";

import { markOpened } from "../../shared";
import PersonalOverview from "./PersonalOverview";

// Each method has its own screen, kept in the address so Back works.
const openMethod = (id, section) => {
  markOpened();
  window.location.hash = `method-${id}${section ? `-${section}` : ""}`;
};

export default function PersonalTasks({ data }) {
  return <PersonalOverview data={data} onOpen={openMethod} onNew={() => openMethod("eisenhower", "add")} />;
}