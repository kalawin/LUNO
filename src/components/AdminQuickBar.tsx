import React, { useState } from 'react';
import type { StepId } from '../types';
import { ALL_UNITS_CATALOG, UNIT_STAGE_VIDEOS } from '../data/unitVideosRegistry';
import { getAdminPreviewUrl } from '../utils/adminMode';
import { copyTextWithFallback } from '../utils/uiFeedback';
import {
  ShieldCheck,
  Unlock,
  Lock,
  Film,
  LogOut,
  X,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  ExternalLink
} from 'lucide-react';

interface AdminQuickBarProps {
  currentStep: StepId;
  activeView: 'flow' | 'step';
  bypassLocks: boolean;
  onToggleBypassLocks: () => void;
  onJumpTo: (step: StepId | 'flow', targetTab?: string) => void;
  onExitAdminMode: () => void;
}

export const AdminQuickBar: React.FC<AdminQuickBarProps> = ({
  currentStep,
  activeView,
  bypassLocks,
  onToggleBypassLocks,
  onJumpTo,
  onExitAdminMode
}) => {
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [quickSelectValue, setQuickSelectValue] = useState('');

  const totalUploadedVideos = ALL_UNITS_CATALOG.reduce((sum, item) => {
    const v = UNIT_STAGE_VIDEOS[item.unitId];
    return sum + (v?.step1 ? 1 : 0) + (v?.step2 ? 1 : 0) + (v?.step3 ? 1 : 0);
  }, 0);
  const totalSlots = ALL_UNITS_CATALOG.length * 3;

  const handleCopyReviewerLink = async () => {
    const url = getAdminPreviewUrl();
    const ok = await copyTextWithFallback(url, 'คัดลอกลิงก์โหมดผู้ดูแล / ผู้ทรงคุณวุฒิแล้ว');
    if (ok) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleQuickJumpChange = (val: string) => {
    setQuickSelectValue(val);
    if (!val) return;
    const [step, tab] = val.split('|');
    onJumpTo(step as StepId | 'flow', tab || undefined);
    setTimeout(() => setQuickSelectValue(''), 150);
  };

  const quickButtons: { label: string; step: StepId | 'flow' }[] = [
    { label: 'ภาพรวม', step: 'flow' },
    { label: 'M1', step: 'level-1' },
    { label: 'M2', step: 'level-2' },
    { label: 'M3', step: 'level-3' },
    { label: 'M4', step: 'level-4' },
    { label: 'ประเมิน', step: 'evaluation' },
    { label: 'เกียรติบัตร', step: 'completed' }
  ];

  return (
    <>
      <div className="bg-slate-900 text-white px-3 sm:px-5 py-2 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0 z-30 print:hidden">
        {/* Left: Status Badge + Quick Page Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 font-extrabold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>โหมดผู้ดูแล (ไม่ส่งเข้า Sheet)</span>
          </span>

          <div className="inline-flex items-center gap-1 flex-wrap">
            {quickButtons.map(btn => {
              const isActive =
                (btn.step === 'flow' && activeView === 'flow') ||
                (btn.step !== 'flow' && activeView === 'step' && currentStep === btn.step);
              return (
                <button
                  key={btn.step}
                  type="button"
                  onClick={() => onJumpTo(btn.step)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                    isActive
                      ? 'bg-teal-400 text-slate-950'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Jump to Unit Select + Media Audit + Lock Toggle + Copy Link + Exit */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <select
            value={quickSelectValue}
            onChange={(e) => handleQuickJumpChange(e.target.value)}
            aria-label="กระโดดไปยังหน่วยหรือแบบวัดโดยตรง"
            className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-100 font-bold text-xs focus:outline-none focus:border-teal-400 cursor-pointer"
          >
            <option value="">⚡ ข้ามไปหน่วย / แบบวัด...</option>
            <optgroup label="Module 1: การสื่อสารเชิงดิจิทัล">
              <option value="level-1|pretest">M1 — แบบวัดก่อนเรียน (6 ข้อ)</option>
              <option value="level-1|1.1">หน่วย 1.1 การวางแผนในการสื่อสาร</option>
              <option value="level-1|1.2">หน่วย 1.2 การสร้างเครือข่ายพันธมิตร</option>
              <option value="level-1|1.3">หน่วย 1.3 ภาพลักษณ์องค์กร & PDPA</option>
              <option value="level-1|posttest">M1 — แบบวัดหลังเรียน (6 ข้อ)</option>
            </optgroup>
            <optgroup label="Module 2: วิถีการเรียนรู้เชิงดิจิทัล">
              <option value="level-2|pretest">M2 — แบบวัดก่อนเรียน (6 ข้อ)</option>
              <option value="level-2|2.1">หน่วย 2.1 การโค้ชครูด้วยเทคโนโลยี</option>
              <option value="level-2|2.2">หน่วย 2.2 สภาพแวดล้อมดิจิทัล</option>
              <option value="level-2|2.3">หน่วย 2.3 การวัดและประเมินผล</option>
              <option value="level-2|posttest">M2 — แบบวัดหลังเรียน (6 ข้อ)</option>
            </optgroup>
            <optgroup label="Module 3: ความเป็นมืออาชีพ">
              <option value="level-3|pretest">M3 — แบบวัดก่อนเรียน (6 ข้อ)</option>
              <option value="level-3|3.1">หน่วย 3.1 ผู้นำต้นแบบ & AI</option>
              <option value="level-3|3.2">หน่วย 3.2 ทำงานร่วมกัน & PLC</option>
              <option value="level-3|posttest">M3 — แบบวัดหลังเรียน (6 ข้อ)</option>
            </optgroup>
            <optgroup label="Module 4: ค่านิยมเชิงดิจิทัล">
              <option value="level-4|pretest">M4 — แบบวัดก่อนเรียน (6 ข้อ)</option>
              <option value="level-4|4.1">หน่วย 4.1 วิสัยทัศน์ดิจิทัล</option>
              <option value="level-4|4.2">หน่วย 4.2 เจตคติเชิงบวก (TAM)</option>
              <option value="level-4|posttest">M4 — แบบวัดหลังเรียน (6 ข้อ)</option>
            </optgroup>
          </select>

          <button
            type="button"
            onClick={() => setShowAuditModal(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 font-bold transition cursor-pointer"
          >
            <Film className="w-3.5 h-3.5" />
            <span>เช็กคลิป ({totalUploadedVideos}/{totalSlots})</span>
          </button>

          <button
            type="button"
            onClick={onToggleBypassLocks}
            title="สลับระหว่างปลดล็อกทั้งหมด กับ ทดสอบระบบล็อกเหมือนผู้เรียนจริง"
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold border transition cursor-pointer ${
              bypassLocks
                ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30 hover:bg-emerald-500/30'
                : 'bg-rose-500/20 text-rose-200 border-rose-400/30 hover:bg-rose-500/30'
            }`}
          >
            {bypassLocks ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            <span>{bypassLocks ? 'ปลดล็อกทุกด่าน' : 'ทดสอบโหมดล็อกจริง'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyReviewerLink}
            title="คัดลอกลิงก์ลัดสำหรับส่งให้ผู้เชี่ยวชาญหรือเปิดตรวจเอง"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold transition cursor-pointer"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์ตรวจ'}</span>
          </button>

          <button
            type="button"
            onClick={onExitAdminMode}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600/80 hover:bg-rose-600 text-white font-bold transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>ออก</span>
          </button>
        </div>
      </div>

      {/* Media & Content Audit Modal */}
      {showAuditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base sm:text-lg font-black flex items-center gap-2">
                  <Film className="w-5 h-5 text-teal-400" />
                  <span>ตารางตรวจสอบสถานะคลิปวิดีโอทั้ง 10 หน่วย</span>
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  อัปโหลดคลิป MP4 จริงแล้ว {totalUploadedVideos} จาก {totalSlots} คลิป • คลิกปุ่ม “เปิดตรวจ” เพื่อกระโดดไปยังหน่วยนั้นทันที
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAuditModal(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-2.5">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 px-2 font-extrabold">หน่วย</th>
                      <th className="py-2 px-2 font-extrabold text-center">ขั้นที่ 1 (สถานการณ์)</th>
                      <th className="py-2 px-2 font-extrabold text-center">ขั้นที่ 2 (เนื้อหา)</th>
                      <th className="py-2 px-2 font-extrabold text-center">ขั้นที่ 3 (ตัวอย่าง)</th>
                      <th className="py-2 px-2 font-extrabold text-right">ทางลัด</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ALL_UNITS_CATALOG.map(item => {
                      const vids = UNIT_STAGE_VIDEOS[item.unitId];
                      const renderStatus = (src?: string) =>
                        src ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> MP4 แล้ว
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200 text-xs font-semibold">
                            <Clock className="w-3.5 h-3.5" /> สไลด์จำลอง
                          </span>
                        );

                      return (
                        <tr key={item.unitId} className="hover:bg-slate-50">
                          <td className="py-2.5 px-2">
                            <div className="font-extrabold text-slate-900">
                              <span className="text-xs px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 mr-1.5">
                                {item.moduleLabel}
                              </span>
                              หน่วย {item.unitId}
                            </div>
                            <div className="text-xs text-slate-500">{item.title}</div>
                          </td>
                          <td className="py-2.5 px-2 text-center">{renderStatus(vids?.step1)}</td>
                          <td className="py-2.5 px-2 text-center">{renderStatus(vids?.step2)}</td>
                          <td className="py-2.5 px-2 text-center">{renderStatus(vids?.step3)}</td>
                          <td className="py-2.5 px-2 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setShowAuditModal(false);
                                onJumpTo(item.moduleStep, item.unitId);
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                            >
                              <span>เปิดตรวจ</span>
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
