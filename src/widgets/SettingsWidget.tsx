import { useState, useEffect, useCallback } from 'react';
import type { WidgetState, WidgetSettings, ThemeId, WindowLevel } from '../types';
import { themes } from '../themes';

const WIDGET_LABELS: Record<string, string> = {
  calendar: '月视图',
  memo: '备忘录',
  todo: '待办',
};

const OPACITY_STOPS = [1, 0.88, 0.76, 0.64, 0.52];

const LEVELS: { key: WindowLevel; label: string; desc: string }[] = [
  { key: 'desktop', label: '桌面层', desc: '贴近桌面，不遮挡窗口' },
  { key: 'standard', label: '普通层', desc: '普通窗口行为' },
  { key: 'ontop', label: '置顶层', desc: '始终在最前' },
];

function Toggle({ label, desc, checked, onChange }: {
  label: string; desc?: string; checked: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between py-1 cursor-pointer hover:bg-[var(--w-accent)]/30 px-1 -mx-1 rounded transition-colors">
      <div>
        <span className="text-[0.62rem] font-medium" style={{color: 'var(--w-text)'}}>{label}</span>
        {desc && <span className="text-[0.5rem] ml-1.5" style={{color:'var(--w-muted)'}}>{desc}</span>}
      </div>
      <button role="switch" aria-checked={checked}
        onClick={(e) => { e.preventDefault(); onChange(!checked); }}
        className="relative w-7 h-4 rounded-full transition-colors flex-shrink-0"
        style={{backgroundColor: checked ? 'var(--w-toggleOn)' : 'var(--w-toggleOff)'}}>
        <span className={`absolute top-0.5 w-3 h-3 rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'translate-x-3.5' : 'translate-x-0.5'
        }`} />
      </button>
    </label>
  );
}

export default function SettingsWidget() {
  const [states, setStates] = useState<Record<string, WidgetState>>({});
  const [settings, setSettings] = useState<WidgetSettings>({
    autoStart: false, clickThrough: false, globalLocked: false, allVisible: true, theme: 'light',
  });
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    window.electronAPI?.getAllStates().then(setStates);
    window.electronAPI?.getSettings().then((s: WidgetSettings) => { if (s) setSettings(s); });
    window.electronAPI?.getWidgetState('settings').then((s: any) => { if (s) setLocked(s.locked); });
    const unsub = window.electronAPI?.onLockChanged((l: boolean) => setLocked(l));
    return () => { if (unsub) unsub(); };
  }, []);

  const refreshStates = useCallback(() => {
    window.electronAPI?.getAllStates().then(setStates);
  }, []);

  const handleToggleWidget = useCallback((type: string, visible: boolean) => {
    if (visible) window.electronAPI?.showWidget(type);
    else window.electronAPI?.hideWidget(type);
    setTimeout(refreshStates, 300);
  }, [refreshStates]);

  const handleOpacity = useCallback((type: string, o: number) => {
    window.electronAPI?.setOpacity(type, o);
    setStates(prev => prev[type] ? { ...prev, [type]: { ...prev[type], opacity: o } } : prev);
  }, []);

  const handleWindowLevel = useCallback((type: string, level: WindowLevel) => {
    window.electronAPI?.setWindowLevel(type, level);
    setStates(prev => prev[type] ? { ...prev, [type]: { ...prev[type], windowLevel: level } } : prev);
  }, []);

  const handleTheme = useCallback(async (theme: ThemeId) => {
    setSettings(prev => ({ ...prev, theme }));
    window.electronAPI?.updateSettings({ theme });
    window.electronAPI?.broadcastTheme(theme);
  }, []);

  const handleAutoStart = useCallback(async (v: boolean) => {
    const s = await window.electronAPI?.setAutoStart(v);
    if (s) setSettings(s);
  }, []);

  const handleClickThrough = useCallback(async (v: boolean) => {
    const s = await window.electronAPI?.setClickThrough(v);
    if (s) setSettings(s);
  }, []);

  const handleLocked = useCallback(async (v: boolean) => {
    const s = await window.electronAPI?.setGlobalLocked(v);
    if (s) setSettings(s);
  }, []);

  return (
    <div
      className="widget-card flex flex-col h-full overflow-hidden"
    >
      <div className="flex items-center gap-1.5 px-2.5 py-1.5 flex-shrink-0" data-drag-handle="true">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
          style={{color:'var(--w-textSecondary)'}}>
          <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
        </svg>
        <span className="text-[0.7rem] font-medium select-none" style={{color:'var(--w-text)'}}>设置</span>
        <button
          onClick={() => window.electronAPI?.minimizeWidget('settings')}
          className="ml-auto w-5 h-5 flex items-center justify-center rounded transition-colors hover:bg-[var(--w-accent)]"
          style={{ color: 'var(--w-muted)', WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          title="最小化"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2.5 pb-2.5 min-h-0 space-y-4">
        {/* Theme */}
        <section>
          <h3 className="text-[0.55rem] font-medium uppercase tracking-wide mb-1.5" style={{color:'var(--w-muted)'}}>主题</h3>
          <div className="grid grid-cols-2 gap-1.5">
            {(Object.entries(themes) as [ThemeId, typeof themes['light']][]).map(([id, t]) => (
              <button key={id} onClick={() => handleTheme(id)}
                className="flex items-center gap-2 p-1.5 rounded-lg border transition-all text-left"
                style={{
                  borderColor: settings.theme === id ? 'var(--w-text)' : 'var(--w-border)',
                  backgroundColor: settings.theme === id ? 'var(--w-accent)' : 'var(--w-inputBg)',
                  opacity: settings.theme === id ? 1 : 0.7,
                }}>
                <div className="w-5 h-5 rounded-full flex-shrink-0 border"
                  style={{borderColor:'var(--w-border)', backgroundColor: t.colors.card}} />
                <span className="text-[0.6rem] font-medium" style={{color:'var(--w-text)'}}>{t.label}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Widget visibility */}
        <section>
          <h3 className="text-[0.55rem] font-medium uppercase tracking-wide mb-1" style={{color:'var(--w-muted)'}}>插件显示</h3>
          {['calendar', 'memo', 'todo'].map(type => {
            const st = states[type];
            const visible = st?.visible !== false;
            return (
              <Toggle key={type} label={WIDGET_LABELS[type] || type}
                checked={visible} onChange={v => handleToggleWidget(type, v)} />
            );
          })}
        </section>

        {/* Window level per widget */}
        <section>
          <h3 className="text-[0.55rem] font-medium uppercase tracking-wide mb-1" style={{color:'var(--w-muted)'}}>窗口层级</h3>
          {['calendar', 'memo', 'todo'].map(type => {
            const st = states[type];
            const level = st?.windowLevel || 'desktop';
            return (
              <div key={type} className="mb-1.5">
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-[0.6rem]" style={{color:'var(--w-text)'}}>{WIDGET_LABELS[type]}</span>
                </div>
                <div className="flex gap-1">
                  {LEVELS.map(l => (
                    <button key={l.key} onClick={() => handleWindowLevel(type, l.key)}
                      className={`flex-1 py-1 rounded-md text-[0.5rem] font-medium transition-all ${
                        level === l.key ? 'ring-1' : 'opacity-50 hover:opacity-80'
                      }`}
                      style={{
                        backgroundColor: level === l.key ? 'var(--w-accent)' : 'var(--w-inputBg)',
                        borderColor: level === l.key ? 'var(--w-border)' : 'transparent',
                        color: 'var(--w-text)',
                      }}>
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </section>

        {/* Per-widget opacity */}
        <section>
          <h3 className="text-[0.55rem] font-medium uppercase tracking-wide mb-1" style={{color:'var(--w-muted)'}}>透明度</h3>
          {['calendar', 'memo', 'todo'].map(type => {
            const st = states[type];
            const opacity = st?.opacity ?? 1;
            return (
              <div key={type} className="mb-1.5">
                <div className="flex justify-between mb-0.5">
                  <span className="text-[0.6rem]" style={{color:'var(--w-text)'}}>{WIDGET_LABELS[type]}</span>
                  <span className="text-[0.5rem]" style={{color:'var(--w-muted)'}}>{Math.round(opacity * 100)}%</span>
                </div>
                <div className="flex gap-1">
                  {OPACITY_STOPS.map(v => (
                    <button key={v} onClick={() => handleOpacity(type, v)}
                      className={`flex-1 h-5 rounded-md text-[0.45rem] font-medium transition-all ${
                        Math.abs(opacity - v) < 0.01 ? 'ring-1' : ''
                      }`}
                      style={{
                        backgroundColor: Math.abs(opacity - v) < 0.01 ? 'var(--w-accent)' : 'var(--w-inputBg)',
                        borderColor: Math.abs(opacity - v) < 0.01 ? 'var(--w-border)' : 'transparent',
                        color: 'var(--w-text)',
                      }}>
                      {Math.round(v * 100)}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </section>

        {/* Global toggles */}
        <section>
          <h3 className="text-[0.55rem] font-medium uppercase tracking-wide mb-1" style={{color:'var(--w-muted)'}}>全局</h3>
          <Toggle label="锁定布局" desc="禁止拖动" checked={settings.globalLocked} onChange={handleLocked} />
          <Toggle label="点击穿透" desc="鼠标穿透至下层" checked={settings.clickThrough} onChange={handleClickThrough} />
          <Toggle label="开机启动" desc="系统启动时自动运行" checked={settings.autoStart} onChange={handleAutoStart} />
        </section>

        {/* Shortcuts */}
        <section>
          <h3 className="text-[0.55rem] font-medium uppercase tracking-wide mb-1" style={{color:'var(--w-muted)'}}>快捷键</h3>
          <div className="text-[0.55rem] space-y-0.5" style={{color:'var(--w-muted)'}}>
            {[
              ['Ctrl+Shift+Space', '显示/隐藏全部'],
              ['Ctrl+Shift+S', '打开设置'],
              ['Ctrl+Shift+L', '锁定/解锁'],
              ['Ctrl+Shift+T', '快速新增待办'],
            ].map(([key, desc]) => (
              <p key={key} className="flex items-center gap-2">
                <kbd className="px-1 py-px rounded text-[0.45rem] font-mono"
                  style={{backgroundColor:'var(--w-kbdBg)', color:'var(--w-textSecondary)'}}>{key}</kbd>
                <span>{desc}</span>
              </p>
            ))}
          </div>
        </section>

        <section className="pt-2 border-t" style={{borderColor:'var(--w-border)'}}>
          <p className="text-[0.5rem]" style={{color:'var(--w-muted)'}}>桌面组件 v1.1 · 数据仅保存在本地</p>
        </section>
      </div>
    </div>
  );
}
