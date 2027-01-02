import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { MAX_NOTE } from 'shared/validateEntity';
import { db } from '../db/db';
import { createDefaultBaby } from '../db/repository';
import { sameLocalDay } from '../logic/dailyStats';
import { ageDisplayText, babyAge } from '../logic/babyAge';
import { AMOUNT_NAMES, BRISTOL_NAMES, SLEEP_EVENT_NAMES, type Amount, type BristolType, type RecordData, type SleepEvent } from '../logic/types';
import { isAbnormalStoolColor } from '../logic/stoolColorCard';
import { BabySwitcher } from './BabySwitcher';
import { ConfirmDialog } from './components/ConfirmDialog';
import { BabyFaceIcon, CheckIcon } from './components/icons';
import { Reveal } from './components/Reveal';
import { StoolColorPicker } from './components/StoolColorPicker';
import { Toast, useToast } from './components/Toast';
import { dateInputValue, datetimeLocalValue, monthDay, msFromDatetimeLocal, timeHM } from './format';
import { enterRow, leaveRow, prefersReducedMotion } from './motion';
import type { PageProps } from './App';

const BRISTOL_TYPES: BristolType[] = [1, 2, 3, 4, 5, 6, 7];
const AMOUNTS: Amount[] = ['few', 'medium', 'many'];
const SLEEP_EVENTS: SleepEvent[] = ['start', 'end'];

const parseNum = (s: string): number | undefined => {
  const n = Number(s);
  return s.trim() !== '' && Number.isFinite(n) ? n : undefined;
};

export default function RecordPage({ profiles, currentBaby, onSelectBaby }: PageProps) {
  const [editing, setEditing] = useState<RecordData | null>(null);
  const [pendingDelete, setPendingDelete] = useState<RecordData | null>(null);
  const [timestamp, setTimestamp] = useState(() => datetimeLocalValue(Date.now()));
  const [feed, setFeed] = useState('');
  const [stoolColor, setStoolColor] = useState<number | null>(null);
  const [stoolAmount, setStoolAmount] = useState<Amount | null>(null);
  const [stoolShape, setStoolShape] = useState<BristolType | null>(null);
  const [urine, setUrine] = useState(false);
  const [urineAmount, setUrineAmount] = useState<Amount | null>(null);
  const [sleep, setSleep] = useState<SleepEvent | null>(null);
  const [temp, setTemp] = useState('');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [headCirc, setHeadCirc] = useState('');
  const [note, setNote] = useState('');
  const [toast, showToast] = useToast(2500);
  /** 剛存好：按鈕短暫顯示「已儲存」。 */
  const [justSaved, setJustSaved] = useState(false);
  const savedTimer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(savedTimer.current), []);
  const [facePlays, setFacePlays] = useState(0);
  /** 剛新增的那筆，出現在清單時播一次進場。 */
  const addedId = useRef<string | null>(null);
  /** 資料庫裡已經刪掉、畫面上還在播退場的那筆。 */
  const [leaving, setLeaving] = useState<RecordData | null>(null);
  const leavingRef = useRef<HTMLLIElement>(null);
  const formCardRef = useRef<HTMLElement>(null);
  const formHeadingRef = useRef<HTMLHeadingElement>(null);

  // 下方時間軸跟著表單「時間」欄位走：選到前幾天就看那天的逐筆記錄
  const selectedMs = msFromDatetimeLocal(timestamp);
  const viewDay = Number.isFinite(selectedMs) ? selectedMs : Date.now();
  const isViewingToday = sameLocalDay(viewDay, Date.now());

  const dayRecords = useLiveQuery(
    async () => {
      if (!currentBaby) return [] as RecordData[];
      const recs = await db.records.where('babyId').equals(currentBaby.id).toArray();
      return recs
        .filter((r) => sameLocalDay(r.timestamp, viewDay))
        .sort((a, b) => b.timestamp - a.timestamp);
    },
    [currentBaby?.id, dateInputValue(viewDay)], // 只在「日」變動時重查，改時／分不必重查
    [] as RecordData[],
  );

  const shownRecords = leaving && !dayRecords.some((r) => r.id === leaving.id)
    ? [...dayRecords, leaving].sort((a, b) => b.timestamp - a.timestamp)
    : dayRecords;
  useEffect(() => {
    if (leaving) return leaveRow(leavingRef.current, () => setLeaving(null));
  }, [leaving]);

  useEffect(() => {
    if (!editing) return;
    setTimestamp(datetimeLocalValue(editing.timestamp));
    setFeed(editing.feedAmount != null ? String(editing.feedAmount) : '');
    setStoolColor(editing.stoolColor ?? null);
    setStoolAmount(editing.stoolAmount ?? null);
    setStoolShape(editing.stoolShape ?? null);
    setUrine(editing.hasUrine);
    setUrineAmount(editing.urineAmount ?? null);
    setSleep(editing.sleep ?? null);
    setTemp(editing.temperature != null ? String(editing.temperature) : '');
    setWeight(editing.weight != null ? String(editing.weight) : '');
    setHeight(editing.height != null ? String(editing.height) : '');
    setHeadCirc(editing.headCircumference != null ? String(editing.headCircumference) : '');
    setNote(editing.note ?? '');
  }, [editing]);

  /**
   * 從清單進入編輯模式。手機上表單卡片在清單上方而且很長，光是把資料填進表單
   * 畫面上毫無變化，使用者會以為自己還在「新增」，按下儲存就把原本那筆整個蓋掉
   * （例如把前一晚的入睡蓋成早上的起床，那段跨夜睡眠就從統計裡消失）。
   * 所以進編輯時一定要把表單捲到眼前，並把焦點移到標題，讀螢幕軟體才唸得到。
   */
  function startEditing(r: RecordData) {
    setEditing(r);
    // 等 React 把標題換成「編輯記錄」之後再捲動與移焦點
    requestAnimationFrame(() => {
      formCardRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
      formHeadingRef.current?.focus({ preventScroll: true }); // preventScroll：別打斷上面的平滑捲動
    });
  }

  /** keepTimestamp：補登前幾天的資料時保留剛才選的日期，方便連續補同一天。 */
  function reset(keepTimestamp = false) {
    setEditing(null);
    if (!keepTimestamp) setTimestamp(datetimeLocalValue(Date.now()));
    setFeed('');
    setStoolColor(null);
    setStoolAmount(null);
    setStoolShape(null);
    setUrine(false);
    setUrineAmount(null);
    setSleep(null);
    setTemp('');
    setWeight('');
    setHeight('');
    setHeadCirc('');
    setNote('');
  }

  const prevBabyId = useRef(currentBaby?.id);
  useEffect(() => {
    const prev = prevBabyId.current;
    prevBabyId.current = currentBaby?.id;
    // 切換寶寶時放棄草稿，避免把編輯中的記錄存到另一個寶寶名下。
    // 「無寶寶 → 有寶寶」不算切換：第一筆記錄存檔時會自動建檔，
    // 那時清掉草稿會把使用者剛選好的日期一起洗掉。
    if (prev !== undefined && prev !== currentBaby?.id) reset();
  }, [currentBaby?.id]);

  async function save() {
    let baby = currentBaby;
    if (!baby) {
      baby = await createDefaultBaby();
      onSelectBaby(baby.id);
    }
    const ts = msFromDatetimeLocal(timestamp);
    const rec: RecordData = {
      id: editing?.id ?? crypto.randomUUID(),
      babyId: editing?.babyId ?? baby.id,
      timestamp: Number.isFinite(ts) ? ts : Date.now(),
      hasUrine: urine,
      ...(urine && urineAmount !== null ? { urineAmount } : {}),
      ...(sleep !== null ? { sleep } : {}),
      ...(parseNum(feed) !== undefined ? { feedAmount: parseNum(feed) } : {}),
      ...(stoolColor !== null ? { stoolColor } : {}),
      ...(stoolColor !== null && stoolAmount !== null ? { stoolAmount } : {}),
      ...(stoolColor !== null && stoolShape !== null ? { stoolShape } : {}),
      ...(parseNum(temp) !== undefined ? { temperature: parseNum(temp) } : {}),
      ...(parseNum(weight) !== undefined ? { weight: parseNum(weight) } : {}),
      ...(parseNum(height) !== undefined ? { height: parseNum(height) } : {}),
      ...(parseNum(headCirc) !== undefined ? { headCircumference: parseNum(headCirc) } : {}),
      ...(note.trim() !== '' ? { note: note.trim() } : {}),
    };
    if (!editing) addedId.current = rec.id;
    try {
      await db.records.put(rec);
    } catch {
      addedId.current = null;
      showToast('沒有存到，請再試一次');
      return;
    }
    showToast(editing ? '已儲存變更' : rec.feedAmount != null ? `已儲存 ${rec.feedAmount} ml` : '已儲存記錄');
    setJustSaved(true);
    clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setJustSaved(false), 1100);
    // 記在今天就把時間更新成現在；補登其他日期則留在那天，繼續補下一筆
    reset(!sameLocalDay(rec.timestamp, Date.now()));
  }

  async function confirmDelete() {
    const r = pendingDelete;
    setPendingDelete(null);
    if (!r) return;
    setLeaving(r); // 先標記，清單重查後這列才會留著播退場；刪除本身不等動畫
    try {
      await db.records.delete(r.id);
    } catch {
      setLeaving(null);
      showToast('沒有刪掉，請再試一次');
      return;
    }
    if (editing?.id === r.id) reset();
  }

  return (
    <main className="page">
      <header className="page-header">
        <h1><span key={facePlays} className="h1-icon baby-face" onClick={() => setFacePlays((n) => n + 1)}><BabyFaceIcon /></span>{currentBaby?.name ?? 'BabyMonster'}</h1>
        {currentBaby && <span className="age">{ageDisplayText(babyAge(currentBaby.birthDate, Date.now()))}</span>}
        <BabySwitcher profiles={profiles} currentBaby={currentBaby} onSelect={onSelectBaby} />
      </header>

      <section className="card" ref={formCardRef}>
        <h2 ref={formHeadingRef} tabIndex={-1}>{editing ? '編輯記錄' : '新增記錄'}</h2>
        <div className="field">
          <label className="field-label" htmlFor="rec-time">時間</label>
          <input id="rec-time" name="timestamp" type="datetime-local" value={timestamp} onChange={(e) => setTimestamp(e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="rec-feed">喝奶量（ml）</label>
          <input id="rec-feed" name="feedAmount" autoComplete="off" type="number" inputMode="decimal" placeholder="例：120" value={feed} onChange={(e) => setFeed(e.target.value)} />
        </div>
        <div className="field">
          <span className="field-label">大便顏色（大便卡 1–9 號，1–6 異常）</span>
          <StoolColorPicker value={stoolColor} onChange={(v) => {
            setStoolColor(v);
            if (v === null) { setStoolAmount(null); setStoolShape(null); }
          }} />
        </div>
        <Reveal show={stoolColor !== null}>
          <div>
            <div className="field">
              <span className="field-label">大便量</span>
              <div className="seg">
                {AMOUNTS.map((a) => (
                  <button key={a} type="button" className={stoolAmount === a ? 'selected' : ''}
                    aria-pressed={stoolAmount === a}
                    onClick={() => setStoolAmount(stoolAmount === a ? null : a)}>
                    {AMOUNT_NAMES[a]}
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="rec-shape">大便形狀（布里斯托分類）</label>
              <select id="rec-shape" name="stoolShape" value={stoolShape ?? ''} onChange={(e) => setStoolShape(e.target.value === '' ? null : (Number(e.target.value) as BristolType))}>
                <option value="">不記錄</option>
                {BRISTOL_TYPES.map((t) => (
                  <option key={t} value={t}>{BRISTOL_NAMES[t]}</option>
                ))}
              </select>
              <p className="hint">新生兒／母乳寶寶的便便天生偏軟，常落在 6–7 型，此量表僅供描述參考。</p>
            </div>
          </div>
        </Reveal>
        <div className="field">
          <span className="field-label">小便</span>
          <div className="seg">
            <button type="button" className={urine ? 'selected' : ''} aria-pressed={urine} onClick={() => {
              setUrine(!urine);
              if (urine) setUrineAmount(null); // 取消小便時一併清掉量
            }}>
              {urine ? '有小便 ✓' : '有小便？'}
            </button>
          </div>
        </div>
        <Reveal show={urine}>
          <div className="field">
            <span className="field-label">小便量</span>
            <div className="seg">
              {AMOUNTS.map((a) => (
                <button key={a} type="button" className={urineAmount === a ? 'selected' : ''}
                  aria-pressed={urineAmount === a}
                  onClick={() => setUrineAmount(urineAmount === a ? null : a)}>
                  {AMOUNT_NAMES[a]}
                </button>
              ))}
            </div>
          </div>
        </Reveal>
        <div className="field">
          <span className="field-label">睡眠</span>
          <div className="seg">
            {SLEEP_EVENTS.map((s) => (
              <button key={s} type="button" className={sleep === s ? 'selected' : ''}
                aria-pressed={sleep === s}
                onClick={() => setSleep(sleep === s ? null : s)}>
                {SLEEP_EVENT_NAMES[s]}
              </button>
            ))}
          </div>
          <p className="hint">放下去睡時記一筆入睡，醒來時記一筆起床，統計頁會自動算出當天睡了多久。</p>
        </div>
        <div className="field">
          <label className="field-label" htmlFor="rec-temp">體溫（°C）</label>
          <input id="rec-temp" name="temperature" autoComplete="off" type="number" inputMode="decimal" placeholder="例：36.5" value={temp} onChange={(e) => setTemp(e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="rec-weight">體重（g）</label>
          <input id="rec-weight" name="weight" autoComplete="off" type="number" inputMode="decimal" placeholder="例：4000" value={weight} onChange={(e) => setWeight(e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="rec-height">身高（cm）</label>
          <input id="rec-height" name="height" autoComplete="off" type="number" inputMode="decimal" placeholder="例：60.5" value={height} onChange={(e) => setHeight(e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="rec-head">頭圍（cm）</label>
          <input id="rec-head" name="headCircumference" autoComplete="off" type="number" inputMode="decimal" placeholder="例：40.2" value={headCirc} onChange={(e) => setHeadCirc(e.target.value)} />
          <p className="hint">身高、頭圍記下來之後，「統計 → 生長曲線」就能看出寶寶落在第幾百分位。</p>
        </div>
        <div className="field">
          <label className="field-label" htmlFor="rec-note">備註</label>
          <textarea id="rec-note" name="note" maxLength={MAX_NOTE} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <button className="btn btn-primary" type="button" onClick={() => void save()}>
          {justSaved
            ? <span className="saved-label"><CheckIcon />已儲存</span>
            : editing ? '儲存變更' : '儲存記錄'}
        </button>
        {editing && (
          <button className="btn" type="button" style={{ width: '100%', marginTop: 8 }} onClick={() => reset()}>
            取消編輯
          </button>
        )}
      </section>

      <section className="card">
        <h2>{isViewingToday ? '今日記錄' : `${monthDay(viewDay)} 記錄`}</h2>
        {shownRecords.length === 0 && (
          <p className="hint">{isViewingToday ? '今天還沒有記錄。' : `${monthDay(viewDay)} 沒有記錄。`}</p>
        )}
        <ul className="timeline">
          {shownRecords.map((r) => (
            <li key={r.id} className="timeline-item"
              ref={r.id === leaving?.id ? leavingRef : (el) => {
                if (el && addedId.current === r.id) { addedId.current = null; enterRow(el); }
              }}>
              <span className="time">{timeHM(r.timestamp)}</span>
              <button type="button" className="body" aria-label="編輯這筆記錄" disabled={r.id === leaving?.id} onClick={() => startEditing(r)}>
                <span className="chips">
                  {r.feedAmount != null && <span className="chip">🍼 {r.feedAmount} ml</span>}
                  {r.stoolColor != null && (
                    <span className={'chip' + (isAbnormalStoolColor(r.stoolColor) ? ' abnormal' : '')}>
                      💩 {r.stoolColor} 號
                      {r.stoolAmount ? `・${AMOUNT_NAMES[r.stoolAmount]}` : ''}
                      {r.stoolShape ? `・第${r.stoolShape}型` : ''}
                    </span>
                  )}
                  {r.hasUrine && (
                    <span className="chip">💧 小便{r.urineAmount ? `・${AMOUNT_NAMES[r.urineAmount]}` : ''}</span>
                  )}
                  {r.sleep && <span className="chip">{SLEEP_EVENT_NAMES[r.sleep]}</span>}
                  {r.temperature != null && <span className="chip">🌡 {r.temperature} °C</span>}
                  {r.weight != null && <span className="chip">⚖️ {r.weight} g</span>}
                  {r.height != null && <span className="chip">📏 {r.height} cm</span>}
                  {r.headCircumference != null && <span className="chip">🧢 {r.headCircumference} cm</span>}
                  {r.note && <span className="chip">📝 {r.note}</span>}
                </span>
              </button>
              <button className="btn btn-danger" type="button" disabled={r.id === leaving?.id} onClick={() => setPendingDelete(r)}>刪除</button>
            </li>
          ))}
        </ul>
      </section>

      {pendingDelete && (
        <ConfirmDialog
          message="刪除這筆記錄？"
          confirmLabel="刪除"
          onConfirm={() => void confirmDelete()}
          onCancel={() => setPendingDelete(null)}
        />
      )}

      <Toast message={toast} />
    </main>
  );
}
