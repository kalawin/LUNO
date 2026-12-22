import React, { useState } from 'react';
import {
  M4_1_CHAT_PROMPTS,
  M4_1_PART_META,
  M4_1_SCHOOL_PRESETS,
  type M4Unit41State,
  type VisionPartKey,
  composeUnit41RubricFormData,
  countThaiSentences,
  createInitialM41State,
  getUnit41VisionChecks,
  loadM4Storage,
  saveM4Storage
} from '../data/module4GameData';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Send,
  RotateCcw,
  Sparkles,
  MessageSquare
} from 'lucide-react';

interface Module4Unit41GameProps {
  userKey: string;
  onSyncToParent: (
    formData: Record<string, string>,
    injectedReply: string,
    isCompleted: boolean
  ) => void;
}

const PART_ORDER: VisionPartKey[] = ['who', 'do', 'tech'];

export const Module4Unit41Game: React.FC<Module4Unit41GameProps> = ({
  userKey,
  onSyncToParent
}) => {
  const [st, setSt] = useState<M4Unit41State>(() => loadM4Storage(userKey).u41);
  const [customDraft, setCustomDraft] = useState<string>('');
  const [chatInput, setChatInput] = useState<string>('');

  const persist = (nextU41: M4Unit41State) => {
    setSt(nextU41);
    const root = loadM4Storage(userKey);
    saveM4Storage({ ...root, u41: nextU41 }, userKey);
    const { formData, injectedReply } = composeUnit41RubricFormData(nextU41);
    const allDone = nextU41.chat.length >= M4_1_CHAT_PROMPTS.length;
    onSyncToParent(formData, injectedReply, allDone);
  };

  const checks = getUnit41VisionChecks(st);
  const step1Done = Boolean(st.pick);
  const step2Done = step1Done && checks.allValid;
  const step3Done = st.chat.length >= M4_1_CHAT_PROMPTS.length;

  const handleSelectSchool = (schoolId: string) => {
    // ถ้าเปลี่ยนแบบที่เลือก ให้ล้างคำที่แก้ไว้ในขั้นที่ 2 ตามสเปก
    const changed = st.pick !== schoolId;
    persist({
      ...st,
      pick: schoolId,
      fix: changed ? { who: '', do: '', tech: '' } : st.fix,
      sel: changed ? 'who' : st.sel
    });
    if (changed) setCustomDraft('');
  };

  const handleSelectPart = (part: VisionPartKey) => {
    setCustomDraft(st.fix[part] || '');
    persist({ ...st, sel: part });
  };

  const handleApplyPartValue = (part: VisionPartKey, val: string) => {
    const cleaned = val.trim();
    if (!cleaned) return;
    const nextFix = { ...st.fix, [part]: cleaned };
    // เลื่อนไปจุดถัดไปที่ยังไม่แก้อัตโนมัติเพื่อให้ใช้งานลื่น
    const nextUnfixed = PART_ORDER.find(p => p !== part && !nextFix[p].trim()) || part;
    setCustomDraft(nextFix[nextUnfixed] || '');
    persist({
      ...st,
      fix: nextFix,
      sel: nextUnfixed
    });
  };

  const sentenceCount = countThaiSentences(chatInput);
  const isOverSentenceLimit = sentenceCount > 3;
  const canSendChat = chatInput.trim().length > 0 && !isOverSentenceLimit && !step3Done;

  const handleSendChat = () => {
    if (!canSendChat) return;
    const nextChat = [...st.chat, chatInput.trim()];
    setChatInput('');
    persist({ ...st, chat: nextChat });
  };

  const handleResetUnit = () => {
    setCustomDraft('');
    setChatInput('');
    persist(createInitialM41State());
  };

  const stepButtons: { num: 1 | 2 | 3; label: string; done: boolean; unlocked: boolean }[] = [
    { num: 1, label: '1. เลือกต้นแบบ', done: step1Done, unlocked: true },
    { num: 2, label: '2. แก้ร่าง 3 จุด', done: step2Done, unlocked: step1Done },
    { num: 3, label: '3. แชต 3 กลุ่ม', done: step3Done, unlocked: step2Done }
  ];

  const handleKeyActivate = (e: React.KeyboardEvent, fn: () => void) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fn();
    }
  };

  return (
    <div className="space-y-4">
      {/* แถบขั้น 3 ปุ่มด้านบน (แตะเพื่อไปขั้นนั้น ขั้นที่ครบเป็นพื้นเขียวอ่อนมี ✓) */}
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

      {/* ==================== ขั้นที่ 1: แบบ D คลังตัวอย่างแล้วปรับ ==================== */}
      {st.step === 1 && (
        <div className="p-5 sm:p-6 rounded-[20px] bg-white border-2 border-slate-200/90 shadow-xs space-y-4 animate-fade-in">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-teal-50 text-[#0d9488] border border-teal-200 text-xs font-black">
              แบบ D: คลังตัวอย่างแล้วปรับ
            </span>
            <h5 className="text-base sm:text-lg font-black text-[#0f172a] pt-1">
              โรงเรียนไหนคล้ายโรงเรียนของท่านที่สุด?
            </h5>
            <p className="text-xs sm:text-sm text-slate-600">
              แตะเลือก 1 โรงเรียนเพื่อนำร่างวิสัยทัศน์เดิมไปปรับแก้ในขั้นที่ 2 (เปลี่ยนแบบใหม่จะล้างคำที่แก้ไว้ในขั้นที่ 2)
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {M4_1_SCHOOL_PRESETS.map(school => {
              const selected = st.pick === school.id;
              return (
                <div
                  key={school.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleSelectSchool(school.id)}
                  onKeyDown={e => handleKeyActivate(e, () => handleSelectSchool(school.id))}
                  className={`p-4 rounded-[18px] border-2 transition cursor-pointer space-y-2.5 ${
                    selected
                      ? 'bg-emerald-50/75 border-[#0d9488] ring-2 ring-teal-500/15'
                      : 'bg-slate-50/70 border-slate-200 hover:border-[#14b8a6] hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm sm:text-base font-black text-[#0f172a]">
                      🏫 {school.name}
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                        selected
                          ? 'bg-[#0d9488] text-white'
                          : 'bg-white text-slate-500 border border-slate-200'
                      }`}
                    >
                      {selected ? '✓ เลือกแล้ว' : 'แตะเลือก'}
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm text-slate-600">{school.context}</div>
                  <div className="p-3 rounded-xl bg-white border border-slate-200/80 text-xs sm:text-sm text-slate-800 flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-extrabold text-slate-500 mr-1">ร่างเดิม:</span>
                    <span className="px-2 py-0.5 rounded-lg bg-rose-50 text-rose-800 border border-dashed border-rose-300 font-bold">
                      {school.draft.who}
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-rose-50 text-rose-800 border border-dashed border-rose-300 font-bold">
                      {school.draft.do}
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-rose-50 text-rose-800 border border-dashed border-rose-300 font-bold">
                      {school.draft.tech}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={!step1Done}
              onClick={() => persist({ ...st, step: 2, sel: st.sel || 'who' })}
              className="min-h-[44px] px-5 py-2.5 rounded-[16px] bg-[#0d9488] hover:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed transition"
            >
              <span>ถัดไป: แก้ร่าง 3 จุด</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==================== ขั้นที่ 2: แบบ A แก้ของเดิมแทนเขียนใหม่ ==================== */}
      {st.step === 2 && checks.preset && (
        <div className="p-5 sm:p-6 rounded-[20px] bg-white border-2 border-slate-200/90 shadow-xs space-y-5 animate-fade-in">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-teal-50 text-[#0d9488] border border-teal-200 text-xs font-black">
              แบบ A: แก้ของเดิมแทนเขียนใหม่
            </span>
            <h5 className="text-base sm:text-lg font-black text-[#0f172a] pt-1">
              ร่างนี้มีจุดอ่อน 3 จุด (กรอบแดง) — แตะแต่ละกรอบเพื่อแก้ให้ชัด
            </h5>
            <p className="text-xs sm:text-sm text-slate-600">
              อ้างอิงจาก: <strong>{checks.preset.name}</strong> ({checks.preset.context})
            </p>
          </div>

          {/* ประโยคร่างวิสัยทัศน์พร้อมกล่องแตะได้ 3 จุด (กรอบประแดง -> กรอบเขียวทึบ) */}
          <div className="p-4 sm:p-5 rounded-[18px] bg-[#edf5f7] border border-slate-200 space-y-2">
            <div className="text-xs font-extrabold text-slate-500">
              แตะที่กล่องแต่ละส่วน (ใช้คีย์บอร์ด Tab + Enter ได้):
            </div>
            <div className="flex flex-wrap items-center gap-2.5 text-sm sm:text-base font-black leading-relaxed">
              {PART_ORDER.map(part => {
                const isFixed = st.fix[part].trim().length > 0;
                const isSelected = st.sel === part;
                const displayVal = isFixed ? st.fix[part] : checks.preset!.draft[part];
                return (
                  <span
                    key={part}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelectPart(part)}
                    onKeyDown={e => handleKeyActivate(e, () => handleSelectPart(part))}
                    className={`min-h-[44px] px-3.5 py-2 rounded-[14px] inline-flex items-center gap-1.5 transition cursor-pointer select-none ${
                      isFixed
                        ? 'bg-emerald-50 text-emerald-950 border-2 border-solid border-emerald-500'
                        : 'bg-rose-50 text-[#e11d48] border-2 border-dashed border-[#e11d48]'
                    } ${isSelected ? 'ring-4 ring-teal-500/30 scale-[1.01]' : ''}`}
                  >
                    <span className="text-[11px] font-extrabold opacity-75">
                      [{M4_1_PART_META[part].title.split(' ')[0]}]
                    </span>
                    <span>{displayVal}</span>
                  </span>
                );
              })}
            </div>
          </div>

          {/* แผงตัวช่วยของส่วนที่กำลังเลือก + ช่องพิมพ์เอง */}
          {st.sel && (
            <div className="p-4 sm:p-5 rounded-[18px] bg-slate-50 border-2 border-[#0d9488]/50 space-y-3.5 animate-fade-in">
              <div className="text-xs sm:text-sm font-black text-[#0d9488] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                <span>กำลังแก้ส่วน: {M4_1_PART_META[st.sel].title}</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {M4_1_PART_META[st.sel].chips.map(chip => {
                  const active = st.fix[st.sel!].trim() === chip;
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleApplyPartValue(st.sel!, chip)}
                      className={`min-h-[44px] px-4 py-2 rounded-full text-xs sm:text-sm font-bold border-2 transition cursor-pointer ${
                        active
                          ? 'bg-[#0d9488] text-white border-[#0d9488]'
                          : 'bg-white hover:bg-teal-50 text-[#0f172a] border-slate-200 hover:border-[#0d9488]'
                      }`}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <input
                  type="text"
                  value={customDraft}
                  onChange={e => setCustomDraft(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyPartValue(st.sel!, customDraft);
                    }
                  }}
                  placeholder={`หรือพิมพ์เอง: ${M4_1_PART_META[st.sel].placeholder}`}
                  className="flex-1 min-h-[44px] px-3.5 py-2 rounded-[14px] bg-white border-2 border-slate-200 focus:border-[#0d9488] focus:outline-none text-xs sm:text-sm text-[#0f172a]"
                />
                <button
                  type="button"
                  disabled={!customDraft.trim()}
                  onClick={() => handleApplyPartValue(st.sel!, customDraft)}
                  className="min-h-[44px] px-5 py-2 rounded-[14px] bg-[#0f172a] hover:bg-slate-800 disabled:opacity-40 text-white font-extrabold text-xs sm:text-sm cursor-pointer shrink-0"
                >
                  ใช้คำนี้
                </button>
              </div>
            </div>
          )}

          {/* เช็กลิสต์ติ๊กอัตโนมัติ 4 ข้อ */}
          <div className="p-4 rounded-[16px] bg-slate-50 border border-slate-200 space-y-2 text-xs sm:text-sm">
            <div className="font-black text-[#0f172a]">เช็กลิสต์คุณภาพวิสัยทัศน์ (อัปเดตอัตโนมัติ):</div>
            <div className={`font-bold ${checks.hasWho ? 'text-emerald-700' : 'text-slate-600'}`}>
              {checks.hasWho ? '✅' : '⬜'} 1. มีผู้เรียนเป็นประธาน (แก้ส่วน who แล้ว)
            </div>
            <div className={`font-bold ${checks.hasDo ? 'text-emerald-700' : 'text-slate-600'}`}>
              {checks.hasDo ? '✅' : '⬜'} 2. บอกสิ่งที่ผู้เรียนทำได้ เห็นได้ (แก้ส่วน do แล้ว)
            </div>
            <div className={`font-bold ${checks.hasTech ? 'text-emerald-700' : 'text-slate-600'}`}>
              {checks.hasTech ? '✅' : '⬜'} 3. บอกว่าเทคโนโลยีช่วยอย่างไร (แก้ส่วน tech แล้ว)
            </div>
            <div className={`font-bold ${checks.noBroad ? 'text-emerald-700' : 'text-[#e11d48]'}`}>
              {checks.noBroad ? '✅' : '⬜'} 4. ไม่มีคำกว้าง (ชั้นนำ, เลิศ, ทันสมัย, ยั่งยืน, คุณภาพ, ยุคดิจิทัล, นวัตกรรม, ก้าวทันโลก, ดี เก่ง มีสุข)
            </div>
          </div>

          {/* กล่องเขียวเมื่อครบ 4 ข้อ */}
          {checks.allValid && (
            <div className="p-4 sm:p-5 rounded-[18px] bg-emerald-50 border-2 border-emerald-400 text-emerald-950 space-y-1 animate-fade-in">
              <div className="text-xs font-black text-emerald-700">🌅 วิสัยทัศน์ของท่าน:</div>
              <div className="text-base sm:text-lg font-black leading-relaxed">
                “{checks.sentence}”
              </div>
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
              <span>ถัดไป: แชตถามความเห็น 3 กลุ่ม</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==================== ขั้นที่ 3: แบบ C แชตจำลอง 3 กลุ่ม ==================== */}
      {st.step === 3 && (
        <div className="p-5 sm:p-6 rounded-[20px] bg-white border-2 border-slate-200/90 shadow-xs space-y-5 animate-fade-in">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-teal-50 text-[#0d9488] border border-teal-200 text-xs font-black">
              แบบ C: แชตจำลอง
            </span>
            <h5 className="text-base sm:text-lg font-black text-[#0f172a] pt-1">
              นำวิสัยทัศน์ไปถามความเห็นก่อนประกาศ (ทีละกลุ่ม ครบ 3 กลุ่ม)
            </h5>
            {checks.sentence && (
              <div className="text-xs sm:text-sm font-bold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2 mt-1">
                🌅 วิสัยทัศน์ที่ใช้สื่อสาร: “{checks.sentence}”
              </div>
            )}
          </div>

          {/* หน้าต่างแชตจำลอง */}
          <div className="p-4 rounded-[18px] bg-[#edf5f7] border border-slate-200 space-y-3.5">
            {M4_1_CHAT_PROMPTS.map((prompt, idx) => {
              const isVisible = idx <= st.chat.length;
              if (!isVisible) return null;
              const userReply = st.chat[idx];

              return (
                <div key={prompt.id} className="space-y-2.5 animate-fade-in">
                  {/* ข้อความจากผู้มีส่วนได้ส่วนเสีย (ฝั่งซ้าย) */}
                  <div className="flex items-start gap-2.5 max-w-[90%]">
                    <div className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-base shrink-0">
                      {prompt.icon}
                    </div>
                    <div className="p-3.5 rounded-[16px] rounded-tl-sm bg-white border border-slate-200 shadow-2xs space-y-1">
                      <div className="text-xs font-black text-[#0d9488]">
                        {idx + 1}. {prompt.role}
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-[#0f172a] leading-relaxed">
                        {prompt.question}
                      </div>
                    </div>
                  </div>

                  {/* คำตอบของ ผอ. (บอลลูนฝั่งขวาสีเขียวอ่อน) */}
                  {userReply && (
                    <div className="flex justify-end">
                      <div className="max-w-[88%] p-3.5 rounded-[16px] rounded-tr-sm bg-emerald-100 border border-emerald-300 text-xs sm:text-sm font-bold text-emerald-950 leading-relaxed space-y-1">
                        <div className="text-[11px] font-black text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> ผู้อำนวยการตอบกลับ
                        </div>
                        <div className="whitespace-pre-wrap">{userReply}</div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* ช่องพิมพ์ตอบ + ตัวนับ x/3 ประโยค */}
          {!step3Done ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label htmlFor="m41-chat-input" className="font-extrabold text-[#0f172a] flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-[#0d9488]" />
                  <span>
                    ตอบคำถามที่ {st.chat.length + 1}/3 ({M4_1_CHAT_PROMPTS[st.chat.length].role}) — ไม่เกิน 3 ประโยค:
                  </span>
                </label>
                <span
                  className={`font-black px-2.5 py-0.5 rounded-full ${
                    isOverSentenceLimit
                      ? 'bg-rose-100 text-[#e11d48]'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {sentenceCount}/3 ประโยค
                </span>
              </div>

              <textarea
                id="m41-chat-input"
                rows={3}
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                placeholder="พิมพ์คำตอบกระชับ ชัดเจน และรับฟังความกังวล (ไม่เกิน 3 ประโยค)..."
                className={`w-full px-3.5 py-2.5 rounded-[16px] border-2 focus:outline-none text-xs sm:text-sm text-[#0f172a] ${
                  isOverSentenceLimit
                    ? 'bg-rose-50/50 border-[#e11d48]'
                    : 'bg-slate-50 border-slate-200 focus:bg-white focus:border-[#0d9488]'
                }`}
              />
              {isOverSentenceLimit && (
                <div className="text-xs font-bold text-[#e11d48]">
                  ⚠️ คำตอบเกิน 3 ประโยคแล้ว กรุณากระชับให้เหลือไม่เกิน 3 ประโยคก่อนกดส่งครับ
                </div>
              )}

              <button
                type="button"
                disabled={!canSendChat}
                onClick={handleSendChat}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-[16px] bg-[#0d9488] hover:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed transition"
              >
                <Send className="w-4 h-4" />
                <span>ส่งคำตอบให้กลุ่มที่ {st.chat.length + 1}</span>
              </button>
            </div>
          ) : (
            <div className="p-5 rounded-[18px] bg-emerald-50 border-2 border-emerald-400 text-emerald-950 space-y-2 animate-fade-in">
              <div className="text-base font-black">🗣 คุยครบ 3 กลุ่มแล้ว!</div>
              <p className="text-xs sm:text-sm font-semibold text-emerald-900 leading-relaxed m-0">
                ระบบบันทึกคำตอบทั้ง 3 กลุ่มไว้ใช้แทนช่อง <strong>“การมีส่วนร่วม”</strong> และ <strong>“การตอบรับความเห็น”</strong> ในรูบริกขั้นที่ 5 ให้อัตโนมัติแล้วครับ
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
              {step3Done ? 'พร้อมไปขั้นที่ 5 ส่งงานด้านล่าง ✓' : `ตอบแล้ว ${st.chat.length}/3 กลุ่ม`}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
