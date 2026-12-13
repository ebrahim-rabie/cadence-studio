import type { ThemeMode } from '../types';

export interface DesktopTimerPayload {
  isRunning: boolean;
  displayTime: string;
  modeLabel: string;
  progressRatio: number;
}

export interface CadenceDesktopAPI {
  isDesktop: boolean;
  platform: string;
  setTheme: (theme: ThemeMode) => void;
  updateTimerStatus: (payload: DesktopTimerPayload) => void;
  showNotification: (payload: { title: string; body: string }) => void;
  exportJsonFile: (
    defaultFilename: string,
    content: string,
  ) => Promise<{ canceled: boolean; filePath?: string }>;
  importJsonFile: () => Promise<{ canceled: boolean; content?: string; filePath?: string }>;
  onTrayToggleTimer: (callback: () => void) => () => void;
}

declare global {
  interface Window {
    cadenceDesktop?: CadenceDesktopAPI;
  }
}

function getApi(): CadenceDesktopAPI | undefined {
  if (typeof window === 'undefined') return undefined;
  return window.cadenceDesktop;
}

export function isDesktopApp(): boolean {
  return Boolean(getApi()?.isDesktop);
}

export function syncDesktopTheme(theme: ThemeMode): void {
  getApi()?.setTheme(theme);
}

export function syncDesktopTimer(payload: DesktopTimerPayload): void {
  getApi()?.updateTimerStatus(payload);
}

export function sendDesktopNotification(title: string, body: string): void {
  getApi()?.showNotification({ title, body });
}

export async function exportDesktopJson(
  defaultFilename: string,
  content: string,
): Promise<{ handled: boolean; canceled: boolean; filePath?: string }> {
  const api = getApi();
  if (!api) return { handled: false, canceled: false };
  const result = await api.exportJsonFile(defaultFilename, content);
  return { handled: true, ...result };
}

export async function importDesktopJson(): Promise<{
  handled: boolean;
  canceled: boolean;
  content?: string;
}> {
  const api = getApi();
  if (!api) return { handled: false, canceled: false };
  const result = await api.importJsonFile();
  return { handled: true, canceled: result.canceled, content: result.content };
}

export function subscribeTrayTimerToggle(callback: () => void): () => void {
  const api = getApi();
  if (!api) return () => {};
  return api.onTrayToggleTimer(callback);
}
