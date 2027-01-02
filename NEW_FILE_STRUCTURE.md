# Drydock New File Structure

This document describes the reorganized source layout currently used by the Drydock/Daymark project.

Generated folders such as `client/node_modules/`, `client/.next/`, and `client/out/` are intentionally omitted.

## Repository overview

```text
drydock/
├── client/
├── server/
├── .gitignore
├── README.md
├── PROJECT_OVERVIEW.md
└── NEW_FILE_STRUCTURE.md
```

- `client/` contains the Next.js frontend.
- `server/` is reserved for future backend/API code.
- `PROJECT_OVERVIEW.md` describes the application, features, architecture, and current limitations.
- `NEW_FILE_STRUCTURE.md` documents the reorganized source layout.

## Frontend structure

```text
client/
├── app/
│   ├── cove/page.js
│   ├── favicon_io/
│   ├── focus/page.js
│   ├── habit/page.js
│   ├── todo/page.js
│   ├── layout.jsx
│   └── page.js
├── components/
│   ├── common/
│   │   ├── Modal.jsx
│   │   ├── SideRail.jsx
│   │   └── SideRail.module.css
│   ├── tasks/
│   │   ├── maintenance/
│   │   │   ├── MaintenanceOverview.jsx
│   │   │   ├── MaintenanceSetup.jsx
│   │   │   ├── MaintenanceTasks.jsx
│   │   │   └── MaintenanceWorkspace.jsx
│   │   ├── personal/
│   │   │   ├── Constellation.jsx
│   │   │   ├── EisenhowerBoard.jsx
│   │   │   ├── FrogPond.jsx
│   │   │   ├── IvyBoard.jsx
│   │   │   ├── MethodGuide.jsx
│   │   │   ├── PersonalOverview.jsx
│   │   │   ├── PersonalTasks.jsx
│   │   │   ├── SubtaskEditor.jsx
│   │   │   ├── TaskDetail.jsx
│   │   │   └── TaskSpace.jsx
│   │   ├── projects/
│   │   │   ├── overview/
│   │   │   │   └── ProjectChart.jsx
│   │   │   ├── scrum/
│   │   │   │   ├── GoalModal.jsx
│   │   │   │   ├── ScrumRegatta.jsx
│   │   │   │   ├── SprintHeader.jsx
│   │   │   │   ├── SprintPlanner.jsx
│   │   │   │   └── SprintTimeline.jsx
│   │   │   ├── sections/
│   │   │   │   ├── ProjectTabs.jsx
│   │   │   │   ├── RiskRegister.jsx
│   │   │   │   └── TeamRaci.jsx
│   │   │   ├── shared/
│   │   │   │   ├── choiceUtils.js
│   │   │   │   ├── objectiveUtils.js
│   │   │   │   ├── ObjectiveModal.jsx
│   │   │   │   ├── PeopleEditor.jsx
│   │   │   │   ├── peopleUtils.js
│   │   │   │   ├── planUtils.js
│   │   │   │   └── projectUtils.js
│   │   │   ├── waterfall/
│   │   │   │   └── WaterfallPassage.jsx
│   │   │   ├── ProjectForm.jsx
│   │   │   ├── ProjectGoals.jsx
│   │   │   ├── ProjectGoals.module.css
│   │   │   └── ProjectWorkspace.jsx
│   │   ├── Departures.jsx
│   │   ├── HistoryPanel.jsx
│   │   ├── TaskPorts.jsx
│   │   ├── previewColors.js
│   │   └── techniques.js
│   ├── Daymark.module.css
│   ├── Skeleton.jsx
│   ├── SkySwitch.jsx
│   ├── TaskHabitContext.jsx
│   ├── TaskHabitDashboard.jsx
│   ├── TimePicker.jsx
│   └── shared.jsx
├── public/
├── next.config.ts
├── package.json
├── package-lock.json
├── tsconfig.json
└── next-env.d.ts
```

## Folder responsibilities

### `client/app/`

Contains Next.js App Router routes and layouts.

- `page.js` is the harbour/overview route.
- `todo/page.js` is the task route.
- `habit/page.js` is the habit route.
- `focus/page.js` is the focus route.
- `cove/page.js` is the cove route.
- `layout.jsx` provides the root application layout.

### `client/components/common/`

Contains reusable application-level UI that is not specific to tasks or projects.

- `Modal.jsx` provides modal UI.
- `SideRail.jsx` and `SideRail.module.css` provide the reusable side rail.

### `client/components/tasks/`

Contains task-domain components and task-space behavior.

- `Departures.jsx`, `HistoryPanel.jsx`, and `TaskPorts.jsx` provide task navigation/history/port views.
- `techniques.js` defines available task, project, and maintenance methods.
- `previewColors.js` contains task/project preview color helpers.

### `client/components/tasks/personal/`

Contains personal task views and personal task techniques.

- `PersonalTasks.jsx` and `PersonalOverview.jsx` provide the personal task workspace.
- `EisenhowerBoard.jsx`, `FrogPond.jsx`, `IvyBoard.jsx`, and `Constellation.jsx` provide technique-specific views.
- `TaskDetail.jsx`, `TaskSpace.jsx`, and `SubtaskEditor.jsx` handle task detail and editing.
- `MethodGuide.jsx` explains available methods.

### `client/components/tasks/maintenance/`

Contains maintenance-specific setup, overview, task, and workspace components.

### `client/components/tasks/projects/`

Contains project workspace components, project setup, project views, and project utilities.

Project-level files remain at the root of this folder:

- `ProjectForm.jsx` handles project setup/editing.
- `ProjectGoals.jsx` handles project goals.
- `ProjectWorkspace.jsx` is the main project detail workspace.
- `ProjectGoals.module.css` contains goal-specific styles.

### `client/components/tasks/projects/overview/`

Contains overview-specific project presentation components.

- `ProjectChart.jsx` renders project overview/chart information.

### `client/components/tasks/projects/scrum/`

Contains Scrum-specific project components.

- `ScrumRegatta.jsx` provides the Scrum workspace.
- `SprintHeader.jsx`, `SprintPlanner.jsx`, and `SprintTimeline.jsx` handle sprint display/planning.
- `GoalModal.jsx` edits sprint/project goals.

### `client/components/tasks/projects/sections/`

Contains project workspace sections that are shared across project methods.

- `ProjectTabs.jsx` provides plan, timeline, and notes tabs.
- `RiskRegister.jsx` provides the risk register.
- `TeamRaci.jsx` provides team and RACI views.

### `client/components/tasks/projects/shared/`

Contains project utilities that are reused by multiple project components.

- `projectUtils.js` normalizes project data and supplies method defaults.
- `peopleUtils.js` manages people sections and legacy people data.
- `choiceUtils.js`, `objectiveUtils.js`, and `planUtils.js` handle specific reusable project behavior.

### `client/components/tasks/projects/waterfall/`

Contains Waterfall-specific project components.

- `WaterfallPassage.jsx` renders the Waterfall method workspace.

## Shared frontend files

The following files remain at `client/components/` because they provide application-wide state or navigation:

- `TaskHabitContext.jsx` owns shared application state and browser persistence.
- `TaskHabitDashboard.jsx` selects the active page/view and provides main navigation.
- `shared.jsx` contains shared UI pieces.
- `Daymark.module.css` contains shared application styles.
- `Skeleton.jsx`, `SkySwitch.jsx`, and `TimePicker.jsx` provide shared visual/control components.

## Server area

`server/` currently exists as a reserved backend area. It is empty in the current repository and should be used for future API, database, authentication, or server-side application code.

## Organization rules

1. Route files belong in `client/app/`.
2. Reusable UI with no task/project domain behavior belongs in `client/components/common/`.
3. Task-domain components belong under `client/components/tasks/`.
4. A task space belongs in its own folder:
   - `personal/`
   - `projects/`
   - `maintenance/`
5. Method-specific project components belong in method folders such as `scrum/` and `waterfall/`.
6. Project sections shared across methods belong in `projects/sections/`.
7. Project helpers and normalization utilities belong in `projects/shared/`.
8. Application-wide state/navigation remains at `client/components/`.
9. Generated output and dependencies (`node_modules`, `.next`, `out`) should not be committed or documented as source structure.
