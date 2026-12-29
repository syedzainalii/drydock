import "@fontsource/outfit/400.css";
import "@fontsource/outfit/500.css";
import "@fontsource/outfit/600.css";
import "@fontsource/ovo/400.css";
import "./globals.css";
import { TaskHabitProvider } from "../components/TaskHabitContext";

export const metadata = {
  title: "Drydock",
  description: "Chart your day: tasks, habits and focus as a voyage.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <TaskHabitProvider>{children}</TaskHabitProvider>
      </body>
    </html>
  );
}
