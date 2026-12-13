import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import {
  buildCategoryBreakdown,
  buildHeatmapCells,
  calculateDateStreak,
} from '../utils/analytics';
import { STORAGE_KEY, validateWorkspacePayload } from '../utils/storage';

describe('Cadence Studio analytics & storage invariants', () => {
  it('calculates streaks accurately across today, yesterday rollover, and gaps', () => {
    const today = '2026-12-13';
    expect(calculateDateStreak(['2026-12-11', '2026-12-12', '2026-12-13'], today)).toBe(3);
    // Yesterday completed, today not yet checked -> streak still alive at 2
    expect(calculateDateStreak(['2026-12-11', '2026-12-12'], today)).toBe(2);
    // Missed yesterday and today -> streak broken
    expect(calculateDateStreak(['2026-12-10', '2026-12-11'], today)).toBe(0);
  });

  it('builds a 12-week (84-day) aligned heatmap with expected intensity levels', () => {
    const today = '2026-12-13';
    const cells = buildHeatmapCells(
      [
        {
          id: 's1',
          taskTitle: 'Deep work',
          category: 'deep-work',
          mode: 'deep-sprint',
          durationMinutes: 190,
          completedAt: '2026-12-13T10:00:00.000Z',
          dateKey: today,
          startHour: 10,
        },
      ],
      [],
      today,
      12,
    );

    expect(cells).toHaveLength(84);
    const todayCell = cells.find((c) => c.dateKey === today);
    expect(todayCell?.focusMinutes).toBe(190);
    expect(todayCell?.level).toBe(4);
  });

  it('computes category breakdown percentages accurately', () => {
    const breakdown = buildCategoryBreakdown([
      {
        id: '1',
        taskTitle: 'A',
        category: 'deep-work',
        mode: 'pomodoro',
        durationMinutes: 75,
        completedAt: '2026-12-13T09:00:00.000Z',
        dateKey: '2026-12-13',
        startHour: 9,
      },
      {
        id: '2',
        taskTitle: 'B',
        category: 'engineering',
        mode: 'pomodoro',
        durationMinutes: 25,
        completedAt: '2026-12-13T10:00:00.000Z',
        dateKey: '2026-12-13',
        startHour: 10,
      },
    ]);

    expect(breakdown[0].category).toBe('deep-work');
    expect(breakdown[0].percentage).toBe(75);
    expect(breakdown[1].category).toBe('engineering');
    expect(breakdown[1].percentage).toBe(25);
  });

  it('validates imported workspace payloads and rejects malformed data', () => {
    expect(validateWorkspacePayload(null)).toBeNull();
    expect(validateWorkspacePayload({ tasks: 'not-an-array' })).toBeNull();

    const valid = validateWorkspacePayload({
      settings: { theme: 'obsidian', pomodoroMinutes: 999, dailyFocusGoalMinutes: 180 },
      tasks: [],
      sessions: [],
      habits: [],
    });

    expect(valid).not.toBeNull();
    expect(valid?.settings.theme).toBe('obsidian');
    // Clamped to max 120
    expect(valid?.settings.pomodoroMinutes).toBe(120);
    expect(valid?.settings.dailyFocusGoalMinutes).toBe(180);
  });
});

describe('Cadence Studio interactive UI integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders Focus Studio, toggles timer, banks Flowmodoro block, and promotes parked thoughts', () => {
    render(<App />);

    expect(screen.getByTestId('timer-digits')).toHaveTextContent('25:00');
    const primaryBtn = screen.getByTestId('timer-primary-btn');
    expect(primaryBtn).toHaveTextContent('Start Focus');

    fireEvent.click(primaryBtn);
    expect(primaryBtn).toHaveTextContent('Pause');

    // Switch to Flowmodoro count-up mode and bank a block
    fireEvent.click(screen.getByRole('tab', { name: 'Flowmodoro' }));
    expect(screen.getByTestId('timer-digits')).toHaveTextContent('00:00');
    fireEvent.click(screen.getByRole('button', { name: /Bank Block/i }));
    expect(screen.getByRole('status')).toHaveTextContent(/Logged 1m focus block/i);

    // Park a distraction thought and promote it to a focus task
    const parkInput = screen.getByPlaceholderText(/Park a thought/i);
    fireEvent.change(parkInput, { target: { value: 'Benchmark IndexedDB batch writes' } });
    fireEvent.submit(parkInput.closest('form')!);

    expect(screen.getByText('Benchmark IndexedDB batch writes')).toBeInTheDocument();
    const thoughtCard = screen.getByText('Benchmark IndexedDB batch writes').closest('div')!;
    fireEvent.click(within(thoughtCard).getByRole('button', { name: /To Task/i }));

    // Verify promoted thought now appears inside Focus Queue
    const focusQueue = screen.getByLabelText('Focus Queue');
    expect(within(focusQueue).getByText('Benchmark IndexedDB batch writes')).toBeInTheDocument();
  });

  it('creates a new task via modal and persists to localStorage', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /New Task/i }));
    const dialog = screen.getByRole('dialog');

    fireEvent.change(within(dialog).getByLabelText(/Task Title/i), {
      target: { value: 'Ship WebAssembly audio worklet' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: '90m' }));
    fireEvent.click(within(dialog).getByRole('button', { name: /Create Task/i }));

    expect(screen.getByText('Ship WebAssembly audio worklet')).toBeInTheDocument();

    const persistedRaw = window.localStorage.getItem(STORAGE_KEY);
    expect(persistedRaw).toContain('Ship WebAssembly audio worklet');
  });

  it('navigates across Planner, Habits, Insights, and toggles theme via Command Palette', () => {
    render(<App />);

    // 1. Navigate to Planner and schedule an unscheduled backlog task
    const sidebar = screen.getByLabelText('Primary Navigation');
    fireEvent.click(within(sidebar).getByRole('button', { name: /Time-Block Planner/i }));
    expect(screen.getByLabelText('Daily Time-Block Schedule')).toBeInTheDocument();

    const backlog = screen.getByLabelText('Unscheduled Backlog');
    const placeBtn = within(backlog).getAllByRole('button', { name: 'Place' })[0];
    fireEvent.click(placeBtn);

    const dropSlotBtn = screen.getByRole('button', { name: /Drop ".*" at 10:00/i });
    fireEvent.click(dropSlotBtn);
    expect(screen.getByRole('status')).toHaveTextContent(/Scheduled .* at 10:00/i);

    // 2. Navigate to Habits and create a habit
    fireEvent.click(within(sidebar).getByRole('button', { name: /Habits & Heatmap/i }));
    fireEvent.click(screen.getByRole('button', { name: /New Habit/i }));
    fireEvent.change(screen.getByLabelText(/Habit Name/i), {
      target: { value: 'Zero inbox check before 11am' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Habit/i }));
    expect(screen.getByText('Zero inbox check before 11am')).toBeInTheDocument();

    // 3. Navigate to Insights and save Daily Shutdown Reflection
    fireEvent.click(within(sidebar).getByRole('button', { name: /Insights & Journal/i }));
    expect(screen.getByLabelText('7-day focus minutes bar chart')).toBeInTheDocument();

    const winInput = screen.getByLabelText(/Key Win \/ Shipped Outcome/i);
    fireEvent.change(winInput, { target: { value: 'Completed full test suite with zero flakes' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Reflection/i }));
    expect(screen.getByRole('status')).toHaveTextContent(/Saved reflection/i);

    // 4. Open Command Palette and switch theme to Obsidian
    fireEvent.click(screen.getByRole('button', { name: /Quick Jump/i }));
    const palette = screen.getByRole('dialog', { name: 'Command Palette' });
    fireEvent.click(within(palette).getByText(/Switch to Obsidian Desk/i));
    expect(document.documentElement.getAttribute('data-theme')).toBe('obsidian');
  });

  it('integrates cleanly with Electron desktop bridge when running as desktop app', () => {
    const setTheme = vi.fn();
    const updateTimerStatus = vi.fn();
    const showNotification = vi.fn();
    const exportJsonFile = vi.fn().mockResolvedValue({ canceled: false, filePath: 'backup.json' });
    const importJsonFile = vi.fn().mockResolvedValue({ canceled: true });
    let trayCallback: (() => void) | null = null;

    window.cadenceDesktop = {
      isDesktop: true,
      platform: 'win32',
      setTheme,
      updateTimerStatus,
      showNotification,
      exportJsonFile,
      importJsonFile,
      onTrayToggleTimer: (cb) => {
        trayCallback = cb;
        return () => {
          trayCallback = null;
        };
      },
    };

    try {
      render(<App />);

      expect(screen.getByTestId('desktop-titlebar')).toBeInTheDocument();
      expect(setTheme).toHaveBeenCalledWith('ivory');
      expect(updateTimerStatus).toHaveBeenCalled();

      // Simulate user clicking "Start Focus Timer" from Windows System Tray
      expect(screen.getByTestId('timer-primary-btn')).toHaveTextContent('Start Focus');
      act(() => {
        trayCallback?.();
      });
      expect(screen.getByTestId('timer-primary-btn')).toHaveTextContent('Pause');
    } finally {
      delete window.cadenceDesktop;
    }
  });
});
