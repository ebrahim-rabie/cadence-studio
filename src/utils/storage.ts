import {
  createSeedWorkspace,
  DEFAULT_SETTINGS,
  WORKSPACE_SCHEMA_VERSION,
} from '../data/seedData';
import type { WorkspaceState } from '../types';
import { toDateKey } from './date';

export const STORAGE_KEY = 'cadence_studio_workspace_v1';

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

export function validateWorkspacePayload(raw: unknown): WorkspaceState | null {
  if (!isRecord(raw)) return null;
  if (!Array.isArray(raw.tasks) || !Array.isArray(raw.sessions) || !Array.isArray(raw.habits)) {
    return null;
  }

  const rawSettings = isRecord(raw.settings) ? raw.settings : {};
  const theme = rawSettings.theme === 'obsidian' ? 'obsidian' : 'ivory';

  const clampNum = (val: unknown, fallback: number, min: number, max: number): number => {
    if (typeof val !== 'number' || Number.isNaN(val)) return fallback;
    return Math.max(min, Math.min(max, Math.round(val)));
  };

  return {
    version: WORKSPACE_SCHEMA_VERSION,
    settings: {
      theme,
      pomodoroMinutes: clampNum(rawSettings.pomodoroMinutes, DEFAULT_SETTINGS.pomodoroMinutes, 1, 120),
      deepSprintMinutes: clampNum(
        rawSettings.deepSprintMinutes,
        DEFAULT_SETTINGS.deepSprintMinutes,
        5,
        180,
      ),
      shortBreakMinutes: clampNum(
        rawSettings.shortBreakMinutes,
        DEFAULT_SETTINGS.shortBreakMinutes,
        1,
        60,
      ),
      longBreakMinutes: clampNum(
        rawSettings.longBreakMinutes,
        DEFAULT_SETTINGS.longBreakMinutes,
        1,
        90,
      ),
      dailyFocusGoalMinutes: clampNum(
        rawSettings.dailyFocusGoalMinutes,
        DEFAULT_SETTINGS.dailyFocusGoalMinutes,
        15,
        720,
      ),
      soundChimeEnabled:
        typeof rawSettings.soundChimeEnabled === 'boolean'
          ? rawSettings.soundChimeEnabled
          : DEFAULT_SETTINGS.soundChimeEnabled,
      autoStartBreaks:
        typeof rawSettings.autoStartBreaks === 'boolean'
          ? rawSettings.autoStartBreaks
          : DEFAULT_SETTINGS.autoStartBreaks,
    },
    tasks: raw.tasks as WorkspaceState['tasks'],
    sessions: raw.sessions as WorkspaceState['sessions'],
    parkedThoughts: Array.isArray(raw.parkedThoughts)
      ? (raw.parkedThoughts as WorkspaceState['parkedThoughts'])
      : [],
    habits: raw.habits as WorkspaceState['habits'],
    reflections: isRecord(raw.reflections)
      ? (raw.reflections as WorkspaceState['reflections'])
      : {},
    activeTaskId: typeof raw.activeTaskId === 'string' ? raw.activeTaskId : undefined,
  };
}

export function loadWorkspace(todayKey: string = toDateKey()): WorkspaceState {
  try {
    const serialized = window.localStorage.getItem(STORAGE_KEY);
    if (!serialized) {
      const seeded = createSeedWorkspace(todayKey);
      saveWorkspace(seeded);
      return seeded;
    }
    const parsed: unknown = JSON.parse(serialized);
    const validated = validateWorkspacePayload(parsed);
    if (!validated) {
      return createSeedWorkspace(todayKey);
    }
    return validated;
  } catch {
    return createSeedWorkspace(todayKey);
  }
}

export function saveWorkspace(state: WorkspaceState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
