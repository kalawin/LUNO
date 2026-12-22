import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Info,
  XCircle,
  X,
  KeyRound,
  AlertCircle
} from 'lucide-react';
import {
  subscribeToasts,
  subscribeConfirmDialog,
  subscribePasscodeDialog,
  type ToastItem,
  type ConfirmDialogRequest,
  type PasscodeDialogRequest
} from '../utils/uiFeedback';

export const UiFeedbackHost: React.FC = () => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmReq, setConfirmReq] = useState<ConfirmDialogRequest | null>(null);
  const [passcodeReq, setPasscodeReq] = useState<PasscodeDialogRequest | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');

  useEffect(() => {
    const unsubToast = subscribeToasts(item => {
      setToasts(prev => [...prev.slice(-3), item]);
      window.setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== item.id));
      }, item.durationMs);
    });

    const unsubConfirm = subscribeConfirmDialog(req => {
      setConfirmReq(req);
    });

    const unsubPasscode = subscribePasscodeDialog(req => {
      setPasscodeInput('');
      setPasscodeReq(req);
    });

    return () => {
      unsubToast();
      unsubConfirm();
      unsubPasscode();
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (confirmReq) {
        confirmReq.resolve(false);
        setConfirmReq(null);
      } else if (passcodeReq) {
        passcodeReq.resolve(null);
        setPasscodeReq(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmReq, passcodeReq]);

  const dismissToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const handleConfirmClose = (confirmed: boolean) => {
    if (!confirmReq) return;
    const req = confirmReq;
    setConfirmReq(null);
    req.resolve(confirmed);
  };

  const handlePasscodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcodeReq) return;
    const req = passcodeReq;
    const value = passcodeInput;
    setPasscodeReq(null);
    setPasscodeInput('');
    req.resolve(value);
  };

  const handlePasscodeCancel = () => {
    if (!passcodeReq) return;
    const req = passcodeReq;
    setPasscodeReq(null);
    setPasscodeInput('');
    req.resolve(null);
  };

  return (
    <>
      {/* 1. Toast Stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 sm:bottom-auto sm:top-5 sm:left-auto sm:right-5 sm:translate-x-0 z-[90] flex flex-col gap-2.5 w-[calc(100vw-1.5rem)] max-w-md pointer-events-none print:hidden"
        >
          {toasts.map(toast => {
            const styleMap = {
              success: {
                box: 'bg-emerald-950/95 border-emerald-500/40 text-emerald-50',
                icon: <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              },
              warning: {
                box: 'bg-slate-900/95 border-amber-400/50 text-amber-50',
                icon: <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              },
              error: {
                box: 'bg-rose-950/95 border-rose-500/50 text-rose-50',
                icon: <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              },
              info: {
                box: 'bg-slate-900/95 border-teal-400/40 text-slate-50',
                icon: <Info className="w-5 h-5 text-teal-400 shrink-0 mt-0.5" />
              }
            }[toast.variant];

            return (
              <div
                key={toast.id}
                role="status"
                className={`pointer-events-auto flex items-start gap-3 px-4 py-3.5 rounded-2xl border shadow-xl backdrop-blur-md animate-fade-in ${styleMap.box}`}
              >
                {styleMap.icon}
                <p className="flex-1 text-xs sm:text-sm font-semibold leading-relaxed">
                  {toast.message}
                </p>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="ปิดการแจ้งเตือน"
                  className="p-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. Confirm Dialog Modal */}
      {confirmReq && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in print:hidden">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white rounded-3xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start gap-3.5">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                  confirmReq.danger
                    ? 'bg-rose-50 text-rose-600 border border-rose-200'
                    : 'bg-teal-50 text-teal-600 border border-teal-200'
                }`}
              >
                <AlertCircle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-black text-slate-900">{confirmReq.title}</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {confirmReq.message}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => handleConfirmClose(false)}
                className="px-4 py-2.5 min-h-[42px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm transition cursor-pointer"
              >
                {confirmReq.cancelText || 'ยกเลิก'}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmClose(true)}
                className={`px-5 py-2.5 min-h-[42px] rounded-xl text-white font-bold text-xs sm:text-sm transition cursor-pointer shadow-xs ${
                  confirmReq.danger
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-slate-900 hover:bg-slate-800'
                }`}
              >
                {confirmReq.confirmText || 'ยืนยัน'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Passcode Input Modal */}
      {passcodeReq && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in print:hidden">
          <form
            onSubmit={handlePasscodeSubmit}
            role="dialog"
            aria-modal="true"
            className="bg-white rounded-3xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-slate-900 text-teal-400 flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-black text-slate-900">{passcodeReq.title}</h3>
                {passcodeReq.message && (
                  <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                    {passcodeReq.message}
                  </p>
                )}
              </div>
            </div>

            <input
              type="password"
              autoFocus
              value={passcodeInput}
              onChange={e => setPasscodeInput(e.target.value)}
              placeholder={passcodeReq.placeholder || 'กรอกรหัสผ่าน...'}
              className="w-full px-4 py-3 min-h-[44px] rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 text-sm text-slate-900"
            />

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={handlePasscodeCancel}
                className="px-4 py-2.5 min-h-[42px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm transition cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 min-h-[42px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm transition cursor-pointer shadow-xs"
              >
                {passcodeReq.confirmText || 'ยืนยัน'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};
