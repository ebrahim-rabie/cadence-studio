import { Download, RefreshCw, RotateCcw, Upload, X } from 'lucide-react';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useWorkspace } from '../context/useWorkspace';
import { exportDesktopJson, importDesktopJson, isDesktopApp } from '../utils/desktopBridge';
import { validateWorkspacePayload } from '../utils/storage';

interface SettingsModalProps {
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function SettingsModal({ onClose, onNotify }: SettingsModalProps) {
  const {
    state,
    todayKey,
    updateSettings,
    resetToCleanSlate,
    restoreSeedWorkspace,
    importWorkspace,
  } = useWorkspace();

  const [pomodoroMinutes, setPomodoroMinutes] = useState(state.settings.pomodoroMinutes);
  const [deepSprintMinutes, setDeepSprintMinutes] = useState(state.settings.deepSprintMinutes);
  const [shortBreakMinutes, setShortBreakMinutes] = useState(state.settings.shortBreakMinutes);
  const [longBreakMinutes, setLongBreakMinutes] = useState(state.settings.longBreakMinutes);
  const [dailyGoal, setDailyGoal] = useState(state.settings.dailyFocusGoalMinutes);
  const [soundChimeEnabled, setSoundChimeEnabled] = useState(state.settings.soundChimeEnabled);
  const [autoStartBreaks, setAutoStartBreaks] = useState(state.settings.autoStartBreaks);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    updateSettings({
      pomodoroMinutes: Math.max(1, Math.min(120, pomodoroMinutes)),
      deepSprintMinutes: Math.max(5, Math.min(180, deepSprintMinutes)),
      shortBreakMinutes: Math.max(1, Math.min(60, shortBreakMinutes)),
      longBreakMinutes: Math.max(1, Math.min(90, longBreakMinutes)),
      dailyFocusGoalMinutes: Math.max(15, Math.min(720, dailyGoal)),
      soundChimeEnabled,
      autoStartBreaks,
    });
    onNotify('Updated studio preferences');
    onClose();
  };

  const handleExportJson = async () => {
    const filename = `cadence-backup-${todayKey}.json`;
    const serialized = JSON.stringify(state, null, 2);

    const desktopRes = await exportDesktopJson(filename, serialized);
    if (desktopRes.handled) {
      if (!desktopRes.canceled) {
        onNotify('Saved workspace JSON backup');
      }
      return;
    }

    const blob = new Blob([serialized], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
    onNotify('Exported workspace JSON backup');
  };

  const applyImportedJsonText = (text: string) => {
    setImportError(null);
    try {
      const parsed: unknown = JSON.parse(text);
      const validated = validateWorkspacePayload(parsed);
      if (!validated) {
        setImportError('Invalid backup file structure. Expected tasks, sessions, and habits.');
        return;
      }
      importWorkspace(validated);
      onNotify('Restored workspace from JSON backup');
      onClose();
    } catch {
      setImportError('Could not parse JSON file. Please choose a valid Cadence backup.');
    }
  };

  const handleImportTrigger = async () => {
    if (isDesktopApp()) {
      const desktopRes = await importDesktopJson();
      if (desktopRes.handled && !desktopRes.canceled && typeof desktopRes.content === 'string') {
        applyImportedJsonText(desktopRes.content);
      }
      return;
    }
    fileInputRef.current?.click();
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    applyImportedJsonText(text);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="card-header" style={{ marginBottom: 18 }}>
          <h2 id="settings-modal-title" className="card-title" style={{ fontSize: 18 }}>
            Studio Preferences & Local Data
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close settings">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
          <div className="form-row">
            <div>
              <label className="form-label" htmlFor="set-pomo">
                Pomodoro (minutes)
              </label>
              <input
                id="set-pomo"
                type="number"
                min={1}
                max={120}
                className="input mono"
                value={pomodoroMinutes}
                onChange={(e) => setPomodoroMinutes(Number(e.target.value))}
              />
            </div>

            <div>
              <label className="form-label" htmlFor="set-sprint">
                Deep Sprint (minutes)
              </label>
              <input
                id="set-sprint"
                type="number"
                min={5}
                max={180}
                className="input mono"
                value={deepSprintMinutes}
                onChange={(e) => setDeepSprintMinutes(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="form-row">
            <div>
              <label className="form-label" htmlFor="set-short-break">
                Short Break (minutes)
              </label>
              <input
                id="set-short-break"
                type="number"
                min={1}
                max={60}
                className="input mono"
                value={shortBreakMinutes}
                onChange={(e) => setShortBreakMinutes(Number(e.target.value))}
              />
            </div>

            <div>
              <label className="form-label" htmlFor="set-long-break">
                Long Break (minutes)
              </label>
              <input
                id="set-long-break"
                type="number"
                min={1}
                max={90}
                className="input mono"
                value={longBreakMinutes}
                onChange={(e) => setLongBreakMinutes(Number(e.target.value))}
              />
            </div>
          </div>

          <div>
            <label className="form-label" htmlFor="set-daily-goal">
              Daily Deep Work Target (minutes)
            </label>
            <input
              id="set-daily-goal"
              type="number"
              min={15}
              max={720}
              step={15}
              className="input mono"
              value={dailyGoal}
              onChange={(e) => setDailyGoal(Number(e.target.value))}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                fontSize: 13.5,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={soundChimeEnabled}
                onChange={(e) => setSoundChimeEnabled(e.target.checked)}
                style={{ accentColor: 'var(--accent)' }}
              />
              <span>Play harmonic Web Audio chime when focus block completes</span>
            </label>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                fontSize: 13.5,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={autoStartBreaks}
                onChange={(e) => setAutoStartBreaks(e.target.checked)}
                style={{ accentColor: 'var(--accent)' }}
              />
              <span>Automatically start recovery break timer after focus blocks</span>
            </label>
          </div>

          {/* Data Backup & Reset Section */}
          <div
            style={{
              marginTop: 6,
              padding: 14,
              borderRadius: 12,
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-secondary)' }}>
              LOCAL-FIRST DATA & BACKUPS
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportJson}>
                <Download size={14} /> Export JSON
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => void handleImportTrigger()}
              >
                <Upload size={14} /> Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                style={{ display: 'none' }}
                onChange={handleImportFile}
              />

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  restoreSeedWorkspace();
                  onNotify('Restored sample demo workspace');
                  onClose();
                }}
              >
                <RefreshCw size={14} /> Restore Demo Data
              </button>

              {!confirmWipe ? (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => setConfirmWipe(true)}
                >
                  <RotateCcw size={14} /> Start Clean Slate
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    resetToCleanSlate();
                    onNotify('Workspace cleared — clean slate ready');
                    onClose();
                  }}
                >
                  Confirm Empty Reset
                </button>
              )}
            </div>

            {importError && (
              <div style={{ fontSize: 12.5, color: 'var(--danger)', fontWeight: 500 }}>
                {importError}
              </div>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 10,
              paddingTop: 10,
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Preferences
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
