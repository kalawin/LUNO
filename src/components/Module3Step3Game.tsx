import React, { useState } from 'react';
import {
  MODULE3_DATA,
  type M3StoredData,
  loadM3Storage,
  saveM3Storage
} from '../data/module3GameData';
import {
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  Trophy,
  CheckCircle2,
  Search
} from 'lucide-react';

interface Module3Step3GameProps {
  unitId: '3.1' | '3.2';
  userKey: string;
  onProgressChange?: (tipsCount: number, flawsCount: number) => void;
  onGoToStep4: () => void;
  onBackToStep2: () => void;
}

export const Module3Step3Game: React.FC<Module3Step3GameProps> = ({
  unitId,
  userKey,
  onProgressChange,
  onGoToStep4,
  onBackToStep2
}) => {
  const config = MODULE3_DATA[unitId];
  const [stored, setStored] = useState<M3StoredData>(() => loadM3Storage(userKey));
  // 0..3 = ด่าน 1..4, 4 = ด่านจับผิด 🔍
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const tipKey = (stageId: string) => `${unitId}|tip|${stageId}`;
  const flawKey = (flawId: string) => `${unitId}|flaw|${flawId}`;

  const openedTipsCount = config.stages.filter(s => stored.tipsOpened[tipKey(s.id)]).length;
  const foundFlawsCount = config.flawCards.filter(f => stored.flawsFound[flawKey(f.id)]).length;
  const allFlawsFound = foundFlawsCount === config.flawCards.length;
  const progressPct = Math.round((openedTipsCount / config.stages.length) * 100);

  const persistUpdate = (next: M3StoredData) => {
    setStored(next);
    saveM3Storage(next, userKey);
    const nextTips = config.stages.filter(s => next.tipsOpened[tipKey(s.id)]).length;
    const nextFlaws = config.flawCards.filter(f => next.flawsFound[flawKey(f.id)]).length;
    onProgressChange?.(nextTips, nextFlaws);
  };

  const handleOpenTip = (stageId: string) => {
    const k = tipKey(stageId);
    if (stored.tipsOpened[k]) return;
    persistUpdate({
      ...stored,
      tipsOpened: { ...stored.tipsOpened, [k]: true }
    });
  };

  const handleRevealFlaw = (flawId: string) => {
    const k = flawKey(flawId);
    if (stored.flawsFound[k]) return;
    persistUpdate({
      ...stored,
      flawsFound: { ...stored.flawsFound, [k]: true }
    });
  };

  const isFlawStage = activeIndex === config.stages.length;
  const currentStage = !isFlawStage ? config.stages[activeIndex] : null;
  const isCurrentTipOpened = currentStage ? Boolean(stored.tipsOpened[tipKey(currentStage.id)]) : false;

  return (
    <div className="space-y-4">
      {/* 1. แถบแผนที่ด่าน (4 ด่าน + เส้นเชื่อม + วงกลม 🔍 จับผิด) */}
      <div className="p-4 sm:p-5 rounded-[20px] bg-[#edf5f7] border border-teal-200/80 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-xs sm:text-sm font-black">
              ⭐ {openedTipsCount}/{config.stages.length} ด่านตัวอย่าง
            </span>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white text-slate-700 border border-slate-200 text-xs font-bold">
              🔍 จับผิด {foundFlawsCount}/{config.flawCards.length}
            </span>
          </div>
          <span className="text-xs font-extrabold text-[#0d9488]">
            ความคืบหน้าตัวอย่าง {progressPct}%
          </span>
        </div>

        {/* แถบความก้าวหน้า */}
        <div className="w-full h-2.5 rounded-full bg-white/90 border border-teal-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#14b8a6] to-[#0d9488] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* วงกลมไอคอน 4 ด่าน + เส้นเชื่อม + 🔍 จับผิด (เลื่อนซ้ายขวาได้บนมือถือ) */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1.5 pt-1">
          {config.stages.map((st, idx) => {
            const done = Boolean(stored.tipsOpened[tipKey(st.id)]);
            const isCurrent = activeIndex === idx;
            return (
              <React.Fragment key={st.id}>
                <button
                  type="button"
                  onClick={() => setActiveIndex(idx)}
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
                <div
                  className={`h-0.5 w-4 sm:w-6 shrink-0 rounded-full ${
                    done ? 'bg-[#14b8a6]' : 'bg-slate-300'
                  }`}
                />
              </React.Fragment>
            );
          })}

          {/* วงกลม 🔍 จับผิด */}
          <button
            type="button"
            onClick={() => setActiveIndex(config.stages.length)}
            className={`shrink-0 min-h-[44px] px-3 py-2 rounded-[16px] border-2 flex items-center gap-2 transition cursor-pointer ${
              isFlawStage
                ? 'bg-[#0f172a] text-white border-[#0f172a] shadow-sm'
                : allFlawsFound
                ? 'bg-amber-50 text-amber-950 border-amber-400 hover:bg-amber-100/70'
                : 'bg-white text-[#0f172a] border-slate-200 hover:border-amber-400'
            }`}
          >
            <span
              className={`w-9 h-9 rounded-full flex items-center justify-center text-lg shrink-0 ${
                isFlawStage
                  ? 'bg-amber-400/25'
                  : allFlawsFound
                  ? 'bg-amber-200/80'
                  : 'bg-amber-50'
              }`}
            >
              🔍
            </span>
            <div className="text-left min-w-0">
              <div className="text-[11px] font-black flex items-center gap-1">
                <span>จับผิด</span>
                {allFlawsFound && <span>🏆</span>}
              </div>
              <div
                className={`text-xs font-bold whitespace-nowrap ${
                  isFlawStage ? 'text-amber-300' : 'text-slate-600'
                }`}
              >
                {foundFlawsCount}/{config.flawCards.length} จุด
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* 2. เนื้อหาทีละด่าน (ด่านตัวอย่าง 1–4 หรือ ด่านจับผิด 🔍) */}
      {!isFlawStage && currentStage ? (
        <div className="p-5 sm:p-6 rounded-[20px] bg-white border-2 border-slate-200/90 shadow-xs space-y-5 animate-fade-in">
          <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-teal-50 text-[#0d9488] border border-teal-200 text-xs font-black">
                  {currentStage.icon} ด่าน {currentStage.num}: {currentStage.title}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-50 text-sky-800 border border-sky-200 text-xs font-extrabold">
                  🔗 ตรงกับด่าน {currentStage.num} ในขั้นที่ 4
                </span>
              </div>
              <div className="text-xs font-bold text-slate-500 pt-0.5">
                {currentStage.exampleHeader}
              </div>
            </div>
            {isCurrentTipOpened && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black">
                ⭐ ได้ดาวแล้ว
              </span>
            )}
          </div>

          {/* กล่องตัวอย่างสมมติสีเขียวอ่อน (อ่านอย่างเดียว หน้าตาเหมือนช่องในขั้นที่ 4) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentStage.exampleRows.map((row, idx) => (
              <div
                key={idx}
                className={`p-3.5 rounded-[16px] bg-emerald-50/75 border border-emerald-300/80 space-y-1 ${
                  currentStage.exampleRows.length % 2 === 1 && idx === currentStage.exampleRows.length - 1
                    ? 'sm:col-span-2'
                    : ''
                }`}
              >
                <div className="text-xs font-extrabold text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{row.label}</span>
                </div>
                <div className="text-xs sm:text-sm font-semibold text-[#0f172a] leading-relaxed bg-white/80 rounded-xl px-3 py-2 border border-emerald-200/70">
                  {row.value}
                </div>
              </div>
            ))}
          </div>

          {/* ปุ่ม 💡 เปิดเคล็ดลับ -> แสดงคำอธิบายและได้ ⭐ */}
          {!isCurrentTipOpened ? (
            <button
              type="button"
              onClick={() => handleOpenTip(currentStage.id)}
              className="w-full min-h-[46px] px-4 py-3 rounded-[16px] bg-amber-50 hover:bg-amber-100 border-2 border-amber-300 text-amber-950 font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition shadow-2xs"
            >
              <Lightbulb className="w-4 h-4 text-[#f59e0b]" />
              <span>💡 เปิดเคล็ดลับด่าน {currentStage.num} (รับ ⭐)</span>
            </button>
          ) : (
            <div className="p-4 rounded-[16px] bg-amber-50/90 border-2 border-[#f59e0b]/60 text-[#0f172a] space-y-1 animate-fade-in">
              <div className="text-xs font-black text-amber-900 flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4 text-[#f59e0b]" />
                <span>💡 เคล็ดลับด่าน {currentStage.num} (ได้รับ ⭐ แล้ว!)</span>
              </div>
              <p className="text-xs sm:text-sm font-bold text-slate-800 leading-relaxed m-0">
                {currentStage.tip}
              </p>
            </div>
          )}

          {/* ปุ่ม ‹ ด่านก่อนหน้า / ด่านถัดไป › หรือ ไปด่านจับผิด 🔍 */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => (activeIndex === 0 ? onBackToStep2() : setActiveIndex(activeIndex - 1))}
              className="min-h-[44px] px-4 py-2 rounded-[16px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 cursor-pointer transition"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>{activeIndex === 0 ? 'กลับขั้นที่ 2' : 'ด่านก่อนหน้า'}</span>
            </button>

            {activeIndex < config.stages.length - 1 ? (
              <button
                type="button"
                onClick={() => setActiveIndex(activeIndex + 1)}
                className="min-h-[44px] px-5 py-2 rounded-[16px] bg-[#0d9488] hover:bg-teal-700 text-white font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 cursor-pointer transition shadow-xs"
              >
                <span>ด่านถัดไป</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveIndex(config.stages.length)}
                className="min-h-[44px] px-5 py-2 rounded-[16px] bg-[#f59e0b] hover:bg-amber-600 text-white font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer transition shadow-xs"
              >
                <Search className="w-4 h-4" />
                <span>ไปด่านจับผิด 🔍</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        /* ด่านจับผิด 🔍 — การ์ด 3 ใบ แตะเปิดจุดผิด */
        <div className="p-5 sm:p-6 rounded-[20px] bg-white border-2 border-amber-300/90 shadow-xs space-y-4 animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-amber-100">
            <div>
              <span className="text-xs font-black text-amber-700">ด่านพิเศษก่อนลงมือปฏิบัติ</span>
              <h5 className="text-sm sm:text-base font-black text-[#0f172a] mt-0.5">
                {config.flawTitle}
              </h5>
            </div>
            <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-xs sm:text-sm font-black">
              พบแล้ว {foundFlawsCount}/{config.flawCards.length}
            </span>
          </div>

          <div className="space-y-3">
            {config.flawCards.map(card => {
              const revealed = Boolean(stored.flawsFound[flawKey(card.id)]);
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => handleRevealFlaw(card.id)}
                  className={`w-full min-h-[44px] text-left p-4 rounded-[16px] border-2 transition cursor-pointer space-y-2 ${
                    revealed
                      ? 'bg-rose-50/70 border-rose-300'
                      : 'bg-[#edf5f7]/60 border-slate-200 hover:border-amber-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-600">{card.title}</span>
                    <span
                      className={`text-xs font-black px-2.5 py-0.5 rounded-full ${
                        revealed
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-white text-amber-800 border border-amber-300'
                      }`}
                    >
                      {revealed ? '✓ พบจุดผิดแล้ว' : 'แตะเพื่อเปิดจุดผิด'}
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-[#0f172a]">
                    “{card.badExample}”
                  </div>
                  {revealed && (
                    <div className="pt-2 border-t border-rose-200 text-xs sm:text-sm font-extrabold text-rose-800 leading-relaxed">
                      ⚠️ จุดผิด: {card.explanation}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {allFlawsFound && (
            <div className="p-4 rounded-[16px] bg-emerald-50 border-2 border-emerald-400 text-emerald-950 flex flex-wrap items-center justify-between gap-3 animate-fade-in">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#0d9488] text-white flex items-center justify-center shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-black">🏆 พร้อมเล่นขั้นที่ 4 แล้ว!</div>
                  <div className="text-xs font-semibold text-emerald-800">
                    ท่านพบจุดผิดครบทั้ง {config.flawCards.length} จุดแล้ว เข้าสู่ภารกิจลงมือปฏิบัติทั้ง 4 ด่านได้เลย
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onGoToStep4}
                className="min-h-[44px] px-5 py-2.5 rounded-[16px] bg-[#0f172a] hover:bg-slate-800 text-white font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>เริ่มขั้นที่ 4 ลงมือปฏิบัติ</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setActiveIndex(config.stages.length - 1)}
              className="min-h-[44px] px-4 py-2 rounded-[16px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>กลับด่าน {config.stages.length}</span>
            </button>
            <button
              type="button"
              onClick={onGoToStep4}
              className="min-h-[44px] px-5 py-2 rounded-[16px] bg-[#0d9488] hover:bg-teal-700 text-white font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>ไปขั้นที่ 4 ลงมือปฏิบัติ</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
