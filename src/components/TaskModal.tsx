import { Plus, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { NewTaskInput } from '../context/useWorkspace';
import type { Subtask, TaskCategory, TaskItem, TaskPriority } from '../types';
import { CATEGORIES } from '../utils/categories';
import { createId, formatMinutesAsClock } from '../utils/date';

interface TaskModalProps {
  initialTask?: TaskItem | null;
  defaultScheduledDate?: string;
  defaultStartMinutes?: number;
  onClose: () => void;
  onSave: (input: NewTaskInput, existingId?: string) => void;
}

const DURATION_PRESETS = [15, 25, 50, 75, 90, 120];

const TIME_SLOTS: number[] = [];
for (let h = 6; h <= 22; h += 1) {
  TIME_SLOTS.push(h * 60);
  TIME_SLOTS.push(h * 60 + 30);
}

export function TaskModal({
  initialTask,
  defaultScheduledDate,
  defaultStartMinutes,
  onClose,
  onSave,
}: TaskModalProps) {
  const [title, setTitle] = useState(initialTask?.title ?? '');
  const [notes, setNotes] = useState(initialTask?.notes ?? '');
  const [category, setCategory] = useState<TaskCategory>(initialTask?.category ?? 'deep-work');
  const [priority, setPriority] = useState<TaskPriority>(initialTask?.priority ?? 'medium');
  const [estimatedMinutes, setEstimatedMinutes] = useState<number>(
    initialTask?.estimatedMinutes ?? 50,
  );
  const [scheduledDate, setScheduledDate] = useState<string>(
    initialTask?.scheduledDate ?? defaultScheduledDate ?? '',
  );
  const [scheduledStart, setScheduledStart] = useState<string>(
    initialTask?.scheduledStartMinutes !== undefined
      ? String(initialTask.scheduledStartMinutes)
      : defaultStartMinutes !== undefined
        ? String(defaultStartMinutes)
        : '',
  );
  const [subtasks, setSubtasks] = useState<Subtask[]>(initialTask?.subtasks ?? []);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  const handleAddSubtask = () => {
    const trimmed = newSubtaskTitle.trim();
    if (!trimmed) return;
    setSubtasks((prev) => [...prev, { id: createId('sub'), title: trimmed, completed: false }]);
    setNewSubtaskTitle('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const hasSchedule = scheduledDate.trim() !== '' && scheduledStart !== '';
    onSave(
      {
        title: title.trim(),
        notes: notes.trim(),
        category,
        priority,
        estimatedMinutes,
        scheduledDate: hasSchedule ? scheduledDate : undefined,
        scheduledStartMinutes: hasSchedule ? Number(scheduledStart) : undefined,
        subtasks,
      },
      initialTask?.id,
    );
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="card-header" style={{ marginBottom: 18 }}>
          <h2 id="task-modal-title" className="card-title" style={{ fontSize: 18 }}>
            {initialTask ? 'Edit Task' : 'New Focus Task'}
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label className="form-label" htmlFor="task-title-input">
              Task Title
            </label>
            <input
              id="task-title-input"
              className="input"
              type="text"
              placeholder="e.g., Ship streaming parser & benchmark suite"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
              required
            />
          </div>

          <div className="form-row">
            <div>
              <label className="form-label" htmlFor="task-category-select">
                Category
              </label>
              <select
                id="task-category-select"
                className="select"
                value={category}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label" htmlFor="task-priority-select">
                Priority
              </label>
              <select
                id="task-priority-select"
                className="select"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
              >
                <option value="high">High Impact</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          <div>
            <span className="form-label">Estimated Focus Budget</span>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {DURATION_PRESETS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  className={`btn btn-sm ${estimatedMinutes === mins ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setEstimatedMinutes(mins)}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>

          <div className="form-row">
            <div>
              <label className="form-label" htmlFor="task-date-input">
                Time-Block Date (optional)
              </label>
              <input
                id="task-date-input"
                className="input"
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
              />
            </div>

            <div>
              <label className="form-label" htmlFor="task-time-select">
                Start Time
              </label>
              <select
                id="task-time-select"
                className="select"
                value={scheduledStart}
                onChange={(e) => setScheduledStart(e.target.value)}
              >
                <option value="">Unscheduled (Backlog)</option>
                {TIME_SLOTS.map((mins) => (
                  <option key={mins} value={mins}>
                    {formatMinutesAsClock(mins)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="form-label" htmlFor="task-notes-input">
              Context / Acceptance Notes
            </label>
            <textarea
              id="task-notes-input"
              className="textarea"
              placeholder="Key links, definition of done, or constraints..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div>
            <span className="form-label">Subtasks Checklist</span>
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <input
                className="input"
                type="text"
                placeholder="Add a concrete step..."
                value={newSubtaskTitle}
                onChange={(e) => setNewSubtaskTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
              />
              <button type="button" className="btn btn-secondary" onClick={handleAddSubtask}>
                <Plus size={15} /> Add
              </button>
            </div>
            {subtasks.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {subtasks.map((sub) => (
                  <div
                    key={sub.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '6px 10px',
                      borderRadius: 8,
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: 13,
                    }}
                  >
                    <span>{sub.title}</span>
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ width: 26, height: 26 }}
                      onClick={() => setSubtasks((prev) => prev.filter((s) => s.id !== sub.id))}
                      aria-label={`Remove subtask ${sub.title}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 10,
              marginTop: 6,
              paddingTop: 14,
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {initialTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
