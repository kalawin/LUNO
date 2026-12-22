import React, { useMemo } from 'react';
import type { UnitBlueprintConfig } from '../data/unit1_2_to_1_3Data';

type Step4Field = UnitBlueprintConfig['step4']['fields'][number];
import {
  type Step4StageSpec,
  type Step4SubFieldSpec,
  applyHelperChip,
  composeStageText,
  getStageMinSetCount,
  getStageSetCount,
  hasSubKeysForField,
  isMultiSelectChipLabel,
  isStageDone
} from '../data/step4GameSpecs';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Trophy,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  FileText
} from 'lucide-react';
import { showToast } from '../utils/uiFeedback';

interface Step4MissionGameProps {
  fields: Step4Field[];
  stageSpecs: Record<string, Step4StageSpec>;
  formData: Record<string, string>;
  onUpdateFormData: (updater: (prev: Record<string, string>) => Record<string, string>) => void;
  personTitleRegex: RegExp;
  broadVisionRegex: RegExp;
  whyNotRegex: RegExp;
}

const parseMinutes = (text: string): number | null => {
  const m = text.match(/(\d+(?:\.\d+)?)/);
  if (!m) return null;
  const n = parseFloat(m[1]);
  return Number.isNaN(n) ? null : n;
};

export const Step4MissionGame: React.FC<Step4MissionGameProps> = ({
  fields,
  stageSpecs,
  formData,
  onUpdateFormData,
  personTitleRegex,
  broadVisionRegex,
  whyNotRegex
}) => {
  const totalStages = fields.length;
  const rawCur = parseInt(formData['~cur'] || '0', 10);
  const currentIdx = Number.isNaN(rawCur) ? 0 : Math.max(0, Math.min(totalStages - 1, rawCur));

  const setCurrentIdx = (idx: number) => {
    const safeIdx = Math.max(0, Math.min(totalStages - 1, idx));
    onUpdateFormData(prev => ({ ...prev, '~cur': String(safeIdx) }));
  };

  // คำนวณสถานะผ่านด่านของทุกด่าน (อัปเดตสดขณะพิมพ์โดยไม่หลุดโฟกัส)
  const stageStatuses = useMemo(
    () =>
      fields.map(field => {
        const spec = stageSpecs[field.key];
        return {
          field,
          spec,
          done: isStageDone(spec, formData, field.key)
        };
      }),
    [fields, stageSpecs, formData]
  );

  const starCount = stageStatuses.filter(s => s.done).length;
  const allComplete = starCount === totalStages;
  const progressPercent = totalStages > 0 ? Math.round((starCount / totalStages) * 100) : 0;
  const remainingStages = stageStatuses
    .map((s, i) => ({ ...s, num: i + 1 }))
    .filter(s => !s.done);

  const activeStage = stageStatuses[currentIdx];
  const activeField = activeStage.field;
  const activeSpec = activeStage.spec;
  const activeKey = activeField.key;

  const hasSubKeys = hasSubKeysForField(formData, activeKey);
  const currentComposedValue = formData[activeKey] || '';
  const showLegacyBox = Boolean(
    activeSpec && !activeSpec.isSelectStage && !hasSubKeys && currentComposedValue.trim().length > 0
  );

  const updateSubKey = (subKey: string, nextValue: string) => {
    const wasDone = activeStage.done;
    const previewNext = { ...formData, [subKey]: nextValue };
    if (activeSpec) {
      previewNext[activeKey] = composeStageText(activeSpec, previewNext, activeKey);
    }
    const nowDone = isStageDone(activeSpec, previewNext, activeKey);

    onUpdateFormData(prev => {
      const next = { ...prev, [subKey]: nextValue };
      if (activeSpec) {
        next[activeKey] = composeStageText(activeSpec, next, activeKey);
      }
      return next;
    });

    if (!wasDone && nowDone) {
      showToast(`⭐ ผ่านด่านที่ ${currentIdx + 1} (${activeSpec?.shortTitle || ''}) แล้ว!`, 'success', 2200);
    }
  };

  const handleSelectOption = (optionValue: string) => {
    const wasDone = activeStage.done;
    onUpdateFormData(prev => ({ ...prev, [activeKey]: optionValue }));
    if (!wasDone && optionValue.trim().length > 0) {
      showToast(`⭐ เลือกกลุ่ม “${optionValue}” และผ่านด่านที่ ${currentIdx + 1} แล้ว!`, 'success', 2200);
    }
  };

  const handleAddSet = () => {
    if (!activeSpec) return;
    const currentSets = getStageSetCount(activeSpec, formData, activeKey);
    const maxSets = activeSpec.mx || currentSets;
    if (currentSets >= maxSets) return;
    onUpdateFormData(prev => {
      const next = { ...prev, [`${activeKey}~n`]: String(currentSets + 1) };
      next[activeKey] = composeStageText(activeSpec, next, activeKey);
      return next;
    });
  };

  const handleRemoveSet = (removeIdx: number) => {
    if (!activeSpec) return;
    const minSets = getStageMinSetCount(activeSpec);
    const currentSets = getStageSetCount(activeSpec, formData, activeKey);
    if (currentSets <= minSets || removeIdx < minSets) return;

    onUpdateFormData(prev => {
      const next = { ...prev };
      // เลื่อนค่าชุดที่อยู่หลัง removeIdx ขึ้นมาทับ
      for (let i = removeIdx; i < currentSets - 1; i++) {
        activeSpec.s.forEach((_, j) => {
          next[`${activeKey}~${i}~${j}`] = next[`${activeKey}~${i + 1}~${j}`] || '';
        });
      }
      // ลบชุดสุดท้าย
      activeSpec.s.forEach((_, j) => {
        delete next[`${activeKey}~${currentSets - 1}~${j}`];
      });
      next[`${activeKey}~n`] = String(currentSets - 1);
      next[activeKey] = composeStageText(activeSpec, next, activeKey);
      return next;
    });
  };

  // ตรวจคำเตือนเฉพาะด่าน
  const hasPersonWarning =
    (activeField.warnIfStartsWithPersonTitle || activeKey.includes('ชิ้นงาน') || activeKey.includes('PDPA')) &&
    personTitleRegex.test(currentComposedValue);
  const hasBroadWarning = activeField.warnIfBroadVisionWords && broadVisionRegex.test(currentComposedValue);
  const hasWhyNotWarning = activeField.warnIfWhyNotQuestion && whyNotRegex.test(currentComposedValue);

  // ตรวจเวลารวม 4 ช่วง (เฉพาะด่านแผนถ่ายทอด 10 นาที)
  const tenMinWarnings = useMemo(() => {
    if (!activeSpec?.checkTenMinTeachPlan) return [];
    const mins = [0, 1, 2, 3].map(i => parseMinutes(formData[`${activeKey}~${i}~0`] || ''));
    const filledMins = mins.filter((m): m is number => m !== null);
    if (filledMins.length === 0) return [];
    const warnings: string[] = [];
    const totalMin = filledMins.reduce((a, b) => a + b, 0);
    if (totalMin > 10) {
      warnings.push(`เวลารวมทั้ง 4 ช่วงอยู่ที่ ${totalMin} นาที (เกิน 10 นาที) แนะนำให้ปรับรวมไม่เกิน 10 นาที`);
    }
    const handsOnMin = mins[2];
    if (handsOnMin !== null && handsOnMin < 5) {
      warnings.push(`ช่วงที่ 3 (ครูลงมือทำเอง) อยู่ที่ ${handsOnMin} นาที แนะนำอย่างน้อยครึ่งหนึ่งของเวลา (≥ 5 นาที)`);
    }
    return warnings;
  }, [activeSpec, activeKey, formData]);

  const renderSubField = (sub: Step4SubFieldSpec, subKey: string) => {
    const [label, placeholder, chips] = sub;
    const val = formData[subKey] || '';
    const isFilled = val.trim().length > 0;
    const isMulti = isMultiSelectChipLabel(label);

    return (
      <div key={subKey} className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={subKey} className="text-xs sm:text-sm font-extrabold text-slate-800">
            {label}
          </label>
          {isFilled && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" /> กรอกแล้ว
            </span>
          )}
        </div>
        <input
          id={subKey}
          type="text"
          value={val}
          onChange={e => updateSubKey(subKey, e.target.value)}
          placeholder={placeholder}
          className={`w-full px-3.5 py-2.5 min-h-[42px] rounded-xl border text-xs sm:text-sm text-slate-900 transition focus:outline-none focus:ring-2 focus:ring-teal-500/20 ${
            isFilled
              ? 'bg-emerald-50/50 border-emerald-400 focus:bg-white'
              : 'bg-slate-50 border-slate-200 focus:bg-white focus:border-teal-400'
          }`}
        />
        {chips && chips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="text-[11px] font-bold text-slate-400 mr-0.5">
              ตัวช่วย{isMulti ? ' (เลือกได้หลายรายการ)' : ''}:
            </span>
            {chips.map(chip => {
              const isChipSelected = isMulti
                ? val.split(/\s*,\s*/).includes(chip)
                : val.trim() === chip;
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => updateSubKey(subKey, applyHelperChip(val, chip, label))}
                  className={`px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-bold border transition cursor-pointer ${
                    isChipSelected
                      ? 'bg-teal-600 text-white border-teal-600 shadow-2xs'
                      : 'bg-white hover:bg-teal-50 text-slate-700 border-slate-200 hover:border-teal-300'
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

  const setCount = activeSpec ? getStageSetCount(activeSpec, formData, activeKey) : 1;
  const minSets = activeSpec ? getStageMinSetCount(activeSpec) : 1;
  const maxSets = activeSpec?.mx || minSets;
  const isRepeatable = Boolean(activeSpec && !activeSpec.fix && activeSpec.r && maxSets > minSets);

  return (
    <div className="space-y-4">
      {/* 1. แผนที่ภารกิจ (Mission Map) */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-xs sm:text-sm font-black">
              ⭐ {starCount}/{totalStages} ด่าน
            </span>
            <span className="text-xs font-bold text-slate-600">
              แผนที่ภารกิจ (แตะวงกลมเพื่อสลับด่านได้ทันที)
            </span>
          </div>
          <span className="text-xs font-extrabold text-emerald-700">{progressPercent}%</span>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Scrollable Stage Icons Map (มือถือเลื่อนซ้ายขวาได้ ปุ่มสูง >= 34px) */}
        <div className="flex items-stretch gap-2 overflow-x-auto pb-1">
          {stageStatuses.map((st, idx) => {
            const isCurrent = idx === currentIdx;
            const icon = st.spec?.ic || '📝';
            const shortTitle = st.spec?.shortTitle || `ด่าน ${idx + 1}`;
            return (
              <button
                key={st.field.key}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`shrink-0 min-w-[116px] min-h-[44px] px-3 py-2 rounded-2xl border-2 text-left transition cursor-pointer flex items-center gap-2 ${
                  isCurrent
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : st.done
                    ? 'bg-emerald-50 text-emerald-950 border-emerald-400 hover:bg-emerald-100/70'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-teal-300'
                }`}
              >
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-base shrink-0 ${
                    isCurrent
                      ? 'bg-white/15'
                      : st.done
                      ? 'bg-emerald-200/70'
                      : 'bg-slate-100'
                  }`}
                >
                  {icon}
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] font-black flex items-center gap-1">
                    <span>ด่าน {idx + 1}</span>
                    {st.done && <span>⭐</span>}
                  </div>
                  <div
                    className={`text-xs font-bold truncate max-w-[110px] ${
                      isCurrent ? 'text-teal-200' : 'text-slate-600'
                    }`}
                  >
                    {shortTitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. การ์ดด่านปัจจุบัน (Active Stage Card) */}
      <div className="p-4 sm:p-6 rounded-3xl bg-white border-2 border-slate-200 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-xs font-black">
                {activeSpec?.ic || '📝'} ด่านที่ {currentIdx + 1} จาก {totalStages}
              </span>
              {activeStage.done && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black">
                  ⭐ ผ่านด่านนี้แล้ว
                </span>
              )}
            </div>
            <h5 className="text-sm sm:text-base font-black text-slate-900 leading-snug">
              {activeField.label}
            </h5>
            {activeSpec?.guide && (
              <p className="text-xs text-slate-600 flex items-start gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
                <span>{activeSpec.guide}</span>
              </p>
            )}
          </div>
        </div>

        {/* คำตอบเดิมก่อนมีเกม (กรณีมีข้อความเดิมและยังไม่เคยใช้ช่องย่อย) */}
        {showLegacyBox && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 space-y-2">
            <div className="text-xs font-extrabold text-amber-950">
              📄 พบคำตอบเดิมที่ท่านเคยบันทึกไว้ (ผ่านด่านแล้ว — แก้ไขในกล่องนี้หรือกรอกช่องย่อยด้านล่างแทนได้)
            </div>
            <textarea
              rows={3}
              value={currentComposedValue}
              onChange={e =>
                onUpdateFormData(prev => ({
                  ...prev,
                  [activeKey]: e.target.value
                }))
              }
              className="w-full px-3 py-2 rounded-xl bg-white border border-amber-300 text-xs sm:text-sm text-slate-900"
            />
          </div>
        )}

        {/* ช่องเติมของด่าน */}
        {activeSpec?.isSelectStage && activeField.options ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {activeField.options.map(opt => {
              const selected = currentComposedValue.trim() === opt;
              const hint = activeSpec.selectOptionHints?.[opt];
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleSelectOption(opt)}
                  className={`p-4 min-h-[64px] rounded-2xl border-2 text-left transition cursor-pointer flex items-start justify-between gap-3 ${
                    selected
                      ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-400/20 shadow-2xs'
                      : 'bg-slate-50/70 border-slate-200 hover:border-teal-400 hover:bg-white'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="text-sm font-black text-slate-900">{opt}</div>
                    {hint && (
                      <div className="text-xs text-slate-600 leading-relaxed">{hint}</div>
                    )}
                  </div>
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black shrink-0 mt-0.5 ${
                      selected ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-300 text-slate-400'
                    }`}
                  >
                    {selected ? '✓' : ''}
                  </span>
                </button>
              );
            })}
          </div>
        ) : activeSpec ? (
          <div className="space-y-4">
            {/* Head fields */}
            {activeSpec.head && activeSpec.head.length > 0 && (
              <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-3.5">
                <div className="text-xs font-black text-slate-700">ข้อมูลตั้งต้นของด่าน</div>
                {activeSpec.head.map((sub, j) => renderSubField(sub, `${activeKey}~h~${j}`))}
              </div>
            )}

            {/* Main sets (Single or Multi/Fix) */}
            {!activeSpec.r && !activeSpec.fix ? (
              <div className="space-y-4">
                {activeSpec.s.map((sub, j) => renderSubField(sub, `${activeKey}~0~${j}`))}
              </div>
            ) : (
              <div className="space-y-3.5">
                {Array.from({ length: setCount }).map((_, i) => {
                  const setLabel = activeSpec.fix
                    ? activeSpec.fix[i]
                    : `${activeSpec.rl || 'ชุดที่'} ${i + 1}`;
                  const isOptionalSet = i >= minSets;
                  const setFilled = activeSpec.s.every(
                    (_, j) => (formData[`${activeKey}~${i}~${j}`] || '').trim().length > 0
                  );

                  return (
                    <div
                      key={`${activeKey}-set-${i}`}
                      className={`p-4 rounded-2xl border space-y-3 transition ${
                        setFilled
                          ? 'bg-emerald-50/30 border-emerald-300'
                          : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-1.5">
                          <span>{setLabel}</span>
                          {isOptionalSet && (
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">
                              เพิ่มเติม (ไม่บังคับ)
                            </span>
                          )}
                          {setFilled && <span className="text-emerald-600 text-xs">✓</span>}
                        </div>
                        {isOptionalSet && (
                          <button
                            type="button"
                            onClick={() => handleRemoveSet(i)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[34px] rounded-lg bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> ลบชุดนี้
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {activeSpec.s.map((sub, j) => renderSubField(sub, `${activeKey}~${i}~${j}`))}
                      </div>
                    </div>
                  );
                })}

                {isRepeatable && setCount < maxSets && (
                  <button
                    type="button"
                    onClick={handleAddSet}
                    className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-300 text-xs font-extrabold cursor-pointer transition"
                  >
                    <Plus className="w-4 h-4" />
                    <span>
                      เพิ่ม{activeSpec.rl || 'ชุด'} ({setCount}/{maxSets})
                    </span>
                  </button>
                )}
              </div>
            )}

            {/* Tail fields */}
            {activeSpec.tail && activeSpec.tail.length > 0 && (
              <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-3.5">
                <div className="text-xs font-black text-slate-700">กำหนดการและสรุปท้ายด่าน</div>
                {activeSpec.tail.map((sub, j) => renderSubField(sub, `${activeKey}~t~${j}`))}
              </div>
            )}
          </div>
        ) : (
          /* Fallback กรณีด่านไม่มีสเปกย่อย -> ช่องเดียวอัตโนมัติ */
          <textarea
            rows={activeField.rows || 3}
            value={currentComposedValue}
            onChange={e =>
              onUpdateFormData(prev => ({
                ...prev,
                [activeKey]: e.target.value
              }))
            }
            placeholder={activeField.placeholder}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 text-xs sm:text-sm text-slate-900 leading-relaxed"
          />
        )}

        {/* คำเตือนต่างๆ ของระบบเดิม + คำเตือนแผน 10 นาที */}
        {(hasPersonWarning || hasBroadWarning || hasWhyNotWarning || tenMinWarnings.length > 0) && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 space-y-1.5 text-xs font-bold text-amber-900">
            {hasPersonWarning && (
              <div className="flex items-start gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>PDPA: พบคำนำหน้าชื่อบุคคล กรุณาใช้ “บทบาท” หรือ “รหัส” แทนชื่อจริง</span>
              </div>
            )}
            {hasBroadWarning && (
              <div className="flex items-start gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>พบคำขวัญกว้าง (“เป็นเลิศ/ก้าวไกล/ชั้นนำ/สู่สากล”) แนะนำให้ระบุสิ่งที่นักเรียนทำได้จริง</span>
              </div>
            )}
            {hasWhyNotWarning && (
              <div className="flex items-start gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>พบคำถามขึ้นต้น “ทำไมไม่...” แนะนำให้ใช้คำถามเปิด เช่น “เกิดอะไรขึ้นบ้าง”</span>
              </div>
            )}
            {tenMinWarnings.map((msg, i) => (
              <div key={i} className="flex items-start gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{msg}</span>
              </div>
            ))}
          </div>
        )}

        {/* กล่องข้อความรวมของด่านนี้ (Preview แบบเรียลไทม์) */}
        <div className="p-3.5 rounded-2xl bg-slate-900 text-slate-100 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold text-teal-300">
            <span className="inline-flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              ข้อความรวมของด่านที่ {currentIdx + 1} (ระบบส่งต่อไปตรวจในขั้นที่ 5 อัตโนมัติ)
            </span>
          </div>
          <pre className="text-xs text-slate-100 whitespace-pre-wrap font-sans leading-relaxed m-0">
            {currentComposedValue.trim() || '— ยังไม่มีข้อความ (กรอกช่องด้านบนหรือแตะปุ่มตัวช่วยได้เลยครับ) —'}
          </pre>
        </div>

        {/* ปุ่มเปลี่ยนด่าน ‹ ด่านก่อนหน้า / ด่านถัดไป › */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx(currentIdx - 1)}
            className="px-4 py-2 min-h-[40px] rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 cursor-pointer transition"
          >
            <ChevronLeft className="w-4 h-4" /> ด่านก่อนหน้า
          </button>

          <span className="text-xs font-bold text-slate-400">
            {currentIdx + 1} / {totalStages}
          </span>

          <button
            type="button"
            disabled={currentIdx === totalStages - 1}
            onClick={() => setCurrentIdx(currentIdx + 1)}
            className="px-4 py-2 min-h-[40px] rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 cursor-pointer transition"
          >
            ด่านถัดไป <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 3. แถบสถานะรวม (เหลืออีกกี่ด่าน หรือ 🏆 ผ่านครบทุกด่าน) */}
      {allComplete ? (
        <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-400 text-emerald-950 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-black">🏆 ผ่านครบทุกด่านแล้ว! ({starCount}/{totalStages} ⭐)</div>
            <div className="text-xs font-semibold text-emerald-800">
              กดปุ่ม “บันทึกร่าง และเปิดการ์ดเหตุการณ์ด่วน ⚡” ด้านล่างเพื่อตอบเหตุการณ์แทรกต่อได้เลยครับ
            </div>
          </div>
        </div>
      ) : (
        <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
          <div>
            <strong>เหลืออีก {remainingStages.length} ด่านที่ยังกรอกไม่ครบ:</strong>{' '}
            {remainingStages.map(st => `ด่าน ${st.num} (${st.spec?.shortTitle || st.field.key})`).join(' • ')}
          </div>
          <button
            type="button"
            onClick={() => setCurrentIdx(remainingStages[0].num - 1)}
            className="px-3 py-1.5 min-h-[34px] rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs cursor-pointer shrink-0"
          >
            ไปด่านที่ยังไม่ครบ →
          </button>
        </div>
      )}
    </div>
  );
};
