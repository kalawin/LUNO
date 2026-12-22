import React, { useState } from 'react';
import {
  M4_2_CALENDAR_SLOTS,
  M4_2_CAUSE_OPTIONS,
  M4_2_KPI_OPTIONS,
  M4_2_PLAN_CARDS,
  M4_2_TEACHER_CASES,
  type M4CalendarSlotId,
  type M4CauseOption,
  type M4Unit42State,
  composeUnit42RubricFormData,
  createInitialM42State,
  loadM4Storage,
  saveM4Storage
} from '../data/module4GameData';
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  CheckCircle2,
  XCircle,
  CheckSquare,
  Square
} from 'lucide-react';

interface Module4Unit42GameProps {
  userKey: string;
  onSyncToParent: (
    formData: Record<string, string>,
    injectedReply: string,
    isCompleted: boolean
  ) => void;
}

export const Module4Unit42Game: React.FC<Module4Unit42GameProps> = ({
  userKey,
  onSyncToParent
}) => {
  const [st, setSt] = useState<M4Unit42State>(() => loadM4Storage(userKey).u42);
  const [dragCardId, setDragCardId] = useState<string | null>(null);

  const persist = (nextU42: M4Unit42State) => {
    setSt(nextU42);
    const root = loadM4Storage(userKey);
    saveM4Storage({ ...root, u42: nextU42 }, userKey);
    const { formData, injectedReply } = composeUnit42RubricFormData(nextU42);
    const allKpiOk =
      nextU42.kpiShow &&
      M4_2_KPI_OPTIONS.every(opt => Boolean(nextU42.kpi[opt.id]) === opt.shouldCheck);
    onSyncToParent(formData, injectedReply, allKpiOk);
  };

  // เงื่อนไขผ่านแต่ละขั้น
  const step1Done = M4_2_TEACHER_CASES.every(t => st.ans[t.id] === t.correctCause);
  const placedCount = M4_2_PLAN_CARDS.filter(c => Boolean(st.place[c.id])).length;
  const allCardsPlaced = placedCount === M4_2_PLAN_CARDS.length;
  const wrongPlacedCount = M4_2_PLAN_CARDS.filter(
    c => st.place[c.id] && st.place[c.id] !== c.correctSlot
  ).length;
  const step2Done = st.checked && allCardsPlaced && wrongPlacedCount === 0;
  const allKpiCorrect = M4_2_KPI_OPTIONS.every(
    opt => Boolean(st.kpi[opt.id]) === opt.shouldCheck
  );
  const step3Done = st.kpiShow && allKpiCorrect;

  const handleChooseCause = (teacherId: string, cause: M4CauseOption) => {
    persist({
      ...st,
      ans: { ...st.ans, [teacherId]: cause }
    });
  };

  const handlePlaceCard = (cardId: string, slot: M4CalendarSlotId | null) => {
    const nextPlace = { ...st.place };
    if (slot === null) {
      delete nextPlace[cardId];
    } else {
      nextPlace[cardId] = slot;
    }
    persist({
      ...st,
      place: nextPlace,
      sel: null,
      checked: false
    });
  };

  const handleClearBoard = () => {
    persist({
      ...st,
      place: {},
      sel: null,
      checked: false
    });
  };

  const handleCheckBoard = () => {
    if (!allCardsPlaced) return;
    persist({ ...st, checked: true, sel: null });
  };

  const handleToggleKpi = (kpiId: string) => {
    persist({
      ...st,
      kpi: { ...st.kpi, [kpiId]: !st.kpi[kpiId] },
      kpiShow: false
    });
  };

  const handleCheckKpi = () => {
    persist({ ...st, kpiShow: true });
  };

  const handleResetUnit = () => {
    persist(createInitialM42State());
  };

  const handleKeyActivate = (e: React.KeyboardEvent, fn: () => void) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fn();
    }
  };

  const trayCards = M4_2_PLAN_CARDS.filter(c => !st.place[c.id]);

  const stepButtons: { num: 1 | 2 | 3; label: string; done: boolean; unlocked: boolean }[] = [
    { num: 1, label: '1. ฟังเสียงครู 3 คน', done: step1Done, unlocked: true },
    { num: 2, label: '2. ลากวาง 3 เดือน', done: step2Done, unlocked: step1Done },
    { num: 3, label: '3. เลือกตัวชี้วัด', done: step3Done, unlocked: step2Done }
  ];

  const renderPlanCard = (cardId: string) => {
    const card = M4_2_PLAN_CARDS.find(c => c.id === cardId);
    if (!card) return null;
    const isSelected = st.sel === card.id;
    const placedSlot = st.place[card.id];
    const isCorrect = st.checked && placedSlot === card.correctSlot;
    const isWrong = st.checked && Boolean(placedSlot) && placedSlot !== card.correctSlot;

    return (
      <div
        key={card.id}
        role="button"
        tabIndex={0}
        draggable
        onDragStart={() => setDragCardId(card.id)}
        onDragEnd={() => setDragCardId(null)}
        onClick={e => {
          e.stopPropagation();
          persist({ ...st, sel: isSelected ? null : card.id });
        }}
        onKeyDown={e =>
          handleKeyActivate(e, () => persist({ ...st, sel: isSelected ? null : card.id }))
        }
        className={`min-h-[44px] p-3 rounded-[14px] border-2 text-xs sm:text-sm font-bold transition cursor-grab active:cursor-grabbing select-none space-y-1 ${
          isSelected
            ? 'bg-purple-50 text-purple-950 border-purple-500 ring-2 ring-purple-400/40'
            : isCorrect
            ? 'bg-emerald-50 text-emerald-950 border-emerald-500'
            : isWrong
            ? 'bg-rose-50 text-rose-950 border-[#e11d48]'
            : 'bg-white text-[#0f172a] border-slate-200 hover:border-[#0d9488]'
        }`}
      >
        <div>{card.text}</div>
        {isCorrect && (
          <div className="text-xs font-extrabold text-emerald-700">✓ {card.explanation}</div>
        )}
        {isWrong && (
          <div className="text-xs font-extrabold text-[#e11d48]">
            ✗ ยังไม่เหมาะกับช่องนี้ (แตะการ์ดนี้แล้วแตะช่องใหม่เพื่อย้าย)
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* แถบขั้น 3 ปุ่มด้านบน */}
      <div className="p-3.5 rounded-[20px] bg-[#edf5f7] border border-teal-200/80 grid grid-cols-3 gap-2">
        {stepButtons.map(b => {
          const isCurrent = st.step === b.num;
          return (
            <button
              key={b.num}
              type="button"
              disabled={!b.unlocked}
              onClick={() => persist({ ...st, step: b.num })}
              className={`min-h-[44px] px-3 py-2 rounded-[14px] border-2 text-xs sm:text-sm font-extrabold transition flex items-center justify-center gap-1.5 ${
                !b.unlocked
                  ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                  : isCurrent
                  ? 'bg-[#0f172a] text-white border-[#0f172a] cursor-pointer shadow-xs'
                  : b.done
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-400 hover:bg-emerald-100/70 cursor-pointer'
                  : 'bg-white text-[#0f172a] border-slate-200 hover:border-[#0d9488] cursor-pointer'
              }`}
            >
              {b.done && <span className="text-emerald-600 font-black">✓</span>}
              <span>{b.label}</span>
            </button>
          );
        })}
      </div>

      {/* ==================== ขั้นที่ 1: แบบ B สถานการณ์เลือกทาง ==================== */}
      {st.step === 1 && (
        <div className="p-5 sm:p-6 rounded-[20px] bg-white border-2 border-slate-200/90 shadow-xs space-y-5 animate-fade-in">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-teal-50 text-[#0d9488] border border-teal-200 text-xs font-black">
              แบบ B: สถานการณ์เลือกทาง
            </span>
            <h5 className="text-base sm:text-lg font-black text-[#0f172a] pt-1">
              ครู 3 คนพูดแบบนี้ สาเหตุหลักคืออะไร?
            </h5>
            <p className="text-xs sm:text-sm text-slate-600">
              เลือกสาเหตุหลักให้ตรงกับคำพูดของครูแต่ละคน (หากยังไม่ใช่สามารถเลือกใหม่ได้ทันที)
            </p>
          </div>

          <div className="space-y-4">
            {M4_2_TEACHER_CASES.map(t => {
              const picked = st.ans[t.id];
              const isCorrect = picked === t.correctCause;
              const isWrong = Boolean(picked) && !isCorrect;

              return (
                <div
                  key={t.id}
                  className={`p-4 rounded-[18px] border-2 space-y-3 transition ${
                    isCorrect
                      ? 'bg-emerald-50/60 border-emerald-400'
                      : isWrong
                      ? 'bg-rose-50/40 border-rose-300'
                      : 'bg-[#edf5f7]/60 border-slate-200'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-2xl shrink-0">
                      {t.icon}
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-xs sm:text-sm font-black text-[#0f172a]">{t.name}</div>
                      <div className="text-sm sm:text-base font-bold text-slate-800">{t.quote}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {M4_2_CAUSE_OPTIONS.map(cause => {
                      const active = picked === cause;
                      const activeCorrect = active && cause === t.correctCause;
                      const activeWrong = active && cause !== t.correctCause;
                      return (
                        <button
                          key={cause}
                          type="button"
                          onClick={() => handleChooseCause(t.id, cause)}
                          className={`min-h-[44px] px-3 py-2 rounded-[14px] text-xs sm:text-sm font-extrabold border-2 transition cursor-pointer ${
                            activeCorrect
                              ? 'bg-[#0d9488] text-white border-[#0d9488]'
                              : activeWrong
                              ? 'bg-[#e11d48] text-white border-[#e11d48]'
                              : 'bg-white hover:bg-teal-50 text-[#0f172a] border-slate-200 hover:border-[#0d9488]'
                          }`}
                        >
                          {cause}
                        </button>
                      );
                    })}
                  </div>

                  {isCorrect && (
                    <div className="p-3 rounded-xl bg-emerald-100/80 text-emerald-950 text-xs sm:text-sm font-bold flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      <span>
                        <strong>✓ ใช่ค่ะ</strong> — {t.explanation}
                      </span>
                    </div>
                  )}
                  {isWrong && (
                    <div className="p-3 rounded-xl bg-rose-100/80 text-[#e11d48] text-xs sm:text-sm font-bold flex items-start gap-2">
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>ยังไม่ใช่ค่ะ ลองฟังคำพูดของครูอีกครั้ง แล้วเลือกใหม่</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex justify-end pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={!step1Done}
              onClick={() => persist({ ...st, step: 2 })}
              className="min-h-[44px] px-5 py-2.5 rounded-[16px] bg-[#0d9488] hover:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed transition"
            >
              <span>ถัดไป: ลากกิจกรรมลงปฏิทิน 3 เดือน</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==================== ขั้นที่ 2: แบบ E กระดานลากวางปฏิทิน 3 เดือน ==================== */}
      {st.step === 2 && (
        <div className="p-5 sm:p-6 rounded-[20px] bg-white border-2 border-slate-200/90 shadow-xs space-y-5 animate-fade-in">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-teal-50 text-[#0d9488] border border-teal-200 text-xs font-black">
                แบบ E: กระดานลากวาง
              </span>
              <h5 className="text-base sm:text-lg font-black text-[#0f172a] pt-1">
                ลากกิจกรรมลงปฏิทิน 3 เดือน (วางครบ {placedCount}/{M4_2_PLAN_CARDS.length} ใบ)
              </h5>
              <p className="text-xs sm:text-sm text-slate-600">
                ลากการ์ดไปวางในช่อง หรือบนมือถือ: <strong>แตะการ์ด (กรอบม่วง)</strong> แล้วแตะช่องปลายทาง (แตะถาดเพื่อนำกลับ)
              </p>
            </div>
            <button
              type="button"
              onClick={handleClearBoard}
              className="min-h-[44px] px-3.5 py-2 rounded-[14px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> ล้างกระดาน
            </button>
          </div>

          {/* ถาดการ์ดด้านบน */}
          <div
            role="button"
            tabIndex={0}
            onDragOver={e => e.preventDefault()}
            onDrop={() => {
              if (dragCardId) handlePlaceCard(dragCardId, null);
              setDragCardId(null);
            }}
            onClick={() => {
              if (st.sel) handlePlaceCard(st.sel, null);
            }}
            onKeyDown={e =>
              handleKeyActivate(e, () => {
                if (st.sel) handlePlaceCard(st.sel, null);
              })
            }
            className={`p-4 rounded-[18px] border-2 border-dashed space-y-2.5 transition ${
              st.sel ? 'bg-purple-50/40 border-purple-400 cursor-pointer' : 'bg-[#edf5f7] border-slate-300'
            }`}
          >
            <div className="text-xs font-black text-slate-600 flex items-center justify-between">
              <span>📦 ถาดการ์ดกิจกรรม ({trayCards.length} ใบที่รอวาง)</span>
              {st.sel && (
                <span className="text-purple-700">แตะพื้นที่ถาดเพื่อนำการ์ดที่เลือกกลับมา</span>
              )}
            </div>
            {trayCards.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {trayCards.map(c => renderPlanCard(c.id))}
              </div>
            ) : (
              <div className="text-xs font-bold text-emerald-700 py-2 text-center">
                ✓ วางการ์ดครบทุกใบแล้ว! กดปุ่ม “ตรวจแผน” ด้านล่างได้เลยครับ
              </div>
            )}
          </div>

          {/* 4 ช่องวาง: เดือนที่ 1 / เดือนที่ 2 / เดือนที่ 3 / 🚫 ไม่ใช้ */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {M4_2_CALENDAR_SLOTS.map(slot => {
              const slotCards = M4_2_PLAN_CARDS.filter(c => st.place[c.id] === slot.id);
              return (
                <div
                  key={slot.id}
                  role="button"
                  tabIndex={0}
                  onDragOver={e => e.preventDefault()}
                  onDrop={() => {
                    if (dragCardId) handlePlaceCard(dragCardId, slot.id);
                    setDragCardId(null);
                  }}
                  onClick={() => {
                    if (st.sel) handlePlaceCard(st.sel, slot.id);
                  }}
                  onKeyDown={e =>
                    handleKeyActivate(e, () => {
                      if (st.sel) handlePlaceCard(st.sel, slot.id);
                    })
                  }
                  className={`min-h-[170px] p-3.5 rounded-[18px] border-2 flex flex-col gap-2.5 transition ${
                    slot.isReject
                      ? 'bg-rose-50/50 border-rose-300'
                      : 'bg-slate-50/80 border-slate-200'
                  } ${
                    st.sel
                      ? 'ring-2 ring-purple-300 hover:border-purple-500 cursor-pointer'
                      : ''
                  }`}
                >
                  <div
                    className={`text-xs sm:text-sm font-black pb-2 border-b ${
                      slot.isReject
                        ? 'text-[#e11d48] border-rose-200'
                        : 'text-[#0d9488] border-slate-200'
                    }`}
                  >
                    {slot.label} ({slotCards.length})
                  </div>
                  <div className="space-y-2 flex-1">
                    {slotCards.map(c => renderPlanCard(c.id))}
                    {slotCards.length === 0 && (
                      <div className="text-xs text-slate-400 text-center py-6">
                        {st.sel ? 'แตะที่นี่เพื่อวางการ์ด' : 'ลากหรือแตะการ์ดมาวางที่นี่'}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* ปุ่มตรวจแผน + ผลตรวจ */}
          <button
            type="button"
            disabled={!allCardsPlaced}
            onClick={handleCheckBoard}
            className="w-full min-h-[46px] px-5 py-2.5 rounded-[16px] bg-[#0f172a] hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white font-black text-sm cursor-pointer disabled:cursor-not-allowed transition"
          >
            ตรวจแผน ({placedCount}/{M4_2_PLAN_CARDS.length} ใบ)
          </button>

          {st.checked && wrongPlacedCount > 0 && (
            <div className="p-4 rounded-[16px] bg-rose-50 border-2 border-[#e11d48]/50 text-[#e11d48] text-xs sm:text-sm font-extrabold">
              ⚠️ มี {wrongPlacedCount} การ์ดที่ยังไม่อยู่ในช่องที่เหมาะ แตะการ์ดเพื่อย้ายได้
            </div>
          )}

          {step2Done && (
            <div className="p-4 rounded-[16px] bg-emerald-50 border-2 border-emerald-400 text-emerald-950 text-xs sm:text-sm font-black animate-fade-in">
              🗓 แผน 3 เดือนลงตัว! เริ่มจากลดงานและ quick win → ให้เพื่อนครูเล่าผล → ชมผลงาน
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => persist({ ...st, step: 1 })}
              className="min-h-[44px] px-4 py-2 rounded-[16px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> กลับ
            </button>
            <button
              type="button"
              disabled={!step2Done}
              onClick={() => persist({ ...st, step: 3 })}
              className="min-h-[44px] px-5 py-2.5 rounded-[16px] bg-[#0d9488] hover:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed transition"
            >
              <span>ถัดไป: เลือกตัวชี้วัดที่วัดได้จริง</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==================== ขั้นที่ 3: แบบ G เช็กลิสต์ตัวชี้วัด ==================== */}
      {st.step === 3 && (
        <div className="p-5 sm:p-6 rounded-[20px] bg-white border-2 border-slate-200/90 shadow-xs space-y-5 animate-fade-in">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-teal-50 text-[#0d9488] border border-teal-200 text-xs font-black">
              แบบ G: เช็กลิสต์
            </span>
            <h5 className="text-base sm:text-lg font-black text-[#0f172a] pt-1">
              ติ๊กเฉพาะตัวชี้วัดที่วัดได้จริง
            </h5>
            <p className="text-xs sm:text-sm text-slate-600">
              เลือกตัวชี้วัดที่สะท้อนพฤติกรรมการใช้จริงและวัดความมั่นใจก่อน–หลังได้ แล้วกด “ตรวจ”
            </p>
          </div>

          <div className="space-y-2.5">
            {M4_2_KPI_OPTIONS.map(opt => {
              const checked = Boolean(st.kpi[opt.id]);
              const isMatch = st.kpiShow && checked === opt.shouldCheck;
              const isMismatch = st.kpiShow && checked !== opt.shouldCheck;

              return (
                <div
                  key={opt.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleToggleKpi(opt.id)}
                  onKeyDown={e => handleKeyActivate(e, () => handleToggleKpi(opt.id))}
                  className={`min-h-[48px] p-4 rounded-[16px] border-2 flex items-center gap-3 transition cursor-pointer select-none ${
                    isMatch
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                      : isMismatch
                      ? 'bg-rose-50 border-[#e11d48] text-rose-950'
                      : checked
                      ? 'bg-teal-50/70 border-[#0d9488] text-[#0f172a]'
                      : 'bg-slate-50 border-slate-200 hover:border-[#0d9488] text-[#0f172a]'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="w-5 h-5 text-[#0d9488] shrink-0" />
                  ) : (
                    <Square className="w-5 h-5 text-slate-400 shrink-0" />
                  )}
                  <span className="text-xs sm:text-sm font-bold leading-relaxed flex-1">
                    {opt.text}
                  </span>
                  {st.kpiShow && (
                    <span
                      className={`text-xs font-black px-2.5 py-0.5 rounded-full shrink-0 ${
                        isMatch ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-[#e11d48]'
                      }`}
                    >
                      {isMatch ? '✓ ตรงเกณฑ์' : '✗ ยังไม่ตรง'}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleCheckKpi}
            className="w-full min-h-[46px] px-5 py-2.5 rounded-[16px] bg-[#0f172a] hover:bg-slate-800 text-white font-black text-sm cursor-pointer transition"
          >
            ตรวจตัวชี้วัด
          </button>

          {st.kpiShow && !allKpiCorrect && (
            <div className="p-4 rounded-[16px] bg-rose-50 border-2 border-[#e11d48]/50 text-[#e11d48] text-xs sm:text-sm font-extrabold">
              ⚠️ “มีความสุข” วัดไม่ได้ • “จัดอบรมครบ” เป็นงานของผู้บริหาร ไม่ใช่สิ่งที่ครูทำ (ลองปรับติ๊กแล้วกดตรวจใหม่ครับ)
            </div>
          )}

          {step3Done && (
            <div className="p-5 rounded-[18px] bg-emerald-50 border-2 border-emerald-400 text-emerald-950 space-y-2 animate-fade-in">
              <div className="text-base font-black">
                📏 ถูกต้อง! ตัวชี้วัดของท่านนับได้และวัดก่อน–หลังได้
              </div>
              <p className="text-xs sm:text-sm font-semibold text-emerald-900 m-0">
                ระบบบันทึกข้อมูลการวิเคราะห์ครู แผนปฏิทิน 3 เดือน และตัวชี้วัดเข้าขั้นที่ 5 ให้อัตโนมัติแล้วครับ
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleResetUnit}
                  className="min-h-[44px] px-4 py-2 rounded-[14px] bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" /> เริ่มใหม่
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => persist({ ...st, step: 2 })}
              className="min-h-[44px] px-4 py-2 rounded-[16px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> กลับ
            </button>
            <span className="text-xs font-bold text-slate-500">
              {step3Done ? 'พร้อมไปขั้นที่ 5 ส่งงานด้านล่าง ✓' : 'กดตรวจตัวชี้วัดให้ถูกต้องครบทุกข้อ'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
