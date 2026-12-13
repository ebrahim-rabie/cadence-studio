import type {
  DailyReflection,
  FocusSession,
  Habit,
  StudioSettings,
  TaskCategory,
  TaskItem,
  WorkspaceState,
} from '../types';
import { addDays, toDateKey } from '../utils/date';

export const WORKSPACE_SCHEMA_VERSION = 1;

export const DEFAULT_SETTINGS: StudioSettings = {
  theme: 'ivory',
  pomodoroMinutes: 25,
  deepSprintMinutes: 50,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  dailyFocusGoalMinutes: 150,
  soundChimeEnabled: true,
  autoStartBreaks: false,
};

export function createBlankWorkspace(theme = DEFAULT_SETTINGS.theme): WorkspaceState {
  return {
    version: WORKSPACE_SCHEMA_VERSION,
    settings: { ...DEFAULT_SETTINGS, theme },
    tasks: [],
    sessions: [],
    parkedThoughts: [],
    habits: [],
    reflections: {},
    activeTaskId: undefined,
  };
}

export function createSeedWorkspace(todayKey: string = toDateKey()): WorkspaceState {
  const nowIso = new Date().toISOString();

  const tasks: TaskItem[] = [
    {
      id: 'task_arch_spec',
      title: 'Finalize local-first sync architecture RFC',
      notes: 'Document conflict resolution guarantees, storage quota limits, and schema migrations.',
      category: 'deep-work',
      priority: 'high',
      estimatedMinutes: 75,
      focusedMinutes: 50,
      completedSessions: 2,
      completed: false,
      createdAt: nowIso,
      scheduledDate: todayKey,
      scheduledStartMinutes: 9 * 60,
      subtasks: [
        { id: 'sub_1', title: 'Outline state versioning strategy', completed: true },
        { id: 'sub_2', title: 'Benchmark JSON serialization payload', completed: true },
        { id: 'sub_3', title: 'Write edge-case recovery section', completed: false },
      ],
    },
    {
      id: 'task_ui_audit',
      title: 'Refine keyboard navigation & focus ring contrast',
      notes: 'Verify tab order across modal dialogs, command palette, and timeline slots.',
      category: 'design',
      priority: 'high',
      estimatedMinutes: 50,
      focusedMinutes: 25,
      completedSessions: 1,
      completed: false,
      createdAt: nowIso,
      scheduledDate: todayKey,
      scheduledStartMinutes: 11 * 60,
      subtasks: [
        { id: 'sub_4', title: 'Audit light & dark contrast tokens', completed: true },
        { id: 'sub_5', title: 'Test Escape & Ctrl+K shortcuts', completed: false },
      ],
    },
    {
      id: 'task_perf_tests',
      title: 'Write unit & integration suite for analytics engine',
      notes: 'Cover streak rollover at midnight, 12-week heatmap levels, and JSON import validation.',
      category: 'engineering',
      priority: 'medium',
      estimatedMinutes: 50,
      focusedMinutes: 0,
      completedSessions: 0,
      completed: false,
      createdAt: nowIso,
      scheduledDate: todayKey,
      scheduledStartMinutes: 14 * 60,
      subtasks: [
        { id: 'sub_6', title: 'Streak continuity tests', completed: false },
        { id: 'sub_7', title: 'Corrupted payload fallback test', completed: false },
      ],
    },
    {
      id: 'task_paper_read',
      title: 'Read notes on Web Audio procedural noise synthesis',
      notes: 'Compare brownian integration vs pink-noise Paul Kellet filter stability.',
      category: 'learning',
      priority: 'medium',
      estimatedMinutes: 25,
      focusedMinutes: 0,
      completedSessions: 0,
      completed: false,
      createdAt: nowIso,
      subtasks: [],
    },
    {
      id: 'task_inbox_zero',
      title: 'Triage weekly engineering PR reviews & release notes',
      notes: 'Keep batch strictly under 30 minutes.',
      category: 'admin',
      priority: 'low',
      estimatedMinutes: 25,
      focusedMinutes: 25,
      completedSessions: 1,
      completed: true,
      completedAt: nowIso,
      createdAt: nowIso,
      scheduledDate: todayKey,
      scheduledStartMinutes: 16 * 60,
      subtasks: [],
    },
  ];

  // Deterministic 56-day realistic session history so heatmap & weekly charts feel alive immediately
  const categoriesCycle: TaskCategory[] = [
    'deep-work',
    'engineering',
    'design',
    'learning',
    'deep-work',
    'engineering',
    'admin',
  ];
  const titlesCycle = [
    'Architecture deep work block',
    'TypeScript domain modeling',
    'Design token calibration',
    'Systems paper study',
    'Core feature sprint',
    'Automated test suite',
    'Weekly planning & review',
  ];

  const sessions: FocusSession[] = [];
  for (let offset = 45; offset >= 1; offset -= 1) {
    // Natural rhythm: skip an occasional rest day (~every 9th day, never yesterday so streak is active)
    if (offset > 5 && offset % 9 === 0) continue;

    const dateKey = addDays(todayKey, -offset);
    const blocksCount = (offset % 3) + 2; // 2 to 4 sessions
    for (let b = 0; b < blocksCount; b += 1) {
      const idx = (offset + b) % categoriesCycle.length;
      const durationMinutes = b === 0 ? 50 : 25;
      const startHour = b === 0 ? 9 : b === 1 ? 11 : b === 2 ? 15 : 19;
      sessions.push({
        id: `seed_sess_${offset}_${b}`,
        taskTitle: titlesCycle[idx],
        category: categoriesCycle[idx],
        mode: durationMinutes === 50 ? 'deep-sprint' : 'pomodoro',
        durationMinutes,
        completedAt: `${dateKey}T${String(startHour).padStart(2, '0')}:30:00.000Z`,
        dateKey,
        startHour,
      });
    }
  }

  // Today's sessions (100m completed toward 150m goal!)
  sessions.push(
    {
      id: 'seed_today_1',
      taskId: 'task_arch_spec',
      taskTitle: 'Finalize local-first sync architecture RFC',
      category: 'deep-work',
      mode: 'deep-sprint',
      durationMinutes: 50,
      completedAt: `${todayKey}T09:50:00.000Z`,
      dateKey: todayKey,
      startHour: 9,
    },
    {
      id: 'seed_today_2',
      taskId: 'task_ui_audit',
      taskTitle: 'Refine keyboard navigation & focus ring contrast',
      category: 'design',
      mode: 'pomodoro',
      durationMinutes: 25,
      completedAt: `${todayKey}T11:25:00.000Z`,
      dateKey: todayKey,
      startHour: 11,
    },
    {
      id: 'seed_today_3',
      taskId: 'task_inbox_zero',
      taskTitle: 'Triage weekly engineering PR reviews & release notes',
      category: 'admin',
      mode: 'pomodoro',
      durationMinutes: 25,
      completedAt: `${todayKey}T13:25:00.000Z`,
      dateKey: todayKey,
      startHour: 13,
    },
  );

  const buildHabitDates = (patternFn: (daysAgo: number) => boolean): string[] => {
    const dates: string[] = [];
    for (let d = 35; d >= 0; d -= 1) {
      if (patternFn(d)) {
        dates.push(addDays(todayKey, -d));
      }
    }
    return dates;
  };

  const habits: Habit[] = [
    {
      id: 'hab_deep_block',
      title: '90m Maker Block Before Noon',
      description: 'Protect the first morning hours before opening chat or email.',
      color: 'amber',
      targetDaysPerWeek: 5,
      completedDates: buildHabitDates((d) => d === 0 || (d <= 6 ? true : d % 6 !== 0)),
      createdAt: nowIso,
    },
    {
      id: 'hab_walk',
      title: 'Daylight Reset Walk (20m)',
      description: 'Step outside without screens between afternoon blocks.',
      color: 'sage',
      targetDaysPerWeek: 6,
      completedDates: buildHabitDates((d) => d !== 0 && (d <= 5 || d % 4 !== 0)),
      createdAt: nowIso,
    },
    {
      id: 'hab_reading',
      title: 'Technical Reading / Paper Notes',
      description: 'Read 15 pages or annotate one engineering article.',
      color: 'cobalt',
      targetDaysPerWeek: 5,
      completedDates: buildHabitDates((d) => d === 0 || d % 2 === 1 || d <= 3),
      createdAt: nowIso,
    },
    {
      id: 'hab_shutdown',
      title: 'Evening Shutdown & Tomorrow Top-3',
      description: 'Clear parked thoughts and time-block tomorrow’s first task.',
      color: 'plum',
      targetDaysPerWeek: 5,
      completedDates: buildHabitDates((d) => d !== 0 && d % 5 !== 0),
      createdAt: nowIso,
    },
  ];

  const reflections: Record<string, DailyReflection> = {
    [todayKey]: {
      dateKey: todayKey,
      energyLevel: 4,
      highlightWin: 'Locked in the local-first schema and knocked out two crisp morning blocks.',
      notes: 'Brown noise + phone in another room made the 09:00 block effortless. Keep afternoon scope tight.',
      updatedAt: nowIso,
    },
  };

  return {
    version: WORKSPACE_SCHEMA_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    tasks,
    sessions,
    parkedThoughts: [
      {
        id: 'thought_1',
        text: 'Check whether exported JSON backup should include ISO date in filename',
        createdAt: nowIso,
        convertedToTask: false,
      },
    ],
    habits,
    reflections,
    activeTaskId: 'task_arch_spec',
  };
}
