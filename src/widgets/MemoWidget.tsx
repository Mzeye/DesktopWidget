import { useState, useRef, useEffect, useCallback } from 'react';
import type { Memo, WidgetData } from '../types';

function genId() {
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function fmtTime(ts: number) {
  const d = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString('zh-CN', { hour:'2-digit', minute:'2-digit' });
  return `${d.getMonth()+1}/${d.getDate()}`;
}

export default function MemoWidget() {
  const [data, setData] = useState<WidgetData>({ dayItems: {}, memos: [], todos: [] });
  const [locked, setLocked] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  const { memos } = data;
  const expanded = memos.find(m => m.id === expandedId) || null;

  useEffect(() => {
    window.electronAPI?.getData().then((d: WidgetData) => { if (d) setData(d); });
    const unsub = window.electronAPI?.onDataUpdated((d: WidgetData) => setData(d));
    return () => { if (unsub) unsub(); };
  }, []);
  useEffect(() => {
    window.electronAPI?.getWidgetState('memo').then((s: any) => { if (s) setLocked(s.locked); });
    const unsub = window.electronAPI?.onLockChanged((l: boolean) => setLocked(l));
    return () => { if (unsub) unsub(); };
  }, []);

  useEffect(() => {
    if (expanded) { setEditTitle(expanded.title); setEditContent(expanded.content); }
  }, [expandedId]);

  const updateMemos = useCallback((next: Memo[]) => {
    setData(prev => ({ ...prev, memos: next }));
    window.electronAPI?.updateData({ memos: next });
  }, []);

  const flush = useCallback(() => {
    if (saveTimer.current) { clearTimeout(saveTimer.current); saveTimer.current = null; }
    if (!expandedId) return;
    updateMemos(memos.map(m => m.id === expandedId ? { ...m, title: editTitle, content: editContent, updatedAt: Date.now() } : m));
  }, [expandedId, editTitle, editContent, memos, updateMemos]);

  useEffect(() => () => { if (saveTimer.current) clearTimeout(saveTimer.current); }, []);

  const scheduleSave = () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(flush, 300);
  };

  const handleNew = () => {
    if (expandedId) flush();
    const memo: Memo = { id: genId(), title: '', content: '', createdAt: Date.now(), updatedAt: Date.now() };
    updateMemos([memo, ...memos]);
    setExpandedId(memo.id);
    setTimeout(() => titleRef.current?.focus(), 50);
  };

  const handleDelete = (id: string) => {
    if (expandedId === id) setExpandedId(null);
    updateMemos(memos.filter(m => m.id !== id));
  };

  const handleExpand = (id: string) => {
    if (expandedId === id) { flush(); setExpandedId(null); }
    else { if (expandedId) flush(); setExpandedId(id); setTimeout(() => titleRef.current?.focus(), 50); }
  };

  const sorted = [...memos].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <div
      className="widget-card flex flex-col h-full overflow-hidden"
    >
      <div className="flex items-center justify-between px-2.5 py-1.5 flex-shrink-0"
        data-drag-handle={!locked ? 'true' : undefined}>
        <span className="text-[0.7rem] font-medium select-none" style={{color: 'var(--w-text)'}}>备忘录</span>
        <button onClick={handleNew} className="w-5 h-5 flex items-center justify-center rounded transition-colors"
          style={{ WebkitAppRegion: 'no-drag', color: 'var(--w-muted)' } as React.CSSProperties}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-1.5 pb-1.5 min-h-0">
        {sorted.length === 0 && <p className="text-[0.6rem] text-center mt-6" style={{color:'var(--w-muted)'}}>暂无备忘录</p>}

        {expanded && (
          <div className="mb-1.5 p-2 rounded-lg" style={{backgroundColor: 'var(--w-inputBg)'}}>
            <input ref={titleRef} type="text" value={editTitle}
              onChange={e => { setEditTitle(e.target.value); scheduleSave(); }}
              onBlur={flush} placeholder="标题"
              className="w-full text-xs font-medium bg-transparent outline-none mb-1"
              style={{ WebkitAppRegion: 'no-drag', color: 'var(--w-text)' } as React.CSSProperties} />
            <textarea value={editContent}
              onChange={e => { setEditContent(e.target.value); scheduleSave(); }}
              onBlur={flush} placeholder="输入内容..." rows={3}
              className="w-full text-[0.6rem] bg-transparent outline-none resize-none leading-relaxed"
              style={{ WebkitAppRegion: 'no-drag', color: 'var(--w-text)' } as React.CSSProperties} />
            <div className="flex justify-end mt-1">
              <button onClick={() => { flush(); handleDelete(expanded.id); }} className="text-[0.55rem] hover:underline"
                style={{ WebkitAppRegion: 'no-drag', color: 'var(--w-muted)' } as React.CSSProperties}>删除</button>
            </div>
          </div>
        )}

        {sorted.map(memo => (
          <button key={memo.id} onClick={() => handleExpand(memo.id)}
            className={`w-full text-left px-2 py-1.5 rounded-md mb-0.5 transition-all hover:bg-[var(--w-accent)]/50 ${memo.id === expandedId ? 'hidden' : ''}`}
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
            <div className="flex items-center justify-between">
              <span className="text-[0.65rem] font-medium truncate" style={{color:'var(--w-text)'}}>{memo.title || '无标题'}</span>
              <span className="text-[0.5rem] flex-shrink-0 ml-1" style={{color:'var(--w-muted)'}}>{fmtTime(memo.updatedAt)}</span>
            </div>
            {memo.content && <p className="text-[0.55rem] truncate mt-0.5" style={{color:'var(--w-muted)'}}>{memo.content.slice(0, 40)}</p>}
          </button>
        ))}
      </div>
    </div>
  );
}
