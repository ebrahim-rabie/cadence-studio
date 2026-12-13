import {
  BarChart3,
  Calendar,
  Crosshair,
  Flame,
  Moon,
  Play,
  Plus,
  Search,
  Settings,
  Sun,
} from 'lucide-react';
import { useMemo, useState, type KeyboardEvent } from 'react';
import { useWorkspace } from '../context/useWorkspace';
import type { FocusTimerController } from '../hooks/useFocusTimer';
import type { ViewId } from '../types';

interface CommandPaletteProps {
  timer: FocusTimerController;
  onNavigate: (view: ViewId) => void;
  onOpenNewTask: () => void;
  onOpenSettings: () => void;
  onClose: () => void;
}

interface PaletteAction {
  id: string;
  label: string;
  hint: string;
  icon: typeof Search;
  run: () => void;
}

export function CommandPalette({
  timer,
  onNavigate,
  onOpenNewTask,
  onOpenSettings,
  onClose,
}: CommandPaletteProps) {
  const { state, setActiveTask, toggleTheme } = useWorkspace();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const actions = useMemo<PaletteAction[]>(() => {
    const base: PaletteAction[] = [
      {
        id: 'act_toggle_timer',
        label: timer.isRunning ? 'Pause Focus Timer' : 'Start Focus Timer',
        hint: 'Timer',
        icon: Play,
        run: () => {
          timer.toggle();
          onNavigate('focus');
        },
      },
      {
        id: 'act_new_task',
        label: 'Create New Focus Task',
        hint: 'Shortcut N',
        icon: Plus,
        run: () => onOpenNewTask(),
      },
      {
        id: 'nav_focus',
        label: 'Go to Focus Studio',
        hint: 'Shortcut 1',
        icon: Crosshair,
        run: () => onNavigate('focus'),
      },
      {
        id: 'nav_planner',
        label: 'Go to Time-Block Planner',
        hint: 'Shortcut 2',
        icon: Calendar,
        run: () => onNavigate('planner'),
      },
      {
        id: 'nav_habits',
        label: 'Go to Habits & 12-Week Heatmap',
        hint: 'Shortcut 3',
        icon: Flame,
        run: () => onNavigate('habits'),
      },
      {
        id: 'nav_insights',
        label: 'Go to Insights & Shutdown Journal',
        hint: 'Shortcut 4',
        icon: BarChart3,
        run: () => onNavigate('insights'),
      },
      {
        id: 'act_flowmodoro',
        label: 'Switch Timer to Flowmodoro Count-Up',
        hint: 'Flow',
        icon: Play,
        run: () => {
          timer.switchMode('flowmodoro');
          onNavigate('focus');
        },
      },
      {
        id: 'act_theme',
        label:
          state.settings.theme === 'ivory'
            ? 'Switch to Obsidian Desk (Dark Theme)'
            : 'Switch to Warm Ivory (Light Theme)',
        hint: 'Theme',
        icon: state.settings.theme === 'ivory' ? Moon : Sun,
        run: () => toggleTheme(),
      },
      {
        id: 'act_settings',
        label: 'Open Preferences & JSON Backup',
        hint: 'Settings',
        icon: Settings,
        run: () => onOpenSettings(),
      },
    ];

    const taskActions: PaletteAction[] = state.tasks
      .filter((t) => !t.completed)
      .map((task) => ({
        id: `focus_task_${task.id}`,
        label: `Focus on: ${task.title}`,
        hint: `${task.estimatedMinutes}m`,
        icon: Crosshair,
        run: () => {
          setActiveTask(task.id);
          onNavigate('focus');
        },
      }));

    return [...base, ...taskActions];
  }, [
    timer,
    state.settings.theme,
    state.tasks,
    onNavigate,
    onOpenNewTask,
    onOpenSettings,
    toggleTheme,
    setActiveTask,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) => a.label.toLowerCase().includes(q) || a.hint.toLowerCase().includes(q),
    );
  }, [actions, query]);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (filtered.length === 0 ? 0 : (prev + 1) % filtered.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filtered.length === 0 ? 0 : (prev - 1 + filtered.length) % filtered.length,
      );
    } else if (e.key === 'Enter' && filtered[selectedIndex]) {
      e.preventDefault();
      const target = filtered[selectedIndex];
      onClose();
      target.run();
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="palette-panel">
        <div className="palette-input-row">
          <Search size={17} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          <input
            className="palette-input"
            type="text"
            placeholder="Type a command or search tasks..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            autoFocus
          />
          <span className="nav-kbd mono">ESC</span>
        </div>

        <div className="palette-list" role="listbox">
          {filtered.length === 0 ? (
            <div
              style={{
                padding: '22px 14px',
                textAlign: 'center',
                color: 'var(--text-muted)',
                fontSize: 13.5,
              }}
            >
              No matching commands or tasks
            </div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={idx === selectedIndex}
                  className={`palette-item ${idx === selectedIndex ? 'selected' : ''}`}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => {
                    onClose();
                    item.run();
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <Icon size={16} style={{ flexShrink: 0 }} />
                    <span
                      style={{
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        fontWeight: 500,
                      }}
                    >
                      {item.label}
                    </span>
                  </span>
                  <span className="mono" style={{ fontSize: 11.5, opacity: 0.75, flexShrink: 0 }}>
                    {item.hint}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
