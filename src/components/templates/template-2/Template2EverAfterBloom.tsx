"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Heart, MapPin, Music2, Send } from "lucide-react";
import type { FamilyBlessingGroup, WeddingData, WeddingEvent } from "@/types/wedding";
import { useCountdown } from "../shared/useCountdown";
import { useBgMusic } from "../shared/useBgMusic";
import { submitWeddingBlessing } from "../shared/submitRsvp";
import "./template-2.css";

interface Props {
  wedding: WeddingData;
  isPreview?: boolean;
}

const WISH_LINES = [
  "May the tea be hot and the arguments short.",
  "Wishing you a lifetime of laughter and warm mornings.",
  "May every year together feel like your favourite song.",
  "Sending endless love and joyful celebrations!",
];

const FALLBACK_EVENT_ART = [
  "/assets/templates/t2/event-mehendi.webp",
  "/assets/templates/t2/event-haldi.webp",
  "/assets/templates/t2/event-sangeet.webp",
  "/assets/templates/t2/event-shaadi.webp",
  "/assets/templates/t2/event-reception.webp",
];

const PETAL_HUES = ["var(--t2-peach)", "var(--t2-blush)", "var(--t2-rose)"];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function makeLanterns(count: number, travel: number) {
  return Array.from({ length: count }, (_, i) => {
    const r = ((i * 9301 + 49297) % 233280) / 233280;
    const left = 4 + ((i * 11.3 + r * 17) % 90);
    const bottom = (i * 23 + r * 30) % 72;
    const width = 18 + r * 44;
    const opacity = 0.55 + r * 0.45;
    const climb = (100 - bottom + 18) * travel;
    const drift = r > 0.5 ? 22 : -18;
    const dur = 22 + r * 18;
    return { i, left, bottom, width, opacity, climb, drift, dur };
  });
}

function makePetals(count: number) {
  return Array.from({ length: count }, (_, i) => {
    const r = ((i * 7919) % 997) / 997;
    const left = (i * 13.7 + r * 9) % 100;
    const width = 6 + r * 9;
    const height = width * 0.62;
    const sway = 30 + r * 50;
    const dur = 13 + r * 12;
    const delay = -r * 20;
    const color = PETAL_HUES[i % PETAL_HUES.length];
    return { i, left, width, height, sway, dur, delay, color };
  });
}

function parseEventDateTimeToUtc(dateLabel: string, timeLabel: string): Date | null {
  const cleanDate = dateLabel.split("|")[0].replace(/(\d+)(st|nd|rd|th)/i, "$1").trim();
  const cleanTime = (timeLabel || "11:00 AM").trim();
  const parsed = new Date(`${cleanDate} ${cleanTime} GMT+0530`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

function formatIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function downloadAllEventsIcs(wedding: WeddingData) {
  const now = formatIcsUtc(new Date());
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Wedding Invitation//Save The Date//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(`${wedding.groomName} & ${wedding.brideName} Wedding`)}`,
  ];

  wedding.events.forEach((ev, idx) => {
    const start = parseEventDateTimeToUtc(ev.dateLabel, ev.timeLabel);
    if (!start) return;
    const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
    const location = [ev.venue, ev.address].filter(Boolean).join(", ");
    const desc = [
      `${wedding.groomName} & ${wedding.brideName} — Wedding Celebration`,
      ev.description || "",
      ev.mapUrl ? `Map: ${ev.mapUrl}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    lines.push(
      "BEGIN:VEVENT",
      `UID:${wedding.slug || "wedding"}-event-${idx + 1}@wedding-invite`,
      `DTSTAMP:${now}`,
      `DTSTART:${formatIcsUtc(start)}`,
      `DTEND:${formatIcsUtc(end)}`,
      `SUMMARY:${escapeIcsText(ev.name)}`,
      `LOCATION:${escapeIcsText(location)}`,
      `DESCRIPTION:${escapeIcsText(desc)}`,
      "END:VEVENT"
    );
  });

  lines.push("END:VCALENDAR");
  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${wedding.slug || "wedding"}-events.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getEventArtUrl(ev: WeddingEvent, idx: number): string {
  if (ev.mediaUrl && ev.mediaType !== "video") {
    return ev.mediaUrl;
  }
  const haystack = `${ev.name} ${ev.description || ""}`.toLowerCase();
  if (/shubh aarambh|ramayan ji path|\bpath\b/.test(haystack)) {
    return "/assets/templates/t2/lotus.webp";
  }
  if (/bhakti|kirtan|bhog|brahm bhoj|samaroh/.test(haystack)) {
    return "/assets/templates/t2/decor-jhoomer.webp";
  }
  if (/rangotsav|haldi|turmeric|mayian|maiya/.test(haystack)) {
    return "/assets/templates/t2/event-haldi.webp";
  }
  if (/mehfil|suroor|musical|sangeet|cocktail|\bdj\b/.test(haystack)) {
    return "/assets/templates/t2/event-sangeet.webp";
  }
  if (/mehendi|mehndi|henna/.test(haystack)) {
    return "/assets/templates/t2/event-mehendi.webp";
  }
  if (/sehra|adornment|pagri|safa/.test(haystack)) {
    return "/assets/templates/t2/decor-chandelier.webp";
  }
  if (/baraat|barat|sawari|ghodi|procession/.test(haystack)) {
    return "/assets/templates/t2/decor-horse.webp";
  }
  if (/milan|jaimala|varmala|shaadi|wedding|phera|vivah/.test(haystack)) {
    return "/assets/templates/t2/event-shaadi.webp";
  }
  if (/jashn|reception|dinner|gala|utsav/.test(haystack)) {
    return "/assets/templates/t2/event-reception.webp";
  }
  return FALLBACK_EVENT_ART[idx % FALLBACK_EVENT_ART.length];
}

function toDisplayTitle(raw: string): string {
  if (raw === raw.toUpperCase() && /[A-Z]/.test(raw)) {
    return raw
      .toLowerCase()
      .replace(/(^|[\s-])([a-z])/g, (_, sep: string, ch: string) => `${sep}${ch.toUpperCase()}`)
      .replace(/-E-/g, "-e-");
  }
  return raw;
}

function splitEventName(name: string): { title: string; subtitle: string; isLong: boolean } {
  const parts = name.split(/\s+[–—-]\s+/);
  const title = toDisplayTitle((parts[0] || name).trim());
  const subtitle = parts.slice(1).join(" – ").trim();
  const isLong = title.length > 10 || title.includes(" ") || title.includes("-");
  return { title, subtitle, isLong };
}

function splitDateHeading(dateLabel: string): { dayKey: string; dayHeading: string; hasTagline: boolean } {
  const parts = dateLabel.split("|").map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return {
      dayKey: parts[0],
      dayHeading: parts.join(" | "),
      hasTagline: true,
    };
  }
  return {
    dayKey: dateLabel.trim(),
    dayHeading: dateLabel.trim(),
    hasTagline: false,
  };
}

function partitionFamilyBlessings(groups: FamilyBlessingGroup[]) {
  const groomGroups: { label: string; members: string }[] = [];
  const brideGroups: { label: string; members: string }[] = [];
  const generalGroups: { label: string; members: string }[] = [];

  for (const g of groups) {
    const label = g.groupLabel.trim();
    const groomMatch = label.match(/^groom\s*[-:]\s*(.+)$/i);
    const brideMatch = label.match(/^bride\s*[-:]\s*(.+)$/i);
    if (groomMatch) {
      groomGroups.push({ label: groomMatch[1].trim(), members: g.members });
    } else if (brideMatch) {
      brideGroups.push({ label: brideMatch[1].trim(), members: g.members });
    } else {
      generalGroups.push({ label, members: g.members });
    }
  }

  return { groomGroups, brideGroups, generalGroups };
}

function CountdownNum({ value, reducedMotion }: { value: string; reducedMotion: boolean }) {
  const elRef = useRef<HTMLDivElement>(null);
  const prevRef = useRef<string | null>(null);

  useEffect(() => {
    if (prevRef.current !== null && prevRef.current !== value && !reducedMotion) {
      const el = elRef.current;
      if (el) {
        el.classList.remove("is-tick");
        void el.offsetWidth;
        el.classList.add("is-tick");
      }
    }
    prevRef.current = value;
  }, [value, reducedMotion]);

  return (
    <div ref={elRef} className="t2-plaque__num">
      {value}
    </div>
  );
}

export function Template2EverAfterBloom({ wedding, isPreview }: Props) {
  const [envelopeReady, setEnvelopeReady] = useState(false);
  const [envelopeOpen, setEnvelopeOpen] = useState(Boolean(isPreview));
  const [envelopeRemoved, setEnvelopeRemoved] = useState(Boolean(isPreview));
  const [playingIntro, setPlayingIntro] = useState(false);
  const [videoStarted, setVideoStarted] = useState(false);
  const [openEvents, setOpenEvents] = useState<Record<number, boolean>>({});
  const [wishes, setWishes] = useState<{ id: number; left: string; text: string }[]>([]);
  const [clickPetals, setClickPetals] = useState<
    {
      id: number;
      x: number;
      y: number;
      dx: number;
      size: number;
      rot: number;
      dur: number;
      color: string;
    }[]
  >([]);
  const [reducedMotion, setReducedMotion] = useState(false);

  // RSVP state (shown when wedding.showRsvp is true)
  const [guestName, setGuestName] = useState("");
  const [phone, setPhone] = useState("");
  const [attending, setAttending] = useState(true);
  const [guestCount, setGuestCount] = useState("");
  const [selectedEvents, setSelectedEvents] = useState<string[]>(() =>
    wedding.events.map((ev) => splitEventName(ev.name).title)
  );
  const [eventError, setEventError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [rsvpResult, setRsvpResult] = useState<"idle" | "yes" | "no">("idle");

  const rootRef = useRef<HTMLDivElement>(null);
  const eventRefs = useRef<(HTMLElement | null)[]>([]);
  const introVideoRef = useRef<HTMLVideoElement>(null);
  const farewellRef = useRef<HTMLDivElement>(null);
  const leaveTimerRef = useRef<number | null>(null);
  const wishTimersRef = useRef<number[]>([]);
  const petalTimersRef = useRef<number[]>([]);

  const heroBgRef = useRef<HTMLImageElement>(null);
  const bloomTlRef = useRef<HTMLImageElement>(null);
  const bloomBrRef = useRef<HTMLImageElement>(null);
  const heroContentRef = useRef<HTMLDivElement>(null);

  const countdown = useCountdown(wedding.weddingDate);
  const { playing, play, toggle } = useBgMusic(
    wedding.musicUrl || "/assets/audio/radha-krishna.mp3"
  );

  const heroLanterns = useMemo(() => makeLanterns(10, 1.1), []);
  const farewellLanterns = useMemo(() => makeLanterns(7, 1.05), []);
  const heroPetals = useMemo(() => makePetals(14), []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (envelopeRemoved) return;
    const raf = window.requestAnimationFrame(() => setEnvelopeReady(true));
    document.body.style.overflow = "hidden";
    return () => {
      window.cancelAnimationFrame(raf);
      document.body.style.overflow = "";
    };
  }, [envelopeRemoved]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const targets = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal], .t2-invite__card"));
    if (reducedMotion || typeof IntersectionObserver === "undefined") {
      targets.forEach((el) => {
        el.dataset.in = "1";
      });
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement;
            el.dataset.in = "1";
            obs.unobserve(el);
          }
        });
      },
      { rootMargin: "-12% 0px -8% 0px" }
    );
    targets.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [reducedMotion, wedding.events.length, wedding.familyBlessings.length, wedding.showRsvp]);

  useEffect(() => {
    if (reducedMotion || typeof IntersectionObserver === "undefined") {
      const allOpen: Record<number, boolean> = {};
      wedding.events.forEach((_, idx) => {
        allOpen[idx] = true;
      });
      setOpenEvents(allOpen);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        setOpenEvents((prev) => {
          let next: Record<number, boolean> | null = null;
          entries.forEach((entry) => {
            const idx = Number((entry.target as HTMLElement).dataset.evIdx);
            if (Number.isNaN(idx)) return;
            const shouldOpen = entry.isIntersecting;
            if (Boolean(prev[idx]) !== shouldOpen) {
              if (!next) next = { ...prev };
              next[idx] = shouldOpen;
            }
          });
          return next || prev;
        });
      },
      { threshold: 0.28, rootMargin: "0px 0px -8% 0px" }
    );
    eventRefs.current.forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, [reducedMotion, wedding.events.length]);

  useEffect(() => {
    if (reducedMotion) return;
    let rafId = 0;
    const apply = () => {
      rafId = 0;
      const y = window.scrollY;
      if (y >= window.innerHeight + 200) return;
      const bgShift = clamp01(y / 900) * 170;
      const bloomShift = clamp01(y / 900) * 70;
      const contentShift = clamp01(y / 600) * -60;
      const contentOpacity = 1 - clamp01(y / 520);
      if (heroBgRef.current) heroBgRef.current.style.translate = `0 ${bgShift}px`;
      if (bloomTlRef.current) bloomTlRef.current.style.translate = `0 ${bloomShift}px`;
      if (bloomBrRef.current) bloomBrRef.current.style.translate = `0 ${bloomShift}px`;
      if (heroContentRef.current) {
        heroContentRef.current.style.translate = `0 ${contentShift}px`;
        heroContentRef.current.style.opacity = String(contentOpacity);
      }
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [reducedMotion]);

  useEffect(() => {
    return () => {
      if (leaveTimerRef.current !== null) window.clearTimeout(leaveTimerRef.current);
      wishTimersRef.current.forEach((id) => window.clearTimeout(id));
      petalTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const finishEnvelope = useCallback(() => {
    setEnvelopeOpen((already) => (already ? already : true));
    setPlayingIntro(false);
    setVideoStarted(false);
    document.body.style.overflow = "";
    if (leaveTimerRef.current !== null) window.clearTimeout(leaveTimerRef.current);
    leaveTimerRef.current = window.setTimeout(() => {
      setEnvelopeRemoved(true);
    }, 1300);
  }, []);

  const handleOpenEnvelope = () => {
    if (playingIntro || envelopeOpen) return;
    void play();
    const vid = introVideoRef.current;
    if (!vid) {
      finishEnvelope();
      return;
    }
    setPlayingIntro(true);
    try {
      vid.currentTime = 0;
    } catch {
      // ignore if metadata is still settling
    }
    const p = vid.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => {
        finishEnvelope();
      });
    }
  };

  const handleSkipEnvelope = () => {
    const vid = introVideoRef.current;
    if (vid) vid.pause();
    void play();
    finishEnvelope();
  };

  const releaseWish = useCallback(
    async (customText?: string) => {
      const text =
        customText || WISH_LINES[Math.floor(Math.random() * WISH_LINES.length)];
      const id = Date.now() + Math.floor(Math.random() * 1000);
      const left = `${18 + Math.floor(Math.random() * 64)}%`;
      setWishes((prev) => [...prev.slice(-8), { id, left, text }]);
      const timerId = window.setTimeout(() => {
        setWishes((prev) => prev.filter((w) => w.id !== id));
      }, 7000);
      wishTimersRef.current.push(timerId);
      await submitWeddingBlessing({
        weddingId: wedding.id,
        authorName: guestName || "Guest",
        message: text,
      });
    },
    [wedding.id, guestName]
  );

  const whatsappDigits = (wedding.rsvpPhone || "").replace(/\D/g, "");
  const whatsappNumber =
    whatsappDigits.length === 10 ? `91${whatsappDigits}` : whatsappDigits;

  const eventOptionLabels = useMemo(
    () =>
      wedding.events.map((ev) => ({
        key: splitEventName(ev.name).title,
        title: splitEventName(ev.name).title,
        meta: `${splitDateHeading(ev.dateLabel).dayKey}, ${ev.timeLabel}`,
      })),
    [wedding.events]
  );

  const allEventsSelected =
    eventOptionLabels.length > 0 &&
    eventOptionLabels.every((opt) => selectedEvents.includes(opt.key));

  const toggleAllEvents = () => {
    setEventError("");
    if (allEventsSelected) {
      setSelectedEvents([]);
    } else {
      setSelectedEvents(eventOptionLabels.map((opt) => opt.key));
    }
  };

  const toggleSingleEvent = (key: string) => {
    setEventError("");
    setSelectedEvents((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const buildWhatsappRsvpUrl = () => {
    if (!whatsappNumber) return "";
    const chosenSummary = allEventsSelected
      ? `All Events (${eventOptionLabels.length})`
      : eventOptionLabels
          .filter((opt) => selectedEvents.includes(opt.key))
          .map((opt) => `• ${opt.title} (${opt.meta})`)
          .join("\n");
    const parts = [
      `Namaste! RSVP for ${wedding.groomName} & ${wedding.brideName}'s wedding:`,
      guestName.trim() ? `Name: ${guestName.trim()}` : "",
      phone.trim() ? `Phone: ${phone.trim()}` : "",
      `Attending: ${attending ? "Yes" : "No"}`,
      attending && guestCount.trim() ? `Guests: ${guestCount.trim()}` : "",
      attending && chosenSummary
        ? allEventsSelected
          ? `Events: ${chosenSummary}`
          : `Events:\n${chosenSummary}`
        : "",
      message.trim() ? `Message: ${message.trim()}` : "",
    ].filter(Boolean);
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(parts.join("\n"))}`;
  };

  const handleRsvpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim() || !phone.trim()) return;
    if (attending && (!guestCount.trim() || Number(guestCount) < 1)) return;
    if (attending && selectedEvents.length === 0) {
      setEventError("Please select at least one event.");
      return;
    }
    setEventError("");
    const waUrl = buildWhatsappRsvpUrl();
    if (waUrl) {
      window.open(waUrl, "_blank", "noopener,noreferrer");
    }
    setSubmitting(false);
    setRsvpResult(attending ? "yes" : "no");
  };

  const handleRegretLantern = () => {
    farewellRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    const firstName = guestName.trim().split(" ")[0] || "a loved one";
    window.setTimeout(
      () => releaseWish(`For ${firstName}, who cannot be with us`),
      reducedMotion ? 0 : 800
    );
  };

  const hasLongNames =
    wedding.groomName.length > 12 || wedding.brideName.length > 12;

  const shlokaLines = (
    wedding.invocationShloka ||
    "वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ ।\nनिर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा ॥"
  )
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const { groomGroups, brideGroups, generalGroups } = partitionFamilyBlessings(
    wedding.familyBlessings || []
  );
  const hasFamilyColumns = groomGroups.length > 0 || brideGroups.length > 0;
  const hasFamilyCard =
    hasFamilyColumns || generalGroups.length > 0 || Boolean(wedding.monogramUrl);

  const distinctDays = new Set(
    wedding.events.map((ev) => splitDateHeading(ev.dateLabel).dayKey).filter(Boolean)
  );
  const showDayHeadings =
    distinctDays.size > 1 ||
    wedding.events.some((ev) => splitDateHeading(ev.dateLabel).hasTagline);

  let lastDayKey = "";

  const hasMultipleVenues = Array.isArray(wedding.venues) && wedding.venues.length > 0;

  const handleRootClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (reducedMotion) return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest("input, textarea, select")) return;
      const baseId = Date.now() + Math.floor(Math.random() * 1000);
      const count = 6;
      const spawned = Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
        const spread = 16 + Math.random() * 28;
        return {
          id: baseId + i,
          x: e.clientX + Math.cos(angle) * spread,
          y: e.clientY + Math.sin(angle) * spread * 0.5,
          dx: (Math.random() - 0.5) * 90,
          size: 8 + Math.random() * 6,
          rot: Math.random() * 360,
          dur: 2.2 + Math.random() * 1.3,
          color: PETAL_HUES[i % PETAL_HUES.length],
        };
      });
      setClickPetals((prev) => [...prev.slice(-30), ...spawned]);
      const spawnedIds = new Set(spawned.map((p) => p.id));
      const timerId = window.setTimeout(() => {
        setClickPetals((prev) => prev.filter((p) => !spawnedIds.has(p.id)));
      }, 3700);
      petalTimersRef.current.push(timerId);
    },
    [reducedMotion]
  );

  return (
    <div ref={rootRef} className="t2-root" onClick={handleRootClick}>
      {/* Click / Tap Petal Burst */}
      {clickPetals.length > 0 && (
        <div className="t2-click-petals" aria-hidden="true">
          {clickPetals.map((p) => (
            <span
              key={p.id}
              className="t2-click-petal"
              style={
                {
                  left: `${p.x}px`,
                  top: `${p.y}px`,
                  width: `${p.size}px`,
                  height: `${p.size * 0.64}px`,
                  background: p.color,
                  "--dx": `${p.dx}px`,
                  "--rot": `${p.rot}deg`,
                  "--dur": `${p.dur}s`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}
      {/* Intro Envelope Video */}
      {!envelopeRemoved && (
        <div
          className={`t2-envelope ${playingIntro ? "is-playing" : ""} ${
            videoStarted ? "is-video-started" : ""
          } ${envelopeOpen ? "is-leaving" : ""}`}
        >
          <img
            src="/assets/templates/t2/invite-seal.webp"
            alt=""
            className="t2-envelope__backdrop"
          />
          <div className="t2-envelope__stage">
            <video
              ref={introVideoRef}
              src="/assets/templates/t2/invite-open-preview.mp4"
              poster="/assets/templates/t2/invite-seal.webp"
              muted
              playsInline
              preload="auto"
              className="t2-envelope__video"
              onPlaying={() => setVideoStarted(true)}
              onEnded={finishEnvelope}
              onError={finishEnvelope}
            />
            {!videoStarted && !envelopeOpen && (
              <button
                type="button"
                className={`t2-envelope__trigger ${envelopeReady ? "is-ready" : ""} ${
                  playingIntro ? "is-loading" : ""
                }`}
                aria-label="Tap the seal to open wedding invitation"
                onClick={handleOpenEnvelope}
              >
                <img
                  src="/assets/templates/t2/invite-seal.webp"
                  alt=""
                  fetchPriority="high"
                  className="t2-envelope__seal-img"
                />
                <span className="t2-envelope__glow" />
              </button>
            )}
          </div>
          <button
            type="button"
            className="t2-envelope__skip"
            onClick={handleSkipEnvelope}
          >
            Skip
          </button>
        </div>
      )}

      {/* Floating Music Toggle */}
      <button
        type="button"
        data-music-toggle=""
        className={`t2-music ${playing ? "" : "is-muted"}`}
        aria-label={playing ? "Pause music" : "Play music"}
        aria-pressed={playing}
        onClick={toggle}
      >
        <span className="t2-music__ring" />
        <Music2 size={18} />
        <span className="t2-music__slash" aria-hidden="true" />
      </button>

      {/* Section 1: Hero */}
      <section className={`t2-hero ${envelopeOpen ? "is-entered" : ""}`}>
        <img
          ref={heroBgRef}
          src="/assets/templates/t2/hero-palace.jpg"
          alt="Watercolor palace"
          className="t2-hero__bg"
        />
        <div className="t2-hero__wash" />
        <div className="t2-haze" aria-hidden="true">
          <span className="t2-haze__band t2-haze__band--1" />
          <span className="t2-haze__band t2-haze__band--2" />
        </div>

        <div className="t2-lanterns" aria-hidden="true">
          {heroLanterns.map((l) => (
            <span
              key={l.i}
              className="t2-lantern"
              style={
                {
                  left: `${l.left}%`,
                  bottom: `${l.bottom}%`,
                  width: `${l.width}px`,
                  opacity: l.opacity,
                  "--climb": l.climb,
                  "--drift": l.drift,
                  "--dur": `${l.dur}s`,
                } as React.CSSProperties
              }
            >
              <img src="/assets/templates/t2/lantern.webp" alt="" />
            </span>
          ))}
        </div>

        <div className="t2-petals" aria-hidden="true">
          {heroPetals.map((p) => (
            <span
              key={p.i}
              className="t2-petal"
              style={
                {
                  left: `${p.left}%`,
                  width: `${p.width}px`,
                  height: `${p.height}px`,
                  "--sway": p.sway,
                  "--dur": `${p.dur}s`,
                  "--delay": `${p.delay}s`,
                } as React.CSSProperties
              }
            >
              <span style={{ background: p.color }} />
            </span>
          ))}
        </div>

        <div className="t2-birds" aria-hidden="true">
          {[
            { top: "18%", dur: "34s", delay: "0s" },
            { top: "24%", dur: "43s", delay: "7s" },
            { top: "14%", dur: "52s", delay: "14s" },
          ].map((b, i) => (
            <svg
              key={i}
              className="t2-bird"
              style={{
                top: b.top,
                animationDuration: `${b.dur}, 6s`,
                animationDelay: `${b.delay}, 0s`,
              }}
              viewBox="0 0 40 20"
              fill="none"
              stroke="var(--t2-primary)"
              strokeWidth="1.6"
            >
              <path d="M2 14 Q10 4 20 12 Q30 4 38 14" />
            </svg>
          ))}
        </div>

        <img
          ref={bloomTlRef}
          src="/assets/templates/t2/bougainvillea.webp"
          alt=""
          className="t2-bloom t2-bloom--tl"
        />
        <img
          ref={bloomBrRef}
          src="/assets/templates/t2/bougainvillea.webp"
          alt=""
          className="t2-bloom t2-bloom--br"
        />

        <div ref={heroContentRef} className="t2-hero__content">
          <div className="t2-hero__invocation" aria-label="Shree Ganeshay Namah" />
          <p className="t2-hero__kicker">Together with our families</p>
          <h1 className={`t2-hero__names ${hasLongNames ? "t2-hero__names--long" : ""}`}>
            <span>{wedding.groomName}</span>
            <span className="t2-hero__amp">&amp;</span>
            <span>{wedding.brideName}</span>
          </h1>
          <div className="t2-hero__rule" />
          <p className="t2-hero__date t2-gold-text">
            {wedding.weddingDayDisplay || wedding.weddingDateDisplay}
          </p>
          <button
            type="button"
            className="t2-hero__cta t2-glass-plate"
            style={{ cursor: "pointer" }}
            onClick={() => downloadAllEventsIcs(wedding)}
          >
            <span className="t2-gold-text">Save the Date</span>
          </button>
          <a href="#t2-invite" className="t2-hero__scroll" aria-label="Scroll down">
            <span className="t2-hero__scroll-label">Scroll down</span>
            <ChevronDown size={22} />
          </a>
        </div>
      </section>

      {/* Section 2: Ornate Ganesha Arch Invitation */}
      <section id="t2-invite" className="t2-invite">
        <div className="t2-invite__bg-wrap" aria-hidden="true">
          <img src="/assets/templates/t2/invite-bg.webp" alt="" loading="lazy" decoding="async" className="t2-invite__bg" />
        </div>
        <img
          src="/assets/templates/t2/jhumar.webp"
          alt=""
          loading="lazy"
          decoding="async"
          className="t2-invite__jhumar"
        />

        <div className={`t2-invite__card ${wedding.heavenlyBlessings ? "t2-invite__card--tall" : ""}`}>
          <div className="t2-invite__frame" aria-hidden="true" />
          <div className="t2-invite__text">
            <p className="t2-invite__shloka">
              {shlokaLines.map((line, i) => (
                <span key={i} className="t2-invite__shloka-line">
                  {line}
                </span>
              ))}
            </p>
            <p className="t2-invite__overline">
              {wedding.introEyebrow || "With the blessings of the divine"}
            </p>
            {wedding.heavenlyBlessings && (
              <p className="t2-invite__blessings">{wedding.heavenlyBlessings}</p>
            )}
            <p className="t2-invite__kicker">
              {(
                wedding.introMessage ||
                "we request the honour of your presence at the wedding celebration of"
              ).replace(/\s*\n\s*/g, " ")}
            </p>
            <img src="/assets/templates/t2/lotus.webp" alt="" loading="lazy" decoding="async" className="t2-lotus" />
            <div className="t2-invite__names">
              <h2 className={`t2-invite__name ${hasLongNames ? "t2-invite__name--long" : ""}`}>
                {wedding.groomName}
              </h2>
              {wedding.groomParents && (
                <p className="t2-invite__family">{wedding.groomParents}</p>
              )}
              <span className="t2-invite__amp">&amp;</span>
              <h2 className={`t2-invite__name ${hasLongNames ? "t2-invite__name--long" : ""}`}>
                {wedding.brideName}
              </h2>
              {wedding.brideParents && (
                <p className="t2-invite__family">{wedding.brideParents}</p>
              )}
            </div>
            <img src="/assets/templates/t2/lotus.webp" alt="" loading="lazy" decoding="async" className="t2-lotus" />
            <div className="t2-invite__meta">
              <p className="t2-invite__date">{wedding.weddingDateDisplay}</p>
              {wedding.weddingTimeDisplay && (
                <p className="t2-invite__time">{wedding.weddingTimeDisplay}</p>
              )}
              <p className="t2-invite__venue">
                {wedding.venueName}
                {wedding.venueAddress ? `, ${wedding.venueAddress}` : ""}
              </p>
              <a
                href={wedding.googleMapsUrl || "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="t2-map-pill"
              >
                <MapPin size={12} />
                <span>View on Map</span>
              </a>
            </div>
          </div>
        </div>

        {/* Royal Gold-Bordered Family Blessings Card */}
        {hasFamilyCard && (
          <div className="t2-family-card" data-reveal="">
            <div className="t2-family-card__inner">
              {wedding.introMessage && (
                <p className="t2-family-card__intro">{wedding.introMessage}</p>
              )}

              {wedding.monogramUrl && (
                <img
                  src={wedding.monogramUrl}
                  alt={wedding.ceremonyTitle || "Wedding monogram"}
                  className="t2-family-card__crest"
                />
              )}

              {hasFamilyColumns && (
                <div className="t2-family-cols">
                  <div className="t2-family-col">
                    <h3 className="t2-family-col__name">{wedding.groomName}</h3>
                    {groomGroups.map((g, i) => (
                      <div key={i} className="t2-family-group">
                        <div className="t2-family-group__label">{g.label}</div>
                        <p className="t2-family-group__members">{g.members}</p>
                      </div>
                    ))}
                  </div>
                  <div className="t2-family-col">
                    <h3 className="t2-family-col__name">{wedding.brideName}</h3>
                    {brideGroups.map((g, i) => (
                      <div key={i} className="t2-family-group">
                        <div className="t2-family-group__label">{g.label}</div>
                        <p className="t2-family-group__members">{g.members}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {generalGroups.length > 0 && (
                <div className="t2-family-regards">
                  {hasFamilyColumns && <div className="t2-family-rule" />}
                  {generalGroups.map((g, i) => (
                    <div key={i} className="t2-family-group">
                      <div className="t2-family-group__label t2-family-group__label--gold">
                        {g.label}
                      </div>
                      <p className="t2-family-group__members">{g.members}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Section 3: Our Events */}
      <section id="t2-events" className="t2-events-band">
        <div className="t2-events-decor" aria-hidden="true">
          <img src="/assets/templates/t2/decor-jhoomer.webp" alt="" loading="lazy" decoding="async" className="t2-decor t2-decor--jhoomer-l" />
          <img src="/assets/templates/t2/decor-jhoomer.webp" alt="" loading="lazy" decoding="async" className="t2-decor t2-decor--jhoomer-r" />
          <img src="/assets/templates/t2/decor-nazar.webp" alt="" loading="lazy" decoding="async" className="t2-decor t2-decor--nazar-1" />
          <img src="/assets/templates/t2/decor-peacock.webp" alt="" loading="lazy" decoding="async" className="t2-decor t2-decor--peacock" />
          <img src="/assets/templates/t2/decor-nazar.webp" alt="" loading="lazy" decoding="async" className="t2-decor t2-decor--nazar-2" />
          <img src="/assets/templates/t2/decor-chandelier.webp" alt="" loading="lazy" decoding="async" className="t2-decor t2-decor--chand-l" />
          <img src="/assets/templates/t2/decor-chandelier.webp" alt="" loading="lazy" decoding="async" className="t2-decor t2-decor--chand-r" />
          <img src="/assets/templates/t2/decor-camel.webp" alt="" loading="lazy" decoding="async" className="t2-decor t2-decor--camel" />
          <img src="/assets/templates/t2/decor-horse.webp" alt="" loading="lazy" decoding="async" className="t2-decor t2-decor--horse" />
          <img src="/assets/templates/t2/decor-nazar.webp" alt="" loading="lazy" decoding="async" className="t2-decor t2-decor--nazar-3" />
        </div>

        <div className="t2-head">
          <h2 className="t2-head__title" data-reveal="short" style={{ transitionDelay: ".08s" }}>
            Our Events
          </h2>
          <p className="t2-head__note" data-reveal="short" style={{ transitionDelay: ".16s" }}>
            A celebration journey, in {wedding.events.length} ceremonies
          </p>
          <img
            src="/assets/templates/t2/gold-flourish.webp"
            alt=""
            className="t2-flourish"
            data-reveal="short"
          />
        </div>

        <div className="t2-events-list">
          {wedding.events.map((ev, idx) => {
            const isLeft = idx % 2 === 0;
            const frameImg = isLeft
              ? "/assets/templates/t2/fan-left.webp"
              : "/assets/templates/t2/fan-right.webp";
            const artUrl = getEventArtUrl(ev, idx);
            const { title, subtitle, isLong } = splitEventName(ev.name);
            const { dayKey, dayHeading } = splitDateHeading(ev.dateLabel);
            const isNewDay = showDayHeadings && dayKey && dayKey !== lastDayKey;
            if (dayKey) lastDayKey = dayKey;

            return (
              <React.Fragment key={ev.id || idx}>
                {isNewDay && (
                  <div className="t2-day-banner" data-reveal="short">
                    <span className="t2-day-banner__line" />
                    <span className="t2-day-banner__text">{dayHeading}</span>
                    <span className="t2-day-banner__line" />
                  </div>
                )}
                <article
                  ref={(el) => {
                    eventRefs.current[idx] = el;
                  }}
                  data-ev-idx={idx}
                  className={`t2-event ${isLeft ? "t2-event--left" : "t2-event--right"} ${
                    openEvents[idx] ? "is-open" : ""
                  }`}
                >
                  <div className="t2-event__stage">
                    <div className="t2-event__panel">
                      <div
                        className="t2-event__frame"
                        style={{ borderImageSource: `url("${frameImg}")` }}
                        aria-hidden="true"
                      />
                      <div className="t2-event__body">
                        <img src={artUrl} alt={ev.name} loading="lazy" decoding="async" className="t2-event__art" />
                        <h3
                          className={`t2-event__title ${
                            isLong ? "t2-event__title--long" : ""
                          }`}
                        >
                          {title}
                        </h3>
                        {subtitle && (
                          <div className="t2-event__subtitle">{subtitle}</div>
                        )}
                        <div className="t2-event__date">{dayKey}</div>
                        <div className="t2-event__time">{ev.timeLabel}</div>
                        <div className="t2-event__venue">{ev.venue}</div>
                        {ev.description && (
                          <div className="t2-event__note">{ev.description}</div>
                        )}
                        <a
                          href={ev.mapUrl || wedding.googleMapsUrl || "#"}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="t2-map-pill"
                          style={{ marginTop: "0.2rem" }}
                        >
                          <MapPin size={12} />
                          <span>View on Map</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              </React.Fragment>
            );
          })}
        </div>

        {/* The Venue Summary Card (supports single or multiple venues) */}
        {hasMultipleVenues ? (
          <div className="t2-venue-card" data-reveal="">
            <div className="t2-venue-card__kicker">The Venue</div>
            <div className="t2-venue-list">
              {wedding.venues!.map((v, i) => (
                <div key={i} className="t2-venue-item">
                  <h3 className="t2-venue-card__name">{v.name}</h3>
                  {v.address && <p className="t2-venue-card__address">{v.address}</p>}
                  {v.mapUrl && (
                    <a
                      href={v.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="t2-map-pill"
                    >
                      <MapPin size={12} />
                      <span>View on Map</span>
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : wedding.venueName ? (
          <div className="t2-venue-card" data-reveal="">
            <div className="t2-venue-card__kicker">The Venue</div>
            <h3 className="t2-venue-card__name">{wedding.venueName}</h3>
            {wedding.venueAddress && (
              <p className="t2-venue-card__address">{wedding.venueAddress}</p>
            )}
            <a
              href={wedding.googleMapsUrl || "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="t2-map-pill"
            >
              <MapPin size={13} />
              <span>Open in Google Maps</span>
            </a>
          </div>
        ) : null}
      </section>

      {/* Optional RSVP Section (enabled via wedding.showRsvp) */}
      {wedding.showRsvp && (
        <section id="t2-rsvp" className="t2-rsvp-band">
          <div className="t2-head">
            <h2 className="t2-head__title" data-reveal="short" style={{ transitionDelay: ".08s" }}>
              Will you come?
            </h2>
            <p className="t2-head__note" data-reveal="short" style={{ transitionDelay: ".16s" }}>
              {wedding.rsvpNote || "A seat at our table is already yours"}
            </p>
            <img
              src="/assets/templates/t2/gold-flourish.webp"
              alt=""
              className="t2-flourish"
              data-reveal="short"
            />
          </div>

          <div className="t2-reply t2-plate t2-paper-grain" data-reveal="" style={{ transitionDelay: ".12s" }}>
            {rsvpResult === "idle" ? (
              <form
                onSubmit={handleRsvpSubmit}
                style={{ display: "flex", flexDirection: "column", gap: "1rem", position: "relative", zIndex: 2 }}
              >
                <div className="t2-field">
                  <label>Your name</label>
                  <input
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Full name"
                  />
                </div>
                <div className="t2-field">
                  <label>Phone</label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 ..."
                  />
                </div>
                <div className="t2-field">
                  <label>Will you be there?</label>
                  <div className="t2-choice-pair">
                    <button
                      type="button"
                      className={`t2-choice ${attending ? "is-active" : ""}`}
                      onClick={() => setAttending(true)}
                    >
                      Joyfully yes
                    </button>
                    <button
                      type="button"
                      className={`t2-choice ${!attending ? "is-active" : ""}`}
                      onClick={() => setAttending(false)}
                    >
                      Regretfully no
                    </button>
                  </div>
                </div>
                {attending && (
                  <>
                    <div className="t2-field">
                      <label>Number of guests</label>
                      <input
                        type="number"
                        min={1}
                        inputMode="numeric"
                        required
                        value={guestCount}
                        onChange={(e) => setGuestCount(e.target.value)}
                        placeholder="Enter number of guests"
                      />
                    </div>
                    <div className="t2-field">
                      <label>Which events will you attend?</label>
                      <div className="t2-event-checks">
                        <label
                          className={`t2-event-check t2-event-check--all ${
                            allEventsSelected ? "is-checked" : ""
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={allEventsSelected}
                            onChange={toggleAllEvents}
                          />
                          <span className="t2-event-check__text">
                            <strong>All Events</strong>
                            <span>All {eventOptionLabels.length} celebrations</span>
                          </span>
                        </label>
                        {eventOptionLabels.map((opt) => {
                          const checked = selectedEvents.includes(opt.key);
                          return (
                            <label
                              key={opt.key}
                              className={`t2-event-check ${checked ? "is-checked" : ""}`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleSingleEvent(opt.key)}
                              />
                              <span className="t2-event-check__text">
                                <strong>{opt.title}</strong>
                                <span>{opt.meta}</span>
                              </span>
                            </label>
                          );
                        })}
                      </div>
                      {eventError && (
                        <p className="t2-event-check__error">{eventError}</p>
                      )}
                    </div>
                  </>
                )}
                <div className="t2-field">
                  <label>A message for us</label>
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Your blessings & wishes..."
                  />
                </div>
                <button type="submit" disabled={submitting} className="t2-btn-solid">
                  <Send size={14} />
                  <span>
                    {submitting ? "Sending..." : attending ? "Send RSVP" : "Send my regrets"}
                  </span>
                </button>
                {whatsappNumber && (
                  <div style={{ textAlign: "center", marginTop: "0.25rem", fontSize: "0.9rem", color: "var(--t2-muted)" }}>
                    Or RSVP directly on{" "}
                    <a
                      href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Namaste! I would like to RSVP for ${wedding.groomName} & ${wedding.brideName}'s wedding.`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: "var(--t2-primary)", fontWeight: 700, textDecoration: "underline" }}
                    >
                      WhatsApp ({wedding.rsvpPhone})
                    </a>
                  </div>
                )}
              </form>
            ) : rsvpResult === "yes" ? (
              <div style={{ textAlign: "center", padding: "1.5rem 0.5rem", position: "relative", zIndex: 2 }}>
                <Heart size={36} color="var(--t2-rose)" fill="var(--t2-rose)" style={{ margin: "0 auto 0.5rem" }} />
                <h3 style={{ fontFamily: "var(--t2-display)", fontSize: "1.8rem", color: "var(--t2-primary)", margin: "0 0 0.5rem" }}>
                  Thank you
                </h3>
                <p style={{ color: "var(--t2-muted)", marginBottom: "1.25rem" }}>
                  Your reply is safely with us. We cannot wait to see you there.
                </p>
                <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap" }}>
                  {whatsappNumber && (
                    <a
                      href={buildWhatsappRsvpUrl()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="t2-choice is-active"
                      style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
                    >
                      <Send size={13} />
                      <span>Confirm on WhatsApp</span>
                    </a>
                  )}
                  <button type="button" className="t2-choice t2-reply__again" onClick={() => setRsvpResult("idle")}>
                    Send another response
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: "1.5rem 0.5rem", position: "relative", zIndex: 2 }}>
                <img src="/assets/templates/t2/lantern.webp" alt="" className="t2-reply__lamp" />
                <h3 style={{ fontFamily: "var(--t2-display)", fontSize: "1.7rem", color: "var(--t2-primary)", margin: "0 0 0.5rem" }}>
                  You will be missed, <em style={{ color: "var(--t2-gold-deep)" }}>{guestName.split(" ")[0]}</em>
                </h3>
                <p style={{ color: "var(--t2-muted)", marginBottom: "1.25rem" }}>
                  If your plans ever change, your seat will always be here for you.
                </p>
                <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap" }}>
                  {whatsappNumber && (
                    <a
                      href={buildWhatsappRsvpUrl()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="t2-choice is-active"
                      style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
                    >
                      <Send size={13} />
                      <span>Send on WhatsApp</span>
                    </a>
                  )}
                  <button
                    type="button"
                    className="t2-choice is-active t2-reply__lantern"
                    onClick={handleRegretLantern}
                  >
                    Send a lantern up for me
                  </button>
                  <button type="button" className="t2-choice t2-reply__again" onClick={() => setRsvpResult("idle")}>
                    Change my answer
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Closing Sunset Countdown & Wish Lanterns */}
      <footer id="t2-closing" className="t2-closing">
        <img src="/assets/templates/t2/sunset-sky.jpg" alt="" loading="lazy" decoding="async" className="t2-closing__sky" />
        <div className="t2-closing__wash" />
        <div className="t2-aurora" aria-hidden="true">
          <span className="t2-aurora__blob t2-aurora__blob--1" />
          <span className="t2-aurora__blob t2-aurora__blob--2" />
          <span className="t2-aurora__blob t2-aurora__blob--3" />
        </div>

        <div className="t2-wishes">
          {wishes.map((w) => (
            <div key={w.id} className="t2-wish" style={{ left: w.left }}>
              <img src="/assets/templates/t2/lantern.webp" alt="" style={{ width: 42 }} />
              <span>{w.text}</span>
            </div>
          ))}
        </div>

        <h2 className="t2-finale__title" data-reveal="short">
          <span className="t2-finale__lead">Counting Down to</span>
          <span className="t2-finale__forever">Forever</span>
        </h2>
        <img
          src="/assets/templates/t2/title-rule.webp"
          alt=""
          className="t2-finale__rule"
          data-reveal="short"
        />

        <div className="t2-finale__frame" data-reveal="" style={{ transitionDelay: ".12s" }}>
          <img
            src="/assets/templates/t2/countdown-garland.webp"
            alt="Floral countdown garland"
            loading="lazy"
            decoding="async"
            className="t2-finale__garland"
          />
          {[
            { left: "17.49%", top: "57.0%", num: countdown.days, lbl: "Days" },
            { left: "38.73%", top: "57.0%", num: countdown.hours, lbl: "Hours" },
            { left: "60.20%", top: "57.0%", num: countdown.minutes, lbl: "Minutes" },
            { left: "81.67%", top: "57.2%", num: countdown.seconds, lbl: "Seconds" },
          ].map((item) => (
            <div key={item.lbl} className="t2-plaque" style={{ left: item.left, top: item.top }}>
              <CountdownNum value={item.num} reducedMotion={reducedMotion} />
              <div className="t2-plaque__lbl">{item.lbl}</div>
            </div>
          ))}
        </div>

        <div ref={farewellRef} className="t2-farewell">
          <div className="t2-farewell__lanterns" aria-hidden="true">
            {farewellLanterns.map((l) => (
              <span
                key={l.i}
                className="t2-lantern"
                style={
                  {
                    left: `${l.left}%`,
                    bottom: `${l.bottom}%`,
                    width: `${l.width}px`,
                    opacity: l.opacity,
                    "--climb": l.climb,
                    "--drift": l.drift,
                    "--dur": `${l.dur}s`,
                  } as React.CSSProperties
                }
              >
                <img src="/assets/templates/t2/lantern.webp" alt="" />
              </span>
            ))}
          </div>

          <img src="/assets/templates/t2/gold-flourish.webp" alt="" className="t2-flourish" />
          <p className="t2-farewell__lines" data-reveal="short">
            {wedding.footerMessage || "Come early. Stay late. Dance badly with us."}
          </p>
          <button
            type="button"
            className="t2-wish-btn t2-glass-plate"
            onClick={() => releaseWish()}
          >
            Release a wish lantern
          </button>

          <div style={{ marginTop: "1rem", color: "var(--t2-primary)" }}>
            <div style={{ fontSize: "1rem", fontStyle: "italic" }}>With love</div>
            {wedding.footerSignoff ? (
              <div style={{ fontFamily: "var(--t2-display)", fontSize: "clamp(1.35rem, 4vw, 1.7rem)", margin: "0.2rem 0" }}>
                {wedding.footerSignoff}
              </div>
            ) : (
              <>
                <div style={{ fontFamily: "var(--t2-display)", fontSize: "clamp(1.35rem, 4vw, 1.65rem)", margin: "0.2rem 0" }}>
                  {wedding.groomName} &amp; {wedding.brideName}
                </div>
                <div style={{ fontStyle: "italic", color: "var(--t2-muted)" }}>&amp; Our Families</div>
              </>
            )}
          </div>

          <div style={{ fontFamily: "var(--t2-sans)", fontSize: "0.65rem", letterSpacing: "0.32em", textTransform: "uppercase", color: "var(--t2-muted)" }}>
            <div>{wedding.weddingDayDisplay || wedding.weddingDateDisplay}</div>
            <div style={{ marginTop: "0.25rem" }}>
              {wedding.venueName}{wedding.venueCity ? `, ${wedding.venueCity}` : ""}
            </div>
          </div>

          <div style={{ fontFamily: "var(--t2-sans)", fontSize: "0.62rem", letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--t2-muted)", marginTop: "0.75rem" }}>
            Made with <Heart size={10} style={{ display: "inline", color: "var(--t2-rose)", fill: "var(--t2-rose)" }} /> for our people
          </div>
        </div>
      </footer>
    </div>
  );
}
