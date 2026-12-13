import {
  Award,
  BarChart3,
  BookOpen,
  Clock,
  Flame,
  PieChart,
  Sun,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useWorkspace } from '../context/useWorkspace';
import {
  buildCategoryBreakdown,
  buildDaypartDistribution,
  buildWeeklyFocusSeries,
  calculateFocusStreak,
} from '../utils/analytics';
import { CATEGORY_MAP } from '../utils/categories';
import { formatDurationLabel, formatReadableDate } from '../utils/date';

interface InsightsViewProps {
  onNotify: (msg: string) => void;
}

const ENERGY_LABELS: { level: 1 | 2 | 3 | 4 | 5; label: string }[] = [
  { level: 1, label: '1 · Drained' },
  { level: 2, label: '2 · Low' },
  { level: 3, label: '3 · Steady' },
  { level: 4, label: '4 · Strong' },
  { level: 5, label: '5 · Peak Flow' },
];

export function InsightsView({ onNotify }: InsightsViewProps) {
  const { state, todayKey, saveReflection } = useWorkspace();

  const [journalDate, setJournalDate] = useState(todayKey);
  const existingReflection = state.reflections[journalDate];

  const [energyLevel, setEnergyLevel] = useState<1 | 2 | 3 | 4 | 5>(
    existingReflection?.energyLevel ?? 4,
  );
  const [highlightWin, setHighlightWin] = useState(existingReflection?.highlightWin ?? '');
  const [notes, setNotes] = useState(existingReflection?.notes ?? '');

  const handleDateChange = (nextDate: string) => {
    setJournalDate(nextDate);
    const entry = state.reflections[nextDate];
    setEnergyLevel(entry?.energyLevel ?? 4);
    setHighlightWin(entry?.highlightWin ?? '');
    setNotes(entry?.notes ?? '');
  };

  const weeklySeries = useMemo(
    () => buildWeeklyFocusSeries(state.sessions, todayKey),
    [state.sessions, todayKey],
  );

  const categoryBreakdown = useMemo(
    () => buildCategoryBreakdown(state.sessions),
    [state.sessions],
  );

  const dayparts = useMemo(() => buildDaypartDistribution(state.sessions), [state.sessions]);

  const focusStreak = useMemo(
    () => calculateFocusStreak(state.sessions, todayKey),
    [state.sessions, todayKey],
  );

  const todayMinutes = weeklySeries[weeklySeries.length - 1]?.minutes ?? 0;
  const weeklyTotalMinutes = weeklySeries.reduce((acc, d) => acc + d.minutes, 0);
  const weeklySessionsCount = weeklySeries.reduce((acc, d) => acc + d.sessionsCount, 0);
  const goalMinutes = state.settings.dailyFocusGoalMinutes;
  const goalPct = Math.min(100, Math.round((todayMinutes / Math.max(1, goalMinutes)) * 100));

  // SVG Bar Chart Scaling
  const chartMax = Math.max(goalMinutes, ...weeklySeries.map((d) => d.minutes), 60);
  const chartHeight = 164;
  const goalY = chartHeight - (goalMinutes / chartMax) * chartHeight;

  // SVG Donut Chart Math
  const totalAllTimeMinutes = categoryBreakdown.reduce((acc, c) => acc + c.minutes, 0);
  const donutRadius = 54;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const donutSegments = useMemo(() => {
    if (totalAllTimeMinutes <= 0) return [];
    let accFraction = 0;
    return categoryBreakdown
      .filter((item) => item.minutes > 0)
      .map((item) => {
        const fraction = item.minutes / totalAllTimeMinutes;
        const segLength = fraction * donutCircumference;
        const offset = -accFraction * donutCircumference;
        accFraction += fraction;
        return {
          category: item.category,
          color: item.color,
          segLength,
          offset,
        };
      });
  }, [categoryBreakdown, totalAllTimeMinutes, donutCircumference]);

  // Max daypart for relative bar
  const maxDaypartMinutes = Math.max(1, ...dayparts.buckets.map((b) => b.minutes));

  const recentSessions = useMemo(
    () => [...state.sessions].slice(-8).reverse(),
    [state.sessions],
  );

  const handleSaveJournal = (e: FormEvent) => {
    e.preventDefault();
    saveReflection({
      dateKey: journalDate,
      energyLevel,
      highlightWin: highlightWin.trim(),
      notes: notes.trim(),
    });
    onNotify(`Saved reflection for ${journalDate}`);
  };

  return (
    <div>
      {/* Top KPI Cards */}
      <div className="insights-kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">
            <span>TODAY&apos;S DEEP WORK</span>
            <Clock size={15} />
          </div>
          <div className="kpi-value mono">{formatDurationLabel(todayMinutes)}</div>
          <div className="progress-track">
            <div
              className={`progress-fill ${goalPct >= 100 ? 'sage' : ''}`}
              style={{ width: `${goalPct}%` }}
            />
          </div>
          <div className="kpi-meta">
            {goalPct}% of {formatDurationLabel(goalMinutes)} daily target
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>7-DAY VOLUME</span>
            <TrendingUp size={15} />
          </div>
          <div className="kpi-value mono">{formatDurationLabel(weeklyTotalMinutes)}</div>
          <div className="kpi-meta">{weeklySessionsCount} completed focus sessions</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>FOCUS STREAK</span>
            <Flame size={15} />
          </div>
          <div className="kpi-value mono">{focusStreak} days</div>
          <div className="kpi-meta">Consecutive days with logged flow</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>PEAK FLOW WINDOW</span>
            <Sun size={15} />
          </div>
          <div className="kpi-value" style={{ fontSize: 19, marginTop: 10 }}>
            {dayparts.peakWindowLabel.split(' (')[0]}
          </div>
          <div className="kpi-meta">{dayparts.peakWindowLabel}</div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="studio-grid" style={{ marginBottom: 22 }}>
        {/* 7-Day Focus Bar Chart */}
        <section className="card" aria-label="7-Day Focus Trend">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <BarChart3 size={17} /> 7-Day Focus Trend
              </h2>
              <p className="card-subtitle">
                Daily focused minutes vs. {formatDurationLabel(goalMinutes)} goal reference line
              </p>
            </div>
          </div>

          <div style={{ width: '100%', overflowX: 'auto' }}>
            <svg
              viewBox="0 0 490 215"
              style={{ width: '100%', height: 'auto', minWidth: 340, display: 'block' }}
              role="img"
              aria-label="7-day focus minutes bar chart"
            >
              {/* Goal Reference Line */}
              <line
                x1={16}
                x2={474}
                y1={20 + goalY}
                y2={20 + goalY}
                stroke="var(--accent)"
                strokeDasharray="5 4"
                strokeWidth={1.5}
                opacity={0.7}
              />
              <text
                x={472}
                y={15 + goalY}
                textAnchor="end"
                fontSize="10.5"
                fill="var(--accent)"
                fontWeight="600"
              >
                Goal {goalMinutes}m
              </text>

              {weeklySeries.map((pt, idx) => {
                const barWidth = 40;
                const gap = 26;
                const x = 24 + idx * (barWidth + gap);
                const barH = Math.max(4, (pt.minutes / chartMax) * chartHeight);
                const y = 20 + (chartHeight - barH);
                const hitGoal = pt.minutes >= goalMinutes;
                const isToday = pt.dateKey === todayKey;

                return (
                  <g key={pt.dateKey}>
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={barH}
                      rx={7}
                      fill={
                        hitGoal
                          ? 'var(--sage)'
                          : isToday
                            ? 'var(--accent)'
                            : 'var(--cobalt)'
                      }
                      opacity={pt.minutes === 0 ? 0.22 : 0.9}
                    />
                    <text
                      x={x + barWidth / 2}
                      y={y - 6}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="600"
                      fill="var(--text-secondary)"
                    >
                      {pt.minutes > 0 ? `${pt.minutes}m` : '—'}
                    </text>
                    <text
                      x={x + barWidth / 2}
                      y={204}
                      textAnchor="middle"
                      fontSize="11.5"
                      fontWeight={isToday ? '700' : '500'}
                      fill={isToday ? 'var(--accent)' : 'var(--text-muted)'}
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        {/* Category Breakdown Donut & Daypart Rhythm */}
        <section className="card" aria-label="Allocation by Category">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <PieChart size={17} /> Allocation & Chronotype Rhythm
              </h2>
              <p className="card-subtitle">
                Where your deep work hours go across disciplines and time of day
              </p>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 22,
              flexWrap: 'wrap',
              paddingBottom: 16,
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            <svg width="136" height="136" viewBox="0 0 136 136" aria-label="Category donut chart">
              <circle
                cx="68"
                cy="68"
                r={donutRadius}
                fill="none"
                stroke="var(--ring-track)"
                strokeWidth="16"
              />
              {donutSegments.map((seg) => (
                <circle
                  key={seg.category}
                  cx="68"
                  cy="68"
                  r={donutRadius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="16"
                  strokeDasharray={`${seg.segLength} ${donutCircumference}`}
                  strokeDashoffset={seg.offset}
                  transform="rotate(-90 68 68)"
                />
              ))}
              <text
                x="68"
                y="65"
                textAnchor="middle"
                fontSize="15"
                fontWeight="700"
                fill="var(--text-primary)"
              >
                {formatDurationLabel(totalAllTimeMinutes)}
              </text>
              <text x="68" y="81" textAnchor="middle" fontSize="10.5" fill="var(--text-muted)">
                logged
              </text>
            </svg>

            <div style={{ flex: 1, minWidth: 190, display: 'flex', flexDirection: 'column', gap: 7 }}>
              {categoryBreakdown.map((item) => (
                <div
                  key={item.category}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: 13,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 3,
                        background: item.color,
                        display: 'inline-block',
                      }}
                    />
                    <span>{item.label}</span>
                  </div>
                  <span className="mono" style={{ color: 'var(--text-secondary)', fontSize: 12.5 }}>
                    {formatDurationLabel(item.minutes)} ({item.percentage}%)
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {dayparts.buckets.map((bucket) => {
              const widthPct = Math.round((bucket.minutes / maxDaypartMinutes) * 100);
              return (
                <div
                  key={bucket.id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '105px minmax(0, 1fr) 62px',
                    alignItems: 'center',
                    gap: 10,
                    fontSize: 12.5,
                  }}
                >
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
                    {bucket.label}
                  </span>
                  <div className="progress-track" style={{ marginTop: 0 }}>
                    <div className="progress-fill" style={{ width: `${widthPct}%` }} />
                  </div>
                  <span className="mono" style={{ textAlign: 'right', color: 'var(--text-muted)' }}>
                    {formatDurationLabel(bucket.minutes)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom Grid: Daily Reflection Journal + Recent Sessions Log */}
      <div className="studio-grid">
        <section className="card" aria-label="Daily Reflection Journal">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <BookOpen size={17} /> Daily Shutdown & Reflection
              </h2>
              <p className="card-subtitle">{formatReadableDate(journalDate)}</p>
            </div>
            <input
              type="date"
              className="input"
              style={{ width: 155, padding: '6px 10px', fontSize: 12.5 }}
              aria-label="Reflection date"
              value={journalDate}
              onChange={(e) => handleDateChange(e.target.value || todayKey)}
            />
          </div>

          <form onSubmit={handleSaveJournal} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <span className="form-label">Energy & Focus Quality</span>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {ENERGY_LABELS.map((item) => (
                  <button
                    key={item.level}
                    type="button"
                    className={`btn btn-sm ${
                      energyLevel === item.level ? 'btn-primary' : 'btn-secondary'
                    }`}
                    onClick={() => setEnergyLevel(item.level)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="form-label" htmlFor="reflection-win-input">
                Key Win / Shipped Outcome
              </label>
              <input
                id="reflection-win-input"
                className="input"
                type="text"
                placeholder="What moved the needle most today?"
                value={highlightWin}
                onChange={(e) => setHighlightWin(e.target.value)}
              />
            </div>

            <div>
              <label className="form-label" htmlFor="reflection-notes-input">
                Friction & Tomorrow Adjustments
              </label>
              <textarea
                id="reflection-notes-input"
                className="textarea"
                placeholder="What protected your flow or caused context switches?"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary">
                Save Reflection
              </button>
            </div>
          </form>
        </section>

        <section className="card" aria-label="Recent Focus Sessions">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <Award size={17} /> Recent Focus Ledger
              </h2>
              <p className="card-subtitle">Latest completed deep work blocks</p>
            </div>
          </div>

          {recentSessions.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: 13.5, padding: '18px 0' }}>
              No completed focus sessions yet. Start the timer in Focus Studio to log your first
              block!
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {recentSessions.map((sess) => {
                const cat = CATEGORY_MAP[sess.category];
                return (
                  <div
                    key={sess.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 10,
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: 13.5,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {sess.taskTitle}
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          marginTop: 3,
                          fontSize: 11.5,
                          color: 'var(--text-muted)',
                        }}
                      >
                        <span className={`badge ${cat.badgeClass}`}>{cat.label}</span>
                        <span className="mono">{sess.dateKey}</span>
                      </div>
                    </div>
                    <span className="mono" style={{ fontWeight: 700, fontSize: 14, flexShrink: 0 }}>
                      +{sess.durationMinutes}m
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
