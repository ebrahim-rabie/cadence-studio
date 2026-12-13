import {
  BarChart3,
  Calendar,
  Command,
  Crosshair,
  Flame,
  Moon,
  Plus,
  Settings,
  Sun,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CommandPalette } from './components/CommandPalette';
import { FocusStudio } from './components/FocusStudio';
import { HabitsView } from './components/HabitsView';
import { InsightsView } from './components/InsightsView';
import { PlannerView } from './components/PlannerView';
import { SettingsModal } from './components/SettingsModal';
import { TaskModal } from './components/TaskModal';
import { useWorkspace, type NewTaskInput } from './context/useWorkspace';
import { WorkspaceProvider } from './context/WorkspaceContext';
import { useFocusTimer } from './hooks/useFocusTimer';
import type { SoundscapeId, TaskItem, ViewId } from './types';
import { calculateFocusStreak } from './utils/analytics';
import {
  formatDurationLabel,
  formatReadableDate,
  formatTimerSeconds,
} from './utils/date';
import {
  isDesktopApp,
  subscribeTrayTimerToggle,
  syncDesktopTheme,
  syncDesktopTimer,
} from './utils/desktopBridge';

const NAV_ITEMS: {
  id: ViewId;
  label: string;
  shortLabel: string;
  shortcut: string;
  subtitle: string;
  icon: typeof Crosshair;
}[] = [
  {
    id: 'focus',
    label: 'Focus Studio',
    shortLabel: 'Focus',
    shortcut: '1',
    subtitle: 'Deep work timer, procedural soundscapes, and active queue',
    icon: Crosshair,
  },
  {
    id: 'planner',
    label: 'Time-Block Planner',
    shortLabel: 'Planner',
    shortcut: '2',
    subtitle: 'Allocate tasks onto concrete hourly blocks and protect maker time',
    icon: Calendar,
  },
  {
    id: 'habits',
    label: 'Habits & Heatmap',
    shortLabel: 'Habits',
    shortcut: '3',
    subtitle: 'Daily keystone rituals and 12-week consistency matrix',
    icon: Flame,
  },
  {
    id: 'insights',
    label: 'Insights & Journal',
    shortLabel: 'Insights',
    shortcut: '4',
    subtitle: 'Deep work analytics, chronotype distribution, and shutdown notes',
    icon: BarChart3,
  },
];

function StudioShell() {
  const {
    state,
    todayKey,
    addTask,
    updateTask,
    setActiveTask,
    recordFocusSession,
    toggleTheme,
  } = useWorkspace();

  const [activeView, setActiveView] = useState<ViewId>('focus');
  const [soundscape, setSoundscape] = useState<SoundscapeId>('off');
  const [soundVolume, setSoundVolume] = useState<number>(0.45);

  const [taskModalState, setTaskModalState] = useState<{
    open: boolean;
    editingTask?: TaskItem | null;
    defaultDate?: string;
    defaultStartMinutes?: number;
  }>({ open: false });

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const t = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const timer = useFocusTimer({
    settings: state.settings,
    activeTaskId: state.activeTaskId,
    onFocusSessionCompleted: recordFocusSession,
    onNotify: showToast,
  });

  const desktopMode = isDesktopApp();

  // Sync native desktop title bar theme
  useEffect(() => {
    syncDesktopTheme(state.settings.theme);
  }, [state.settings.theme]);

  // Sync live timer to Windows taskbar progress & system tray tooltip
  useEffect(() => {
    syncDesktopTimer({
      isRunning: timer.isRunning,
      displayTime: formatTimerSeconds(timer.displaySeconds),
      modeLabel: timer.isFocusMode ? 'Deep Focus' : 'Recovery Break',
      progressRatio: timer.progressRatio,
    });
  }, [timer.isRunning, timer.displaySeconds, timer.isFocusMode, timer.progressRatio]);

  // Listen to System Tray Start/Pause toggle
  useEffect(() => {
    return subscribeTrayTimerToggle(() => {
      timer.toggle();
    });
  }, [timer]);

  // Today's summary metrics
  const todayFocusedMinutes = useMemo(
    () =>
      state.sessions
        .filter((s) => s.dateKey === todayKey)
        .reduce((acc, s) => acc + s.durationMinutes, 0),
    [state.sessions, todayKey],
  );

  const todayHabitsDone = useMemo(
    () => state.habits.filter((h) => h.completedDates.includes(todayKey)).length,
    [state.habits, todayKey],
  );

  const focusStreak = useMemo(
    () => calculateFocusStreak(state.sessions, todayKey),
    [state.sessions, todayKey],
  );

  const goalPct = Math.min(
    100,
    Math.round((todayFocusedMinutes / Math.max(1, state.settings.dailyFocusGoalMinutes)) * 100),
  );

  // Global Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
        return;
      }

      if (taskModalState.open || settingsOpen || paletteOpen) return;

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }

      if (e.key === '1') setActiveView('focus');
      else if (e.key === '2') setActiveView('planner');
      else if (e.key === '3') setActiveView('habits');
      else if (e.key === '4') setActiveView('insights');
      else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setTaskModalState({ open: true });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [taskModalState.open, settingsOpen, paletteOpen]);

  const handleSaveTaskModal = (input: NewTaskInput, existingId?: string) => {
    if (existingId) {
      updateTask(existingId, input);
      showToast('Saved task updates');
    } else {
      addTask(input);
      showToast('Added task to workspace');
    }
  };

  const currentNavMeta = NAV_ITEMS.find((n) => n.id === activeView) ?? NAV_ITEMS[0];

  return (
    <div className={`app-shell ${desktopMode ? 'is-desktop' : ''}`}>
      {desktopMode && (
        <div className="desktop-titlebar" data-testid="desktop-titlebar">
          <div className="desktop-titlebar-left">
            <Crosshair size={13} style={{ color: 'var(--accent)' }} />
            <span>Cadence Studio</span>
            {timer.isRunning && (
              <span className="badge cat-deep-work mono" style={{ padding: '1px 7px' }}>
                {formatTimerSeconds(timer.displaySeconds)}
              </span>
            )}
          </div>
          <div className="desktop-titlebar-meta">
            <span>Summon anywhere:</span>
            <span className="nav-kbd mono">Ctrl+Shift+K</span>
          </div>
        </div>
      )}

      {/* Desktop Left Navigation Rail */}
      <aside className="sidebar" aria-label="Primary Navigation">
        <div>
          <div className="brand-row">
            <div className="brand-lockup">
              <div className="brand-mark">
                <Crosshair size={17} />
                {timer.isRunning && <span className="brand-pulse" title="Timer running" />}
              </div>
              <div>
                <span className="brand-name">Cadence</span>
                <span className="brand-sub">Deep Work Studio</span>
              </div>
            </div>
          </div>

          <div className="nav-section-label">Workspace</div>
          <nav className="nav-list">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-btn ${isActive ? 'active' : ''}`}
                  onClick={() => setActiveView(item.id)}
                >
                  <span className="nav-btn-left">
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </span>
                  <span className="nav-kbd mono">{item.shortcut}</span>
                </button>
              );
            })}
          </nav>

          {/* Daily Focus Goal Progress Card */}
          <div className="sidebar-goal-card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                fontSize: 12.5,
              }}
            >
              <span style={{ fontWeight: 700 }}>Daily Focus Target</span>
              <span className="mono" style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                {goalPct}%
              </span>
            </div>
            <div className="progress-track">
              <div
                className={`progress-fill ${goalPct >= 100 ? 'sage' : ''}`}
                style={{ width: `${goalPct}%` }}
              />
            </div>
            <div
              style={{
                marginTop: 7,
                fontSize: 12,
                color: 'var(--text-muted)',
                display: 'flex',
                justifyContent: 'space-between',
              }}
            >
              <span className="mono">{formatDurationLabel(todayFocusedMinutes)} done</span>
              <span className="mono">
                {formatDurationLabel(state.settings.dailyFocusGoalMinutes)} goal
              </span>
            </div>

            {timer.isRunning && activeView !== 'focus' && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ width: '100%', marginTop: 10 }}
                onClick={() => setActiveView('focus')}
              >
                Live: {formatTimerSeconds(timer.displaySeconds)}
              </button>
            )}
          </div>
        </div>

        <div className="sidebar-footer">
          <button
            type="button"
            className="nav-btn"
            onClick={() => setPaletteOpen(true)}
            aria-label="Open Command Palette"
          >
            <span className="nav-btn-left">
              <Command size={16} />
              <span>Command Palette</span>
            </span>
            <span className="nav-kbd mono">Ctrl K</span>
          </button>

          <button type="button" className="nav-btn" onClick={toggleTheme}>
            <span className="nav-btn-left">
              {state.settings.theme === 'ivory' ? <Moon size={16} /> : <Sun size={16} />}
              <span>
                {state.settings.theme === 'ivory' ? 'Obsidian Theme' : 'Warm Ivory Theme'}
              </span>
            </span>
          </button>

          <button type="button" className="nav-btn" onClick={() => setSettingsOpen(true)}>
            <span className="nav-btn-left">
              <Settings size={16} />
              <span>Settings & Data</span>
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="main-area">
        <header className="topbar">
          <div className="topbar-title-group">
            <h1>{currentNavMeta.label}</h1>
            <div className="topbar-subtitle">
              {formatReadableDate(todayKey)} — {currentNavMeta.subtitle}
            </div>
          </div>

          <div className="topbar-actions">
            <span className="stat-pill" title="Today's focused time">
              <Crosshair size={13} style={{ color: 'var(--accent)' }} />
              <span className="mono">{formatDurationLabel(todayFocusedMinutes)}</span> today
            </span>

            <span className="stat-pill" title="Today's completed habits">
              <Flame size={13} style={{ color: 'var(--sage)' }} />
              <span className="mono">
                {todayHabitsDone}/{state.habits.length}
              </span>{' '}
              rituals
            </span>

            <span className="stat-pill" title="Consecutive days with deep work">
              <span className="mono">{focusStreak}d</span> streak
            </span>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setPaletteOpen(true)}
              title="Command Palette (Ctrl+K)"
            >
              <Command size={14} /> Quick Jump
            </button>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setTaskModalState({ open: true })}
            >
              <Plus size={15} /> New Task
            </button>
          </div>
        </header>

        <main className="content-container">
          {activeView === 'focus' && (
            <FocusStudio
              timer={timer}
              soundscape={soundscape}
              soundVolume={soundVolume}
              onSoundscapeChange={setSoundscape}
              onSoundVolumeChange={setSoundVolume}
              onOpenNewTask={() => setTaskModalState({ open: true })}
              onEditTask={(task) => setTaskModalState({ open: true, editingTask: task })}
              onNotify={showToast}
            />
          )}

          {activeView === 'planner' && (
            <PlannerView
              onOpenNewTaskWithSlot={(dateKey, startMinutes) =>
                setTaskModalState({
                  open: true,
                  defaultDate: dateKey,
                  defaultStartMinutes: startMinutes,
                })
              }
              onEditTask={(task) => setTaskModalState({ open: true, editingTask: task })}
              onJumpToFocusTask={(taskId) => {
                setActiveTask(taskId);
                setActiveView('focus');
                showToast('Linked task in Focus Studio');
              }}
              onNotify={showToast}
            />
          )}

          {activeView === 'habits' && <HabitsView onNotify={showToast} />}

          {activeView === 'insights' && <InsightsView onNotify={showToast} />}
        </main>
      </div>

      {/* Mobile Sticky Bottom Navigation */}
      <nav className="mobile-nav" aria-label="Mobile Navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-nav-btn ${activeView === item.id ? 'active' : ''}`}
              onClick={() => setActiveView(item.id)}
            >
              <Icon size={18} />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      {taskModalState.open && (
        <TaskModal
          initialTask={taskModalState.editingTask}
          defaultScheduledDate={taskModalState.defaultDate}
          defaultStartMinutes={taskModalState.defaultStartMinutes}
          onClose={() => setTaskModalState({ open: false })}
          onSave={handleSaveTaskModal}
        />
      )}

      {settingsOpen && (
        <SettingsModal onClose={() => setSettingsOpen(false)} onNotify={showToast} />
      )}

      {paletteOpen && (
        <CommandPalette
          timer={timer}
          onNavigate={(view) => setActiveView(view)}
          onOpenNewTask={() => setTaskModalState({ open: true })}
          onOpenSettings={() => setSettingsOpen(true)}
          onClose={() => setPaletteOpen(false)}
        />
      )}

      {toastMessage && (
        <div className="toast-banner" role="status" aria-live="polite">
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <WorkspaceProvider>
      <StudioShell />
    </WorkspaceProvider>
  );
}
