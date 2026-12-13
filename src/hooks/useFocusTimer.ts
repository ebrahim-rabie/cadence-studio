import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FocusSessionMode, StudioSettings, TimerMode } from '../types';
import { ambientAudio } from '../utils/ambientAudio';
import { formatTimerSeconds } from '../utils/date';
import { sendDesktopNotification } from '../utils/desktopBridge';

interface UseFocusTimerOptions {
  settings: StudioSettings;
  activeTaskId?: string;
  onFocusSessionCompleted: (params: {
    durationMinutes: number;
    mode: FocusSessionMode;
    taskId?: string;
  }) => void;
  onNotify: (message: string) => void;
}

export interface FocusTimerController {
  mode: TimerMode;
  isRunning: boolean;
  displaySeconds: number;
  totalSeconds: number;
  elapsedSeconds: number;
  progressRatio: number;
  isFocusMode: boolean;
  flowEarnedBreakMinutes: number;
  start: () => void;
  pause: () => void;
  toggle: () => void;
  reset: () => void;
  switchMode: (nextMode: TimerMode) => void;
  completeAndBank: () => void;
}

function getDurationSecondsForMode(mode: TimerMode, settings: StudioSettings): number {
  switch (mode) {
    case 'pomodoro':
      return settings.pomodoroMinutes * 60;
    case 'deep-sprint':
      return settings.deepSprintMinutes * 60;
    case 'short-break':
      return settings.shortBreakMinutes * 60;
    case 'long-break':
      return settings.longBreakMinutes * 60;
    case 'flowmodoro':
      return 0;
  }
}

export function useFocusTimer({
  settings,
  activeTaskId,
  onFocusSessionCompleted,
  onNotify,
}: UseFocusTimerOptions): FocusTimerController {
  const [mode, setMode] = useState<TimerMode>('pomodoro');
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Anchor timestamp when running: startedAtMs = Date.now() - elapsedSeconds * 1000
  const startedAtMsRef = useRef<number | null>(null);

  const totalSeconds = useMemo(() => getDurationSecondsForMode(mode, settings), [mode, settings]);
  const isFocusMode = mode === 'pomodoro' || mode === 'deep-sprint' || mode === 'flowmodoro';

  // Keep refs updated for interval completion callback
  const latestRef = useRef({
    mode,
    totalSeconds,
    settings,
    activeTaskId,
    onFocusSessionCompleted,
    onNotify,
  });
  useEffect(() => {
    latestRef.current = {
      mode,
      totalSeconds,
      settings,
      activeTaskId,
      onFocusSessionCompleted,
      onNotify,
    };
  }, [mode, totalSeconds, settings, activeTaskId, onFocusSessionCompleted, onNotify]);

  const start = useCallback(() => {
    setIsRunning((prev) => {
      if (prev) return prev;
      startedAtMsRef.current = Date.now() - elapsedSeconds * 1000;
      return true;
    });
  }, [elapsedSeconds]);

  const pause = useCallback(() => {
    setIsRunning((prev) => {
      if (!prev) return prev;
      if (startedAtMsRef.current !== null) {
        const nextElapsed = Math.floor((Date.now() - startedAtMsRef.current) / 1000);
        setElapsedSeconds(Math.max(0, nextElapsed));
      }
      startedAtMsRef.current = null;
      return false;
    });
  }, []);

  const toggle = useCallback(() => {
    if (isRunning) {
      pause();
    } else {
      start();
    }
  }, [isRunning, pause, start]);

  const reset = useCallback(() => {
    setIsRunning(false);
    startedAtMsRef.current = null;
    setElapsedSeconds(0);
  }, []);

  const switchMode = useCallback((nextMode: TimerMode) => {
    setIsRunning(false);
    startedAtMsRef.current = null;
    setMode(nextMode);
    setElapsedSeconds(0);
  }, []);

  const completeAndBank = useCallback(() => {
    if (!isFocusMode) {
      switchMode('pomodoro');
      return;
    }

    const currentElapsed =
      isRunning && startedAtMsRef.current !== null
        ? Math.floor((Date.now() - startedAtMsRef.current) / 1000)
        : elapsedSeconds;

    const bankedMinutes = Math.max(1, Math.round(currentElapsed / 60));
    setIsRunning(false);
    startedAtMsRef.current = null;
    setElapsedSeconds(0);

    if (settings.soundChimeEnabled) {
      ambientAudio.playCompletionChime();
    }

    onFocusSessionCompleted({
      durationMinutes: bankedMinutes,
      mode: mode as FocusSessionMode,
      taskId: activeTaskId,
    });
    onNotify(`Logged ${bankedMinutes}m focus block`);
  }, [
    isFocusMode,
    isRunning,
    elapsedSeconds,
    settings.soundChimeEnabled,
    onFocusSessionCompleted,
    mode,
    activeTaskId,
    onNotify,
    switchMode,
  ]);

  useEffect(() => {
    if (!isRunning) return undefined;

    const interval = window.setInterval(() => {
      if (startedAtMsRef.current === null) return;
      const nextElapsed = Math.max(0, Math.floor((Date.now() - startedAtMsRef.current) / 1000));
      const {
        mode: curMode,
        totalSeconds: curTotal,
        settings: curSettings,
        activeTaskId: curTaskId,
        onFocusSessionCompleted: recordFn,
        onNotify: notifyFn,
      } = latestRef.current;

      if (curMode !== 'flowmodoro' && curTotal > 0 && nextElapsed >= curTotal) {
        // Countdown finished!
        startedAtMsRef.current = null;
        setIsRunning(false);
        setElapsedSeconds(0);

        if (curSettings.soundChimeEnabled) {
          ambientAudio.playCompletionChime();
        }

        if (curMode === 'pomodoro' || curMode === 'deep-sprint') {
          const mins = Math.round(curTotal / 60);
          recordFn({
            durationMinutes: mins,
            mode: curMode,
            taskId: curTaskId,
          });
          notifyFn(`Completed ${mins}m focus block!`);
          sendDesktopNotification(
            'Focus Block Complete',
            `Logged ${mins}m of deep work. Time for a short recovery break.`,
          );
          setMode('short-break');
          if (curSettings.autoStartBreaks) {
            startedAtMsRef.current = Date.now();
            setIsRunning(true);
          }
        } else {
          notifyFn('Break finished — ready for your next block');
          sendDesktopNotification(
            'Recovery Break Complete',
            'Ready to jump into your next deep work sprint.',
          );
          setMode('pomodoro');
        }
      } else {
        setElapsedSeconds(nextElapsed);
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [isRunning]);

  const displaySeconds =
    mode === 'flowmodoro' ? elapsedSeconds : Math.max(0, totalSeconds - elapsedSeconds);

  const progressRatio =
    mode === 'flowmodoro'
      ? Math.min(1, (elapsedSeconds % 3600) / 3600)
      : totalSeconds > 0
        ? Math.min(1, elapsedSeconds / totalSeconds)
        : 0;

  useEffect(() => {
    if (isRunning) {
      const tag = isFocusMode ? 'Focus' : 'Break';
      document.title = `${formatTimerSeconds(displaySeconds)} · ${tag} — Cadence`;
    } else {
      document.title = 'Cadence — Deep Work, Time-Blocking & Habit Studio';
    }
  }, [isRunning, displaySeconds, isFocusMode]);

  const flowEarnedBreakMinutes = Math.max(1, Math.round(elapsedSeconds / 60 / 5));

  return {
    mode,
    isRunning,
    displaySeconds,
    totalSeconds,
    elapsedSeconds,
    progressRatio,
    isFocusMode,
    flowEarnedBreakMinutes,
    start,
    pause,
    toggle,
    reset,
    switchMode,
    completeAndBank,
  };
}
