/**
 * ============================================================================
 * 🔔 ระบบแจ้งเตือนในเว็บ (In-App Toast, Confirm Modal & Passcode Modal)
 * แทนที่ alert() / confirm() / prompt() ของเบราว์เซอร์ทั้งหมดให้รองรับมือถืออย่างสวยงาม
 * ============================================================================
 */

export type ToastVariant = 'info' | 'success' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
  durationMs: number;
}

export interface ConfirmDialogRequest {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  resolve: (confirmed: boolean) => void;
}

export interface PasscodeDialogRequest {
  title: string;
  message?: string;
  placeholder?: string;
  confirmText?: string;
  resolve: (value: string | null) => void;
}

type ToastListener = (toast: ToastItem) => void;
type ConfirmListener = (req: ConfirmDialogRequest) => void;
type PasscodeListener = (req: PasscodeDialogRequest) => void;

const toastListeners = new Set<ToastListener>();
const confirmListeners = new Set<ConfirmListener>();
const passcodeListeners = new Set<PasscodeListener>();

let toastSeq = 0;

export function subscribeToasts(listener: ToastListener): () => void {
  toastListeners.add(listener);
  return () => toastListeners.delete(listener);
}

export function subscribeConfirmDialog(listener: ConfirmListener): () => void {
  confirmListeners.add(listener);
  return () => confirmListeners.delete(listener);
}

export function subscribePasscodeDialog(listener: PasscodeListener): () => void {
  passcodeListeners.add(listener);
  return () => passcodeListeners.delete(listener);
}

export function showToast(
  message: string,
  variant: ToastVariant = 'info',
  durationMs?: number
): void {
  const autoDuration = durationMs ?? (message.length > 70 ? 5000 : 3800);
  const item: ToastItem = {
    id: `toast-${Date.now()}-${++toastSeq}`,
    message,
    variant,
    durationMs: autoDuration
  };
  toastListeners.forEach(fn => fn(item));
}

export function confirmDialog(options: {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}): Promise<boolean> {
  return new Promise<boolean>(resolve => {
    if (confirmListeners.size === 0) {
      resolve(false);
      return;
    }
    const req: ConfirmDialogRequest = {
      ...options,
      resolve
    };
    confirmListeners.forEach(fn => fn(req));
  });
}

export function promptPasscodeDialog(options: {
  title: string;
  message?: string;
  placeholder?: string;
  confirmText?: string;
}): Promise<string | null> {
  return new Promise<string | null>(resolve => {
    if (passcodeListeners.size === 0) {
      resolve(null);
      return;
    }
    const req: PasscodeDialogRequest = {
      ...options,
      resolve
    };
    passcodeListeners.forEach(fn => fn(req));
  });
}

/**
 * คัดลอกข้อความลงคลิปบอร์ดแบบปลอดภัยโดยไม่ใช้ prompt() ของเบราว์เซอร์
 */
export async function copyTextWithFallback(
  text: string,
  successMessage = 'คัดลอกข้อความเรียบร้อยแล้ว'
): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      showToast(successMessage, 'success');
      return true;
    }
  } catch {
    // fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    if (ok) {
      showToast(successMessage, 'success');
      return true;
    }
  } catch {
    // ignore
  }

  showToast('ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาเลือกข้อความเพื่อคัดลอกด้วยตนเอง', 'warning');
  return false;
}
