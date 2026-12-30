# Drydock / Daymark Project Overview

## Purpose

Drydock is the working name for the website currently implemented as **Daymark**. Its purpose is to help a person organize daily life as a calm, visual voyage:

- **Tasks** become stops, departures, and work to complete.
- **Habits** become repeatable routines to maintain.
- **Focus sessions** become protected time to work on one important thing.
- **Projects** become structured journeys with an outcome, plan, timeline, team, risks, and method-specific controls.
- **Maintenance work** becomes scheduled or condition-based care.

The interface uses a sea-and-sky theme with dawn, day, dusk, and night states. The visual style is intentional: the website should feel reflective and organized rather than like a dense productivity dashboard.

## What the website currently does

### Harbour / overview

The home page is the harbour. It gives a time-aware greeting and summarizes the user's current tasks, habits, focus state, and overall activity. The sky changes with the viewer's clock, and the scene includes moving water, an orb, stars, and voyage-related artwork.

### Tasks / todo

The task area supports three main spaces:

- **Personal tasks**: everyday work and personal priorities.
- **Projects**: larger outcomes that require planning and coordination.
- **Maintenance**: recurring or corrective work that keeps something functioning.

Personal tasks can use different techniques:

- Eisenhower matrix for urgent/important sorting.
- Eat the Frog for doing the hardest important task first.
- Ivy Lee for ranking a small daily list.

Projects can use:

- Waterfall
- Scrum
- Adaptive Project Framework (APF)
- Critical Path
- Kanban

Maintenance tasks can use preventive, condition-based, or corrective approaches.

The task UI includes task detail editing, subtasks, categories, history, methods, and space-specific views. A task can be marked complete, moved through the current workflow, and reviewed from history.

### Project workspace

The tagged [ProjectWorkspace.jsx](client/components/tasks/ProjectWorkspace.jsx) component is the current project detail workspace. It opens a selected project and provides tabs for:

- Overview
- Method
- Plan
- Timeline
- Team
- Risks
- RACI
- Notes

The overview shows status, priority, visibility, project type, desired outcome, success criteria, schedule, budget/capacity, constraints, and owner.

The method tab changes according to the selected project technique:

- Waterfall displays phase-gated delivery, approvals, change control, and release target.
- Scrum displays sprint goal, sprint length, product owner, Scrum master, definition of done, and plan items.
- APF displays hypothesis, experiment, learning goal, decision gate, and cycle length.
- Critical Path displays deadline, float/buffer, critical milestone, schedule basis, dependencies, and a dependency timeline.
- Kanban displays WIP limit, cycle-time goal, review cadence, flow columns, and bottlenecks.

The plan tab lets the user add and complete plan items. Timeline, team, risks, RACI, and notes provide supporting project information. The RACI table is initially generated from owner, team, stakeholders, and visibility values.

This workspace is currently a front-end implementation. It reads project data supplied by the task context and updates subtasks through the context's data functions. It does not yet provide a server-side project database or collaboration service.

### Habits

The habits page supports recurring routines, streaks, completion history, and habit-specific scheduling. Habit data is stored locally in the browser.

### Focus

The focus page provides a timer and focus-session workflow. A task can be selected for focus, and the timer state is saved locally so the current focus session can survive a page reload.

### Cove

The cove page provides a separate personal/reflective area connected to the same application state. It is currently part of the visual and navigation experience alongside the task, habit, and focus pages.

## Current implementation state

The application is a Next.js App Router project in `client/`. It uses React client components and a shared `TaskHabitProvider` for application state.

Current work is focused on:

- Expanding project work from a task card into a complete project workspace.
- Supporting method-specific project views rather than using one generic project form.
- Keeping task, project, maintenance, habit, focus, and history behavior connected through shared browser state.
- Maintaining a calm sea-voyage visual language across desktop and mobile layouts.
- Refining CSS and responsive behavior, including the large shared `Daymark.module.css` stylesheet.

The project workspace is one of the active development areas. It already contains the overview, method, plan, timeline, team, risks, RACI, and notes surfaces, but it currently relies on setup fields and browser data rather than a backend.

## Data and persistence

The application currently stores user data in browser `localStorage`. The shared context persists data such as:

- Tasks
- Habits
- Categories
- Completion/history log
- Focus timer state

The local storage keys are prefixed with `daymark-`.

This means:

- Data stays on the current browser/profile.
- Data is not automatically synchronized across devices.
- Clearing browser storage removes the saved application data.
- There is no account, authentication, server database, or cross-user collaboration yet.

## Architecture

- `client/app/` contains the Next.js routes:
  - `/` harbour overview
  - `/todo` tasks
  - `/habit` habits
  - `/focus` focus timer
  - `/cove` cove
- `client/components/TaskHabitDashboard.jsx` chooses the active page/view and provides the main navigation dock.
- `client/components/TaskHabitContext.jsx` owns shared application state and browser persistence.
- `client/components/tasks/` contains task spaces, project workspace, project goals, maintenance workspace, boards, history, methods, and task detail components.
- `client/components/Daymark.module.css` contains the shared visual styles for the application.
- `client/components/shared.jsx` contains shared UI pieces such as headers and portholes.
- `client/components/tasks/techniques.js` defines available task/project/maintenance methods.

## Current limitations

- No server-side database.
- No authentication or accounts.
- No cloud sync or multi-device access.
- No real-time team collaboration.
- No external calendar, notification, or project-management integrations.
- Project RACI and method views are front-end presentations generated from setup fields.
- Project workspace changes are currently local to the browser state.

## Running the website

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:3000`.

For a production build:

```bash
cd client
npm run build
```
