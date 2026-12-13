const {
  app,
  BrowserWindow,
  dialog,
  globalShortcut,
  ipcMain,
  Menu,
  nativeImage,
  Notification,
  screen,
  shell,
  Tray,
} = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const APP_ID = 'com.cadence.studio';
const DEFAULT_BOUNDS = { width: 1280, height: 820 };

let mainWindow = null;
let tray = null;
let lastTimerStatus = {
  isRunning: false,
  displayTime: '25:00',
  modeLabel: 'Ready',
  progressRatio: 0,
};

function getWindowStatePath() {
  return path.join(app.getPath('userData'), 'window-state.json');
}

function loadWindowBounds() {
  try {
    const raw = fs.readFileSync(getWindowStatePath(), 'utf8');
    const parsed = JSON.parse(raw);
    if (
      typeof parsed.width === 'number' &&
      typeof parsed.height === 'number' &&
      parsed.width >= 820 &&
      parsed.height >= 600
    ) {
      const displays = screen.getAllDisplays();
      const visible =
        typeof parsed.x === 'number' &&
        typeof parsed.y === 'number' &&
        displays.some((d) => {
          const b = d.workArea;
          return (
            parsed.x >= b.x - 100 &&
            parsed.x <= b.x + b.width - 100 &&
            parsed.y >= b.y - 40 &&
            parsed.y <= b.y + b.height - 100
          );
        });
      return visible
        ? { x: parsed.x, y: parsed.y, width: parsed.width, height: parsed.height }
        : { width: parsed.width, height: parsed.height };
    }
  } catch {
    // Use defaults on first launch
  }
  return DEFAULT_BOUNDS;
}

function saveWindowBounds(win) {
  if (!win || win.isDestroyed() || win.isMinimized() || win.isMaximized()) return;
  try {
    fs.writeFileSync(getWindowStatePath(), JSON.stringify(win.getBounds()), 'utf8');
  } catch {
    // Ignore write failure
  }
}

function getTitleBarOverlayColors(theme) {
  if (theme === 'obsidian') {
    return {
      color: '#171513',
      symbolColor: '#f5f2eb',
      height: 36,
    };
  }
  return {
    color: '#efece3',
    symbolColor: '#1c1917',
    height: 36,
  };
}

function getIconPath(relativePath) {
  const resolved = path.join(__dirname, relativePath);
  const unpacked = resolved.replace('app.asar', 'app.asar.unpacked');
  return fs.existsSync(unpacked) ? unpacked : resolved;
}

function showAndFocusWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createMainWindow();
    return;
  }
  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }
  mainWindow.show();
  mainWindow.focus();
}

function updateTrayDisplay() {
  if (!tray) return;
  const tooltip = lastTimerStatus.isRunning
    ? `Cadence Studio — ${lastTimerStatus.displayTime} (${lastTimerStatus.modeLabel})`
    : 'Cadence Studio — Deep Work, Time-Blocking & Habits';
  tray.setToolTip(tooltip);

  const menu = Menu.buildFromTemplate([
    {
      label: lastTimerStatus.isRunning
        ? `Running: ${lastTimerStatus.displayTime} (${lastTimerStatus.modeLabel})`
        : 'Cadence Studio · Idle',
      enabled: false,
    },
    { type: 'separator' },
    {
      label: 'Open Cadence Studio',
      click: () => showAndFocusWindow(),
    },
    {
      label: lastTimerStatus.isRunning ? 'Pause Focus Timer' : 'Start Focus Timer',
      click: () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('cadence:tray-toggle-timer');
        }
      },
    },
    { type: 'separator' },
    {
      label: 'Quit Cadence',
      click: () => {
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(menu);
}

function createTray() {
  const iconPath = getIconPath('./tray-icon.png');
  const icon = fs.existsSync(iconPath)
    ? nativeImage.createFromPath(iconPath)
    : nativeImage.createEmpty();

  tray = new Tray(icon);
  tray.on('click', () => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      createMainWindow();
    } else if (mainWindow.isVisible() && !mainWindow.isMinimized()) {
      mainWindow.focus();
    } else {
      showAndFocusWindow();
    }
  });
  updateTrayDisplay();
}

function createMainWindow() {
  const bounds = loadWindowBounds();
  const appIconPath = getIconPath('../build/icon.png');

  mainWindow = new BrowserWindow({
    ...bounds,
    minWidth: 860,
    minHeight: 620,
    title: 'Cadence — Deep Work Studio',
    icon: fs.existsSync(appIconPath) ? appIconPath : undefined,
    backgroundColor: '#f6f4ee',
    show: false,
    autoHideMenuBar: true,
    titleBarStyle: process.platform === 'win32' || process.platform === 'darwin' ? 'hidden' : 'default',
    titleBarOverlay: process.platform === 'win32' ? getTitleBarOverlayColors('ivory') : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.on('close', () => {
    saveWindowBounds(mainWindow);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

function registerIpcHandlers() {
  ipcMain.on('cadence:set-theme', (_event, theme) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const isDark = theme === 'obsidian';
    mainWindow.setBackgroundColor(isDark ? '#121110' : '#f6f4ee');
    if (process.platform === 'win32' && typeof mainWindow.setTitleBarOverlay === 'function') {
      mainWindow.setTitleBarOverlay(getTitleBarOverlayColors(isDark ? 'obsidian' : 'ivory'));
    }
  });

  ipcMain.on('cadence:timer-status', (_event, payload) => {
    if (!payload || typeof payload !== 'object') return;
    lastTimerStatus = {
      isRunning: Boolean(payload.isRunning),
      displayTime: typeof payload.displayTime === 'string' ? payload.displayTime : '25:00',
      modeLabel: typeof payload.modeLabel === 'string' ? payload.modeLabel : 'Focus',
      progressRatio:
        typeof payload.progressRatio === 'number'
          ? Math.max(0, Math.min(1, payload.progressRatio))
          : 0,
    };

    updateTrayDisplay();

    if (mainWindow && !mainWindow.isDestroyed()) {
      if (lastTimerStatus.isRunning) {
        mainWindow.setProgressBar(Math.max(0.03, lastTimerStatus.progressRatio));
      } else {
        mainWindow.setProgressBar(-1);
      }
    }
  });

  ipcMain.on('cadence:notify', (_event, payload) => {
    if (!Notification.isSupported() || !payload) return;
    const notif = new Notification({
      title: String(payload.title || 'Cadence Studio'),
      body: String(payload.body || ''),
      icon: fs.existsSync(getIconPath('../build/icon.png'))
        ? getIconPath('../build/icon.png')
        : undefined,
    });
    notif.on('click', () => showAndFocusWindow());
    notif.show();
  });

  ipcMain.handle('cadence:export-json', async (_event, defaultFilename, jsonContent) => {
    if (!mainWindow || mainWindow.isDestroyed()) return { canceled: true };
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Export Cadence Workspace Backup',
      defaultPath: path.join(app.getPath('documents'), String(defaultFilename || 'cadence-backup.json')),
      filters: [{ name: 'JSON Backup', extensions: ['json'] }],
    });
    if (result.canceled || !result.filePath) {
      return { canceled: true };
    }
    fs.writeFileSync(result.filePath, String(jsonContent), 'utf8');
    return { canceled: false, filePath: result.filePath };
  });

  ipcMain.handle('cadence:import-json', async () => {
    if (!mainWindow || mainWindow.isDestroyed()) return { canceled: true };
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Import Cadence Workspace Backup',
      defaultPath: app.getPath('documents'),
      properties: ['openFile'],
      filters: [{ name: 'JSON Backup', extensions: ['json'] }],
    });
    if (result.canceled || !result.filePaths?.[0]) {
      return { canceled: true };
    }
    const content = fs.readFileSync(result.filePaths[0], 'utf8');
    return { canceled: false, content, filePath: result.filePaths[0] };
  });
}

const gotSingleLock = app.requestSingleInstanceLock();
if (!gotSingleLock) {
  app.quit();
} else {
  if (process.platform === 'win32') {
    app.setAppUserModelId(APP_ID);
  }

  app.on('second-instance', () => {
    showAndFocusWindow();
  });

  app.whenReady().then(() => {
    registerIpcHandlers();
    createMainWindow();
    createTray();

    globalShortcut.register('CommandOrControl+Shift+K', () => {
      showAndFocusWindow();
    });

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow();
      }
    });
  });

  app.on('will-quit', () => {
    globalShortcut.unregisterAll();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
