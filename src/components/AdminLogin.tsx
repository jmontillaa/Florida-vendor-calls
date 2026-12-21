"use client";

import { useState } from "react";

export function AdminLogin() {
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!response.ok) {
      setMessage("That owner password was not accepted.");
      return;
    }
    window.location.reload();
  }

  return (
    <form className="panel form-grid" style={{ padding: 18, maxWidth: 420 }} onSubmit={submit}>
      <label className="field">
        <span>Owner password</span>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          required
        />
      </label>
      <button className="button" type="submit">Open admin</button>
      {message ? <p className="notice error">{message}</p> : null}
    </form>
  );
}
