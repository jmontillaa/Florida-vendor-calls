"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

type Field = {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  options?: string[];
  placeholder?: string;
};

export function SignupForm({
  action,
  fields,
  submitLabel,
}: {
  action: string;
  fields: Field[];
  submitLabel: string;
}) {
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [message, setMessage] = useState("");
  const noticeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (message) noticeRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [message]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setStatus("saving");
    const form = new FormData(formElement);
    const payload = Object.fromEntries(form.entries());
    const response = await fetch(action, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setStatus("error");
      setMessage(data.error || "Could not save that signup.");
      return;
    }
    setStatus("done");
    setMessage(data.message || "Saved.");
    formElement.reset();
  }

  return (
    <form className="panel form-grid" style={{ padding: 20 }} onSubmit={onSubmit}>
      <label className="hp" aria-hidden="true">
        Company website
        <input name="companyWebsite" tabIndex={-1} autoComplete="off" defaultValue="" aria-hidden="true" />
      </label>
      {fields.map((field) => (
        <label className="field" key={field.name}>
          <span>{field.label}</span>
          {field.options ? (
            <select name={field.name} required={field.required} defaultValue="">
              <option value="">{field.placeholder || "Optional"}</option>
              {field.options.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          ) : field.type === "textarea" ? (
            <textarea name={field.name} rows={4} required={field.required} placeholder={field.placeholder} />
          ) : (
            <input
              name={field.name}
              type={field.type || "text"}
              required={field.required}
              placeholder={field.placeholder}
              maxLength={field.type === "email" ? 180 : 80}
            />
          )}
        </label>
      ))}
      <button className="button" type="submit" disabled={status === "saving"}>
        {status === "saving" ? "Saving…" : submitLabel}
      </button>
      {message && <div ref={noticeRef} className={`notice ${status === "error" ? "error" : ""}`}>{message}</div>}
    </form>
  );
}
