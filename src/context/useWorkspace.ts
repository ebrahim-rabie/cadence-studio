import { createContext, useContext } from 'react';
import type {
  DailyReflection,
  FocusSession,
  FocusSessionMode,
  HabitColor,
  StudioSettings,
  Subtask,
  TaskCategory,
  TaskItem,
  TaskPriority,
  WorkspaceState,
} from '../types';

export interface NewTaskInput {
  title: string;
  notes?: string;
  category: TaskCategory;
  priority: TaskPriority;
  estimatedMinutes: number;
  scheduledDate?: string;
  scheduledStartMinutes?: number;
  subtasks?: Subtask[];
}

export interface WorkspaceContextValue {
  state: WorkspaceState;
  todayKey: string;
  setActiveTask: (taskId: string | undefined) => void;
  addTask: (input: NewTaskInput) => TaskItem;
  updateTask: (taskId: string, patch: Partial<TaskItem>) => void;
  deleteTask: (taskId: string) => void;
  toggleTaskComplete: (taskId: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  scheduleTask: (taskId: string, dateKey: string, startMinutes: number) => void;
  unscheduleTask: (taskId: string) => void;
  recordFocusSession: (params: {
    durationMinutes: number;
    mode: FocusSessionMode;
    taskId?: string;
    fallbackCategory?: TaskCategory;
  }) => FocusSession;
  addParkedThought: (text: string) => void;
  convertThoughtToTask: (thoughtId: string) => TaskItem | null;
  deleteParkedThought: (thoughtId: string) => void;
  addHabit: (input: {
    title: string;
    description: string;
    color: HabitColor;
    targetDaysPerWeek: number;
  }) => void;
  toggleHabitDate: (habitId: string, dateKey: string) => void;
  deleteHabit: (habitId: string) => void;
  saveReflection: (input: Omit<DailyReflection, 'updatedAt'>) => void;
  updateSettings: (patch: Partial<StudioSettings>) => void;
  toggleTheme: () => void;
  resetToCleanSlate: () => void;
  restoreSeedWorkspace: () => void;
  importWorkspace: (nextState: WorkspaceState) => void;
}

export const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used inside WorkspaceProvider');
  }
  return ctx;
}
