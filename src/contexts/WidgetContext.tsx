import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import type { WidgetData, WidgetType } from '../types';

interface WidgetContextValue {
  data: WidgetData;
  updateData: (partial: Partial<WidgetData>) => void;
  widgetType: WidgetType;
  locked: boolean;
  clickThrough: boolean;
  opacity: number;
  setOpacity: (v: number) => void;
}

const WidgetContext = createContext<WidgetContextValue | null>(null);

export function useWidget() {
  const ctx = useContext(WidgetContext);
  if (!ctx) throw new Error('useWidget must be used within WidgetProvider');
  return ctx;
}

export function WidgetProvider({
  children,
  widgetType,
}: {
  children: React.ReactNode;
  widgetType: WidgetType;
}) {
  const [data, setData] = useState<WidgetData>({ dayItems: {}, memos: [], todos: [] });
  const [locked, setLocked] = useState(false);
  const [clickThrough, setClickThrough] = useState(false);
  const [opacity, setOpacityState] = useState(1);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load initial data
  useEffect(() => {
    window.electronAPI?.getData().then((d: WidgetData) => {
      if (d) setData(d);
    });

    window.electronAPI?.getWidgetState(widgetType).then((s: any) => {
      if (s) {
        setLocked(s.locked || false);
        setOpacityState(s.opacity || 1);
      }
    });
  }, [widgetType]);

  // Listen for data updates from main process
  useEffect(() => {
    const unsub = window.electronAPI?.onDataUpdated((d: WidgetData) => {
      setData(d);
    });
    return () => { if (unsub) unsub(); };
  }, []);

  // Listen for lock changes
  useEffect(() => {
    const unsub = window.electronAPI?.onLockChanged((l: boolean) => {
      setLocked(l);
    });
    return () => { if (unsub) unsub(); };
  }, []);

  // Listen for click-through changes
  useEffect(() => {
    const unsub = window.electronAPI?.onClickThroughChanged((e: boolean) => {
      setClickThrough(e);
    });
    return () => { if (unsub) unsub(); };
  }, []);

  const updateData = useCallback((partial: Partial<WidgetData>) => {
    // Update local state immediately
    setData(prev => ({ ...prev, ...partial }));
    // Debounce save to main process
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      window.electronAPI?.updateData(partial);
    }, 200);
  }, []);

  const setOpacity = useCallback((v: number) => {
    setOpacityState(v);
    window.electronAPI?.setOpacity(widgetType, v);
  }, [widgetType]);

  return React.createElement(
    WidgetContext.Provider,
    { value: { data, updateData, widgetType, locked, clickThrough, opacity, setOpacity } },
    children
  );
}
