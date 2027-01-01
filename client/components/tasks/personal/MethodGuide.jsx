import { techniques } from "../techniques";
import s from "../../Daymark.module.css";

// A short "how it works" for each technique.
const steps = {
  eisenhower: ["Urgent & important: do it now.", "Important, not urgent: schedule it.", "Urgent, unimportant: delegate it.", "Neither: drop it."],
  frog: ["Pick your hardest important task: the frog.", "Finish it before anything else.", "Then move on to the rest."],
  ivylee: ["Each evening, list up to six tasks.", "Rank them by importance.", "Work one at a time, from the top.", "Unfinished ones move to tomorrow."],
  waterfall: ["Plan all the steps first.", "Finish each step before the next.", "Best when needs won't change."],
  scrum: ["Keep a backlog of everything to do.", "Pick some for a short sprint.", "Review, then plan the next sprint."],
  apf: ["Set the goal and a first scope.", "Work in short cycles.", "Revise the scope after each one."],
  cpm: ["List steps, durations and dependencies.", "Find the longest chain of steps.", "Don't let that chain slip."],
  kanban: ["Move work from waiting to doing to done.", "Limit how much is in progress.", "Finish before you start more."],
  preventive: ["Set how often it needs service.", "Do it on schedule, even if it works."],
  condition: ["Check the condition regularly.", "Act when you see signs of wear."],
  corrective: ["Note what broke.", "Rank it by urgency.", "Repair it and test it."],
};

export default function MethodGuide({ space, technique }) {
  const method = techniques[space].find((t) => t.id === technique);
  return (
    <aside className={s.guide}>
      <h3>How {method.name} works</h3>
      <ol>
        {steps[technique].map((step) => <li key={step}>{step}</li>)}
      </ol>
    </aside>
  );
}