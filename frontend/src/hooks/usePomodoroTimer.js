import { useCallback, useEffect, useRef, useState } from "react";
import { PomodoroModes } from "@/lib/data";

function playCompletionChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.08, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.38);
    });
  } catch {
    // Ignore audio context restriction errors
  }
}

export function usePomodoroTimer({ onFocusComplete }) {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState("focus");
  const [attachedTaskId, setAttachedTaskId] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(
    PomodoroModes.focus.minutes * 60
  );

  const endAtRef = useRef(null);
  const onFocusCompleteRef = useRef(onFocusComplete);

  useEffect(() => {
    onFocusCompleteRef.current = onFocusComplete;
  }, [onFocusComplete]);

  useEffect(() => {
    if (!isRunning) {
      endAtRef.current = null;
      return;
    }

    endAtRef.current = Date.now() + secondsLeft * 1000;

    const timerId = setInterval(() => {
      if (!endAtRef.current) return;
      const remaining = Math.max(
        0,
        Math.ceil((endAtRef.current - Date.now()) / 1000)
      );
      setSecondsLeft(remaining);

      if (remaining === 0) {
        clearInterval(timerId);
        endAtRef.current = null;
        setIsRunning(false);
        playCompletionChime();

        if (mode === "focus") {
          const completedMinutes = PomodoroModes.focus.minutes;
          if (attachedTaskId && onFocusCompleteRef.current) {
            onFocusCompleteRef.current(attachedTaskId, completedMinutes);
          }
          setMode("shortBreak");
          setSecondsLeft(PomodoroModes.shortBreak.minutes * 60);
        } else {
          setMode("focus");
          setSecondsLeft(PomodoroModes.focus.minutes * 60);
        }
      }
    }, 500);

    return () => clearInterval(timerId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning, mode, attachedTaskId]);

  const selectMode = useCallback((nextMode) => {
    const cfg = PomodoroModes[nextMode] || PomodoroModes.focus;
    setIsRunning(false);
    endAtRef.current = null;
    setMode(nextMode);
    setSecondsLeft(cfg.minutes * 60);
  }, []);

  const startForTask = useCallback((taskId) => {
    setAttachedTaskId(taskId);
    setMode("focus");
    setSecondsLeft(PomodoroModes.focus.minutes * 60);
    setIsOpen(true);
    setIsRunning(true);
  }, []);

  const toggleRunning = useCallback(() => {
    setIsRunning((prev) => !prev);
  }, []);

  const resetTimer = useCallback(() => {
    const cfg = PomodoroModes[mode] || PomodoroModes.focus;
    setIsRunning(false);
    endAtRef.current = null;
    setSecondsLeft(cfg.minutes * 60);
  }, [mode]);

  const finishFocusEarly = useCallback(() => {
    if (mode !== "focus") return;
    const totalSeconds = PomodoroModes.focus.minutes * 60;
    const elapsedMinutes = Math.max(
      1,
      Math.round((totalSeconds - secondsLeft) / 60)
    );
    setIsRunning(false);
    endAtRef.current = null;
    if (attachedTaskId && onFocusCompleteRef.current) {
      onFocusCompleteRef.current(attachedTaskId, elapsedMinutes);
    }
    setSecondsLeft(totalSeconds);
  }, [mode, secondsLeft, attachedTaskId]);

  return {
    isOpen,
    setIsOpen,
    mode,
    selectMode,
    attachedTaskId,
    setAttachedTaskId,
    isRunning,
    secondsLeft,
    startForTask,
    toggleRunning,
    resetTimer,
    finishFocusEarly,
  };
}
