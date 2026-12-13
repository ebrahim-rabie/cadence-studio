import type { FocusSession, Habit, TaskCategory } from '../types';
import { CATEGORIES } from './categories';
import { addDays, formatShortWeekday, getRollingDays, parseDateKey } from './date';

export function calculateDateStreak(completedDates: string[], todayKey: string): number {
  if (completedDates.length === 0) return 0;
  const dateSet = new Set(completedDates);

  let cursor = todayKey;
  if (!dateSet.has(cursor)) {
    const yesterday = addDays(todayKey, -1);
    if (!dateSet.has(yesterday)) {
      return 0;
    }
    cursor = yesterday;
  }

  let streak = 0;
  while (dateSet.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function calculateFocusStreak(sessions: FocusSession[], todayKey: string): number {
  const activeDates = Array.from(
    new Set(sessions.filter((s) => s.durationMinutes > 0).map((s) => s.dateKey)),
  );
  return calculateDateStreak(activeDates, todayKey);
}

export interface HeatmapCell {
  dateKey: string;
  focusMinutes: number;
  habitsCompleted: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export function buildHeatmapCells(
  sessions: FocusSession[],
  habits: Habit[],
  todayKey: string,
  weeks = 12,
): HeatmapCell[] {
  const todayDate = parseDateKey(todayKey);
  // Align end of grid to the Saturday of the current week so columns form clean Sun-Sat weeks
  const dayOfWeek = todayDate.getDay(); // 0=Sun..6=Sat
  const totalDays = weeks * 7;
  const gridStartKey = addDays(todayKey, -(totalDays - 1 - (6 - dayOfWeek)));

  const minutesByDate = new Map<string, number>();
  for (const s of sessions) {
    minutesByDate.set(s.dateKey, (minutesByDate.get(s.dateKey) ?? 0) + s.durationMinutes);
  }

  const habitsByDate = new Map<string, number>();
  for (const h of habits) {
    for (const d of h.completedDates) {
      habitsByDate.set(d, (habitsByDate.get(d) ?? 0) + 1);
    }
  }

  const cells: HeatmapCell[] = [];
  for (let i = 0; i < totalDays; i += 1) {
    const dateKey = addDays(gridStartKey, i);
    if (dateKey > todayKey) {
      cells.push({
        dateKey,
        focusMinutes: 0,
        habitsCompleted: 0,
        level: 0,
      });
      continue;
    }
    const focusMinutes = minutesByDate.get(dateKey) ?? 0;
    const habitsCompleted = habitsByDate.get(dateKey) ?? 0;
    const score = focusMinutes + habitsCompleted * 20;

    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (score >= 180) level = 4;
    else if (score >= 110) level = 3;
    else if (score >= 55) level = 2;
    else if (score > 0) level = 1;

    cells.push({
      dateKey,
      focusMinutes,
      habitsCompleted,
      level,
    });
  }

  return cells;
}

export interface DailyBarPoint {
  dateKey: string;
  label: string;
  minutes: number;
  sessionsCount: number;
}

export function buildWeeklyFocusSeries(
  sessions: FocusSession[],
  todayKey: string,
): DailyBarPoint[] {
  const days = getRollingDays(todayKey, 7);
  return days.map((dateKey) => {
    const daySessions = sessions.filter((s) => s.dateKey === dateKey);
    const minutes = daySessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    const { weekday } = formatShortWeekday(dateKey);
    return {
      dateKey,
      label: dateKey === todayKey ? 'Today' : weekday,
      minutes,
      sessionsCount: daySessions.length,
    };
  });
}

export interface CategoryBreakdownItem {
  category: TaskCategory;
  label: string;
  minutes: number;
  percentage: number;
  color: string;
}

export function buildCategoryBreakdown(sessions: FocusSession[]): CategoryBreakdownItem[] {
  const total = sessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const sums = new Map<TaskCategory, number>();
  for (const s of sessions) {
    sums.set(s.category, (sums.get(s.category) ?? 0) + s.durationMinutes);
  }

  return CATEGORIES.map((cat) => {
    const minutes = sums.get(cat.id) ?? 0;
    const percentage = total > 0 ? Math.round((minutes / total) * 100) : 0;
    return {
      category: cat.id,
      label: cat.label,
      minutes,
      percentage,
      color: cat.chartColor,
    };
  }).sort((a, b) => b.minutes - a.minutes);
}

export interface DaypartBucket {
  id: string;
  label: string;
  range: string;
  minutes: number;
}

export function buildDaypartDistribution(sessions: FocusSession[]): {
  buckets: DaypartBucket[];
  peakWindowLabel: string;
} {
  const buckets: DaypartBucket[] = [
    { id: 'morning', label: 'Morning', range: '06:00–11:59', minutes: 0 },
    { id: 'afternoon', label: 'Afternoon', range: '12:00–16:59', minutes: 0 },
    { id: 'evening', label: 'Evening', range: '17:00–21:59', minutes: 0 },
    { id: 'night', label: 'Late Night', range: '22:00–05:59', minutes: 0 },
  ];

  for (const s of sessions) {
    if (s.startHour >= 6 && s.startHour < 12) buckets[0].minutes += s.durationMinutes;
    else if (s.startHour >= 12 && s.startHour < 17) buckets[1].minutes += s.durationMinutes;
    else if (s.startHour >= 17 && s.startHour < 22) buckets[2].minutes += s.durationMinutes;
    else buckets[3].minutes += s.durationMinutes;
  }

  const best = [...buckets].sort((a, b) => b.minutes - a.minutes)[0];
  const peakWindowLabel = best && best.minutes > 0 ? `${best.label} (${best.range})` : 'No sessions yet';

  return { buckets, peakWindowLabel };
}
