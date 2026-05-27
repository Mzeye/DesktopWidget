import { ThemeProvider } from './contexts/ThemeContext';
import CalendarWidget from './widgets/CalendarWidget';
import MemoWidget from './widgets/MemoWidget';
import TodoWidget from './widgets/TodoWidget';
import SettingsWidget from './widgets/SettingsWidget';
import type { WidgetType } from './types';

function getWidgetType(): WidgetType {
  const params = new URLSearchParams(window.location.search);
  const w = params.get('widget');
  if (w === 'memo' || w === 'todo' || w === 'calendar' || w === 'settings') return w;
  return 'calendar';
}

function WidgetContent() {
  const type = getWidgetType();
  switch (type) {
    case 'calendar': return <CalendarWidget />;
    case 'memo': return <MemoWidget />;
    case 'todo': return <TodoWidget />;
    case 'settings': return <SettingsWidget />;
    default: return <CalendarWidget />;
  }
}

export default function App() {
  return (
    <ThemeProvider>
      <WidgetContent />
    </ThemeProvider>
  );
}
