"use client";

import { FormEvent, useState } from "react";

const PLANS = [
  { id: "free", title: "Free listing review", detail: "Submit a Florida vendor call for the board." },
  { id: "featured", title: "Featured Event Listing · $49", detail: "Pin the call above the directory after launch checkout." },
  { id: "newsletter_sponsor", title: "Weekly Newsletter Sponsor · $50", detail: "Reserve a sponsor slot in the vendor digest." },
] as const;

export function OrganizerForm() {
  const [plan, setPlan] = useState<(typeof PLANS)[number]["id"]>("free");
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("saving");
    const form = new FormData(event.currentTarget);
    const payload = { ...Object.fromEntries(form.entries()), plan };
    const response = await fetch("/api/organizers", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setStatus("error");
      setMessage(data.error || "Could not save that submission.");
      return;
    }
    setStatus("done");
    setMessage(data.message || "Saved.");
  }

  if (status === "done") {
    return (
      <div className="panel" style={{ padding: 24 }}>
        <span className="featured-label">Submission saved</span>
        <h2 style={{ marginTop: 10 }}>Preview mode confirmation</h2>
        <p className="lede">{message}</p>
        <p className="muted">No credit card numbers are collected on this preview.</p>
      </div>
    );
  }

  return (
    <form className="panel form-grid" style={{ padding: 20 }} onSubmit={onSubmit}>
      <label className="hp" aria-hidden="true">
        Company website
        <input name="companyWebsite" tabIndex={-1} autoComplete="off" defaultValue="" aria-hidden="true" />
      </label>
      <div className="two">
        <label className="field"><span>Your name</span><input name="organizerName" required maxLength={120} /></label>
        <label className="field"><span>Email</span><input name="email" type="email" required maxLength={180} /></label>
      </div>
      <label className="field"><span>Event name</span><input name="eventName" required maxLength={180} /></label>
      <div className="two">
        <label className="field"><span>Florida city</span><input name="city" required maxLength={80} /></label>
        <label className="field"><span>Application URL</span><input name="applyUrl" type="url" placeholder="https://" maxLength={500} /></label>
      </div>
      <div className="two">
        <label className="field"><span>Start date</span><input name="startDate" type="date" /></label>
        <label className="field"><span>End date</span><input name="endDate" type="date" /></label>
      </div>
      <div className="plan-grid">
        {PLANS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`plan ${plan === item.id ? "active" : ""}`}
            onClick={() => setPlan(item.id)}
          >
            <strong>{item.title}</strong>
            <div className="muted">{item.detail}</div>
          </button>
        ))}
      </div>
      <label className="field"><span>Notes for the board</span><textarea name="notes" rows={4} maxLength={1000} /></label>
      <button className="button" type="submit" disabled={status === "saving"}>
        {status === "saving" ? "Saving…" : "Save submission"}
      </button>
      {message && status === "error" && <div className="notice error">{message}</div>}
    </form>
  );
}
