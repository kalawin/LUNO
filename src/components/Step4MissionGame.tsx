import React from 'react';
import type { UnitBlueprintConfig } from '../data/unit1_2_to_1_3Data';

type Step4Field = UnitBlueprintConfig['step4']['fields'][number];
import {
  APPEND_CHIP_LABEL_REGEX,
  composeLevelText,
  getLevelSetCount,
  hasGameSubKeys,
  isLevelDone,
  type Step4LevelSpec,
  type Step4SubFieldSpec
} from '../data/step4GameSpecs';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Trophy,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Clock
} from 'lucide-react';

interface Step4MissionGameProps {
  unitId: string;
  fields: Step4Field[];
  specsByKey: Record<string, Step4LevelSpec>;
  formData: Record<string, string>;
  subData: Record<string, string>;
  onChangeFormData: (fieldKey: string, value: string) => void;
  onChangeSubData: (nextSubData: Record<string, string>, composedFieldKey?: string, composedValue?: string) => void;
}

const PERSON_TITLE_REGEX = /(?:^|[\s,(])(นาย|นาง|นางสาว|ด\.ช\.|ด\.ญ\.|เด็กชาย|เด็กหญิง)\s*[ก-ฮ]/;
const BROAD_VISION_WORDS_REGEX = /(เป็นเลิศ|ก้าวไกล|ชั้นนำ|สู่สากล|มาตรฐานสากล)/;
const WHY_NOT_QUESTION_REGEX = /(ทำไมไม่|ทำไมถึงไม่|ทำไมครูไม่)/;

function parseFirstNumber(text: string): number | null {
  const thaiToArabic = (text || '').replace(/[๐-๙]/g, d => String('๐๑๒๓๔๕๖๗๘๙'.indexOf(d)));
  const match = thaiToArabic.match(/\d+(?:\.\d+)?/);
  if (!match) return null;
  const n = Number(match[0]);
  return Number.isFinite(n) ? n : null;
}

export const Step4MissionGame: React.FC<Step4MissionGameProps> = ({
  unitId,
  fields,
  specsByKey,
  formData,
  subData,
  onChangeFormData,
  onChangeSubData
}) => {
  const rawCur = parseInt(subData['~cur'] || '0', 10);
  const currentIdx = Number.isNaN(rawCur) ? 0 : Math.min(Math.max(rawCur, 0), Math.max(fields.length - 1, 0));

  const setCurrentIdx = (idx: number) => {
    const safe = Math.min(Math.max(idx, 0), Math.max(fields.length - 1, 0));
    onChangeSubData({ ...subData, '~cur': String(safe) });
  };

  const levelStatuses = fields.map(f => {
    const spec = specsByKey[f.key];
    return {
      field: f,
      spec,
      done: isLevelDone(spec, f.key, subData, formData[f.key] || '')
    };
  });

  const starsCount = levelStatuses.filter(item => item.done).length;
  const totalLevels = fields.length;
  const progressPct = totalLevels > 0 ? Math.round((starsCount / totalLevels) * 100) : 0;
  const incompleteItems = levelStatuses
    .map((item, idx) => ({ ...item, idx }))
    .filter(item => !item.done);

  const activeField = fields[currentIdx];
  const activeSpec = activeField ? specsByKey[activeField.key] : undefined;
  const activeDone = levelStatuses[currentIdx]?.done ?? false;
  const activeFieldVal = activeField ? formData[activeField.key] || '' : '';
  const activeUsesLegacyOnly = Boolean(
    activeField &&
      activeSpec &&
      !hasGameSubKeys(activeField.key, subData) &&
      activeFieldVal.trim().length > 0
  );

  const handleSubFieldUpdate = (subKey: string, nextVal: string) => {
    if (!activeField || !activeSpec) return;
    const nextSub = { ...subData, [subKey]: nextVal };
    const composed = composeLevelText(activeSpec, activeField.key, nextSub);
    onChangeSubData(nextSub, activeField.key, composed);
  };

  const handleChipClick = (subKey: string, label: string, chipText: string) => {
    const currentVal = (subData[subKey] || '').trim();
    const shouldAppend = APPEND_CHIP_LABEL_REGEX.test(label);
    if (shouldAppend && currentVal.length > 0) {
      const existingParts = currentVal.split(',').map(p => p.trim());
      if (existingParts.includes(chipText)) return;
      handleSubFieldUpdate(subKey, `${currentVal}, ${chipText}`);
    } else {
      handleSubFieldUpdate(subKey, chipText);
    }
  };

  const handleAddSet = () => {
    if (!activeField || !activeSpec) return;
    const currentSets = getLevelSetCount(activeSpec, activeField.key, subData);
    const maxSets = activeSpec.mx || activeSpec.r || 1;
    if (currentSets >= maxSets) return;
    const nextSub = { ...subData, [`${activeField.key}~n`]: String(currentSets + 1) };
    const composed = composeLevelText(activeSpec, activeField.key, nextSub);
    onChangeSubData(nextSub, activeField.key, composed);
  };

  const handleRemoveLastSet = () => {
    if (!activeField || !activeSpec) return;
    const currentSets = getLevelSetCount(activeSpec, activeField.key, subData);
    const minSets = activeSpec.r || 1;
    if (currentSets <= minSets) return;
    const removeIdx = currentSets - 1;
    const nextSub = { ...subData, [`${activeField.key}~n`]: String(currentSets - 1) };
    activeSpec.s.forEach((_, j) => {
      delete nextSub[`${activeField.key}~${removeIdx}~${j}`];
    });
    const composed = composeLevelText(activeSpec, activeField.key, nextSub);
    onChangeSubData(nextSub, activeField.key, composed);
  };

  const renderSubFieldInput = (subKey: string, subSpec: Step4SubFieldSpec) => {
    const [label, placeholder, chips] = subSpec;
    const val = subData[subKey] || '';
    const isFilled = val.trim().length > 0;
    const isAppendMode = APPEND_CHIP_LABEL_REGEX.test(label);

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
          onChange={e => handleSubFieldUpdate(subKey, e.target.value)}
          placeholder={placeholder}
          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm text-slate-900 transition focus:outline-none focus:ring-2 ${
            isFilled
              ? 'bg-emerald-50/45 border-emerald-400 focus:bg-white focus:ring-emerald-500/20'
              : 'bg-slate-50 border-slate-200 focus:bg-white focus:ring-teal-500/20 focus:border-teal-500'
          }`}
        />

        {chips && chips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="text-[11px] font-bold text-slate-400 mr-0.5">
              💡 คำช่วย{isAppendMode ? ' (เลือกเพิ่มได้หลายคำ)' : ' (แตะใส่แล้วแก้ต่อได้)'}:
            </span>
            {chips.map(chip => (
              <button
                key={chip}
                type="button"
                onClick={() => handleChipClick(subKey, label, chip)}
                className="min-h-[34px] px-3 py-1 rounded-full bg-white hover:bg-teal-50 text-slate-700 hover:text-teal-900 border border-slate-200 hover:border-teal-300 text-xs font-semibold transition cursor-pointer shadow-2xs"
              >
                + {chip}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  // ตัวช่วยคำนวณเวลาอัตโนมัติสำหรับด่านแผนถ่ายทอด 10 นาทีของหน่วย 3.1
  const teachPlanCheck = (() => {
    if (unitId !== '3.1' || !activeField || activeField.key !== 'แผนถ่ายทอดให้ทีม10นาที_4ช่วงพร้อมนาทีและวันติดตาม') {
      return null;
    }
    const mins = [0, 1, 2, 3].map(i => parseFirstNumber(subData[`${activeField.key}~${i}~0`] || ''));
    const filledMins = mins.filter((m): m is number => m !== null);
    if (filledMins.length === 0) return null;
    const total = filledMins.reduce((a, b) => a + b, 0);
    const practiceMin = mins[2];
    const overTime = total > 10;
    const practiceTooShort = practiceMin !== null && practiceMin < 5;
    return { total, practiceMin, overTime, practiceTooShort };
  })();

  const hasTitleWarning = activeField?.warnIfStartsWithPersonTitle && PERSON_TITLE_REGEX.test(activeFieldVal);
  const hasBroadWarning = activeField?.warnIfBroadVisionWords && BROAD_VISION_WORDS_REGEX.test(activeFieldVal);
  const hasWhyNotWarning = activeField?.warnIfWhyNotQuestion && WHY_NOT_QUESTION_REGEX.test(activeFieldVal);

  const isMultiSet = Boolean(activeSpec && (activeSpec.fix?.length || activeSpec.r));
  const currentSetCount = activeField && activeSpec ? getLevelSetCount(activeSpec, activeField.key, subData) : 1;
  const minSets = activeSpec?.r || 1;
  const maxSets = activeSpec?.mx || minSets;

  return (
    <div className="space-y-4">
      {/* =====================================================================
          1. แผนที่ภารกิจ (Mission Map)
         ===================================================================== */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-50 via-white to-teal-50/40 border border-slate-200 p-4 sm:p-5 space-y-3.5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 text-amber-300 font-black text-xs sm:text-sm">
              ⭐ {starsCount}/{totalLevels} ด่าน
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-slate-800">
              แผนที่ภารกิจลงมือปฏิบัติ (แตะวงกลมเพื่อสลับด่านได้ทันที)
            </span>
          </div>
          <span className="text-xs font-extrabold text-teal-700">{progressPct}%</span>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2.5 bg-slate-200/80 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-teal-500 to-emerald-500 rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Scrollable Level Circles */}
        <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1 pt-0.5">
          {levelStatuses.map((item, idx) => {
            const isActive = idx === currentIdx;
            const icon = item.spec?.ic || '📝';
            const shortTitle = item.spec?.shortTitle || `ด่าน ${idx + 1}`;
            return (
              <button
                key={item.field.key}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`min-w-[104px] flex-1 px-3 py-2.5 rounded-2xl border-2 text-center transition cursor-pointer flex flex-col items-center justify-center gap-1 relative ${
                  isActive
                    ? 'bg-slate-900 text-white border-slate-900 ring-2 ring-teal-400/50 shadow-sm'
                    : item.done
                    ? 'bg-emerald-50/80 text-emerald-950 border-emerald-400 hover:bg-emerald-100/70'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300 hover:bg-slate-50'
                }`}
              >
                {item.done && (
                  <span
                    className="absolute -top-2 -right-1.5 w-6 h-6 rounded-full bg-amber-400 text-slate-950 text-xs font-black flex items-center justify-center shadow-xs"
                    title="ผ่านด่านนี้แล้ว"
                  >
                    ⭐
                  </span>
                )}
                <span className="text-xl leading-none">{icon}</span>
                <span className={`text-[11px] font-black ${isActive ? 'text-teal-300' : 'text-slate-400'}`}>
                  ด่าน {idx + 1}
                </span>
                <span className="text-xs font-extrabold leading-tight line-clamp-1">
                  {shortTitle}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          2. การ์ดด่านปัจจุบัน (Active Level Card — แสดงทีละ 1 ด่าน)
         ===================================================================== */}
      {activeField && (
        <div className="rounded-3xl bg-white border-2 border-slate-200/90 p-5 sm:p-6 space-y-5 shadow-xs">
          {/* Card Header */}
          <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-slate-100">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xl leading-none">{activeSpec?.ic || '📝'}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-xs font-black">
                  ด่านที่ {currentIdx + 1} จาก {totalLevels}
                </span>
                {activeDone ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-300 text-xs font-black">
                    ⭐ ผ่านด่านนี้แล้ว
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold">
                    เติมให้ครบเพื่อรับ ⭐
                  </span>
                )}
              </div>
              <h5 className="text-sm sm:text-base font-black text-slate-900 leading-snug">
                {activeField.label}
              </h5>
            </div>
          </div>

          {/* Legacy Pre-Game Answer Box (ถ้าเคยพิมพ์ไว้ก่อนมีเกมและยังไม่เริ่มเติมช่องใหม่) */}
          {activeUsesLegacyOnly && (
            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-300 space-y-2">
              <div className="text-xs font-extrabold text-amber-900">
                📝 คำตอบเดิมที่ท่านเคยบันทึกไว้ (นับว่าผ่านด่านแล้ว สามารถแก้ไขตรงนี้ หรือเติมช่องย่อยด้านล่างเพื่อสร้างใหม่ได้)
              </div>
              <textarea
                rows={3}
                value={activeFieldVal}
                onChange={e => onChangeFormData(activeField.key, e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-amber-300 text-xs sm:text-sm text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-amber-400/30"
              />
            </div>
          )}

          {/* Guided Sub-fields OR Fallback single textarea */}
          {activeSpec ? (
            <div className="space-y-4">
              {/* Head fields */}
              {activeSpec.head && activeSpec.head.length > 0 && (
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-3.5">
                  <div className="text-xs font-black text-slate-600 uppercase tracking-wide">
                    ข้อมูลตั้งต้นของด่านนี้
                  </div>
                  {activeSpec.head.map((subSpec, j) =>
                    renderSubFieldInput(`${activeField.key}~h~${j}`, subSpec)
                  )}
                </div>
              )}

              {/* Main Single-set or Multi-set fields */}
              {!isMultiSet ? (
                <div className="space-y-4">
                  {activeSpec.s.map((subSpec, j) =>
                    renderSubFieldInput(`${activeField.key}~0~${j}`, subSpec)
                  )}
                </div>
              ) : (
                <div className="space-y-3.5">
                  {Array.from({ length: currentSetCount }).map((_, setIdx) => {
                    const setTitle = activeSpec.fix
                      ? activeSpec.fix[setIdx]
                      : `${activeSpec.rl || 'ชุดที่'} ${setIdx + 1}`;
                    const setComplete = activeSpec.s.every(
                      (_, j) => (subData[`${activeField.key}~${setIdx}~${j}`] || '').trim().length > 0
                    );
                    const isOptionalExtra = !activeSpec.fix && setIdx >= minSets;

                    return (
                      <div
                        key={setIdx}
                        className={`p-4 rounded-2xl border space-y-3 transition ${
                          setComplete
                            ? 'bg-emerald-50/30 border-emerald-300'
                            : 'bg-slate-50/60 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-6 h-6 rounded-full text-xs font-black flex items-center justify-center ${
                                setComplete ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-white'
                              }`}
                            >
                              {setComplete ? '✓' : setIdx + 1}
                            </span>
                            <span className="text-xs sm:text-sm font-black text-slate-900">
                              {setTitle}
                            </span>
                            {isOptionalExtra && (
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">
                                ชุดเพิ่มเติม
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {activeSpec.s.map((subSpec, j) =>
                            renderSubFieldInput(`${activeField.key}~${setIdx}~${j}`, subSpec)
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* Add / Remove repeatable sets */}
                  {!activeSpec.fix && maxSets > minSets && (
                    <div className="flex flex-wrap items-center gap-2">
                      {currentSetCount < maxSets && (
                        <button
                          type="button"
                          onClick={handleAddSet}
                          className="min-h-[38px] px-4 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-300 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition"
                        >
                          <Plus className="w-4 h-4" />
                          <span>เพิ่ม{activeSpec.rl || 'ชุด'} (สูงสุด {maxSets})</span>
                        </button>
                      )}
                      {currentSetCount > minSets && (
                        <button
                          type="button"
                          onClick={handleRemoveLastSet}
                          className="min-h-[38px] px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>ลบชุดล่าสุด</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Tail fields */}
              {activeSpec.tail && activeSpec.tail.length > 0 && (
                <div className="p-4 rounded-2xl bg-sky-50/50 border border-sky-200/80 space-y-3.5">
                  <div className="text-xs font-black text-sky-900 uppercase tracking-wide">
                    สรุปปิดท้าย / การติดตามผล
                  </div>
                  {activeSpec.tail.map((subSpec, j) =>
                    renderSubFieldInput(`${activeField.key}~t~${j}`, subSpec)
                  )}
                </div>
              )}

              {/* Unit 3.1 10-minute teaching plan validator */}
              {teachPlanCheck && (
                <div
                  className={`p-3.5 rounded-2xl border text-xs font-bold flex flex-wrap items-center gap-2 ${
                    teachPlanCheck.overTime || teachPlanCheck.practiceTooShort
                      ? 'bg-amber-50 border-amber-300 text-amber-900'
                      : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  }`}
                >
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>เวลารวมแผนถ่ายทอดตอนนี้: {teachPlanCheck.total} / 10 นาที</span>
                  {teachPlanCheck.overTime && (
                    <span>• ⚠️ เกิน 10 นาที แนะนำให้ปรับเวลารวมไม่เกิน 10 นาที</span>
                  )}
                  {teachPlanCheck.practiceTooShort && (
                    <span>• ⚠️ ช่วงที่ 3 (ครูลงมือทำเอง) ควรได้อย่างน้อย 5 นาที</span>
                  )}
                  {!teachPlanCheck.overTime && !teachPlanCheck.practiceTooShort && teachPlanCheck.total > 0 && (
                    <span>• ✓ สัดส่วนเวลาเหมาะกับแผนถ่ายทอด 10 นาทีแล้ว</span>
                  )}
                </div>
              )}

              {/* Real-time Warnings (preserved from original form) */}
              {hasTitleWarning && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs font-bold text-amber-800 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>PDPA: พบคำนำหน้าชื่อบุคคล กรุณาใช้ “บทบาท” หรือ “รหัส” แทนชื่อจริง</span>
                </div>
              )}
              {hasBroadWarning && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs font-bold text-amber-800 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>พบคำขวัญกว้าง (“เป็นเลิศ/ก้าวไกล/ชั้นนำ/สู่สากล”) แนะนำให้ระบุสิ่งที่นักเรียนทำได้จริง</span>
                </div>
              )}
              {hasWhyNotWarning && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs font-bold text-amber-800 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>พบคำถามขึ้นต้น “ทำไมไม่...” แนะนำให้ใช้คำถามเปิด เช่น “เกิดอะไรขึ้นบ้าง / ครูเห็นอะไรในนักเรียน”</span>
                </div>
              )}

              {/* Live Composed Text Preview */}
              <div className="p-4 rounded-2xl bg-slate-900 text-slate-100 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-teal-300">
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" /> ข้อความรวมของด่านนี้ (ส่งต่อไปตรวจรูบริกและขั้นที่ 5 อัตโนมัติ)
                  </span>
                </div>
                <pre className="text-xs sm:text-sm font-sans whitespace-pre-wrap leading-relaxed text-slate-100/95">
                  {activeFieldVal.trim() || '— เมื่อท่านเติมช่องด้านบน ระบบจะประกอบเป็นข้อความสมบูรณ์ให้ตรงนี้โดยอัตโนมัติ —'}
                </pre>
              </div>
            </div>
          ) : (
            /* Fallback single textarea for fields without game spec */
            <div className="space-y-2">
              <textarea
                rows={activeField.rows || 4}
                value={activeFieldVal}
                onChange={e => onChangeFormData(activeField.key, e.target.value)}
                placeholder={activeField.placeholder}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 text-xs sm:text-sm text-slate-900 leading-relaxed"
              />
            </div>
          )}

          {/* Prev / Next Level Buttons */}
          <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx(currentIdx - 1)}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 cursor-pointer transition"
            >
              <ChevronLeft className="w-4 h-4" /> ด่านก่อนหน้า
            </button>

            <span className="text-xs font-bold text-slate-400">
              ด่าน {currentIdx + 1} / {totalLevels}
            </span>

            <button
              type="button"
              disabled={currentIdx >= totalLevels - 1}
              onClick={() => setCurrentIdx(currentIdx + 1)}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-white font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 cursor-pointer transition"
            >
              ด่านถัดไป <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          3. แถบสถานะภารกิจ (เหลืออีกกี่ด่าน / 🏆 ผ่านครบทุกด่านแล้ว)
         ===================================================================== */}
      {starsCount === totalLevels ? (
        <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-300 text-emerald-900 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-black">🏆 ผ่านครบทุกด่านแล้ว! ({starsCount}/{totalLevels} ⭐)</div>
              <div className="text-xs font-semibold text-emerald-800">
                ข้อความทุกช่องถูกรวมเรียบร้อย กดปุ่ม “บันทึกร่าง” ด้านล่างเพื่อเปิดเหตุการณ์แทรกได้เลยครับ
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-700">
            <Sparkles className="w-4 h-4 text-amber-500" />
            เหลืออีก {incompleteItems.length} ด่าน:
          </span>
          {incompleteItems.map(item => (
            <button
              key={item.field.key}
              type="button"
              onClick={() => setCurrentIdx(item.idx)}
              className="min-h-[34px] px-3 py-1 rounded-full bg-white hover:bg-amber-50 text-slate-700 hover:text-amber-900 border border-slate-200 hover:border-amber-300 font-bold cursor-pointer transition"
            >
              {item.spec?.ic || '📝'} ด่าน {item.idx + 1}: {item.spec?.shortTitle || item.field.key}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
