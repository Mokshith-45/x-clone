"use client";
import { useState } from "react";
import NotificationItem from "@/components/NotificationItem";
import { notices, users } from "@/data/mock";
export default function Notifications() {
  const [tab, setTab] = useState("All");
  const list = notices.filter(
    (n) =>
      tab === "All" ||
      (tab === "Verified" && users.find((u) => u.id === n.actorId)?.verified),
  );
  return (
    <>
      <h1 className="p-4 text-xl font-extrabold">Notifications</h1>
      <div className="flex border-b border-line">
        {["All", "Verified", "Mentions"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-3 ${tab === t ? "border-b-4 border-brand font-bold" : "text-muted"}`}
          >
            {t}
          </button>
        ))}
      </div>
      {list.map((n) => (
        <NotificationItem key={n.id} notice={n} />
      ))}
      {!list.length && <p className="p-4 text-muted">No mentions yet.</p>}
    </>
  );
}
