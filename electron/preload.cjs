const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('cadenceDesktop', {
  isDesktop: true,
  platform: process.platform,
  setTheme: (theme) => {
    ipcRenderer.send('cadence:set-theme', theme);
  },
  updateTimerStatus: (payload) => {
    ipcRenderer.send('cadence:timer-status', payload);
  },
  showNotification: (payload) => {
    ipcRenderer.send('cadence:notify', payload);
  },
  exportJsonFile: (defaultFilename, content) =>
    ipcRenderer.invoke('cadence:export-json', defaultFilename, content),
  importJsonFile: () => ipcRenderer.invoke('cadence:import-json'),
  onTrayToggleTimer: (callback) => {
    const listener = () => callback();
    ipcRenderer.on('cadence:tray-toggle-timer', listener);
    return () => {
      ipcRenderer.removeListener('cadence:tray-toggle-timer', listener);
    };
  },
});
