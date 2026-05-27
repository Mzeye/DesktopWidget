import { useState, useRef, useEffect, useCallback } from 'react';
import type { WidgetData } from '../types';

type Filter = 'all' | 'today' | 'active' | 'completed';

function genId() {
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function TodoWidget() {
  const [data, setData] = useState<WidgetData>({ dayItems: {}, memos: [], todos: [] });
  const [locked, setLocked] = useState(false);
  const [filter, setFilter] = useState<Filter>('active');
  const [inputVal, setInputVal] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const { todos } = data;

  useEffect(() => {
    window.electronAPI?.getData().then((d: WidgetData) => { if (d) setData(d); });
    const unsub = window.electronAPI?.onDataUpdated((d: WidgetData) => setData(d));
    return () => { if (unsub) unsub(); };
  }, []);

  useEffect(() => {
    window.electronAPI?.getWidgetState('todo').then((s: any) => { if (s) setLocked(s.locked); });
    const unsub = window.electronAPI?.onLockChanged((l: boolean) => setLocked(l));
    return () => { if (unsub) unsub(); };
  }, []);

  // Listen for global shortcut Ctrl+Shift+T
  useEffect(() => {
    const unsub = window.electronAPI?.onAddTodoShortcut(() => {
      setFilter('active');
      setTimeout(() => inputRef.current?.focus(), 100);
    });
    return () => { if (unsub) unsub(); };
  }, []);

  const updateTodos = useCallback((next: typeof todos) => {
    setData(prev => ({ ...prev, todos: next }));
    window.electronAPI?.updateData({ todos: next });
  }, []);

  const handleAdd = () => {
    const v = inputVal.trim();
    if (!v) return;
    updateTodos([{ id: genId(), content: v, completed: false, createdAt: Date.now() }, ...todos]);
    setInputVal('');
    inputRef.current?.focus();
  };

  const toggleTodo = (id: string) => {
    updateTodos(todos.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const deleteTodo = (id: string) => {
    updateTodos(todos.filter(t => t.id !== id));
  };

  const clearCompleted = () => {
    updateTodos(todos.filter(t => !t.completed));
  };

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const isToday = (ts: number) => ts >= todayStart.getTime();

  const filtered = todos.filter(t => {
    switch (filter) {
      case 'active': return !t.completed;
      case 'completed': return t.completed;
      case 'today': return isToday(t.createdAt) && !t.completed;
      default: return true;
    }
  });

  const activeCount = todos.filter(t => !t.completed).length;
  const completedCount = todos.filter(t => t.completed).length;
  const todayCount = todos.filter(t => isToday(t.createdAt) && !t.completed).length;

  const filters: { key: Filter; label: string; count?: number }[] = [
    { key: 'all', label: '全部', count: todos.length },
    { key: 'today', label: '今日', count: todayCount },
    { key: 'active', label: '待做', count: activeCount },
    { key: 'completed', label: '完成', count: completedCount },
  ];

  return (
    <div
      className="widget-card flex flex-col h-full overflow-hidden"
    >
      {/* Header with input */}
      <div className="flex items-center gap-1 px-2.5 py-1.5 flex-shrink-0"
        data-drag-handle={!locked ? 'true' : undefined}>
        <input
          ref={inputRef}
          type="text"
          autoFocus
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleAdd(); }}
          placeholder="添加待办..."
          className="flex-1 text-[0.65rem] px-2 py-1 rounded-md border-0 outline-none"
          style={{
            backgroundColor: 'var(--w-inputBg)',
            color: 'var(--w-text)',
            WebkitAppRegion: 'no-drag',
          } as React.CSSProperties}
        />
        <button
          onClick={handleAdd}
          disabled={!inputVal.trim()}
          className="text-[0.6rem] px-2 py-1 rounded-md transition-colors disabled:opacity-30"
          style={{
            backgroundColor: 'var(--w-accent)',
            color: 'var(--w-text)',
          }}
        >
          +
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 px-2.5 pb-1 flex-shrink-0 flex-wrap">
        {filters.map(({ key, label, count }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className="text-[0.55rem] pb-0.5 border-b transition-all"
            style={{
              borderColor: filter === key ? 'var(--w-text)' : 'transparent',
              color: filter === key ? 'var(--w-text)' : 'var(--w-muted)',
              fontWeight: filter === key ? 500 : 400,
            }}
          >
            {label}{count !== undefined ? ` ${count}` : ''}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-2 pb-2 min-h-0">
        {filtered.length === 0 && (
          <p className="text-[0.6rem] text-center mt-6" style={{color: 'var(--w-muted)'}}>
            {filter === 'active' ? '没有待办事项' : filter === 'completed' ? '暂无已完成' : filter === 'today' ? '今日无新任务' : '暂无待办'}
          </p>
        )}

        <div className="space-y-px">
          {filtered.map((todo) => (
            <div
              key={todo.id}
              className={`group flex items-center gap-2 px-2 py-1 rounded-md hover:bg-[var(--w-accent)]/50 transition-all ${
                todo.completed ? 'opacity-50' : ''
              }`}
            >
              <button
                onClick={() => toggleTodo(todo.id)}
                className="w-3.5 h-3.5 rounded-full border flex-shrink-0 flex items-center justify-center transition-colors"
                style={{
                  backgroundColor: todo.completed ? 'var(--w-done)' : 'transparent',
                  borderColor: todo.completed ? 'var(--w-done)' : 'var(--w-border)',
                }}
              >
                {todo.completed && (
                  <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
                )}
              </button>
              <span
                className="flex-1 text-[0.6rem] leading-relaxed transition-all duration-300"
                style={{
                  color: todo.completed ? 'var(--w-muted)' : 'var(--w-text)',
                  textDecoration: todo.completed ? 'line-through' : 'none',
                }}
              >
                {todo.content}
              </span>
              <button
                onClick={() => deleteTodo(todo.id)}
                className={`transition-opacity flex-shrink-0 ${
                  filter === 'completed' ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                }`}
                style={{color: filter === 'completed' ? '#ef4444' : 'var(--w-muted)'}}
              >
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Clear completed */}
      {completedCount > 0 && (
        <div className="px-2.5 py-1.5 border-t flex-shrink-0" style={{borderColor: 'var(--w-border)'}}>
          <button
            onClick={clearCompleted}
            className="text-[0.55rem] hover:underline transition-colors"
            style={{color: 'var(--w-muted)'}}
          >
            清空 {completedCount} 项已完成
          </button>
        </div>
      )}
    </div>
  );
}
