"use strict";
const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const DATA_PATH = path.join(app.getPath('userData'), 'widget-data.json');

const DEFAULTS = {
  widgets: {
    calendar: { x: 60, y: 60, width: 280, height: 370, visible: true, locked: false, opacity: 1, windowLevel: 'desktop' },
    memo:     { x: 360, y: 60, width: 290, height: 400, visible: true, locked: false, opacity: 1, windowLevel: 'desktop' },
    todo:     { x: 60, y: 460, width: 280, height: 340, visible: true, locked: false, opacity: 1, windowLevel: 'desktop' },
    settings: { x: 680, y: 60, width: 280, height: 480, visible: true, locked: false, opacity: 1, windowLevel: 'standard' },
  },
  data: {
    dayItems: {},
    memos: [],
    todos: [],
  },
  settings: {
    autoStart: false,
    clickThrough: false,
    globalLocked: false,
    allVisible: true,
    theme: 'light',
  },
};

let _data = null;

function load() {
  if (_data) return _data;
  try {
    if (fs.existsSync(DATA_PATH)) {
      const raw = fs.readFileSync(DATA_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      _data = deepMerge(DEFAULTS, parsed);
      // Migrate old dayNotes → dayItems
      if (_data.data.dayNotes && typeof _data.data.dayNotes === 'object' && Object.keys(_data.data.dayNotes).length > 0) {
        if (!_data.data.dayItems) _data.data.dayItems = {};
        for (const [date, content] of Object.entries(_data.data.dayNotes)) {
          if (typeof content === 'string') {
            _data.data.dayItems[date] = _data.data.dayItems[date] || [];
            _data.data.dayItems[date].push({ id: genId(), content, completed: false, createdAt: Date.now() });
          }
        }
      }
      // Clean up legacy dayNotes
      if (_data.data.dayNotes) { delete _data.data.dayNotes; save(); }
      return _data;
    }
  } catch (e) {
    console.error('[store] Load error:', e.message);
  }
  _data = JSON.parse(JSON.stringify(DEFAULTS));
  return _data;
}

function save() {
  try {
    const dir = path.dirname(DATA_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(DATA_PATH, JSON.stringify(_data, null, 2));
  } catch (e) {
    console.error('[store] Save error:', e.message);
  }
}

function getWidgetState(type) { return load().widgets[type]; }
function getData() { return load().data; }
function getSettings() { return load().settings; }

function updateWidgetState(type, partial) {
  const d = load();
  d.widgets[type] = { ...d.widgets[type], ...partial };
  save();
}

function updateData(partial) {
  const d = load();
  d.data = { ...d.data, ...partial };
  save();
}

function updateSettings(partial) {
  const d = load();
  d.settings = { ...d.settings, ...partial };
  save();
}

function deepMerge(base, override) {
  const result = JSON.parse(JSON.stringify(base));
  for (const key of Object.keys(override || {})) {
    if (override[key] && typeof override[key] === 'object' && !Array.isArray(override[key]) && typeof result[key] === 'object' && !Array.isArray(result[key])) {
      result[key] = deepMerge(result[key], override[key]);
    } else {
      result[key] = override[key];
    }
  }
  return result;
}

function genId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
}

module.exports = {
  load, save, getWidgetState, getData, getSettings,
  updateWidgetState, updateData, updateSettings,
};
