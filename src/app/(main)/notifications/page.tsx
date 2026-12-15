import { Bell } from "lucide-react";

// Shows an empty notification state until notification queries are implemented.
export default function Notifications() {
  return (
    <>
      <h1 className="border-b border-line p-4 text-xl font-extrabold">
        Notifications
      </h1>
      <section className="flex flex-col items-center gap-3 p-8 text-center">
        <Bell aria-hidden="true" className="size-8 text-muted" />
        <h2 className="text-xl font-bold">No notifications yet</h2>
        <p className="max-w-sm text-muted">
          Notifications will appear here when that feature is connected.
        </p>
      </section>
    </>
  );
}
