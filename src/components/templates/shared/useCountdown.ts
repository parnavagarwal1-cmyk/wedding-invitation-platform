"use client";

import { useEffect, useState } from "react";

export interface CountdownParts {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  isPast: boolean;
}

export function useCountdown(targetIso: string): CountdownParts {
  const [parts, setParts] = useState<CountdownParts>({
    days: "00",
    hours: "00",
    minutes: "00",
    seconds: "00",
    isPast: false,
  });

  useEffect(() => {
    const target = new Date(targetIso).getTime();
    const update = () => {
      const now = Date.now();
      const diff = target - now;
      if (Number.isNaN(target) || diff <= 0) {
        setParts({
          days: "00",
          hours: "00",
          minutes: "00",
          seconds: "00",
          isPast: true,
        });
        return;
      }
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const m = Math.floor((diff / (1000 * 60)) % 60);
      const s = Math.floor((diff / 1000) % 60);
      setParts({
        days: String(d).padStart(2, "0"),
        hours: String(h).padStart(2, "0"),
        minutes: String(m).padStart(2, "0"),
        seconds: String(s).padStart(2, "0"),
        isPast: false,
      });
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [targetIso]);

  return parts;
}
