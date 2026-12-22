import type { UserProfile } from '../types';

export const ADMIN_PASSCODE = 'luno2026';
const ADMIN_SESSION_KEY = 'luno_admin_preview_mode_v1';

export function isAdminModeActive(): boolean {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function verifyAdminPasscode(input: string): boolean {
  return input.trim().toLowerCase() === ADMIN_PASSCODE.toLowerCase();
}

export function enableAdminMode(): void {
  try {
    sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
  } catch {
    // ignore storage errors
  }
}

export function disableAdminMode(): void {
  try {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('admin') || url.searchParams.has('reviewer')) {
        url.searchParams.delete('admin');
        url.searchParams.delete('reviewer');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    }
  } catch {
    // ignore errors
  }
}

/**
 * ตรวจสอบพารามิเตอร์ URL (?admin=luno2026 หรือ ?reviewer=luno2026)
 * หากตรงกับรหัสผ่าน จะเปิดโหมดผู้ดูแลระบบใน sessionStorage ให้อัตโนมัติ
 */
export function detectAndEnableAdminFromUrl(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    const paramValue = params.get('admin') || params.get('reviewer');
    if (paramValue && verifyAdminPasscode(paramValue)) {
      enableAdminMode();
      return true;
    }
  } catch {
    // ignore URL errors
  }
  return isAdminModeActive();
}

export function createAdminProfile(): UserProfile {
  return {
    id: 'ADMIN-PREVIEW',
    name: 'ผู้ดูแลระบบ (โหมดตรวจสอบ)',
    firstname: 'ผู้ดูแลระบบ',
    lastname: '(โหมดตรวจสอบ)',
    school: 'สำนักงานเขตพื้นที่การศึกษาประถมศึกษาขอนแก่น เขต 1',
    loginAt: new Date().toISOString()
  };
}

export function getAdminPreviewUrl(): string {
  if (typeof window === 'undefined') return `https://kalawin.github.io/LUNO/?admin=${ADMIN_PASSCODE}`;
  return `${window.location.origin}${window.location.pathname}?admin=${ADMIN_PASSCODE}`;
}
