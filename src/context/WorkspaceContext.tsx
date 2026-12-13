import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { createBlankWorkspace, createSeedWorkspace } from '../data/seedData';
import type {
  DailyReflection,
  FocusSession,
  FocusSessionMode,
  Habit,
  HabitColor,
  StudioSettings,
  TaskCategory,
  TaskItem,
  WorkspaceState,
} from '../types';
import { createId, toDateKey } from '../utils/date';
import { loadWorkspace, saveWorkspace } from '../utils/storage';
import {
  WorkspaceContext,
  type NewTaskInput,
  type WorkspaceContextValue,
} from './useWorkspace';

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [todayKey] = useState<string>(() => toDateKey());
  const [state, setState] = useState<WorkspaceState>(() => loadWorkspace(toDateKey()));

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.settings.theme);
    saveWorkspace(state);
  }, [state]);

  const setActiveTask = useCallback((taskId: string | undefined) => {
    setState((prev) => ({ ...prev, activeTaskId: taskId }));
  }, []);

  const addTask = useCallback((input: NewTaskInput): TaskItem => {
    const newTask: TaskItem = {
      id: createId('task'),
      title: input.title.trim(),
      notes: (input.notes ?? '').trim(),
      category: input.category,
      priority: input.priority,
      estimatedMinutes: Math.max(5, input.estimatedMinutes),
      focusedMinutes: 0,
      completedSessions: 0,
      completed: false,
      createdAt: new Date().toISOString(),
      scheduledDate: input.scheduledDate,
      scheduledStartMinutes: input.scheduledStartMinutes,
      subtasks: input.subtasks ?? [],
    };
    setState((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
      activeTaskId: prev.activeTaskId ?? newTask.id,
    }));
    return newTask;
  }, []);

  const updateTask = useCallback((taskId: string, patch: Partial<TaskItem>) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t)),
    }));
  }, []);

  const deleteTask = useCallback((taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
      activeTaskId: prev.activeTaskId === taskId ? undefined : prev.activeTaskId,
    }));
  }, []);

  const toggleTaskComplete = useCallback((taskId: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const nextCompleted = !t.completed;
        return {
          ...t,
          completed: nextCompleted,
          completedAt: nextCompleted ? now : undefined,
        };
      }),
    }));
  }, []);

  const toggleSubtask = useCallback((taskId: string, subtaskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        return {
          ...t,
          subtasks: t.subtasks.map((s) =>
            s.id === subtaskId ? { ...s, completed: !s.completed } : s,
          ),
        };
      }),
    }));
  }, []);

  const scheduleTask = useCallback((taskId: string, dateKey: string, startMinutes: number) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? { ...t, scheduledDate: dateKey, scheduledStartMinutes: startMinutes }
          : t,
      ),
    }));
  }, []);

  const unscheduleTask = useCallback((taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? { ...t, scheduledDate: undefined, scheduledStartMinutes: undefined }
          : t,
      ),
    }));
  }, []);

  const recordFocusSession = useCallback(
    ({
      durationMinutes,
      mode,
      taskId,
      fallbackCategory = 'deep-work',
    }: {
      durationMinutes: number;
      mode: FocusSessionMode;
      taskId?: string;
      fallbackCategory?: TaskCategory;
    }): FocusSession => {
      const now = new Date();
      const cleanMins = Math.max(1, Math.round(durationMinutes));
      const dateKey = toDateKey(now);

      let createdSession: FocusSession = {
        id: createId('sess'),
        taskId,
        taskTitle: 'Unlinked Deep Focus Session',
        category: fallbackCategory,
        mode,
        durationMinutes: cleanMins,
        completedAt: now.toISOString(),
        dateKey,
        startHour: now.getHours(),
      };

      setState((prev) => {
        const targetTask = taskId ? prev.tasks.find((t) => t.id === taskId) : undefined;
        createdSession = {
          ...createdSession,
          taskTitle: targetTask ? targetTask.title : 'Unlinked Deep Focus Session',
          category: targetTask ? targetTask.category : fallbackCategory,
        };

        const updatedTasks = targetTask
          ? prev.tasks.map((t) =>
              t.id === targetTask.id
                ? {
                    ...t,
                    focusedMinutes: t.focusedMinutes + cleanMins,
                    completedSessions: t.completedSessions + 1,
                  }
                : t,
            )
          : prev.tasks;

        return {
          ...prev,
          tasks: updatedTasks,
          sessions: [...prev.sessions, createdSession],
        };
      });

      return createdSession;
    },
    [],
  );

  const addParkedThought = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      parkedThoughts: [
        {
          id: createId('thought'),
          text: trimmed,
          createdAt: new Date().toISOString(),
          convertedToTask: false,
        },
        ...prev.parkedThoughts,
      ],
    }));
  }, []);

  const convertThoughtToTask = useCallback((thoughtId: string): TaskItem | null => {
    let created: TaskItem | null = null;
    setState((prev) => {
      const thought = prev.parkedThoughts.find((p) => p.id === thoughtId);
      if (!thought) return prev;
      created = {
        id: createId('task'),
        title: thought.text,
        notes: 'Promoted from Focus Parking Lot',
        category: 'deep-work',
        priority: 'medium',
        estimatedMinutes: 25,
        focusedMinutes: 0,
        completedSessions: 0,
        completed: false,
        createdAt: new Date().toISOString(),
        subtasks: [],
      };
      return {
        ...prev,
        tasks: [created, ...prev.tasks],
        parkedThoughts: prev.parkedThoughts.filter((p) => p.id !== thoughtId),
      };
    });
    return created;
  }, []);

  const deleteParkedThought = useCallback((thoughtId: string) => {
    setState((prev) => ({
      ...prev,
      parkedThoughts: prev.parkedThoughts.filter((p) => p.id !== thoughtId),
    }));
  }, []);

  const addHabit = useCallback(
    (input: {
      title: string;
      description: string;
      color: HabitColor;
      targetDaysPerWeek: number;
    }) => {
      const trimmed = input.title.trim();
      if (!trimmed) return;
      const newHabit: Habit = {
        id: createId('hab'),
        title: trimmed,
        description: input.description.trim(),
        color: input.color,
        targetDaysPerWeek: Math.max(1, Math.min(7, input.targetDaysPerWeek)),
        completedDates: [],
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        habits: [...prev.habits, newHabit],
      }));
    },
    [],
  );

  const toggleHabitDate = useCallback((habitId: string, dateKey: string) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const exists = h.completedDates.includes(dateKey);
        const completedDates = exists
          ? h.completedDates.filter((d) => d !== dateKey)
          : [...h.completedDates, dateKey];
        return { ...h, completedDates };
      }),
    }));
  }, []);

  const deleteHabit = useCallback((habitId: string) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== habitId),
    }));
  }, []);

  const saveReflection = useCallback((input: Omit<DailyReflection, 'updatedAt'>) => {
    setState((prev) => ({
      ...prev,
      reflections: {
        ...prev.reflections,
        [input.dateKey]: {
          ...input,
          updatedAt: new Date().toISOString(),
        },
      },
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<StudioSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'ivory' ? 'obsidian' : 'ivory',
      },
    }));
  }, []);

  const resetToCleanSlate = useCallback(() => {
    setState((prev) => createBlankWorkspace(prev.settings.theme));
  }, []);

  const restoreSeedWorkspace = useCallback(() => {
    setState((prev) => {
      const seeded = createSeedWorkspace(todayKey);
      return {
        ...seeded,
        settings: {
          ...seeded.settings,
          theme: prev.settings.theme,
        },
      };
    });
  }, [todayKey]);

  const importWorkspace = useCallback((nextState: WorkspaceState) => {
    setState(nextState);
  }, []);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      state,
      todayKey,
      setActiveTask,
      addTask,
      updateTask,
      deleteTask,
      toggleTaskComplete,
      toggleSubtask,
      scheduleTask,
      unscheduleTask,
      recordFocusSession,
      addParkedThought,
      convertThoughtToTask,
      deleteParkedThought,
      addHabit,
      toggleHabitDate,
      deleteHabit,
      saveReflection,
      updateSettings,
      toggleTheme,
      resetToCleanSlate,
      restoreSeedWorkspace,
      importWorkspace,
    }),
    [
      state,
      todayKey,
      setActiveTask,
      addTask,
      updateTask,
      deleteTask,
      toggleTaskComplete,
      toggleSubtask,
      scheduleTask,
      unscheduleTask,
      recordFocusSession,
      addParkedThought,
      convertThoughtToTask,
      deleteParkedThought,
      addHabit,
      toggleHabitDate,
      deleteHabit,
      saveReflection,
      updateSettings,
      toggleTheme,
      resetToCleanSlate,
      restoreSeedWorkspace,
      importWorkspace,
    ],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}
