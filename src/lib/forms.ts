const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function readString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return value.replace(/\s+/g, " ").trim();
}

export function boundedText(value: unknown, max: number): string | null {
  const text = readString(value);
  if (text == null || text.length === 0 || text.length > max) return null;
  return text;
}

export function optionalText(value: unknown, max: number): string | null | undefined {
  if (value == null || value === "") return null;
  const text = readString(value);
  if (text == null || text.length > max) return undefined;
  return text || null;
}

export function cleanEmail(value: unknown): string | null {
  const email = readString(value)?.toLowerCase() ?? "";
  if (!email || email.length > 180 || !EMAIL_RE.test(email)) return null;
  return email;
}

export function cleanDate(value: unknown): string | null | undefined {
  if (value == null || value === "") return null;
  const text = readString(value);
  if (!text || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return undefined;
  const date = new Date(`${text}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== text) return undefined;
  return text;
}

export function cleanHttpUrl(value: unknown): string | null | undefined {
  if (value == null || value === "") return null;
  const text = readString(value);
  if (!text || text.length > 500) return undefined;
  try {
    const url = new URL(text);
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}
