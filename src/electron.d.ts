import type { WidgetData, WidgetSettings, WidgetState, ThemeId, WindowLevel } from './types';

declare global {
  interface Window {
    electronAPI?: {
      getData: () => Promise<WidgetData>;
      updateData: (partial: Partial<WidgetData>) => void;
      onDataUpdated: (cb: (d: WidgetData) => void) => () => void;

      getSettings: () => Promise<WidgetSettings>;
      updateSettings: (p: Partial<WidgetSettings>) => Promise<WidgetSettings>;

      getWidgetState: (t: string) => Promise<WidgetState>;
      getAllStates: () => Promise<Record<string, WidgetState>>;

      showWidget: (t: string) => void;
      hideWidget: (t: string) => void;
      toggleWidgetVisibility: (t: string) => void;

      setOpacity: (t: string, o: number) => void;
      setWindowLevel: (t: string, l: WindowLevel) => void;

      setAutoStart: (v: boolean) => Promise<WidgetSettings>;
      setClickThrough: (v: boolean) => Promise<WidgetSettings>;
      setGlobalLocked: (v: boolean) => Promise<WidgetSettings>;

      minimizeWidget: (t: string) => void;
      closeWidget: (t: string) => void;

      broadcastTheme: (theme: ThemeId) => void;
      onThemeChanged: (cb: (t: ThemeId) => void) => () => void;

      onLockChanged: (cb: (l: boolean) => void) => () => void;
      onClickThroughChanged: (cb: (v: boolean) => void) => () => void;
      onAddTodoShortcut: (cb: () => void) => () => void;
    };
  }
}

export {};
