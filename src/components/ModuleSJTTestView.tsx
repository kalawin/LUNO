import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Award,
  Sparkles,
  BookOpen,
  Clock,
  Info,
  Send
} from 'lucide-react';
import {
  MODULE_SJT_TESTS,
  loadModuleSJTResult,
  saveModuleSJTResult,
  type ModuleNumber,
  type ModuleSJTStoredResult
} from '../data/moduleTestsData';
import { SCHOOL_CHANNELS_TABLE, QUIZ_SCHOOL_CONTEXT } from '../data/unit1_1Data';
import { VoiceNarratorButton } from './UnitRichMediaPanel';
import { SoundService } from '../services/audio';
import { ApiService } from '../services/api';

interface ModuleSJTTestViewProps {
  moduleNumber: ModuleNumber;
  mode: 'pre' | 'post';
  userKey: string;
  onComplete: (result: ModuleSJTStoredResult) => void;
  onContinueAction?: () => void;
  continueLabel?: string;
}

const ACCENT_MAP = {
  amber: {
    pillBg: 'bg-amber-50 text-amber-800 border-amber-200',
    bar: 'from-amber-500 to-orange-400',
    selected: 'bg-amber-50/90 border-amber-500 ring-2 ring-amber-400/20 text-slate-900',
    selectedBadge: 'bg-amber-600 text-white'
  },
  indigo: {
    pillBg: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    bar: 'from-indigo-500 to-sky-400',
    selected: 'bg-indigo-50/90 border-indigo-500 ring-2 ring-indigo-400/20 text-slate-900',
    selectedBadge: 'bg-indigo-600 text-white'
  },
  rose: {
    pillBg: 'bg-rose-50 text-rose-800 border-rose-200',
    bar: 'from-rose-500 to-pink-400',
    selected: 'bg-rose-50/90 border-rose-500 ring-2 ring-rose-400/20 text-slate-900',
    selectedBadge: 'bg-rose-600 text-white'
  },
  violet: {
    pillBg: 'bg-violet-50 text-violet-800 border-violet-200',
    bar: 'from-violet-500 to-fuchsia-400',
    selected: 'bg-violet-50/90 border-violet-500 ring-2 ring-violet-400/20 text-slate-900',
    selectedBadge: 'bg-violet-600 text-white'
  }
};

export const ModuleSJTTestView: React.FC<ModuleSJTTestViewProps> = ({
  moduleNumber,
  mode,
  userKey,
  onComplete,
  onContinueAction,
  continueLabel
}) => {
  const config = MODULE_SJT_TESTS[moduleNumber];
  const theme = ACCENT_MAP[config.accent];

  const propKey = `${userKey}-${moduleNumber}-${mode}`;
  const [lastPropKey, setLastPropKey] = useState(propKey);
  const [stored, setStored] = useState<ModuleSJTStoredResult>(() =>
    loadModuleSJTResult(userKey, moduleNumber)
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [showChannelRef, setShowChannelRef] = useState(false);
  const [showAnswerKey, setShowAnswerKey] = useState(false);
  const [answerKeyTab, setAnswerKeyTab] = useState<'mine' | 'parallel'>('mine');
  const [warningMsg, setWarningMsg] = useState<string | null>(null);

  if (lastPropKey !== propKey) {
    setLastPropKey(propKey);
    setStored(loadModuleSJTResult(userKey, moduleNumber));
    setCurrentIdx(0);
    setShowChannelRef(false);
    setShowAnswerKey(false);
    setWarningMsg(null);
  }

  const formCode: 'A' | 'B' =
    mode === 'pre'
      ? stored.assignedPreForm
      : stored.assignedPreForm === 'A'
      ? 'B'
      : 'A';

  const questions = formCode === 'A' ? config.formA : config.formB;
  const totalQuestions = questions.length;
  const isSubmitted = mode === 'pre' ? stored.preSubmitted : stored.postSubmitted;
  const answers = mode === 'pre' ? stored.preAnswers : stored.postAnswers;
  const answeredCount = Object.keys(answers).length;
  const currentQ = questions[currentIdx] || questions[0];

  const handleSelect = (choice: 'ก' | 'ข' | 'ค' | 'ง') => {
    if (isSubmitted) return;
    setWarningMsg(null);
    const nextStored: ModuleSJTStoredResult =
      mode === 'pre'
        ? { ...stored, preAnswers: { ...stored.preAnswers, [currentQ.index]: choice } }
        : { ...stored, postAnswers: { ...stored.postAnswers, [currentQ.index]: choice } };
    setStored(nextStored);
    saveModuleSJTResult(userKey, moduleNumber, nextStored);
  };

  const handleSubmit = () => {
    if (answeredCount < totalQuestions) {
      const missingIdx = questions.findIndex(q => !answers[q.index]);
      setWarningMsg(`ยังตอบไม่ครบ (${answeredCount}/${totalQuestions} ข้อ) ระบบพาไปยังข้อที่ยังไม่ได้ตอบแล้วครับ`);
      SoundService.playError();
      if (missingIdx !== -1) setCurrentIdx(missingIdx);
      return;
    }

    let score = 0;
    for (const q of questions) {
      if (answers[q.index] === q.correctLabel) score += 1;
    }

    const nextStored: ModuleSJTStoredResult =
      mode === 'pre'
        ? { ...stored, preSubmitted: true, preScore: score }
        : { ...stored, postSubmitted: true, postScore: score };

    setStored(nextStored);
    saveModuleSJTResult(userKey, moduleNumber, nextStored);
    void ApiService.submitModuleSJTScore({
      moduleNumber,
      mode,
      formCode,
      score,
      totalQuestions,
      preScoreForModule: nextStored.preScore,
      answers,
      userKey
    });
    setWarningMsg(null);
    SoundService.playSuccess();
    onComplete(nextStored);
  };

  // =========================================================================
  // COMPLETED VIEW — PRE-TEST (Concise, no answer spoiler)
  // =========================================================================
  if (mode === 'pre' && isSubmitted) {
    return (
      <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs text-center space-y-5 animate-fade-in">
        <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div className="space-y-1.5 max-w-lg mx-auto">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            บันทึกแบบวัดก่อนเรียนเรียบร้อย (ฉบับ {formCode === 'A' ? 'ก' : 'ข'})
          </span>
          <h3 className="text-xl font-black text-slate-900">
            พร้อมเข้าสู่บทเรียน {config.title} แล้ว!
          </h3>
          <p className="text-xs sm:text-sm text-slate-500">
            ระบบบันทึกคะแนนตั้งต้นไว้เปรียบเทียบกับแบบวัดหลังเรียนแล้ว (เฉลยจะเปิดหลังทำแบบวัดหลังเรียนประจำโมดูลครับ)
          </p>
        </div>

        <div className="inline-flex items-center gap-3 px-5 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm">
          <span className="text-slate-500 font-semibold">คะแนนก่อนเรียน:</span>
          <span className="text-xl font-black text-slate-900">
            {stored.preScore} <span className="text-sm font-semibold text-slate-400">/ {totalQuestions}</span>
          </span>
        </div>

        {onContinueAction && (
          <div>
            <button
              type="button"
              onClick={onContinueAction}
              className="px-7 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm shadow-md transition inline-flex items-center gap-2 cursor-pointer"
            >
              <span>{continueLabel || 'เริ่มเรียนหน่วยแรก →'}</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // COMPLETED VIEW — POST-TEST (Pre vs Post comparison + collapsible answer key)
  // =========================================================================
  if (mode === 'post' && isSubmitted) {
    const delta = stored.postScore - stored.preScore;
    return (
      <div className="space-y-5 animate-fade-in">
        <div className="bg-white border border-emerald-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  สรุปผลพัฒนาการ {config.title}
                </span>
                <h3 className="text-lg sm:text-xl font-black text-slate-900 mt-1">
                  ทำแบบวัดหลังเรียนครบทั้ง {totalQuestions} ข้อเรียบร้อย!
                </h3>
              </div>
            </div>

            {onContinueAction && (
              <button
                type="button"
                onClick={onContinueAction}
                className="px-6 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm shadow-md transition inline-flex items-center gap-2 cursor-pointer shrink-0"
              >
                <span>{continueLabel || 'ไปต่อโมดูลถัดไป →'}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 text-center">
              <div className="text-xs font-semibold text-slate-500">ก่อนเรียน (ฉบับ {stored.assignedPreForm === 'A' ? 'ก' : 'ข'})</div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {stored.preScore}<span className="text-sm text-slate-400 font-semibold">/{totalQuestions}</span>
              </div>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-center">
              <div className="text-xs font-semibold text-emerald-700">หลังเรียน (ฉบับ {formCode === 'A' ? 'ก' : 'ข'})</div>
              <div className="text-2xl font-black text-emerald-700 mt-1">
                {stored.postScore}<span className="text-sm text-emerald-500 font-semibold">/{totalQuestions}</span>
              </div>
            </div>
            <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 text-center">
              <div className="text-xs font-semibold text-sky-700">พัฒนาการ (Gain)</div>
              <div className="text-2xl font-black text-sky-700 mt-1">
                {delta >= 0 ? `+${delta}` : delta}
              </div>
            </div>
          </div>

          {/* Collapsible Answer Key Accordion */}
          <div className="border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setShowAnswerKey(prev => !prev)}
              className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs sm:text-sm font-bold text-slate-800 transition cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-600" />
                ดูเฉลยและคำอธิบายละเอียด ({totalQuestions} ข้อ)
              </span>
              {showAnswerKey ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showAnswerKey && (
              <div className="mt-4 space-y-3 animate-fade-in">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setAnswerKeyTab('mine')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                      answerKeyTab === 'mine'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    ฉบับหลังเรียนที่ฉันทำ (ฉบับ {formCode === 'A' ? 'ก' : 'ข'})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnswerKeyTab('parallel')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                      answerKeyTab === 'parallel'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    เทียบคู่ขนานทั้งฉบับ ก & ข
                  </button>
                </div>

                {answerKeyTab === 'mine' ? (
                  <div className="space-y-2.5">
                    {questions.map(q => {
                      const picked = stored.postAnswers[q.index];
                      const isRight = picked === q.correctLabel;
                      return (
                        <div
                          key={q.index}
                          className={`p-4 rounded-2xl border text-xs space-y-1.5 ${
                            isRight
                              ? 'bg-emerald-50/50 border-emerald-200'
                              : 'bg-rose-50/40 border-rose-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-slate-900">
                              ข้อ {q.index} ({q.unitLabel})
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full font-bold ${
                                isRight ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {isRight ? `✓ ตอบถูก (${picked})` : `✗ ตอบ ${picked || '-'} · เฉลย ${q.correctLabel}`}
                            </span>
                          </div>
                          <div className="text-slate-700 leading-relaxed">{q.explanation}</div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {config.formA.map((qa, i) => {
                      const qb = config.formB[i];
                      return (
                        <div
                          key={qa.index}
                          className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5"
                        >
                          <div className="font-extrabold text-slate-900">
                            ข้อ {qa.index} • {qa.unitLabel} ({qa.skillMeasured})
                          </div>
                          <div className="text-slate-700">
                            <strong className="text-indigo-700">ฉบับ ก (เฉลย {qa.correctLabel}):</strong> {qa.explanation}
                          </div>
                          {qb && (
                            <div className="text-slate-700">
                              <strong className="text-teal-700">ฉบับ ข (เฉลย {qb.correctLabel}):</strong> {qb.explanation}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // ACTIVE QUIZ — CARD-BY-CARD WIZARD (1 ข้อต่อหน้า อ่านง่าย ไม่ล้าสายตา)
  // =========================================================================
  return (
    <div className="space-y-4 animate-fade-in">
      {/* Compact Header + Progress Bar + Question Dots */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-5 shadow-xs space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className={`px-3 py-1 rounded-full text-xs font-extrabold border ${theme.pillBg}`}>
              {mode === 'pre' ? '📝 แบบวัดก่อนเรียน' : '🏆 แบบวัดหลังเรียน'} · ฉบับ {formCode === 'A' ? 'ก' : 'ข'}
            </span>
            <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> ~{config.estimatedMinutes} นาที ({config.unitCoverageText})
            </span>
          </div>

          <div className="text-xs font-extrabold text-slate-700 bg-slate-50 border border-slate-200 px-3 py-1 rounded-xl">
            ตอบแล้ว {answeredCount} / {totalQuestions} ข้อ
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full bg-gradient-to-r ${theme.bar} transition-all duration-300 rounded-full`}
            style={{ width: `${(answeredCount / totalQuestions) * 100}%` }}
          />
        </div>

        {/* Quick Question Navigator */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            {questions.map((q, idx) => {
              const done = !!answers[q.index];
              const active = idx === currentIdx;
              return (
                <button
                  key={q.index}
                  type="button"
                  onClick={() => {
                    setCurrentIdx(idx);
                    setWarningMsg(null);
                  }}
                  className={`w-8 h-8 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center justify-center ${
                    active
                      ? 'bg-slate-900 text-white shadow-xs'
                      : done
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                      : 'bg-slate-50 text-slate-500 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {q.index}
                </button>
              );
            })}
          </div>

          <VoiceNarratorButton
            text={`ข้อที่ ${currentQ.index} สถานการณ์ ${currentQ.scenarioTitle} ${currentQ.scenarioContext} คำถาม ${currentQ.questionText}`}
            label="ฟังเสียงอ่านข้อนี้"
          />
        </div>
      </div>

      {warningMsg && (
        <div className="px-4 py-3 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs sm:text-sm font-bold flex items-center gap-2">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{warningMsg}</span>
        </div>
      )}

      {/* Single Question Card */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-7 shadow-xs space-y-5">
        {/* Scenario Box */}
        <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-800">
              📌 {currentQ.unitLabel} — {currentQ.scenarioTitle}
            </span>
            {currentQ.showSchoolChannelTable && (
              <button
                type="button"
                onClick={() => setShowChannelRef(prev => !prev)}
                className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white border border-teal-200 text-teal-700 hover:bg-teal-50 cursor-pointer"
              >
                <Info className="w-3.5 h-3.5" />
                {showChannelRef ? 'ซ่อนตารางช่องทาง' : 'ดูตารางช่องทางโรงเรียน'}
              </button>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
            {currentQ.scenarioContext}
          </p>

          {currentQ.showSchoolChannelTable && showChannelRef && (
            <div className="mt-2 pt-3 border-t border-slate-200 space-y-2 animate-fade-in">
              <div className="text-[11px] font-semibold text-slate-600">{QUIZ_SCHOOL_CONTEXT}</div>
              <div className="overflow-x-auto bg-white rounded-xl border border-slate-200">
                <table className="w-full text-[11px] border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 text-left">
                      <th className="p-2 border border-slate-200">ช่องทาง</th>
                      <th className="p-2 border border-slate-200">ความเร็ว</th>
                      <th className="p-2 border border-slate-200">เข้าถึงใคร</th>
                      <th className="p-2 border border-slate-200">ข้อจำกัด</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SCHOOL_CHANNELS_TABLE.filter(c => c.limitationInQuiz).map(ch => (
                      <tr key={ch.id}>
                        <td className="p-2 border border-slate-200 font-bold text-slate-900">{ch.name}</td>
                        <td className="p-2 border border-slate-200 text-slate-700">{ch.speed}</td>
                        <td className="p-2 border border-slate-200 text-slate-700">{ch.reach}</td>
                        <td className="p-2 border border-slate-200 text-slate-600">{ch.limitationInQuiz}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Question Stem */}
        <div className="flex items-start gap-2.5">
          <span className="px-2.5 py-1 rounded-xl bg-slate-900 text-white text-xs font-extrabold shrink-0 mt-0.5">
            ข้อ {currentQ.index}/{totalQuestions}
          </span>
          <h4 className="text-sm sm:text-base font-extrabold text-slate-900 leading-relaxed">
            {currentQ.questionText}
          </h4>
        </div>

        {/* 4 Choices */}
        <div className="space-y-2.5">
          {currentQ.options.map(opt => {
            const isSelected = answers[currentQ.index] === opt.label;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => handleSelect(opt.label)}
                className={`w-full text-left p-3.5 sm:p-4 rounded-2xl border transition flex items-start gap-3 cursor-pointer active:scale-[0.995] ${
                  isSelected
                    ? theme.selected
                    : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/70 text-slate-700'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-extrabold shrink-0 ${
                    isSelected ? theme.selectedBadge : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {opt.label}
                </span>
                <span className="text-xs sm:text-sm leading-relaxed pt-0.5 font-medium">
                  {opt.text}
                </span>
              </button>
            );
          })}
        </div>

        {/* Footer Navigation */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx(prev => Math.max(0, prev - 1))}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> ข้อก่อนหน้า
          </button>

          {currentIdx < totalQuestions - 1 ? (
            <button
              type="button"
              onClick={() => setCurrentIdx(prev => Math.min(totalQuestions - 1, prev + 1))}
              className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              ข้อถัดไป <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer shadow-sm"
            >
              <Send className="w-4 h-4" />
              <span>ส่งคำตอบ ({answeredCount}/{totalQuestions})</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
