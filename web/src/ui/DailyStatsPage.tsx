import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { dailySummary, dayNotes, feedTarget } from '../logic/dailyStats';
import { dailySleepMinutes } from '../logic/sleep';
import type { ProfileData, RecordData } from '../logic/types';
import { CountUp } from './components/CountUp';
import { dateInputValue, formatNumber, msFromDateInput, timeHM } from './format';

/** 統計分頁的「每日」模式。頁首與模式切換在 StatsPage。 */
export default function DailyStatsPanel({ currentBaby }: { currentBaby: ProfileData | null }) {
  const [dateStr, setDateStr] = useState(() => dateInputValue(Date.now()));

  const records = useLiveQuery(
    () => (currentBaby ? db.records.where('babyId').equals(currentBaby.id).toArray() : Promise.resolve([] as RecordData[])),
    [currentBaby?.id],
    [] as RecordData[],
  );

  const dayMs = msFromDateInput(dateStr);
  const s = dailySummary(dayMs, records);
  const notes = dayNotes(dayMs, records);
  const sleepMinutes = dailySleepMinutes(dayMs, records);
  const target = feedTarget(dayMs, records);
  const reached = target != null && s.totalFeed >= target.minimum;

  return (
    <>
      <div className="card">
        <div className="field">
          <label className="field-label" htmlFor="stats-date">日期</label>
          <input id="stats-date" name="statsDate" type="date" value={dateStr} onChange={(e) => setDateStr(e.target.value)} />
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="label">大便次數</div>
          <div className="stat-value"><CountUp value={s.stoolCount} format={formatNumber} /><span className="unit">次</span></div>
        </div>
        <div className="stat-card">
          <div className="label">小便次數</div>
          <div className="stat-value"><CountUp value={s.urineCount} format={formatNumber} /><span className="unit">次</span></div>
        </div>
        <div className="stat-card">
          <div className="label">總喝奶量</div>
          <div className="stat-value"><CountUp value={s.totalFeed} format={formatNumber} /><span className="unit">ml</span></div>
          {target === null ? (
            <p className="goal-empty">記一次體重就會算出最少奶量</p>
          ) : (
            <div className="goal">
              <div
                className="goal-bar"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={Math.round(target.minimum)}
                aria-valuenow={Math.min(Math.round(s.totalFeed), Math.round(target.minimum))}
                aria-valuetext={reached
                  ? `已喝 ${formatNumber(s.totalFeed)} ml，已達標`
                  : `已喝 ${formatNumber(s.totalFeed)} ml，還差 ${Math.ceil(target.minimum - s.totalFeed)} ml`}
                aria-label={`喝奶量達標進度，最少要喝 ${formatNumber(target.minimum, 0)} ml`}
              >
                <div
                  className={`goal-bar-fill${reached ? ' reached' : ''}`}
                  style={{ width: `${Math.min(100, (s.totalFeed / target.minimum) * 100)}%` }}
                />
              </div>
              <div className="goal-note">
                <span>最少 {formatNumber(target.minimum, 0)} ml</span>
                {reached ? (
                  <span className="reached">已達標</span>
                ) : (
                  <span>還差 {Math.ceil(target.minimum - s.totalFeed)} ml</span>
                )}
              </div>
            </div>
          )}
        </div>
        <div className="stat-card">
          <div className="label">平均體溫</div>
          <div className="stat-value"><CountUp value={s.averageTemperature} format={formatNumber} /><span className="unit">°C</span></div>
        </div>
        <div className="stat-card">
          <div className="label">平均體重</div>
          <div className="stat-value"><CountUp value={s.averageWeight} format={(n) => formatNumber(n, 0)} /><span className="unit">g</span></div>
        </div>
        <div className="stat-card">
          <div className="label">睡眠時間</div>
          <div className="stat-value"><CountUp value={sleepMinutes / 60} format={formatNumber} /><span className="unit">小時</span></div>
        </div>
      </div>

      <section className="card" style={{ marginTop: 16 }}>
        <h2>當日備註</h2>
        {notes.length === 0 ? (
          <p className="hint">這天沒有寫備註。</p>
        ) : (
          <ul className="timeline">
            {notes.map((n) => (
              <li key={n.id} className="timeline-item">
                <span className="time">{timeHM(n.timestamp)}</span>
                <span className="note-text">{n.note}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
