import type { Settings } from '../shared/types.ts';
export const sensitiveApp = (bundle: string) => /dashlane|1password|bitwarden|keychain|systempreferences|loginwindow/i.test(bundle);
export function isAllowedApp(settings: Settings, bundle: string): boolean { return !!bundle && !sensitiveApp(bundle) && !settings.excludedApps.includes(bundle) && (settings.screenMode === 'desktop' || settings.allowedApps.includes(bundle)); }
export function mayCapture(settings: Settings, flags: { permission: boolean; allowed: boolean; locked: boolean; suspended: boolean; paused: boolean; focused: boolean; sleeping: boolean; manual: boolean }): boolean {
  return settings.aiEnabled && settings.screenEnabled && flags.permission && flags.allowed && !flags.locked && !flags.suspended && !flags.paused && (flags.manual || !flags.focused && !flags.sleeping);
}
