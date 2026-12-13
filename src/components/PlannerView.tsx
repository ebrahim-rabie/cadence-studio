import {
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Edit3,
  Play,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useWorkspace } from '../context/useWorkspace';
import type { TaskCategory, TaskItem } from '../types';
import { CATEGORIES, CATEGORY_MAP, PRIORITY_LABELS } from '../utils/categories';
import {
  addDays,
  formatDurationLabel,
  formatMinutesAsClock,
  formatReadableDate,
} from '../utils/date';

interface PlannerViewProps {
  onOpenNewTaskWithSlot: (dateKey: string, startMinutes?: number) => void;
  onEditTask: (task: TaskItem) => void;
  onJumpToFocusTask: (taskId: string) => void;
  onNotify: (msg: string) => void;
}

const TIMELINE_HOURS = Array.from({ length: 16 }, (_, idx) => idx + 7); // 07:00 .. 22:00

export function PlannerView({
  onOpenNewTaskWithSlot,
  onEditTask,
  onJumpToFocusTask,
  onNotify,
}: PlannerViewProps) {
  const {
    state,
    todayKey,
    scheduleTask,
    unscheduleTask,
    toggleTaskComplete,
  } = useWorkspace();

  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [placingTaskId, setPlacingTaskId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<TaskCategory | 'all'>('all');

  const scheduledForDay = useMemo(
    () =>
      state.tasks
        .filter(
          (t) => t.scheduledDate === selectedDate && typeof t.scheduledStartMinutes === 'number',
        )
        .sort((a, b) => (a.scheduledStartMinutes ?? 0) - (b.scheduledStartMinutes ?? 0)),
    [state.tasks, selectedDate],
  );

  const backlogTasks = useMemo(
    () =>
      state.tasks.filter((t) => {
        if (t.scheduledDate === selectedDate && typeof t.scheduledStartMinutes === 'number') {
          return false;
        }
        if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
        if (
          searchQuery.trim() &&
          !t.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
        ) {
          return false;
        }
        return true;
      }),
    [state.tasks, selectedDate, categoryFilter, searchQuery],
  );

  const totalScheduledMinutes = scheduledForDay.reduce((sum, t) => sum + t.estimatedMinutes, 0);
  const placingTask = state.tasks.find((t) => t.id === placingTaskId);

  const handleSlotClick = (hour: number) => {
    const startMinutes = hour * 60;
    if (placingTask) {
      scheduleTask(placingTask.id, selectedDate, startMinutes);
      onNotify(`Scheduled "${placingTask.title}" at ${formatMinutesAsClock(startMinutes)}`);
      setPlacingTaskId(null);
    } else {
      onOpenNewTaskWithSlot(selectedDate, startMinutes);
    }
  };

  const shiftBlock = (task: TaskItem, deltaMinutes: number) => {
    const current = task.scheduledStartMinutes ?? 9 * 60;
    const next = Math.max(7 * 60, Math.min(22 * 60 + 30, current + deltaMinutes));
    scheduleTask(task.id, selectedDate, next);
  };

  return (
    <div className="planner-grid">
      {/* Left Column: Day Schedule Timeline */}
      <section className="card" aria-label="Daily Time-Block Schedule">
        <div className="card-header" style={{ flexWrap: 'wrap' }}>
          <div>
            <h2 className="card-title">
              <Calendar size={17} /> {formatReadableDate(selectedDate)}
              {selectedDate === todayKey && (
                <span className="badge cat-deep-work" style={{ marginLeft: 4 }}>
                  Today
                </span>
              )}
            </h2>
            <p className="card-subtitle">
              {scheduledForDay.length} time-blocked tasks ·{' '}
              <strong className="mono">{formatDurationLabel(totalScheduledMinutes)}</strong>{' '}
              allocated
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSelectedDate((d) => addDays(d, -1))}
              aria-label="Previous day"
            >
              <ChevronLeft size={15} />
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSelectedDate(todayKey)}
            >
              Today
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSelectedDate((d) => addDays(d, 1))}
              aria-label="Next day"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>

        {placingTask && (
          <div
            style={{
              marginBottom: 14,
              padding: '10px 14px',
              borderRadius: 10,
              background: 'var(--accent-soft)',
              border: '1px solid var(--accent-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              fontSize: 13,
            }}
          >
            <span>
              Click any hour slot below to place <strong>{placingTask.title}</strong>
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setPlacingTaskId(null)}
            >
              Cancel
            </button>
          </div>
        )}

        <div className="timeline-list">
          {TIMELINE_HOURS.map((hour) => {
            const blocksInHour = scheduledForDay.filter(
              (t) => Math.floor((t.scheduledStartMinutes ?? 0) / 60) === hour,
            );
            const hourLabel = formatMinutesAsClock(hour * 60);

            return (
              <div key={hour} className="timeline-slot">
                <div className="timeline-hour mono">{hourLabel}</div>
                <div className="timeline-content">
                  {blocksInHour.map((task) => {
                    const start = task.scheduledStartMinutes ?? hour * 60;
                    const end = start + task.estimatedMinutes;
                    const cat = CATEGORY_MAP[task.category];
                    return (
                      <div
                        key={task.id}
                        className={`scheduled-block ${cat.borderClass}`}
                        style={{ opacity: task.completed ? 0.62 : 1 }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                          <button
                            type="button"
                            className={`task-check ${task.completed ? 'checked' : ''}`}
                            style={{ marginTop: 0 }}
                            onClick={() => toggleTaskComplete(task.id)}
                            aria-label={`Toggle complete for ${task.title}`}
                          >
                            {task.completed && <Check size={12} strokeWidth={3} />}
                          </button>

                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                fontWeight: 600,
                                fontSize: 13.5,
                                textDecoration: task.completed ? 'line-through' : 'none',
                              }}
                            >
                              {task.title}
                            </div>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 8,
                                fontSize: 11.5,
                                color: 'var(--text-muted)',
                                marginTop: 2,
                              }}
                            >
                              <span className="mono">
                                {formatMinutesAsClock(start)} – {formatMinutesAsClock(end)} (
                                {task.estimatedMinutes}m)
                              </span>
                              <span className={`badge ${cat.badgeClass}`}>{cat.label}</span>
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 3, flexShrink: 0 }}>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 28, height: 28 }}
                            title="Move 30m earlier"
                            aria-label={`Move ${task.title} 30 minutes earlier`}
                            onClick={() => shiftBlock(task, -30)}
                          >
                            <ChevronUp size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 28, height: 28 }}
                            title="Move 30m later"
                            aria-label={`Move ${task.title} 30 minutes later`}
                            onClick={() => shiftBlock(task, 30)}
                          >
                            <ChevronDown size={15} />
                          </button>
                          {!task.completed && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => onJumpToFocusTask(task.id)}
                              title="Open in Focus Timer"
                            >
                              <Play size={12} /> Focus
                            </button>
                          )}
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 28, height: 28 }}
                            onClick={() => onEditTask(task)}
                            aria-label={`Edit ${task.title}`}
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 28, height: 28 }}
                            onClick={() => unscheduleTask(task.id)}
                            title="Return to backlog"
                            aria-label={`Unschedule ${task.title}`}
                          >
                            <X size={15} />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  <button
                    type="button"
                    className="timeline-empty-btn"
                    onClick={() => handleSlotClick(hour)}
                    style={
                      placingTask
                        ? {
                            borderColor: 'var(--accent-border)',
                            color: 'var(--accent)',
                            background: 'var(--accent-soft)',
                          }
                        : undefined
                    }
                  >
                    <Plus size={13} style={{ marginRight: 5 }} />
                    {placingTask
                      ? `Drop "${placingTask.title}" at ${hourLabel}`
                      : `Schedule block at ${hourLabel}`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Right Column: Unscheduled Backlog */}
      <section className="card" aria-label="Unscheduled Backlog">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <Clock size={17} /> Task Backlog
            </h2>
            <p className="card-subtitle">Assign unscheduled tasks onto your daily timeline</p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onOpenNewTaskWithSlot(selectedDate)}
          >
            <Plus size={14} /> New Task
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: 11,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              className="input"
              style={{ paddingLeft: 32 }}
              type="text"
              placeholder="Filter tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="select"
            style={{ width: 144 }}
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as TaskCategory | 'all')}
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        {backlogTasks.length === 0 ? (
          <div
            style={{
              padding: '26px 14px',
              textAlign: 'center',
              borderRadius: 12,
              border: '1px dashed var(--border-strong)',
              color: 'var(--text-muted)',
              fontSize: 13.5,
            }}
          >
            All matching tasks are scheduled for this day.
          </div>
        ) : (
          <div className="task-list">
            {backlogTasks.map((task) => {
              const cat = CATEGORY_MAP[task.category];
              const prio = PRIORITY_LABELS[task.priority];
              const isPlacing = placingTaskId === task.id;

              return (
                <div key={task.id} className={`task-row ${isPlacing ? 'focused' : ''}`}>
                  <div className="task-body">
                    <div className={`task-title ${task.completed ? 'completed-text' : ''}`}>
                      {task.title}
                    </div>
                    <div className="task-meta">
                      <span className={`badge ${cat.badgeClass}`}>{cat.label}</span>
                      <span className={`badge ${prio.className}`}>{prio.label}</span>
                      <span className="mono">{task.estimatedMinutes}m</span>
                      {task.scheduledDate && task.scheduledDate !== selectedDate && (
                        <span>Scheduled {task.scheduledDate}</span>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${isPlacing ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setPlacingTaskId(isPlacing ? null : task.id)}
                    >
                      {isPlacing ? 'Placing...' : 'Place'}
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => onEditTask(task)}
                      aria-label={`Edit ${task.title}`}
                    >
                      <Edit3 size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
