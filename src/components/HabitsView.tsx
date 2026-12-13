import { Check, Flame, Grid, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useWorkspace } from '../context/useWorkspace';
import type { HabitColor } from '../types';
import {
  buildHeatmapCells,
  calculateDateStreak,
  type HeatmapCell,
} from '../utils/analytics';
import { HABIT_COLORS } from '../utils/categories';
import {
  formatDurationLabel,
  formatReadableDate,
  formatShortWeekday,
  getRollingDays,
} from '../utils/date';

interface HabitsViewProps {
  onNotify: (msg: string) => void;
}

export function HabitsView({ onNotify }: HabitsViewProps) {
  const { state, todayKey, addHabit, toggleHabitDate, deleteHabit } = useWorkspace();

  const [showNewForm, setShowNewForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState<HabitColor>('sage');
  const [targetDays, setTargetDays] = useState<number>(5);
  const [inspectedCell, setInspectedCell] = useState<HeatmapCell | null>(null);

  const rollingWeek = useMemo(() => getRollingDays(todayKey, 7), [todayKey]);

  const heatmapCells = useMemo(
    () => buildHeatmapCells(state.sessions, state.habits, todayKey, 12),
    [state.sessions, state.habits, todayKey],
  );

  const todayCell = useMemo(
    () => heatmapCells.find((c) => c.dateKey === todayKey) ?? null,
    [heatmapCells, todayKey],
  );

  const activeCell = inspectedCell ?? todayCell;

  const handleCreateHabit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addHabit({
      title: title.trim(),
      description: description.trim(),
      color,
      targetDaysPerWeek: targetDays,
    });
    setTitle('');
    setDescription('');
    setShowNewForm(false);
    onNotify('Added daily habit ritual');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* 7-Day Rolling Habit Matrix */}
      <section className="card" aria-label="Habit Matrix">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <Flame size={17} /> Daily Rituals & Habit Matrix
            </h2>
            <p className="card-subtitle">
              Check off habits across the past 7 days to build durable consistency streaks
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setShowNewForm((v) => !v)}
          >
            <Plus size={14} /> {showNewForm ? 'Close Form' : 'New Habit'}
          </button>
        </div>

        {showNewForm && (
          <form
            onSubmit={handleCreateHabit}
            style={{
              padding: 16,
              marginBottom: 18,
              borderRadius: 12,
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div className="form-row">
              <div>
                <label className="form-label" htmlFor="habit-title-input">
                  Habit Name
                </label>
                <input
                  id="habit-title-input"
                  className="input"
                  type="text"
                  placeholder="e.g., 60m Zero-Notification Deep Code"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  autoFocus
                />
              </div>
              <div>
                <label className="form-label" htmlFor="habit-desc-input">
                  Cue / Short Rule
                </label>
                <input
                  id="habit-desc-input"
                  className="input"
                  type="text"
                  placeholder="e.g., Right after morning coffee"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
                    Color:
                  </span>
                  {HABIT_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setColor(c.id)}
                      aria-label={`Color ${c.label}`}
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        background: c.cssVar,
                        border:
                          color === c.id
                            ? '2.5px solid var(--text-primary)'
                            : '2px solid transparent',
                      }}
                    />
                  ))}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <label
                    htmlFor="habit-target-select"
                    style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}
                  >
                    Weekly Target:
                  </label>
                  <select
                    id="habit-target-select"
                    className="select"
                    style={{ width: 105, padding: '5px 8px' }}
                    value={targetDays}
                    onChange={(e) => setTargetDays(Number(e.target.value))}
                  >
                    {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                      <option key={n} value={n}>
                        {n} days / wk
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-sm">
                Save Habit
              </button>
            </div>
          </form>
        )}

        {state.habits.length === 0 ? (
          <div
            style={{
              padding: '28px 16px',
              textAlign: 'center',
              border: '1px dashed var(--border-strong)',
              borderRadius: 12,
              color: 'var(--text-muted)',
            }}
          >
            No habits configured yet — click <strong>New Habit</strong> to define your first daily
            ritual.
          </div>
        ) : (
          <div className="habit-table-wrap">
            <table className="habit-table">
              <thead>
                <tr>
                  <th style={{ minWidth: 175 }}>Habit Ritual</th>
                  {rollingWeek.map((dateKey) => {
                    const { weekday, dayNum } = formatShortWeekday(dateKey);
                    const isToday = dateKey === todayKey;
                    return (
                      <th
                        key={dateKey}
                        style={{
                          color: isToday ? 'var(--accent)' : undefined,
                        }}
                      >
                        <div>{isToday ? 'Today' : weekday}</div>
                        <div className="mono" style={{ fontSize: 11, opacity: 0.85 }}>
                          {dayNum}
                        </div>
                      </th>
                    );
                  })}
                  <th>7d Goal</th>
                  <th>Streak</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {state.habits.map((habit) => {
                  const streak = calculateDateStreak(habit.completedDates, todayKey);
                  const weekHits = rollingWeek.filter((d) =>
                    habit.completedDates.includes(d),
                  ).length;
                  const metGoal = weekHits >= habit.targetDaysPerWeek;

                  return (
                    <tr key={habit.id}>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{habit.title}</div>
                        {habit.description && (
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            {habit.description}
                          </div>
                        )}
                      </td>

                      {rollingWeek.map((dateKey) => {
                        const checked = habit.completedDates.includes(dateKey);
                        return (
                          <td key={dateKey}>
                            <button
                              type="button"
                              className={`habit-cell-btn ${checked ? `checked-${habit.color}` : ''}`}
                              onClick={() => toggleHabitDate(habit.id, dateKey)}
                              aria-label={`${checked ? 'Unmark' : 'Mark'} ${habit.title} on ${dateKey}`}
                              aria-pressed={checked}
                            >
                              <Check size={16} strokeWidth={2.8} />
                            </button>
                          </td>
                        );
                      })}

                      <td>
                        <span
                          className={`badge mono ${metGoal ? 'cat-learning' : ''}`}
                          style={
                            !metGoal
                              ? { background: 'var(--bg-subtle)', color: 'var(--text-secondary)' }
                              : undefined
                          }
                        >
                          {weekHits}/{habit.targetDaysPerWeek}
                        </span>
                      </td>

                      <td>
                        <span
                          className="mono"
                          style={{
                            fontWeight: 700,
                            fontSize: 13,
                            color: streak > 0 ? 'var(--accent)' : 'var(--text-muted)',
                          }}
                        >
                          {streak}d
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => deleteHabit(habit.id)}
                          aria-label={`Delete habit ${habit.title}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 12-Week Activity & Consistency Heatmap */}
      <section className="card" aria-label="12-Week Consistency Heatmap">
        <div className="card-header" style={{ flexWrap: 'wrap' }}>
          <div>
            <h2 className="card-title">
              <Grid size={17} /> 12-Week Focus & Ritual Heatmap
            </h2>
            <p className="card-subtitle">
              Combined daily intensity from logged deep work minutes and completed habits
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 11.5,
              color: 'var(--text-muted)',
            }}
          >
            <span>Less</span>
            <span className="heatmap-cell" />
            <span className="heatmap-cell lvl-1" />
            <span className="heatmap-cell lvl-2" />
            <span className="heatmap-cell lvl-3" />
            <span className="heatmap-cell lvl-4" />
            <span>More</span>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 16,
          }}
        >
          <div className="heatmap-scroll">
            <div className="heatmap-grid" role="grid" aria-label="84-day activity grid">
              {heatmapCells.map((cell) => {
                const isFuture = cell.dateKey > todayKey;
                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    className={`heatmap-cell ${cell.level > 0 ? `lvl-${cell.level}` : ''}`}
                    style={isFuture ? { opacity: 0.28, pointerEvents: 'none' } : undefined}
                    onMouseEnter={() => setInspectedCell(cell)}
                    onFocus={() => setInspectedCell(cell)}
                    aria-label={`${cell.dateKey}: ${cell.focusMinutes} focus minutes, ${cell.habitsCompleted} habits`}
                  />
                );
              })}
            </div>
          </div>

          {activeCell && (
            <div
              style={{
                padding: '12px 16px',
                borderRadius: 12,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                minWidth: 250,
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>
                {activeCell.dateKey === todayKey
                  ? 'TODAY'
                  : formatReadableDate(activeCell.dateKey).toUpperCase()}
              </div>
              <div style={{ display: 'flex', gap: 16, marginTop: 6 }}>
                <div>
                  <span className="mono" style={{ fontSize: 18, fontWeight: 700 }}>
                    {formatDurationLabel(activeCell.focusMinutes)}
                  </span>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Deep Work</div>
                </div>
                <div>
                  <span className="mono" style={{ fontSize: 18, fontWeight: 700 }}>
                    {activeCell.habitsCompleted}
                  </span>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Habits Done</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
