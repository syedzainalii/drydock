"use client";

import { EisenhowerTask } from "./EisenhowerSpace";
import { FrogTask } from "./FrogSpace";
import { IvyTask } from "./IvySpace";
import { cameFrom, inMethod } from "./methodKit";

const pages = { eisenhower: EisenhowerTask, frog: FrogTask, ivylee: IvyTask };

// Each method has its own task page.
export default function TaskDetail(props) {
  const { task } = props;
  const from = cameFrom();
  const method = from && inMethod(from, task) ? from : task.technique;
  const Page = pages[method] ?? EisenhowerTask;
  return <Page {...props} />;
}