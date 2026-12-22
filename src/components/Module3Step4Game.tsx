import React, { useMemo, useState, useRef, useEffect } from 'react';
import {
  MODULE3_DATA,
  type M3FieldDef,
  type M3StoredData,
  applyM3Chip,
  composeM3RubricFormData,
  composeM3Stage,
  getM3RepeatCount,
  isM3StageDone,
  isMultiAppendLabel,
  loadM3Storage,
  m3FieldKey,
  m3RepeatCountKey,
  m3RepeatKey,
  m3TailKey,
  saveM3Storage
} from '../data/module3GameData';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Trophy,
  Zap,
  Copy,
  Check,
  AlertTriangle,
  FileText,
  CheckCircle2,
  Sparkles
} from 'lucide-react';

interface Module3Step4GameProps {
  unitId: '3.1' | '3.2';
  userKey: string;
  personTitleRegex: RegExp;
  onSyncToParent: (
    rubricFormData: Record<string, string>,
    urgentReply: string,
    urgentOpened: boolean
  ) => void;
}

export const Module3Step4Game: React.FC<Module3Step4GameProps> = ({
  unitId,
  userKey,
  personTitleRegex,
  onSyncToParent
}) => {
  const config = MODULE3_DATA[unitId];
  const [stored, setStored] = useState<M3StoredData>(() => loadM3Storage(userKey));
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [passToast, setPassToast] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState<boolean>(false);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const stageDoneFlags = useMemo(
    () => config.stages.map(st => isM3StageDone(unitId, st, stored)),
    [config.stages, unitId, stored]
  );

  const starCount = stageDoneFlags.filter(Boolean).length;
  const allComplete = starCount === config.stages.length;
  const progressPct = Math.round((starCount / config.stages.length) * 100);
  const currentStage = config.stages[activeIdx];
  const urgentOpened = Boolean(stored.urgentOpened[unitId]);
  const urgentReply = stored.urgentReplies[unitId] || '';

  const showStageToast = (msg: string) => {
    setPassToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setPassToast(null), 2600);
  };

  const commitData = (nextData: M3StoredData) => {
    // ตรวจว่ามีด่านใดเพิ่งเปลี่ยนจากยังไม่ผ่าน -> ผ่าน เพื่อเด้งป้าย "ผ่านด่าน X ได้ ⭐"
    config.stages.forEach((st, idx) => {
      const wasDone = stageDoneFlags[idx];
      const nowDone = isM3StageDone(unitId, st, nextData);
      if (!wasDone && nowDone) {
        showStageToast(`ผ่านด่าน ${st.num} ได้ ⭐`);
      }
    });

    // รวมข้อความแต่ละด่านและซิงก์เข้าคีย์รูบริกเดิมสำหรับขั้นที่ 5
    const composedStages: Record<string, string> = {};
    config.stages.forEach(st => {
      composedStages[st.id] = composeM3Stage(unitId, st, nextData);
    });
    const nextWithComposed: M3StoredData = {
      ...nextData,
      composedByUnit: {
        ...nextData.composedByUnit,
        [unitId]: composedStages
      }
    };

    setStored(nextWithComposed);
    saveM3Storage(nextWithComposed, userKey);

    const rubricPayload = composeM3RubricFormData(unitId, nextWithComposed);
    onSyncToParent(
      rubricPayload,
      nextWithComposed.urgentReplies[unitId] || '',
      Boolean(nextWithComposed.urgentOpened[unitId])
    );
  };

  const updateValue = (key: string, value: string) => {
    commitData({
      ...stored,
      values: { ...stored.values, [key]: value }
    });
  };

  const handleAddRepeat = (repId: string, min: number, max: number) => {
    const ck = m3RepeatCountKey(unitId, repId);
    const cur = typeof stored.repeatCounts[ck] === 'number' ? stored.repeatCounts[ck] : min;
    if (cur >= max) return;
    commitData({
      ...stored,
      repeatCounts: { ...stored.repeatCounts, [ck]: cur + 1 }
    });
  };

  const handleRemoveRepeat = (
    repId: string,
    removeIdx: number,
    min: number,
    fields: M3FieldDef[]
  ) => {
    const ck = m3RepeatCountKey(unitId, repId);
    const cur = typeof stored.repeatCounts[ck] === 'number' ? stored.repeatCounts[ck] : min;
    if (cur <= min || removeIdx < min) return;

    const nextValues = { ...stored.values };
    for (let i = removeIdx; i < cur - 1; i++) {
      fields.forEach(f => {
        nextValues[m3RepeatKey(unitId, repId, i, f.id)] =
          nextValues[m3RepeatKey(unitId, repId, i + 1, f.id)] || '';
      });
    }
    fields.forEach(f => {
      delete nextValues[m3RepeatKey(unitId, repId, cur - 1, f.id)];
    });

    commitData({
      ...stored,
      values: nextValues,
      repeatCounts: { ...stored.repeatCounts, [ck]: cur - 1 }
    });
  };

  const handleOpenUrgent = () => {
    if (!allComplete) return;
    commitData({
      ...stored,
      urgentOpened: { ...stored.urgentOpened, [unitId]: true }
    });
  };

  const handleUrgentReplyChange = (val: string) => {
    commitData({
      ...stored,
      urgentReplies: { ...stored.urgentReplies, [unitId]: val }
    });
  };

  const activeComposed = useMemo(
    () => composeM3Stage(unitId, currentStage, stored),
    [unitId, currentStage, stored]
  );

  // คำเตือน PDPA และคำเตือนจำนวนแอปเกิน 3 แอป (หน่วย 3.2)
  const stageWarnings = useMemo(() => {
    const warns: string[] = [];
    if (personTitleRegex.test(activeComposed)) {
      warns.push('PDPA: พบคำนำหน้าชื่อบุคคล กรุณาใช้ “ตำแหน่ง” หรือ “รหัส” แทนชื่อจริง');
    }
    if (unitId === '3.2' && currentStage.id === 'tools_support') {
      const rawTools = (stored.values[m3FieldKey('3.2', 'tools_support', 'tools_max3')] || '').trim();
      const apps = rawTools.split(/[,/+\n]+/).map(x => x.trim()).filter(Boolean);
      if (apps.length > 3) {
        warns.push(`พบเครื่องมือ ${apps.length} รายการ แนะนำให้คุมจำนวนเครื่องมือในผังไม่เกิน 3 แอป`);
      }
    }
    return warns;
  }, [activeComposed, personTitleRegex, unitId, currentStage.id, stored.values]);

  const handleCopyAll = () => {
    const blocks = config.stages.map(st => {
      const txt = composeM3Stage(unitId, st, stored) || '(ยังไม่ได้กรอก)';
      return `【ด่าน ${st.num} ${st.icon} ${st.title}】\n${txt}`;
    });
    if (urgentReply.trim()) {
      blocks.push(`【⚡ คำตอบเหตุการณ์ด่วน】\n${urgentReply.trim()}`);
    }
    const fullText = `${config.title}\n${'='.repeat(40)}\n\n${blocks.join('\n\n')}`;
    navigator.clipboard
      ?.writeText(fullText)
      .then(() => {
        setCopiedAll(true);
        setTimeout(() => setCopiedAll(false), 2200);
      })
      .catch(() => {
        // Fallback โดยไม่ใช้ alert()/confirm()
        const ta = document.createElement('textarea');
        ta.value = fullText;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopiedAll(true);
        setTimeout(() => setCopiedAll(false), 2200);
      });
  };

  const renderInputField = (field: M3FieldDef, storageKey: string) => {
    const val = stored.values[storageKey] || '';
    const isFilled = val.trim().length > 0;
    const isMulti = isMultiAppendLabel(field.label);

    return (
      <div key={storageKey} className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={storageKey} className="text-xs sm:text-sm font-extrabold text-[#0f172a]">
            {field.label}
          </label>
          {isFilled && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" /> กรอกแล้ว
            </span>
          )}
        </div>
        <input
          id={storageKey}
          type="text"
          value={val}
          onChange={e => updateValue(storageKey, e.target.value)}
          placeholder={field.placeholder}
          className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-[14px] border-2 text-xs sm:text-sm text-[#0f172a] placeholder-slate-400 transition focus:outline-none focus:ring-2 focus:ring-[#14b8a6]/25 ${
            isFilled
              ? 'bg-emerald-50/75 border-emerald-400 focus:bg-white'
              : 'bg-slate-50 border-slate-200 focus:bg-white focus:border-[#14b8a6]'
          }`}
        />
        {field.chips && field.chips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="text-[11px] font-bold text-slate-400">
              ตัวช่วย{isMulti ? ' (ต่อท้ายด้วยจุลภาค)' : ''}:
            </span>
            {field.chips.map(chip => {
              const selected = isMulti
                ? val.split(/\s*,\s*/).includes(chip)
                : val.trim() === chip;
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => updateValue(storageKey, applyM3Chip(val, chip, field.label))}
                  className={`min-h-[36px] px-3 py-1 rounded-full text-xs font-bold border transition cursor-pointer ${
                    selected
                      ? 'bg-[#0d9488] text-white border-[#0d9488]'
                      : 'bg-white hover:bg-teal-50 text-slate-700 border-slate-200 hover:border-[#14b8a6]'
                  }`}
                >
                  + {chip}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const remainingStages = config.stages.filter((_, idx) => !stageDoneFlags[idx]);

  return (
    <div className="space-y-4 relative">
      {/* ป้ายเด้งสั้นๆ เมื่อผ่านด่าน ("ผ่านด่าน X ได้ ⭐") */}
      {passToast && (
        <div className="sticky top-2 z-30 flex justify-center pointer-events-none animate-fade-in">
          <div className="px-5 py-2.5 rounded-full bg-[#0d9488] text-white font-black text-sm shadow-lg border-2 border-teal-200 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>{passToast}</span>
          </div>
        </div>
      )}

      {/* 1. แผนที่ภารกิจ 4 ด่าน (วงกลมไอคอน + เส้นเชื่อม + แถบความก้าวหน้า + ⭐ x/4) */}
      <div className="p-4 sm:p-5 rounded-[20px] bg-[#edf5f7] border border-teal-200/80 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-xs sm:text-sm font-black">
              ⭐ {starCount}/{config.stages.length} ด่าน
            </span>
            <span className="text-xs font-bold text-slate-600">
              แตะวงกลมไอคอนเพื่อสลับด่านได้ทันที
            </span>
          </div>

          <button
            type="button"
            onClick={handleCopyAll}
            className="min-h-[44px] px-3.5 py-2 rounded-[14px] bg-white hover:bg-teal-50 text-[#0f172a] border border-slate-200 hover:border-[#14b8a6] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition"
          >
            {copiedAll ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
                <span className="text-emerald-700">คัดลอกครบทุกด่านแล้ว</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-[#0d9488]" />
                <span>📋 คัดลอกงานทั้งหมด</span>
              </>
            )}
          </button>
        </div>

        {/* แถบความก้าวหน้า */}
        <div className="w-full h-2.5 rounded-full bg-white/90 border border-teal-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#14b8a6] to-[#0d9488] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* วงกลมไอคอน 4 ด่าน + เส้นเชื่อม (เลื่อนซ้ายขวาได้บนมือถือ) */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1.5 pt-1">
          {config.stages.map((st, idx) => {
            const done = stageDoneFlags[idx];
            const isCurrent = activeIdx === idx;
            return (
              <React.Fragment key={st.id}>
                <button
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`shrink-0 min-h-[44px] px-3 py-2 rounded-[16px] border-2 flex items-center gap-2 transition cursor-pointer ${
                    isCurrent
                      ? 'bg-[#0f172a] text-white border-[#0f172a] shadow-sm'
                      : done
                      ? 'bg-emerald-50 text-emerald-950 border-emerald-400 hover:bg-emerald-100/70'
                      : 'bg-white text-[#0f172a] border-slate-200 hover:border-[#14b8a6]'
                  }`}
                >
                  <span
                    className={`w-9 h-9 rounded-full flex items-center justify-center text-lg shrink-0 ${
                      isCurrent
                        ? 'bg-white/15'
                        : done
                        ? 'bg-emerald-200/80'
                        : 'bg-[#edf5f7]'
                    }`}
                  >
                    {st.icon}
                  </span>
                  <div className="text-left min-w-0">
                    <div className="text-[11px] font-black flex items-center gap-1">
                      <span>ด่าน {st.num}</span>
                      {done && <span>⭐</span>}
                    </div>
                    <div
                      className={`text-xs font-bold whitespace-nowrap ${
                        isCurrent ? 'text-teal-200' : 'text-slate-600'
                      }`}
                    >
                      {st.shortTitle}
                    </div>
                  </div>
                </button>
                {idx < config.stages.length - 1 && (
                  <div
                    className={`h-0.5 w-4 sm:w-6 shrink-0 rounded-full ${
                      done ? 'bg-[#14b8a6]' : 'bg-slate-300'
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* 2. การ์ดด่านปัจจุบัน (แสดงทีละด่าน แยกกล่อง 1) 2) ถ้ามีหลายหัวข้อ) */}
      <div className="p-5 sm:p-6 rounded-[20px] bg-white border-2 border-slate-200/90 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-[#0d9488] border border-teal-200 text-xs sm:text-sm font-black">
              {currentStage.icon} ด่าน {currentStage.num} จาก {config.stages.length}: {currentStage.title}
            </span>
          </div>
          {stageDoneFlags[activeIdx] ? (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black">
              ⭐ ผ่านด่าน {currentStage.num} แล้ว
            </span>
          ) : (
            <span className="text-xs font-bold text-slate-500">
              กรอกช่องขั้นต่ำให้ครบเพื่อรับ ⭐
            </span>
          )}
        </div>

        {/* กล่องหัวข้อภายในด่าน (แยกเป็น 1) 2) อัตโนมัติถ้ามีมากกว่า 1 หัวข้อ) */}
        <div className="space-y-4">
          {currentStage.boxes.map((box, boxIdx) => (
            <div
              key={box.id}
              className={
                currentStage.boxes.length > 1
                  ? 'p-4 rounded-[18px] bg-[#edf5f7]/55 border border-slate-200/90 space-y-4'
                  : 'space-y-4'
              }
            >
              {currentStage.boxes.length > 1 && box.title && (
                <div className="text-xs sm:text-sm font-black text-[#0d9488]">
                  {boxIdx + 1}) {box.title}
                </div>
              )}

              {/* ช่องเดี่ยว */}
              {box.fields && box.fields.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {box.fields.map(field => renderInputField(field, m3FieldKey(unitId, box.id, field.id)))}
                </div>
              )}

              {/* ชุดซ้ำ */}
              {box.repeats &&
                box.repeats.map(rep => {
                  const count = getM3RepeatCount(stored, unitId, rep);
                  return (
                    <div key={rep.id} className="space-y-3">
                      <div className="text-xs font-extrabold text-slate-700">
                        {rep.title} (ขั้นต่ำ {rep.min} • สูงสุด {rep.max})
                      </div>
                      {Array.from({ length: count }).map((_, setIdx) => {
                        const isOptional = setIdx >= rep.min;
                        const setFilled = rep.fields.every(
                          f => (stored.values[m3RepeatKey(unitId, rep.id, setIdx, f.id)] || '').trim().length > 0
                        );
                        return (
                          <div
                            key={`${rep.id}-${setIdx}`}
                            className={`p-3.5 rounded-[16px] border space-y-3 transition ${
                              setFilled
                                ? 'bg-emerald-50/40 border-emerald-300'
                                : 'bg-white border-slate-200'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="text-xs sm:text-sm font-black text-[#0f172a] flex items-center gap-1.5">
                                <span>
                                  {rep.itemLabel} {setIdx + 1}
                                </span>
                                {isOptional && (
                                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                                    เพิ่มเติม (ไม่บังคับ)
                                  </span>
                                )}
                                {setFilled && <span className="text-emerald-600">✓</span>}
                              </div>
                              {isOptional && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveRepeat(rep.id, setIdx, rep.min, rep.fields)}
                                  className="min-h-[36px] px-3 py-1 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" /> ลบ
                                </button>
                              )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                              {rep.fields.map(field =>
                                renderInputField(field, m3RepeatKey(unitId, rep.id, setIdx, field.id))
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {count < rep.max && (
                        <button
                          type="button"
                          onClick={() => handleAddRepeat(rep.id, rep.min, rep.max)}
                          className="min-h-[44px] px-4 py-2 rounded-[14px] bg-teal-50 hover:bg-teal-100 text-[#0d9488] border border-teal-300 text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition"
                        >
                          <Plus className="w-4 h-4" />
                          <span>
                            + เพิ่ม{rep.itemLabel} ({count}/{rep.max})
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}

              {/* ช่องท้ายกล่อง */}
              {box.tailFields && box.tailFields.length > 0 && (
                <div className="space-y-3 pt-1">
                  {box.tailFields.map(field => renderInputField(field, m3TailKey(unitId, box.id, field.id)))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* คำเตือน PDPA / แอปเกิน 3 */}
        {stageWarnings.length > 0 && (
          <div className="p-3.5 rounded-[16px] bg-amber-50 border border-amber-300 space-y-1 text-xs font-bold text-amber-900">
            {stageWarnings.map((w, i) => (
              <div key={i} className="flex items-start gap-1.5">
                <AlertTriangle className="w-4 h-4 text-[#f59e0b] shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}

        {/* กล่อง "ข้อความรวม" อัปเดตทันทีที่พิมพ์ */}
        <div className="p-4 rounded-[16px] bg-[#0f172a] text-slate-100 space-y-1.5">
          <div className="text-xs font-extrabold text-[#14b8a6] flex items-center gap-1.5">
            <FileText className="w-4 h-4" />
            <span>ข้อความรวม — ด่าน {currentStage.num} (อัปเดตทันทีและส่งต่อไปขั้นที่ 5 อัตโนมัติ)</span>
          </div>
          <pre className="text-xs sm:text-sm text-slate-100 whitespace-pre-wrap font-sans leading-relaxed m-0">
            {activeComposed || '— ยังไม่มีข้อความ (พิมพ์ในช่องด้านบนหรือแตะปุ่มตัวช่วยได้เลยครับ) —'}
          </pre>
        </div>

        {/* ปุ่มเปลี่ยนด่าน ‹ ด่านก่อนหน้า / ด่านถัดไป › */}
        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            disabled={activeIdx === 0}
            onClick={() => setActiveIdx(activeIdx - 1)}
            className="min-h-[44px] px-4 py-2 rounded-[16px] bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 cursor-pointer transition"
          >
            <ChevronLeft className="w-4 h-4" /> ด่านก่อนหน้า
          </button>

          <span className="text-xs font-bold text-slate-400">
            ด่าน {activeIdx + 1} / {config.stages.length}
          </span>

          <button
            type="button"
            disabled={activeIdx === config.stages.length - 1}
            onClick={() => setActiveIdx(activeIdx + 1)}
            className="min-h-[44px] px-5 py-2 rounded-[16px] bg-[#0d9488] hover:bg-teal-700 disabled:opacity-40 text-white font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 cursor-pointer transition"
          >
            ด่านถัดไป <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 3. แถบสถานะภารกิจ & ปุ่ม "⚡ เปิดการ์ดเหตุการณ์ด่วน" (ปลดล็อกเมื่อครบ 4 ด่าน) */}
      {allComplete ? (
        <div className="p-5 rounded-[20px] bg-emerald-50 border-2 border-emerald-400 space-y-3.5 animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#0d9488] text-white flex items-center justify-center shrink-0 shadow-xs">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <div className="text-base font-black text-emerald-950">
                  🏆 ภารกิจสำเร็จ! ครบทั้ง {config.stages.length}/{config.stages.length} ด่าน ⭐
                </div>
                <div className="text-xs font-semibold text-emerald-800">
                  กดปุ่มด้านล่างเพื่อเปิดการ์ดเหตุการณ์ด่วนและตอบสถานการณ์จริง
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenUrgent}
              className="min-h-[46px] px-5 py-2.5 rounded-[16px] bg-[#f59e0b] hover:bg-amber-600 text-white font-black text-sm inline-flex items-center gap-2 cursor-pointer shadow-sm transition"
            >
              <Zap className="w-4 h-4" />
              <span>⚡ {urgentOpened ? 'เปิดการ์ดเหตุการณ์ด่วนแล้ว' : 'เปิดการ์ดเหตุการณ์ด่วน'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-[18px] bg-amber-50/85 border border-amber-300 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
            <div>
              <strong>เหลืออีก {remainingStages.length} ด่านจึงจะปลดล็อกเหตุการณ์ด่วน:</strong>{' '}
              {remainingStages.map(st => `ด่าน ${st.num} (${st.shortTitle})`).join(' • ')}
            </div>
            <button
              type="button"
              onClick={() => setActiveIdx(remainingStages[0].num - 1)}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs cursor-pointer shrink-0"
            >
              ไปด่านที่ยังไม่ครบ →
            </button>
          </div>
          <button
            type="button"
            disabled
            className="w-full min-h-[44px] px-4 py-2.5 rounded-[16px] bg-slate-200 text-slate-500 font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-not-allowed"
          >
            <Zap className="w-4 h-4" />
            <span>⚡ เปิดการ์ดเหตุการณ์ด่วน (กรอกครบ 4 ด่านก่อนจึงกดได้)</span>
          </button>
        </div>
      )}

      {/* 4. การ์ดเหตุการณ์ด่วน (แสดงเมื่อครบ 4 ด่านและกดเปิดการ์ดแล้ว) */}
      {urgentOpened && (
        <div className="p-5 rounded-[20px] bg-amber-50/90 border-2 border-[#f59e0b] space-y-3.5 animate-fade-in">
          <div className="text-sm font-black text-amber-950 flex items-center gap-2">
            <Zap className="w-5 h-5 text-[#f59e0b] shrink-0" />
            <span>{config.urgentEvent.sender}</span>
          </div>
          <div className="p-4 rounded-[16px] bg-white border border-amber-200 text-xs sm:text-sm font-bold text-[#0f172a] leading-relaxed">
            💬 {config.urgentEvent.message}
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor={`m3-urgent-${unitId}`}
              className="block text-xs sm:text-sm font-extrabold text-amber-950"
            >
              {config.urgentEvent.prompt}
            </label>
            <textarea
              id={`m3-urgent-${unitId}`}
              rows={3}
              value={urgentReply}
              onChange={e => handleUrgentReplyChange(e.target.value)}
              placeholder={config.urgentEvent.placeholder}
              className="w-full px-3.5 py-2.5 rounded-[16px] bg-white border-2 border-amber-300 focus:border-[#0d9488] focus:outline-none text-xs sm:text-sm text-[#0f172a] leading-relaxed"
            />
          </div>
        </div>
      )}
    </div>
  );
};
