export type WidgetType = 'calendar' | 'memo' | 'todo' | 'settings';
export type WindowLevel = 'desktop' | 'standard' | 'ontop';
export type ThemeId = 'light' | 'dark' | 'warm' | 'glass';

export interface DayItem {
  id: string;
  content: string;
  completed: boolean;
  createdAt: number;
}

export interface Memo {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
}

export interface Todo {
  id: string;
  content: string;
  completed: boolean;
  createdAt: number;
}

export interface WidgetState {
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
  locked: boolean;
  opacity: number;
  windowLevel: WindowLevel;
}

export interface WidgetData {
  dayItems: Record<string, DayItem[]>;
  memos: Memo[];
  todos: Todo[];
}

export interface WidgetSettings {
  autoStart: boolean;
  clickThrough: boolean;
  globalLocked: boolean;
  allVisible: boolean;
  theme: ThemeId;
}
