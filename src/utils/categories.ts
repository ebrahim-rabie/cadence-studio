import type { HabitColor, TaskCategory, TaskPriority } from '../types';

export interface CategoryMeta {
  id: TaskCategory;
  label: string;
  badgeClass: string;
  borderClass: string;
  chartColor: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'deep-work',
    label: 'Deep Work',
    badgeClass: 'cat-deep-work',
    borderClass: 'cat-border-deep-work',
    chartColor: 'var(--accent)',
  },
  {
    id: 'engineering',
    label: 'Engineering',
    badgeClass: 'cat-engineering',
    borderClass: 'cat-border-engineering',
    chartColor: 'var(--cobalt)',
  },
  {
    id: 'design',
    label: 'Design',
    badgeClass: 'cat-design',
    borderClass: 'cat-border-design',
    chartColor: 'var(--plum)',
  },
  {
    id: 'learning',
    label: 'Learning',
    badgeClass: 'cat-learning',
    borderClass: 'cat-border-learning',
    chartColor: 'var(--sage)',
  },
  {
    id: 'admin',
    label: 'Admin & Ops',
    badgeClass: 'cat-admin',
    borderClass: 'cat-border-admin',
    chartColor: 'var(--warning)',
  },
];

export const CATEGORY_MAP: Record<TaskCategory, CategoryMeta> = {
  'deep-work': CATEGORIES[0],
  engineering: CATEGORIES[1],
  design: CATEGORIES[2],
  learning: CATEGORIES[3],
  admin: CATEGORIES[4],
};

export const PRIORITY_LABELS: Record<TaskPriority, { label: string; className: string }> = {
  high: { label: 'High', className: 'prio-high' },
  medium: { label: 'Medium', className: 'prio-medium' },
  low: { label: 'Low', className: 'prio-low' },
};

export const HABIT_COLORS: { id: HabitColor; label: string; cssVar: string }[] = [
  { id: 'amber', label: 'Terracotta', cssVar: 'var(--accent)' },
  { id: 'sage', label: 'Forest Sage', cssVar: 'var(--sage)' },
  { id: 'cobalt', label: 'Cobalt Blue', cssVar: 'var(--cobalt)' },
  { id: 'plum', label: 'Warm Plum', cssVar: 'var(--plum)' },
  { id: 'rose', label: 'Crimson Rose', cssVar: 'var(--rose)' },
];
