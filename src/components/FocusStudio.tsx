import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  CloudRain,
  Crosshair,
  Edit3,
  Pause,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useWorkspace } from '../context/useWorkspace';
import type { FocusTimerController } from '../hooks/useFocusTimer';
import type { SoundscapeId, TaskItem, TimerMode } from '../types';
import { ambientAudio } from '../utils/ambientAudio';
import { CATEGORY_MAP, PRIORITY_LABELS } from '../utils/categories';
import { formatMinutesAsClock, formatTimerSeconds } from '../utils/date';

interface FocusStudioProps {
  timer: FocusTimerController;
  soundscape: SoundscapeId;
  soundVolume: number;
  onSoundscapeChange: (next: SoundscapeId) => void;
  onSoundVolumeChange: (vol: number) => void;
  onOpenNewTask: () => void;
  onEditTask: (task: TaskItem) => void;
  onNotify: (msg: string) => void;
}

const TIMER_MODES: { id: TimerMode; label: string }[] = [
  { id: 'pomodoro', label: 'Pomodoro' },
  { id: 'deep-sprint', label: 'Deep Sprint' },
  { id: 'flowmodoro', label: 'Flowmodoro' },
  { id: 'short-break', label: 'Short Break' },
  { id: 'long-break', label: 'Long Break' },
];

const SOUNDSCAPES: { id: SoundscapeId; label: string; icon: typeof VolumeX }[] = [
  { id: 'off', label: 'Silent', icon: VolumeX },
  { id: 'rain', label: 'Soft Rain', icon: CloudRain },
  { id: 'brown-noise', label: 'Brown Noise', icon: Waves },
  { id: 'warm-drone', label: 'Warm Drone', icon: Radio },
];

export function FocusStudio({
  timer,
  soundscape,
  soundVolume,
  onSoundscapeChange,
  onSoundVolumeChange,
  onOpenNewTask,
  onEditTask,
  onNotify,
}: FocusStudioProps) {
  const {
    state,
    todayKey,
    setActiveTask,
    toggleTaskComplete,
    toggleSubtask,
    deleteTask,
    addParkedThought,
    convertThoughtToTask,
    deleteParkedThought,
  } = useWorkspace();

  const [thoughtInput, setThoughtInput] = useState('');
  const [showCompleted, setShowCompleted] = useState(false);

  const activeTask = state.tasks.find((t) => t.id === state.activeTaskId);

  const sortedTasks = [...state.tasks]
    .filter((t) => (showCompleted ? true : !t.completed))
    .sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      const aToday = a.scheduledDate === todayKey ? 0 : 1;
      const bToday = b.scheduledDate === todayKey ? 0 : 1;
      if (aToday !== bToday) return aToday - bToday;
      const prioOrder = { high: 0, medium: 1, low: 2 };
      return prioOrder[a.priority] - prioOrder[b.priority];
    });

  // SVG Circle Math
  const radius = 114;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - timer.progressRatio);

  const handleParkThought = (e: FormEvent) => {
    e.preventDefault();
    if (!thoughtInput.trim()) return;
    addParkedThought(thoughtInput);
    setThoughtInput('');
    onNotify('Parked thought for later review');
  };

  return (
    <div className="studio-grid">
      {/* Left Column: Timer Stage & Ambient Soundscapes */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <section className="card" aria-label="Focus Timer">
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div className="segmented" role="tablist" aria-label="Timer Modes">
              {TIMER_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={timer.mode === m.id}
                  className={`seg-btn ${timer.mode === m.id ? 'active' : ''}`}
                  onClick={() => timer.switchMode(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="timer-stage">
            <div className="timer-ring-wrap">
              <svg width="264" height="264" viewBox="0 0 264 264">
                <circle
                  cx="132"
                  cy="132"
                  r={radius}
                  fill="none"
                  stroke="var(--ring-track)"
                  strokeWidth="10"
                />
                <circle
                  cx="132"
                  cy="132"
                  r={radius}
                  fill="none"
                  stroke={timer.isFocusMode ? 'var(--accent)' : 'var(--sage)'}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  transform="rotate(-90 132 132)"
                  style={{ transition: 'stroke-dashoffset 280ms ease' }}
                />
              </svg>

              <div className="timer-center">
                <span className="timer-status-chip">
                  {timer.mode === 'flowmodoro'
                    ? timer.isRunning
                      ? 'FLOW COUNT-UP'
                      : 'FLOWMODORO'
                    : timer.isRunning
                      ? timer.isFocusMode
                        ? 'DEEP FOCUS'
                        : 'RECOVERY BREAK'
                      : 'READY'}
                </span>
                <div className="timer-digits mono" data-testid="timer-digits">
                  {formatTimerSeconds(timer.displaySeconds)}
                </div>
                {timer.mode === 'flowmodoro' ? (
                  <span style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                    Earned break: <strong className="mono">{timer.flowEarnedBreakMinutes}m</strong>
                  </span>
                ) : (
                  <span style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                    {timer.isFocusMode
                      ? `Goal: ${Math.round(timer.totalSeconds / 60)}m block`
                      : 'Step away from the screen'}
                  </span>
                )}
              </div>
            </div>

            {/* Active Linked Task Banner */}
            <div
              style={{
                width: '100%',
                maxWidth: 420,
                padding: '10px 14px',
                borderRadius: 11,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                marginBottom: 14,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)' }}>
                  ACTIVE FOCUS TARGET
                </div>
                <div
                  style={{
                    fontSize: 13.5,
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {activeTask ? activeTask.title : 'Unlinked session — select a task on the right'}
                </div>
              </div>
              {activeTask && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setActiveTask(undefined)}
                >
                  Unlink
                </button>
              )}
            </div>

            {/* Timer Action Controls */}
            <div className="timer-controls">
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={timer.toggle}
                data-testid="timer-primary-btn"
              >
                {timer.isRunning ? (
                  <>
                    <Pause size={18} /> Pause
                  </>
                ) : (
                  <>
                    <Play size={18} /> {timer.elapsedSeconds > 0 ? 'Resume' : 'Start Focus'}
                  </>
                )}
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={timer.reset}
                aria-label="Reset timer"
                title="Reset timer"
              >
                <RotateCcw size={16} /> Reset
              </button>

              {timer.isFocusMode && (timer.elapsedSeconds >= 15 || timer.mode === 'flowmodoro') && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ borderColor: 'var(--accent-border)', color: 'var(--accent)' }}
                  onClick={timer.completeAndBank}
                  title="Bank elapsed focus minutes now"
                >
                  <CheckCircle2 size={16} /> Bank Block
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Procedural Web Audio Soundscape Card */}
        <section className="card" aria-label="Ambient Soundscapes">
          <div className="card-header" style={{ marginBottom: 8 }}>
            <div>
              <h2 className="card-title">
                <Volume2 size={17} /> Procedural Soundscapes
              </h2>
              <p className="card-subtitle">
                Synthesized locally via Web Audio API — zero external streams or distractions
              </p>
            </div>
          </div>

          <div className="sound-strip">
            {SOUNDSCAPES.map((item) => {
              const Icon = item.icon;
              const isSelected = soundscape === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`sound-tile ${isSelected ? 'active' : ''}`}
                  onClick={() => {
                    onSoundscapeChange(item.id);
                    ambientAudio.setSoundscape(item.id, soundVolume);
                  }}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              marginTop: 14,
              fontSize: 12.5,
              color: 'var(--text-secondary)',
            }}
          >
            <span style={{ fontWeight: 600, minWidth: 54 }}>Volume</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(soundVolume * 100)}
              aria-label="Ambient sound volume"
              onChange={(e) => {
                const next = Number(e.target.value) / 100;
                onSoundVolumeChange(next);
                ambientAudio.setVolume(next);
              }}
              style={{ flex: 1, accentColor: 'var(--accent)' }}
            />
            <span className="mono" style={{ width: 38, textAlign: 'right' }}>
              {Math.round(soundVolume * 100)}%
            </span>
          </div>
        </section>
      </div>

      {/* Right Column: Today's Queue + Distraction Parking Lot */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <section className="card" aria-label="Focus Queue">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <Crosshair size={17} /> Focus Queue
              </h2>
              <p className="card-subtitle">
                Link a task to track actual vs. estimated deep work minutes
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowCompleted((v) => !v)}
              >
                {showCompleted ? 'Hide Done' : 'Show Done'}
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={onOpenNewTask}>
                <Plus size={14} /> Add Task
              </button>
            </div>
          </div>

          {sortedTasks.length === 0 ? (
            <div
              style={{
                padding: '28px 16px',
                textAlign: 'center',
                color: 'var(--text-muted)',
                border: '1px dashed var(--border-strong)',
                borderRadius: 12,
              }}
            >
              <p style={{ margin: '0 0 10px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Your focus queue is clear
              </p>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenNewTask}>
                <Plus size={14} /> Create your next focus task
              </button>
            </div>
          ) : (
            <div className="task-list">
              {sortedTasks.map((task) => {
                const isFocused = state.activeTaskId === task.id;
                const cat = CATEGORY_MAP[task.category];
                const prio = PRIORITY_LABELS[task.priority];
                const completedSubs = task.subtasks.filter((s) => s.completed).length;

                return (
                  <div
                    key={task.id}
                    className={`task-row ${isFocused ? 'focused' : ''} ${task.completed ? 'done' : ''}`}
                  >
                    <button
                      type="button"
                      className={`task-check ${task.completed ? 'checked' : ''}`}
                      onClick={() => toggleTaskComplete(task.id)}
                      aria-label={`Mark "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`}
                    >
                      {task.completed && <Check size={13} strokeWidth={3} />}
                    </button>

                    <div className="task-body">
                      <div className={`task-title ${task.completed ? 'completed-text' : ''}`}>
                        {task.title}
                      </div>

                      <div className="task-meta">
                        <span className={`badge ${cat.badgeClass}`}>{cat.label}</span>
                        <span className={`badge ${prio.className}`}>{prio.label}</span>
                        <span className="mono">
                          {task.focusedMinutes}m / {task.estimatedMinutes}m
                        </span>
                        {task.scheduledDate === todayKey &&
                          task.scheduledStartMinutes !== undefined && (
                            <span className="mono" style={{ color: 'var(--accent)' }}>
                              @ {formatMinutesAsClock(task.scheduledStartMinutes)}
                            </span>
                          )}
                        {task.subtasks.length > 0 && (
                          <span className="mono">
                            {completedSubs}/{task.subtasks.length} steps
                          </span>
                        )}
                      </div>

                      {task.subtasks.length > 0 && !task.completed && (
                        <div
                          style={{
                            marginTop: 8,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 4,
                            paddingLeft: 2,
                          }}
                        >
                          {task.subtasks.map((sub) => (
                            <label
                              key={sub.id}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 7,
                                fontSize: 12.5,
                                color: sub.completed ? 'var(--text-muted)' : 'var(--text-secondary)',
                                textDecoration: sub.completed ? 'line-through' : 'none',
                                cursor: 'pointer',
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={sub.completed}
                                onChange={() => toggleSubtask(task.id, sub.id)}
                                style={{ accentColor: 'var(--sage)' }}
                              />
                              <span>{sub.title}</span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                      {!task.completed && (
                        <button
                          type="button"
                          className={`btn btn-sm ${isFocused ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => setActiveTask(isFocused ? undefined : task.id)}
                        >
                          {isFocused ? 'Active' : 'Focus'}
                        </button>
                      )}
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => onEditTask(task)}
                        aria-label={`Edit ${task.title}`}
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => deleteTask(task.id)}
                        aria-label={`Delete ${task.title}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Distraction / Thought Parking Lot */}
        <section className="card" aria-label="Thought Parking Lot">
          <div className="card-header" style={{ marginBottom: 10 }}>
            <div>
              <h2 className="card-title">
                <Sparkles size={17} /> Distraction Parking Lot
              </h2>
              <p className="card-subtitle">
                Capture sudden urges or tangents mid-sprint without breaking focus
              </p>
            </div>
          </div>

          <form onSubmit={handleParkThought} style={{ display: 'flex', gap: 8 }}>
            <input
              className="input"
              type="text"
              placeholder="Park a thought (press Enter)..."
              value={thoughtInput}
              onChange={(e) => setThoughtInput(e.target.value)}
            />
            <button type="submit" className="btn btn-secondary">
              Park
            </button>
          </form>

          {state.parkedThoughts.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginTop: 12 }}>
              {state.parkedThoughts.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '9px 12px',
                    borderRadius: 10,
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: 13,
                  }}
                >
                  <span style={{ wordBreak: 'break-word' }}>{item.text}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      title="Convert to task"
                      onClick={() => {
                        convertThoughtToTask(item.id);
                        onNotify('Promoted parked thought to Focus Queue');
                      }}
                    >
                      <ArrowUpRight size={14} /> To Task
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ width: 28, height: 28 }}
                      onClick={() => deleteParkedThought(item.id)}
                      aria-label="Dismiss parked thought"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
