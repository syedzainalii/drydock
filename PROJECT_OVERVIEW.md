# Drydock Project Overview

## What this project is

Drydock is a browser-based productivity app that presents tasks, habits, focus sessions, and progress as a sea voyage. The app is also internally branded as **Daymark**: the package is named `daymark`, the browser storage keys begin with `daymark-`, and the client README uses the title “Daymark.” The visible metadata and current project folder use “Drydock.”

The main idea is to make daily planning feel like navigating a ship:

- Tasks are stops on a voyage.
- Habits are lighthouse lights.
- Focus sessions are voyages under way.
- Completed work earns miles.
- Miles unlock ships and islands.
- The sky changes with the local time, with a manual sky selector.

The app is designed for a single user and does not currently use a backend.

## Repository layout

```text
drydock/
├── client/                 # Complete Next.js application
│   ├── app/                # App Router pages and root layout
│   ├── components/         # Shared UI and application state
│   │   └── tasks/          # Task spaces, boards, and task details
│   ├── public/             # Static public assets
│   ├── out/                # Previously generated static export
│   ├── package.json        # Client scripts and dependencies
│   └── next.config.ts      # Static export configuration
├── server/                 # Empty directory; no server is currently implemented
└── README.md               # Minimal root README
```

The actual application lives under `client/`. The root `server/` directory currently contains no files.

## Technology

- **Next.js 16 App Router**
- **React 19**
- **JavaScript and JSX** for application components
- **TypeScript** configuration for Next.js and type-aware tooling
- **CSS Modules** in `client/components/Daymark.module.css`
- **Global CSS** in `client/app/globals.css`
- **Lucide React** for icons
- **Fontsource** for Outfit and Ovo fonts
- **Local Storage** for persistence
- **Static export** through `next.config.ts`

The project uses `"use client"` for interactive components. The root layout is a server component that wraps the app in the client-side `TaskHabitProvider`.

## Pages and user flow

The app has five routes, all rendered through `TaskHabitDashboard`:

| Route | View | Purpose |
| --- | --- | --- |
| `/` | Harbour / Overview | Today’s tasks and habits, daily progress, greeting, and voyage route |
| `/todo` | Tasks | Create and manage personal tasks, project goals, and maintenance tasks |
| `/habit` | Habits | Add habits, mark daily check-ins, view streaks, and inspect a calendar history |
| `/focus` | Focus Voyage | Run a 15, 25, or 45-minute focus timer for a task or open sea |
| `/cove` | Trophy Cove | View miles, ship level, islands, seven-day statistics, and strongest habit |

The bottom dock navigation links all five routes.

## Main application components

### `TaskHabitProvider`

`client/components/TaskHabitContext.jsx` is the central application state and action layer.

It owns:

- Tasks
- Habits
- Categories/tags
- Today’s local calendar key
- Focus timer
- Focus arrival/finished-session state
- Daily task/focus log
- Miles/progress calculations

It also exposes actions through context:

- Add, complete, delete, and move tasks
- Add and toggle subtasks
- Mark a task as the daily “big catch”
- Add, toggle, and delete habits
- Add and delete categories/tags
- Start and stop focus timers

The provider loads saved data on mount, upgrades older saved task/habit formats, and writes changes to browser local storage. It uses local calendar dates rather than UTC so the day changes at the viewer’s midnight.

### `TaskHabitDashboard`

`client/components/TaskHabitDashboard.jsx` chooses which page view to render based on the `view` prop. It also contains the page-specific UI for:

- Harbour overview
- Habits
- Focus timer
- Trophy Cove
- The animated scene, sky, navigation, celebration, and lighthouse visuals

### Task system

The task system is divided into three task spaces:

1. **Personal Tasks** — personal work and daily life
2. **Project Goals** — larger projects and milestones
3. **Maintenance** — preventative, condition-based, and corrective care

The task chooser is implemented by `TaskPorts.jsx`. It remembers the selected space in local storage.

`TaskSpace.jsx` is a shared task-space form/list component. It supports:

- A technique selector
- Task title, category/tag, time, and optional due date
- Technique-specific controls
- Category/tag filtering and creation
- Technique-specific board rendering
- Task cards and empty states

The techniques are defined in `components/tasks/techniques.js`:

- Personal: Eisenhower, Eat the Frog, and Ivy Lee
- Project: Waterfall, Scrum, Adaptive/APF, Critical Path, and Kanban
- Maintenance: Preventive, Condition-based, and Corrective

The current UI implements special board behavior for:

- Eisenhower quadrants
- Eat the Frog
- Project and maintenance card lists

The task detail screen is `TaskDetail.jsx`. It supports subtasks, completion, deleting tasks, the daily big catch, and Eisenhower quadrant movement.

### TimePicker

`client/components/TimePicker.jsx` is the custom time control used by the shared task form.

It:

- Accepts a 24-hour `"HH:MM"` value or an empty string
- Displays the value as a 12-hour AM/PM time
- Opens a three-column control for hour, minute, and AM/PM
- Steps hours within the selected AM/PM period
- Steps minutes in five-minute increments
- Uses the current rounded-up time when opening an empty picker
- Supports Clear, Done, outside-click closing, and Escape-key closing
- Uses accessible labels and `aria-live` for the selected values

It is imported by `components/tasks/TaskSpace.jsx` and rendered in the task creation form.

### Habits

Habits contain:

- A name and icon
- A creation date
- A history array of completed local date keys

The provider calculates:

- Whether the habit is done today
- Current streak
- Best streak
- A one-missed-day-per-week “storm shelter” rule
- The start date

The habit UI includes a weekly list, a lighthouse visualization, a month calendar, and history correction by tapping a day.

### Focus timer

The focus page starts a timer that is persisted in local storage. If the user navigates away or closes/reopens the app, the provider checks the saved timer end time and records the session when it has finished.

Completed focus sessions are logged in `daymark-log`. The focus timer can be associated with a task, and the page offers to mark that task complete when the session arrives.

### Progress and rewards

Miles are calculated from:

- 10 miles per completed task
- 20 miles per completed “big catch”
- 3 miles per habit check-in
- 1 mile per five focus minutes

The `Cove` view converts miles into ship levels:

- Dinghy: 0 miles
- Cutter: 30 miles
- Schooner: 80 miles
- Galleon: 150 miles

The Cove also reveals islands at 50-mile intervals and shows seven-day task, habit, and focus statistics.

## Data and persistence

There is no database or API. All application data is stored in the browser’s `localStorage`.

Important storage keys include:

- `daymark-tasks`
- `daymark-habits`
- `daymark-categories`
- `daymark-log`
- `daymark-timer`
- `daymark-space`
- `daymark-sky`
- `daymark-technique-personal`
- `daymark-technique-project`
- `daymark-technique-maintenance`

Data is local to the browser/profile where it was created. Clearing browser storage removes the app’s saved data. The provider catches storage failures and lets the app continue in memory for the current visit.

The provider includes upgrade functions for older saved tasks and habits. Older saved task IDs are converted to strings, missing task fields receive defaults, old habit streak/done formats are converted into history dates, and missing creation dates are inferred.

## Navigation and detail screens

Task and habit detail screens use URL hashes rather than separate routes:

- A task detail URL looks like `/todo#task-id`
- A habit detail URL looks like `/habit#habit-id`

The `useDetail()` helper reads the hash, listens for hash/pop-state changes, and gives the detail screen a close action. The close action uses browser history when a detail was opened from the current page, allowing the phone back button to work naturally.

## Styling and visual system

The app uses a maritime visual theme:

- Animated water layers
- A sun/moon and stars
- Dawn, day, dusk, and night phases
- A ship illustration that changes with the player’s level
- A voyage route with buoys and a moving ship
- Lighthouse visuals
- Porthole progress
- Celebration fireworks and a gull

`Daymark.module.css` contains the main component styling. `globals.css` contains resets and font variables. The sky mode can follow the viewer’s clock or remain manually selected.

## Build and run

From the repository root:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:3000`.

Other scripts:

```bash
npm run build
npm start
```

The Next.js configuration sets:

```ts
output: "export"
trailingSlash: true
```

This means the app can be built as static files. A previous static export is already present in `client/out/`.

## Current limitations

- There is no backend, account system, database, synchronization, or cloud backup.
- Data is tied to one browser profile and one device.
- The root `server/` directory is empty.
- The project currently uses a mix of “Drydock” and “Daymark” naming.
- The static export is intended for a client-only app; server APIs or database-backed features would require a new architecture.
- The project is primarily a single-user personal productivity app.

## Where to start when changing the project

- Add or change pages: `client/app/*/page.js`
- Change shared state/actions/persistence: `client/components/TaskHabitContext.jsx`
- Change page switching or page-specific UI: `client/components/TaskHabitDashboard.jsx`
- Change task spaces/forms/techniques: `client/components/tasks/`
- Change shared UI such as headers, ships, voyage routes, and detail navigation: `client/components/shared.jsx`
- Change the custom task time control: `client/components/TimePicker.jsx`
- Change the visual theme: `client/components/Daymark.module.css` and `client/app/globals.css`
- Change static-export settings: `client/next.config.ts`
