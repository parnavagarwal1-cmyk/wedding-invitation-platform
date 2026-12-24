"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function useBgMusic(src: string, autoStart = true) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const userPausedRef = useRef(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const audio = new Audio(src);
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = 0.7;
    audioRef.current = audio;

    const onNativePlay = () => setPlaying(true);
    const onNativePause = () => setPlaying(false);
    audio.addEventListener("play", onNativePlay);
    audio.addEventListener("pause", onNativePause);

    const removeGestureListeners = () => {
      window.removeEventListener("click", onFirstGesture);
      window.removeEventListener("touchend", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
    };

    const tryAutoPlay = async () => {
      if (!autoStart || userPausedRef.current) return;
      try {
        await audio.play();
        setPlaying(true);
        removeGestureListeners();
      } catch {
        // Autoplay blocked until a valid user gesture; keep listener alive
      }
    };

    const onFirstGesture = (e: Event) => {
      if (userPausedRef.current) {
        removeGestureListeners();
        return;
      }
      // Let the music toggle button handle its own click without racing!
      const target = e.target as HTMLElement | null;
      if (target && typeof target.closest === "function" && target.closest("[data-music-toggle]")) {
        return;
      }
      if (audio.paused) {
        void tryAutoPlay();
      } else {
        removeGestureListeners();
      }
    };

    const onVisibility = () => {
      if (document.hidden && !audio.paused) {
        audio.pause();
      } else if (!document.hidden && autoStart && !userPausedRef.current && audio.paused) {
        void tryAutoPlay();
      }
    };

    void tryAutoPlay();
    window.addEventListener("click", onFirstGesture, { passive: true });
    window.addEventListener("touchend", onFirstGesture, { passive: true });
    window.addEventListener("keydown", onFirstGesture);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      removeGestureListeners();
      document.removeEventListener("visibilitychange", onVisibility);
      audio.removeEventListener("play", onNativePlay);
      audio.removeEventListener("pause", onNativePause);
      audio.pause();
      audioRef.current = null;
    };
  }, [src, autoStart]);

  const play = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    userPausedRef.current = false;
    try {
      await audio.play();
      setPlaying(true);
    } catch {
      setPlaying(false);
    }
  }, []);

  const toggle = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      userPausedRef.current = false;
      await play();
    } else {
      userPausedRef.current = true;
      audio.pause();
      setPlaying(false);
    }
  }, [play]);

  return { playing, play, toggle };
}
