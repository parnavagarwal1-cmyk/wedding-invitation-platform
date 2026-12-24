const RSVP_SHEET_URL = process.env.NEXT_PUBLIC_RSVP_SHEET_URL || "";

async function postToSheet(data: Record<string, unknown>) {
  if (!RSVP_SHEET_URL) return;
  try {
    await fetch(RSVP_SHEET_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(data),
    });
  } catch {
    // non-blocking fallback to localStorage
  }
}

export async function submitWeddingRsvp(payload: {
  weddingId: string;
  guestName: string;
  phone: string;
  attending: boolean;
  guestCount: number;
  message: string;
}) {
  try {
    const key = `rsvps_${payload.weddingId}`;
    const existing = JSON.parse(localStorage.getItem(key) || "[]");
    existing.unshift({ ...payload, createdAt: new Date().toISOString() });
    localStorage.setItem(key, JSON.stringify(existing));
  } catch {
    // ignore storage errors
  }
  await postToSheet({
    type: "RSVP",
    name: payload.guestName,
    phone: payload.phone.trim().startsWith("+")
      ? `'${payload.phone.trim()}`
      : payload.phone.trim(),
    attending: payload.attending ? "Yes" : "No",
    guests: payload.attending ? payload.guestCount : 0,
    message: payload.message,
  });
  return { ok: true };
}

export async function submitWeddingBlessing(payload: {
  weddingId: string;
  authorName: string;
  message: string;
}) {
  try {
    const key = `blessings_${payload.weddingId}`;
    const existing = JSON.parse(localStorage.getItem(key) || "[]");
    existing.unshift({ ...payload, createdAt: new Date().toISOString() });
    localStorage.setItem(key, JSON.stringify(existing));
  } catch {
    // ignore storage errors
  }
  await postToSheet({
    type: "Blessing",
    name: payload.authorName || "Guest",
    phone: "",
    attending: "",
    guests: "",
    message: payload.message,
  });
  return { ok: true };
}
