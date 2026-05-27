import { useMemo, useState, useRef, useEffect, useCallback } from 'react';
import type { DayItem, WidgetData } from '../types';

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'];
const MONTHS = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'];

function formatKey(y: number, m: number, d: number) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function isToday(y: number, m: number, d: number) {
  const t = new Date();
  return t.getFullYear() === y && t.getMonth() === m && t.getDate() === d;
}

function isSameMonth(y: number, m: number, date: Date) {
  return date.getFullYear() === y && date.getMonth() === m;
}

function getWeeks(year: number, month: number): Date[][] {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const dow = first.getDay();
  const diff = dow === 0 ? -6 : 1 - dow;
  const start = new Date(year, month, 1 + diff);
  const weeks: Date[][] = [];
  const cur = new Date(start);
  while (true) {
    const week: Date[] = [];
    for (let i = 0; i < 7; i++) {
      week.push(new Date(cur));
      cur.setDate(cur.getDate() + 1);
    }
    weeks.push(week);
    if (cur > last && week[6] >= last) break;
    if (weeks.length >= 6) break;
  }
  return weeks;
}

function genId() {
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

interface CalendarWidgetProps {
  data: WidgetData;
  updateData: (p: Partial<WidgetData>) => void;
  locked: boolean;
}

export default function CalendarWidget() {
  const [data, setData] = useState<WidgetData>({ dayItems: {}, memos: [], todos: [] });
  const [locked, setLocked] = useState(false);
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth());
  const [selKey, setSelKey] = useState<string | null>(null);
  const [inputVal, setInputVal] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const { dayItems } = data;

  // Load/sync data
  useEffect(() => {
    window.electronAPI?.getData().then((d: WidgetData) => { if (d) setData(d); });
    const unsub = window.electronAPI?.onDataUpdated((d: WidgetData) => setData(d));
    return () => { if (unsub) unsub(); };
  }, []);

  useEffect(() => {
    window.electronAPI?.getWidgetState('calendar').then((s: any) => {
      if (s) setLocked(s.locked);
    });
    const unsub = window.electronAPI?.onLockChanged((l: boolean) => setLocked(l));
    return () => { if (unsub) unsub(); };
  }, []);

  const updateDayItems = useCallback((next: Record<string, DayItem[]>) => {
    setData(prev => ({ ...prev, dayItems: next }));
    window.electronAPI?.updateData({ dayItems: next });
  }, []);

  const weeks = useMemo(() => getWeeks(year, month), [year, month]);

  const handleDayClick = (date: Date) => {
    const key = formatKey(date.getFullYear(), date.getMonth(), date.getDate());
    setSelKey(prev => prev === key ? null : key);
    setInputVal('');
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const handleAddItem = () => {
    if (!selKey || !inputVal.trim()) return;
    const next = { ...dayItems };
    next[selKey] = [...(next[selKey] || []), { id: genId(), content: inputVal.trim(), completed: false, createdAt: Date.now() }];
    updateDayItems(next);
    setInputVal('');
    inputRef.current?.focus();
  };

  const handleToggleItem = (dateKey: string, itemId: string) => {
    const next = { ...dayItems };
    next[dateKey] = (next[dateKey] || []).map(it =>
      it.id === itemId ? { ...it, completed: !it.completed } : it
    );
    updateDayItems(next);
  };

  const handleDeleteItem = (dateKey: string, itemId: string) => {
    const next = { ...dayItems };
    next[dateKey] = (next[dateKey] || []).filter(it => it.id !== itemId);
    if (next[dateKey].length === 0) delete next[dateKey];
    updateDayItems(next);
  };

  const prevMonth = () => {
    month === 0 ? (setMonth(11), setYear(y => y - 1)) : setMonth(m => m - 1);
    setSelKey(null);
  };
  const nextMonth = () => {
    month === 11 ? (setMonth(0), setYear(y => y + 1)) : setMonth(m => m + 1);
    setSelKey(null);
  };

  const MAX_VISIBLE = 2;

  return (
    <div
      className="widget-card flex flex-col h-full overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-2.5 py-1.5 flex-shrink-0"
        data-drag-handle={!locked ? 'true' : undefined}>
        <button onClick={prevMonth} className="w-5 h-5 flex items-center justify-center rounded text-soft-muted hover:text-[var(--w-text)] hover:bg-[var(--w-accent)] transition-colors"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <span className="text-[0.7rem] font-medium select-none" style={{color: 'var(--w-text)'}}>
          {year}年 {MONTHS[month]}
        </span>
        <button onClick={nextMonth} className="w-5 h-5 flex items-center justify-center rounded text-soft-muted hover:text-[var(--w-text)] hover:bg-[var(--w-accent)] transition-colors"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      </div>

      {/* Weekdays */}
      <div className="grid grid-cols-7 px-2 flex-shrink-0">
        {WEEKDAYS.map((d, i) => (
          <div key={d} className="text-center text-[0.5rem] font-medium py-0.5"
            style={{color: i >= 5 ? 'var(--w-muted)' : 'var(--w-textSecondary)'}}>{d}</div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 px-1.5 flex-1 auto-rows-fr min-h-0">
        {weeks.flatMap((week) =>
          week.map((date) => {
            const d = date.getDate();
            const key = formatKey(date.getFullYear(), date.getMonth(), d);
            const inMonth = isSameMonth(year, month, date);
            const today = isToday(date.getFullYear(), date.getMonth(), d);
            const items = dayItems[key] || [];
            const selected = selKey === key;
            const visibleItems = items.slice(0, MAX_VISIBLE);
            const overflow = items.length - MAX_VISIBLE;

            return (
              <button
                key={`${date.getTime()}-${key}`}
                onClick={() => handleDayClick(date)}
                className={`
                  relative flex flex-col rounded-md mx-px my-px transition-colors text-left
                  ${!inMonth ? 'opacity-15 pointer-events-none' : ''}
                  ${selected ? 'ring-1' : ''}
                  ${today && !selected ? '' : ''}
                  ${!selected && !today && inMonth ? 'hover:bg-[var(--w-accent)]/50' : ''}
                `}
                style={{
                  padding: '2px 3px',
                  backgroundColor: selected ? 'var(--w-accent)' : today ? 'var(--w-today)' : undefined,
                  borderColor: selected ? 'var(--w-border)' : undefined,
                }}
              >
                <span
                  className="text-[0.6rem] leading-tight font-medium"
                  style={{
                    color: today ? 'var(--w-text)' : inMonth ? 'var(--w-text)' : 'var(--w-muted)',
                    fontWeight: today ? 600 : 400,
                  }}
                >
                  {d}
                </span>
                {inMonth && (
                  <div className="flex flex-col gap-px mt-px min-w-0">
                    {visibleItems.map((item) => (
                      <div key={item.id} className="flex items-center gap-0.5 min-w-0 group/item">
                        <span
                          className="w-1.5 h-1.5 rounded-full flex-shrink-0 cursor-pointer"
                          style={{ backgroundColor: item.completed ? 'var(--w-done)' : 'var(--w-toggleOn)' }}
                          onClick={(e) => { e.stopPropagation(); handleToggleItem(key, item.id); }}
                        />
                        <span
                          className="text-[0.9rem] leading-tight truncate"
                          style={{
                            color: item.completed ? 'var(--w-muted)' : 'var(--w-textSecondary)',
                            textDecoration: item.completed ? 'line-through' : 'none',
                          }}
                        >
                          {item.content}
                        </span>
                      </div>
                    ))}
                    {overflow > 0 && (
                      <span className="text-[0.8rem] leading-tight" style={{color: 'var(--w-muted)'}}>
                        +{overflow} more
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>

      {/* Detail panel for selected date */}
      {selKey && (
        <div className="border-t px-2.5 py-2 flex-shrink-0 space-y-1.5"
          style={{borderColor: 'var(--w-border)', backgroundColor: 'var(--w-surface)'}}>
          <div className="flex items-center justify-between">
            <span className="text-[0.9rem] font-medium" style={{color: 'var(--w-text)'}}>
              {(() => { const p = selKey.split('-'); return `${parseInt(p[1])}月${parseInt(p[2])}日`; })()}
            </span>
          </div>
          {/* List existing items */}
          {(dayItems[selKey] || []).map(item => (
            <div key={item.id} className="flex items-center gap-1.5 group">
              <button
                onClick={() => handleToggleItem(selKey, item.id)}
                className="w-3 h-3 rounded-full border flex-shrink-0 flex items-center justify-center transition-colors"
                style={{
                  backgroundColor: item.completed ? 'var(--w-done)' : 'transparent',
                  borderColor: item.completed ? 'var(--w-done)' : 'var(--w-border)',
                }}
              >
                {item.completed && <svg width="7" height="7" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
              </button>
              <span
                className="flex-1 text-[1.2rem]"
                style={{
                  color: item.completed ? 'var(--w-muted)' : 'var(--w-text)',
                  textDecoration: item.completed ? 'line-through' : 'none',
                }}
              >
                {item.content}
              </span>
              <button
                onClick={() => handleDeleteItem(selKey, item.id)}
                className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                style={{color: 'var(--w-muted)'}}
              >
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          ))}
          {/* Add new */}
          <div className="flex gap-1">
            <input
              ref={inputRef}
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleAddItem(); }}
              placeholder="添加事件..."
              className="flex-1 text-[0.6rem] px-2 py-1 rounded-md border-0 outline-none"
              style={{
                backgroundColor: 'var(--w-inputBg)',
                color: 'var(--w-text)',
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
