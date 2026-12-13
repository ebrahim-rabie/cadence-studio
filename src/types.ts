export type ViewId = 'focus' | 'planner' | 'habits' | 'insights';

export type ThemeMode = 'ivory' | 'obsidian';

export type TaskCategory =
  | 'deep-work'
  | 'engineering'
  | 'design'
  | 'learning'
  | 'admin';

export type TaskPriority = 'high' | 'medium' | 'low';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  notes: string;
  category: TaskCategory;
  priority: TaskPriority;
  estimatedMinutes: number;
  focusedMinutes: number;
  completedSessions: number;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
  scheduledDate?: string; // YYYY-MM-DD
  scheduledStartMinutes?: number; // Minutes since 00:00, e.g. 540 = 09:00
  subtasks: Subtask[];
}

export type TimerMode =
  | 'pomodoro'
  | 'deep-sprint'
  | 'short-break'
  | 'long-break'
  | 'flowmodoro';

export type FocusSessionMode = 'pomodoro' | 'deep-sprint' | 'flowmodoro';

export interface FocusSession {
  id: string;
  taskId?: string;
  taskTitle: string;
  category: TaskCategory;
  mode: FocusSessionMode;
  durationMinutes: number;
  completedAt: string; // ISO string
  dateKey: string; // YYYY-MM-DD
  startHour: number; // 0..23
}

export interface ParkedThought {
  id: string;
  text: string;
  createdAt: string;
  convertedToTask: boolean;
}

export type HabitColor = 'amber' | 'sage' | 'cobalt' | 'plum' | 'rose';

export interface Habit {
  id: string;
  title: string;
  description: string;
  color: HabitColor;
  targetDaysPerWeek: number; // 1..7
  completedDates: string[]; // YYYY-MM-DD
  createdAt: string;
}

export interface DailyReflection {
  dateKey: string; // YYYY-MM-DD
  energyLevel: 1 | 2 | 3 | 4 | 5;
  highlightWin: string;
  notes: string;
  updatedAt: string;
}

export interface StudioSettings {
  theme: ThemeMode;
  pomodoroMinutes: number;
  deepSprintMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  dailyFocusGoalMinutes: number;
  soundChimeEnabled: boolean;
  autoStartBreaks: boolean;
}

export interface WorkspaceState {
  version: number;
  settings: StudioSettings;
  tasks: TaskItem[];
  sessions: FocusSession[];
  parkedThoughts: ParkedThought[];
  habits: Habit[];
  reflections: Record<string, DailyReflection>;
  activeTaskId?: string;
}

export type SoundscapeId = 'off' | 'rain' | 'brown-noise' | 'warm-drone';
