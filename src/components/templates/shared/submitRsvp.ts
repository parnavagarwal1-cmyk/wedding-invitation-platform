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
  return { ok: true };
}
