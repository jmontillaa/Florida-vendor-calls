"use client";

import { useState } from "react";

export function AdminActions({ sendMode }: { sendMode: "preview" | "resend" }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function refreshNow() {
    setBusy(true);
    setMessage("Refresh started. This can take several minutes.");
    try {
      const response = await fetch("/api/admin/refresh", { method: "POST" });
      const payload = (await response.json().catch(() => ({}))) as { error?: string; running?: boolean };
      if (!response.ok && response.status !== 202) {
        setMessage(payload.error || "Refresh could not start.");
        setBusy(false);
        return;
      }
      for (let attempt = 0; attempt < 40; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 15000));
        const stats = await fetch("/api/admin/stats", { cache: "no-store" });
        if (!stats.ok) continue;
        const data = (await stats.json()) as {
          refreshRunning?: boolean;
          refresh?: { error?: string | null; finishedAt?: string | null; added?: number; updated?: number; totalActive?: number };
        };
        if (!data.refreshRunning && data.refresh?.finishedAt) {
          if (data.refresh.error) setMessage(`Refresh failed: ${data.refresh.error}`);
          else {
            setMessage(
              `Refresh finished. Added ${data.refresh.added ?? 0}, updated ${data.refresh.updated ?? 0}, active ${data.refresh.totalActive ?? 0}.`,
            );
          }
          setBusy(false);
          window.location.reload();
          return;
        }
      }
      setMessage("Refresh is still running. Reload this page in a few minutes.");
    } catch {
      setMessage("Refresh could not start.");
    }
    setBusy(false);
  }

  async function sendWeekly() {
    setBusy(true);
    try {
      const response = await fetch("/api/admin/digest", { method: "POST" });
      const payload = (await response.json().catch(() => ({}))) as { message?: string };
      setMessage(payload.message || (response.ok ? "Digest preview updated." : "Digest could not be prepared."));
    } catch {
      setMessage("Digest could not be prepared.");
    }
    setBusy(false);
  }

  return (
    <div className="admin-actions">
      <button className="button" type="button" onClick={refreshNow} disabled={busy}>
        Refresh Now
      </button>
      <button className="ghost" type="button" onClick={sendWeekly} disabled={busy}>
        {sendMode === "resend" ? "Send weekly digest" : "Rebuild digest preview"}
      </button>
      {message ? <p className="notice">{message}</p> : null}
    </div>
  );
}
