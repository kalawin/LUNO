import React, { useState, useEffect, useMemo } from 'react';
import {
  Clock,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  FileText,
  Send,
  RotateCcw,
  Eye,
  MessageSquare,
  CheckSquare,
  Square,
  ShieldAlert,
  Trophy,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Info,
  Printer,
  KeyRound,
  Copy,
  Check
} from 'lucide-react';
import type { UnitBlueprintConfig } from '../data/unit1_2_to_1_3Data';
import type { UserProfile, UnitSubmission } from '../types';
import { UNITS_DATA } from '../data/modulesData';
import {
  MODULE_SHORT_TITLES,
  loadModuleSJTResult,
  type ModuleNumber
} from '../utils/moduleSjtStorage';
import { EvaluatorEngine, type UnitEvaluationResult } from '../utils/evaluatorEngine';
import { UNIT_STAGE_VIDEOS } from '../data/unitVideosRegistry';
import { STEP4_GAME_SPECS } from '../data/step4GameSpecs';
import { Step4MissionGame } from './Step4MissionGame';
import { Module3Step3Game } from './Module3Step3Game';
import { Module3Step4Game } from './Module3Step4Game';
import { Module4Unit41Game } from './Module4Unit41Game';
import { Module4Unit42Game } from './Module4Unit42Game';
import { ArtifactPdfModal } from './ArtifactPdfModal';
import { copyTextWithFallback } from '../utils/uiFeedback';
import {
  InteractiveUnitVideoCard,
  VoiceNarratorButton,
  UnitStep1VisualMockup,
  UnitStep2VisualInfographic,
  UnitStep3VisualMockup
} from './UnitRichMediaPanel';

interface UnifiedUnitInteractiveProps {
  blueprint: UnitBlueprintConfig;
  profile: UserProfile | null;
  existingSubmission?: UnitSubmission;
  allSubmissions?: Record<string, UnitSubmission>;
  onSubmitUnit: (sub: UnitSubmission) => void;
  onNextUnit?: () => void;
  nextUnitLabel?: string;
  onBackToDashboard?: () => void;
}

type StageKey = 'step1' | 'step2' | 'step3' | 'step4' | 'step5';

interface PersistedUnitState {
  step1ChoiceId: string;
  step1SurveyAnswers: Record<string, string>;
  preConfidence: number;

  openedCards: string[];
  sortingAnswers: Record<string, string>;
  sortingRetryCount: number;

  tappedHotspots: string[];
  selectedFlaws: string[];

  formData: Record<string, string>;
  draftSaved: boolean;
  injectedReply: string;
  roleChatReplies: Record<number, string>;

  selfRatings: Record<string, number>;
  manualChecks: Record<number, boolean>;
  firstSubmitted: boolean;
  firstEvaluation?: UnitEvaluationResult;
  revisionSaved: boolean;
  reflection1: string;
  reflection2: string;
  postConfidence: number;
}

const PERSON_TITLE_REGEX = /(?:^|[\s,(])(นาย|นาง|นางสาว|ด\.ช\.|ด\.ญ\.|เด็กชาย|เด็กหญิง)\s*[ก-ฮ]/;
const BROAD_VISION_WORDS_REGEX = /(เป็นเลิศ|ก้าวไกล|ชั้นนำ|สู่สากล|มาตรฐานสากล)/;
const WHY_NOT_QUESTION_REGEX = /(ทำไมไม่|ทำไมถึงไม่|ทำไมครูไม่)/;

export const UnifiedUnitInteractive: React.FC<UnifiedUnitInteractiveProps> = ({
  blueprint,
  profile,
  existingSubmission,
  allSubmissions,
  onSubmitUnit,
  onNextUnit,
  nextUnitLabel,
  onBackToDashboard
}) => {
  const { unitId } = blueprint;
  const stageVideos = UNIT_STAGE_VIDEOS[unitId];
  const step4GameSpecs = STEP4_GAME_SPECS[unitId];
  const isModule3Unit = unitId === '3.1' || unitId === '3.2';
  const isModule4Unit = unitId === '4.1' || unitId === '4.2';
  const unitDef = UNITS_DATA[unitId];
  const userEmail = profile?.id || profile?.name || 'guest';
  const savedArtifactData = existingSubmission?.formData;
  const storageKey = `luno_unit_${unitId}_state_v2_${userEmail}`;

  const loadInitialState = (): PersistedUnitState => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          step1ChoiceId: parsed.step1ChoiceId || '',
          step1SurveyAnswers: parsed.step1SurveyAnswers || {},
          preConfidence: parsed.preConfidence || 0,

          openedCards: parsed.openedCards || [],
          sortingAnswers: parsed.sortingAnswers || {},
          sortingRetryCount: parsed.sortingRetryCount || 0,

          tappedHotspots: parsed.tappedHotspots || [],
          selectedFlaws: parsed.selectedFlaws || [],

          formData: parsed.formData || (savedArtifactData as Record<string, string>) || {},
          draftSaved: !!parsed.draftSaved || !!savedArtifactData,
          injectedReply: parsed.injectedReply || (savedArtifactData?.['คำตอบเหตุการณ์แทรก'] as string) || '',
          roleChatReplies: parsed.roleChatReplies || {},

          selfRatings: parsed.selfRatings || {},
          manualChecks: parsed.manualChecks || {},
          firstSubmitted: !!parsed.firstSubmitted || !!existingSubmission,
          firstEvaluation: parsed.firstEvaluation,
          revisionSaved: !!parsed.revisionSaved,
          reflection1: parsed.reflection1 || '',
          reflection2: parsed.reflection2 || '',
          postConfidence: parsed.postConfidence || 0
        };
      }
    } catch {
      // ignore storage errors
    }

    const defaultFormData: Record<string, string> = {};
    for (const f of blueprint.step4.fields) {
      defaultFormData[f.key] = (savedArtifactData?.[f.key] as string) || (f.options ? f.options[0] : '');
    }

    return {
      step1ChoiceId: '',
      step1SurveyAnswers: {},
      preConfidence: 0,
      openedCards: [],
      sortingAnswers: {},
      sortingRetryCount: 0,
      tappedHotspots: [],
      selectedFlaws: [],
      formData: defaultFormData,
      draftSaved: !!savedArtifactData,
      injectedReply: (savedArtifactData?.['คำตอบเหตุการณ์แทรก'] as string) || '',
      roleChatReplies: {},
      selfRatings: {},
      manualChecks: {},
      firstSubmitted: !!existingSubmission,
      firstEvaluation: undefined,
      revisionSaved: false,
      reflection1: '',
      reflection2: '',
      postConfidence: 0
    };
  };

  const [state, setState] = useState<PersistedUnitState>(loadInitialState);
  const [activeStage, setActiveStage] = useState<StageKey>('step1');
  const [showUnitInfo, setShowUnitInfo] = useState(false);
  const [showStep1FullText, setShowStep1FullText] = useState(false);
  const [step2Tab, setStep2Tab] = useState<'video' | 'infographic' | 'practice'>('video');
  const [step3Tab, setStep3Tab] = useState<'example' | 'flaw'>('example');
  const [showModelAnswer, setShowModelAnswer] = useState(false);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [copiedAllWork, setCopiedAllWork] = useState(false);

  const cleanFormData = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(state.formData).filter(([k]) => !k.includes('~'))
      ),
    [state.formData]
  );

  const fullWorkCopyText = useMemo(() => {
    const sections = blueprint.step4.fields.map((f, idx) => {
      const val = (cleanFormData[f.key] || '').trim() || '(ยังไม่ได้กรอก)';
      return `【ด่านที่ ${idx + 1}】 ${f.label}\n${val}`;
    });
    const reply = (state.injectedReply || '').trim();
    if (reply) {
      sections.push(`【คำตอบเหตุการณ์แทรก】\n${reply}`);
    }
    return `${blueprint.title}\n${'='.repeat(40)}\n\n${sections.join('\n\n')}`;
  }, [blueprint.title, blueprint.step4.fields, cleanFormData, state.injectedReply]);

  const handleCopyAllWork = async () => {
    const ok = await copyTextWithFallback(fullWorkCopyText, 'คัดลอกข้อความชิ้นงานทั้งหมดเรียบร้อยแล้ว');
    if (ok) {
      setCopiedAllWork(true);
      setTimeout(() => setCopiedAllWork(false), 2000);
    }
  };

  useEffect(() => {
    setState(loadInitialState());
    setActiveStage('step1');
    setShowUnitInfo(false);
    setShowStep1FullText(false);
    setStep2Tab('video');
    setStep3Tab('example');
    setShowModelAnswer(false);
    setStatusBanner(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unitId, userEmail]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state, storageKey]);

  const crossUnit2_2Summary = useMemo(() => {
    if (unitId !== '4.1') return null;
    try {
      const raw = localStorage.getItem(`luno_unit_2.2_state_v2_${userEmail}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed?.formData?.['ระดับความพร้อม1ถึง5_ทั้ง3ด้านพร้อมอ้างตัวเลข'] || null;
    } catch {
      return null;
    }
  }, [unitId, userEmail]);

  const crossUnit4_1Vision = useMemo(() => {
    if (unitId !== '4.2') return null;
    try {
      const raw = localStorage.getItem(`luno_unit_4.1_state_v2_${userEmail}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed?.formData?.['วิสัยทัศน์ดิจิทัล_1ถึง2ประโยค_เน้นผู้เรียนและบริบท'] || null;
    } catch {
      return null;
    }
  }, [unitId, userEmail]);

  const autoCheckResults = useMemo(() => {
    const allFieldsFilled = blueprint.step4.fields.every(
      f => (cleanFormData[f.key] || '').trim().length >= 4
    );
    const combinedValues = Object.values(cleanFormData).join(' ');
    const noPersonTitle = !PERSON_TITLE_REGEX.test(combinedValues);
    const noBroadVisionWords = !BROAD_VISION_WORDS_REGEX.test(combinedValues);
    const hasNumbers = /[0-9๑-๙]+/.test(combinedValues);
    const noUnknownSource = !/ไม่ทราบที่มา/.test(combinedValues);

    return blueprint.step5.autoChecklistItems.map(item => {
      let passed = allFieldsFilled;
      if (item.checkFnKey === 'noPersonTitle') passed = allFieldsFilled && noPersonTitle;
      else if (item.checkFnKey === 'noBroadVisionWords') passed = allFieldsFilled && noBroadVisionWords;
      else if (item.checkFnKey === 'hasNumbers') passed = allFieldsFilled && hasNumbers;
      else if (item.checkFnKey === 'noUnknownSource') passed = allFieldsFilled && noUnknownSource;
      return { label: item.label, passed };
    });
  }, [blueprint.step4.fields, blueprint.step5.autoChecklistItems, cleanFormData]);

  const activeRoleSequence = useMemo(() => {
    if (!blueprint.step4.roleChatSequences) return null;
    const chosenGroup = state.formData['กลุ่มที่เลือกพัฒนา'] || 'ผู้ปกครอง';
    return (
      blueprint.step4.roleChatSequences.find(r => r.roleId === chosenGroup) ||
      blueprint.step4.roleChatSequences[0]
    );
  }, [blueprint.step4.roleChatSequences, state.formData]);

  const handleSaveStep4Draft = () => {
    const combinedReply = activeRoleSequence
      ? [1, 2, 3]
        .map(idx => `ข้อความที่ ${idx}: ${state.roleChatReplies[idx] || ''}`)
        .join('\n')
        .trim()
      : state.injectedReply;

    setState(prev => ({
      ...prev,
      injectedReply: combinedReply,
      draftSaved: true
    }));
    setStatusBanner('บันทึกร่างแล้ว! เลื่อนลงด้านล่างเพื่อตอบเหตุการณ์แทรก/แชตจำลองต่อได้เลยครับ');
  };

  const handleFirstSubmitWork = () => {
    const combinedReply = activeRoleSequence
      ? [1, 2, 3]
        .map(idx => `ข้อความที่ ${idx}: ${state.roleChatReplies[idx] || ''}`)
        .join('\n')
        .trim()
      : state.injectedReply;

    const payload: Record<string, any> = {
      ...cleanFormData,
      คำตอบเหตุการณ์แทรก: combinedReply,
      สะท้อนคิด_1: state.reflection1,
      สะท้อนคิด_2: state.reflection2,
      ความมั่นใจก่อนเรียน: state.preConfidence,
      ความมั่นใจหลังเรียน: state.postConfidence
    };

    const evalResult = EvaluatorEngine.evaluate(unitId, payload);
    setState(prev => ({
      ...prev,
      injectedReply: combinedReply,
      firstSubmitted: true,
      firstEvaluation: evalResult
    }));
    onSubmitUnit({
      unitId,
      formData: payload,
      rubricScores: evalResult.scores,
      totalScore: evalResult.totalScore,
      reflectionNotes: [state.reflection1, state.reflection2].filter(Boolean).join('\n'),
      submittedAt: new Date().toISOString()
    });
    setStatusBanner('ส่งงานเรียบร้อยแล้ว! ระบบบันทึกคะแนนและเปิดแนวคำตอบให้เปรียบเทียบด้านล่างครับ');
  };

  const handleSaveRevisionForPdf = () => {
    setState(prev => ({ ...prev, revisionSaved: true }));
    setPdfModalOpen(true);
  };

  const courseWideSummaryRows = useMemo(() => {
    if (!blueprint.step5.isFinalCourseUnit) return [];
    const allUnitIds = ['1.1', '1.2', '1.3', '2.1', '2.2', '2.3', '3.1', '3.2', '4.1', '4.2'];
    return allUnitIds.map(id => {
      const def = UNITS_DATA[id];
      const evalScore =
        id === unitId
          ? state.firstEvaluation?.totalScore ?? existingSubmission?.totalScore
          : allSubmissions?.[id]?.totalScore;
      return {
        id,
        title: def?.title || `หน่วย ${id}`,
        rubricScore: typeof evalScore === 'number' ? evalScore : null
      };
    });
  }, [blueprint.step5.isFinalCourseUnit, unitId, state.firstEvaluation, existingSubmission, allSubmissions]);

  const moduleSjtSummaryRows = useMemo(() => {
    if (!blueprint.step5.isFinalCourseUnit) return [];
    return ([1, 2, 3, 4] as ModuleNumber[]).map(m => {
      const res = loadModuleSJTResult(userEmail, m);
      return {
        moduleNumber: m,
        title: MODULE_SHORT_TITLES[m],
        preScore: res.preSubmitted ? res.preScore : null,
        postScore: res.postSubmitted ? res.postScore : null
      };
    });
  }, [blueprint.step5.isFinalCourseUnit, userEmail]);

  const stages: { key: StageKey; num: number; label: string; time: string; done: boolean }[] = [
    { key: 'step1', num: 1, label: 'เปิดสถานการณ์', time: blueprint.step1.timeText, done: !!state.step1ChoiceId && state.preConfidence > 0 },
    {
      key: 'step2',
      num: 2,
      label: 'เรียนรู้',
      time: blueprint.step2.timeText,
      done: Object.keys(state.sortingAnswers).length >= blueprint.step2.sortingItems.length
    },
    {
      key: 'step3',
      num: 3,
      label: 'ดูตัวอย่าง',
      time: blueprint.step3.timeText,
      done: stageVideos?.step3
        ? state.selectedFlaws.length > 0
        : state.tappedHotspots.length >= blueprint.step3.hotspots.length
    },
    { key: 'step4', num: 4, label: 'ลงมือปฏิบัติ', time: blueprint.step4.timeText, done: state.draftSaved },
    { key: 'step5', num: 5, label: 'ส่งงาน & สะท้อนคิด', time: blueprint.step5.timeText, done: state.firstSubmitted }
  ];

  const currentRubricScore = state.firstEvaluation?.totalScore ?? existingSubmission?.totalScore;

  return (
    <div className="space-y-4">
      {/* Compact Light Unit Header + Collapsible Info Drawer + 5-Stage Stepper */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-slate-900 text-white">
                หน่วย {unitId}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                <Clock className="w-3.5 h-3.5" /> ~{blueprint.activityTimeMinutes} นาที
              </span>
              {typeof currentRubricScore === 'number' && (
                <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" /> ชิ้นงาน {currentRubricScore}/10
                </span>
              )}
            </div>
            <h3 className="text-lg sm:text-xl font-black text-slate-900 truncate">
              {blueprint.title}
            </h3>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              onClick={() => setShowUnitInfo(prev => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold cursor-pointer transition"
            >
              <Info className="w-3.5 h-3.5 text-sky-600" />
              <span>รายละเอียดหน่วย</span>
              {showUnitInfo ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
            {state.firstSubmitted && (
              <button
                type="button"
                onClick={() => setPdfModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer transition"
              >
                <Printer className="w-3.5 h-3.5 text-emerald-400" /> PDF
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Objectives & PDPA Details */}
        {showUnitInfo && (
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-700 leading-relaxed animate-fade-in">
            <div>
              <div className="font-extrabold text-slate-900 mb-1">🎯 จุดประสงค์การเรียนรู้</div>
              <ul className="list-disc list-inside space-y-0.5">
                {blueprint.objectives.map((obj, idx) => (
                  <li key={idx}>{obj}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-1.5">
              <div>
                <strong className="text-slate-900">ชิ้นงานที่ได้:</strong> {blueprint.outcomesText}
              </div>
              <div>
                <strong className="text-slate-900">สิ่งที่ควรเตรียม:</strong> {blueprint.preparationText}
              </div>
              <div className="text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2 flex items-start gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span><strong>PDPA:</strong> {blueprint.pdpaNoticeText}</span>
              </div>
            </div>
          </div>
        )}

        {/* Clean 5-Stage Stepper */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {stages.map(st => {
            const isCurrent = activeStage === st.key;
            return (
              <button
                key={st.key}
                type="button"
                onClick={() => {
                  setStatusBanner(null);
                  setActiveStage(st.key);
                }}
                className={`px-3 py-2.5 rounded-2xl border text-left transition cursor-pointer flex items-center gap-2 ${isCurrent
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : st.done
                    ? 'bg-emerald-50/70 text-emerald-950 border-emerald-200 hover:bg-emerald-100/60'
                    : 'bg-slate-50 text-slate-600 border-slate-200/80 hover:bg-slate-100'
                  }`}
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0 ${isCurrent
                    ? 'bg-teal-400 text-slate-950'
                    : st.done
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-600'
                    }`}
                >
                  {st.done && !isCurrent ? '✓' : st.num}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold truncate">{st.label}</div>
                  <div className={`text-[10px] ${isCurrent ? 'text-slate-300' : 'text-slate-400'}`}>{st.time}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {statusBanner && (
        <div className="px-4 py-3 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs sm:text-sm font-bold flex items-center gap-2">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{statusBanner}</span>
        </div>
      )}

      {/* =====================================================================
          STAGE 1: เปิดสถานการณ์
         ===================================================================== */}
      {activeStage === 'step1' && (
        <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-7 shadow-xs space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="text-xs font-extrabold text-sky-700">ขั้นที่ 1 จาก 5 • เปิดสถานการณ์ ({blueprint.step1.timeText})</span>
              <h4 className="text-base sm:text-lg font-black text-slate-900 mt-0.5">{blueprint.step1.goalText}</h4>
            </div>
            {!stageVideos?.step1 && (
              <VoiceNarratorButton
                text={`${blueprint.step1.contextTitle} ${blueprint.step1.contextDescription} คำถามคือ ${blueprint.step1.questionPrompt}`}
                label="ฟังเสียงสถานการณ์"
              />
            )}
          </div>

          {stageVideos?.step1 ? (
            <div className="bg-slate-950 rounded-3xl overflow-hidden border border-slate-800 shadow-md">
              <div className="px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-amber-300">
                  🎬 คลิปเปิดสถานการณ์ หน่วย {unitId} (มีเสียงบรรยาย)
                </span>
                <span className="text-[11px] font-semibold text-slate-400">
                  กดปุ่มเล่นเพื่อรับชมก่อนตอบคำถาม
                </span>
              </div>
              <video
                key={stageVideos.step1}
                controls
                playsInline
                preload="metadata"
                className="w-full max-h-[460px] bg-black block"
              >
                <source src={stageVideos.step1} type="video/mp4" />
                เบราว์เซอร์ของท่านไม่รองรับการเล่นวิดีโอ HTML5
              </video>
            </div>
          ) : (
            <>
              {/* Visual Mockup Front-and-Center */}
              <UnitStep1VisualMockup unitId={unitId} />

              {/* Toggleable Full Context Text (Avoids duplicating mockup text) */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5">
                <button
                  type="button"
                  onClick={() => setShowStep1FullText(prev => !prev)}
                  className="w-full flex items-center justify-between text-left text-xs font-bold text-slate-700 cursor-pointer"
                >
                  <span>📄 {blueprint.step1.contextTitle} (แตะเพื่อ{showStep1FullText ? 'ซ่อน' : 'อ่านรายละเอียดเพิ่มเติม'})</span>
                  {showStep1FullText ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
                </button>
                {showStep1FullText && (
                  <p className="mt-2.5 pt-2.5 border-t border-slate-200 text-xs sm:text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                    {blueprint.step1.contextDescription}
                  </p>
                )}
              </div>
            </>
          )}

          {/* Decision Question */}
          <div className="space-y-2.5">
            <div className="text-sm font-extrabold text-slate-900">{blueprint.step1.questionPrompt}</div>
            <div className="space-y-2">
              {blueprint.step1.options.map(opt => {
                const isSelected = state.step1ChoiceId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setState(prev => ({ ...prev, step1ChoiceId: opt.id }))}
                    className={`w-full text-left p-4 rounded-2xl border transition cursor-pointer ${isSelected
                      ? 'bg-sky-50/70 border-sky-500 ring-2 ring-sky-500/15'
                      : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
                      }`}
                  >
                    <div className="text-xs sm:text-sm font-bold text-slate-900">{opt.label}</div>
                    {isSelected && opt.immediateConsequence && (
                      <div
                        className={`mt-2.5 p-3 rounded-xl text-xs leading-relaxed ${opt.isRecommended
                          ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                          : 'bg-amber-50 text-amber-900 border border-amber-200'
                          }`}
                      >
                        <strong>ผลที่เกิดขึ้น:</strong> {opt.immediateConsequence}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {state.step1ChoiceId && blueprint.step1.recommendedNote && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
                💡 {blueprint.step1.recommendedNote}
              </div>
            )}
          </div>

          {blueprint.step1.extraSurveyPrompts && blueprint.step1.extraSurveyPrompts.length > 0 && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="text-xs sm:text-sm font-extrabold text-slate-900">
                📌 ข้อมูลตั้งต้นของโรงเรียนท่าน (ระบบจะยกไปช่วยในขั้นลงมือปฏิบัติ)
              </div>
              {blueprint.step1.extraSurveyPrompts.map(sp => (
                <div key={sp.key}>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{sp.label}</label>
                  <input
                    type="text"
                    value={state.step1SurveyAnswers[sp.key] || ''}
                    onChange={e =>
                      setState(prev => ({
                        ...prev,
                        step1SurveyAnswers: { ...prev.step1SurveyAnswers, [sp.key]: e.target.value }
                      }))
                    }
                    placeholder={sp.placeholder}
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm text-slate-900"
                  />
                </div>
              ))}
            </div>
          )}

          {/* Confidence Rating 1-5 */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="text-xs sm:text-sm font-extrabold text-slate-900">{blueprint.step1.confidencePrompt}</div>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5].map(val => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setState(prev => ({ ...prev, preConfidence: val }))}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${state.preConfidence === val
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                >
                  ระดับ {val} {val === 1 ? '(น้อยที่สุด)' : val === 5 ? '(มั่นใจมาก)' : ''}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setActiveStage('step2')}
              className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
            >
              ถัดไป: ขั้นที่ 2 เรียนรู้ <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          STAGE 2: เรียนรู้ (แบ่งเป็น 3 แท็บย่อย: คลิป -> อินโฟกราฟิก -> ฝึกจัดกลุ่ม)
         ===================================================================== */}
      {activeStage === 'step2' && (
        <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-7 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-extrabold text-indigo-700">ขั้นที่ 2 จาก 5 • เรียนรู้ ({blueprint.step2.timeText})</span>
              <h4 className="text-base sm:text-lg font-black text-slate-900 mt-0.5">{blueprint.step2.goalText}</h4>
            </div>
            {/* 3-Tab Sub-Stepper */}
            <div className="inline-flex p-1 rounded-2xl bg-slate-100 border border-slate-200/80 gap-1">
              {[
                { id: 'video' as const, label: '🎬 1. ดูคลิปสรุป' },
                { id: 'infographic' as const, label: '📊 2. อินโฟกราฟิก' },
                { id: 'practice' as const, label: '🎯 3. ฝึกจัดหมวดหมู่' }
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStep2Tab(tab.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${step2Tab === tab.id
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                    }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {step2Tab === 'video' && (
            <div className="space-y-4 animate-fade-in">
              {stageVideos?.step2 ? (
                <div className="bg-slate-950 rounded-3xl overflow-hidden border border-slate-800 shadow-md">
                  <div className="px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-indigo-300">
                      🎬 คลิปสรุปเนื้อหา หน่วย {unitId} (มีเสียงบรรยาย)
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      กดปุ่มเล่นเพื่อรับชมเนื้อหาหลัก
                    </span>
                  </div>
                  <video
                    key={stageVideos.step2}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full max-h-[460px] bg-black block"
                  >
                    <source src={stageVideos.step2} type="video/mp4" />
                    เบราว์เซอร์ของท่านไม่รองรับการเล่นวิดีโอ HTML5
                  </video>
                </div>
              ) : (
                <InteractiveUnitVideoCard unitId={unitId} />
              )}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setStep2Tab('infographic')}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  ดูอินโฟกราฟิกสรุปประเด็น <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step2Tab === 'infographic' && (
            <div className="space-y-5 animate-fade-in">
              <UnitStep2VisualInfographic unitId={unitId} />

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-extrabold text-slate-900">
                    {blueprint.step2.infographicTitle}
                  </span>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    แตะอ่านแล้ว {state.openedCards.length}/{blueprint.step2.infographicCards.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {blueprint.step2.infographicCards.map(card => {
                    const isOpen = state.openedCards.includes(card.id);
                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => {
                          if (!isOpen) {
                            setState(prev => ({ ...prev, openedCards: [...prev.openedCards, card.id] }));
                          }
                        }}
                        className={`p-4 rounded-2xl border text-left transition cursor-pointer ${isOpen
                          ? 'bg-sky-50/50 border-sky-300'
                          : 'bg-slate-50 border-slate-200 hover:border-sky-300'
                          }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-extrabold text-xs sm:text-sm text-slate-900">{card.title}</span>
                          {isOpen ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <Eye className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{card.subtitle}</div>
                        {isOpen ? (
                          <ul className="mt-2.5 pt-2.5 border-t border-sky-200/70 list-disc list-inside text-xs text-slate-700 space-y-1">
                            {card.points.map((pt, i) => (
                              <li key={i}>{pt}</li>
                            ))}
                          </ul>
                        ) : (
                          <div className="mt-2 text-xs font-bold text-sky-700">แตะเพื่อดูสรุป →</div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-between">
                <button
                  type="button"
                  onClick={() => setStep2Tab('video')}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" /> ดูคลิปสรุป
                </button>
                <button
                  type="button"
                  onClick={() => setStep2Tab('practice')}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  ไปฝึกจัดหมวดหมู่ <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step2Tab === 'practice' && (
            <div className="space-y-4 animate-fade-in">
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-extrabold text-slate-900">
                    {blueprint.step2.sortingTitle}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setState(prev => ({
                        ...prev,
                        sortingAnswers: {},
                        sortingRetryCount: prev.sortingRetryCount + 1
                      }))
                    }
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> ลองใหม่
                  </button>
                </div>

                <div className="space-y-2.5">
                  {blueprint.step2.sortingItems.map(item => {
                    const chosenCat = state.sortingAnswers[item.id];
                    const isCorrect = chosenCat === item.correctCategory;
                    return (
                      <div key={item.id} className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-2">
                        <div className="text-xs sm:text-sm font-bold text-slate-900">{item.text}</div>
                        <div className="flex flex-wrap gap-1.5">
                          {blueprint.step2.sortingCategories.map(cat => {
                            const active = chosenCat === cat;
                            return (
                              <button
                                key={cat}
                                type="button"
                                onClick={() =>
                                  setState(prev => ({
                                    ...prev,
                                    sortingAnswers: { ...prev.sortingAnswers, [item.id]: cat }
                                  }))
                                }
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${active
                                  ? isCorrect
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-rose-600 text-white border-rose-600'
                                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                  }`}
                              >
                                {cat}
                              </button>
                            );
                          })}
                        </div>
                        {chosenCat && (
                          <div
                            className={`p-2.5 rounded-xl text-xs font-semibold ${isCorrect ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'
                              }`}
                          >
                            {isCorrect ? '✓ ถูกต้อง! ' : `เฉลยคือ “${item.correctCategory}” — `}
                            {item.reason}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setActiveStage('step1')}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" /> ขั้นที่ 1
                </button>
                <button
                  type="button"
                  onClick={() => setActiveStage('step3')}
                  className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  ถัดไป: ขั้นที่ 3 ดูตัวอย่าง <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          STAGE 3: ดูตัวอย่าง (แบ่งเป็น 2 แท็บย่อย: ตัวอย่างดี | จับจุดผิดพลาด)
         ===================================================================== */}
      {activeStage === 'step3' && (
        <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-7 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-extrabold text-teal-700">ขั้นที่ 3 จาก 5 • ดูตัวอย่าง ({blueprint.step3.timeText})</span>
              <h4 className="text-base sm:text-lg font-black text-slate-900 mt-0.5">{blueprint.step3.goalText}</h4>
            </div>
            {!isModule3Unit && (
              <div className="flex items-center gap-2 flex-wrap">
                <div className="inline-flex p-1 rounded-2xl bg-slate-100 border border-slate-200/80 gap-1">
                  <button
                    type="button"
                    onClick={() => setStep3Tab('example')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${step3Tab === 'example' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                      }`}
                  >
                    {stageVideos?.step3 ? '🎬 1. ดูคลิปตัวอย่าง' : '🔍 1. ตัวอย่างชิ้นงานดี'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep3Tab('flaw')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${step3Tab === 'flaw' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                      }`}
                  >
                    ⚡ 2. จับจุดผิดพลาด
                  </button>
                </div>
                {!stageVideos?.step3 && (
                  <VoiceNarratorButton
                    text={blueprint.step3.hotspots.map((h, i) => `จุดที่ ${i + 1} ${h.field}: ${h.hotspotExplanation}`).join(' ')}
                    label="ฟังคำอธิบาย"
                  />
                )}
              </div>
            )}
          </div>

          {isModule3Unit ? (
            <div className="space-y-4">
              {stageVideos?.step3 && (
                <div className="bg-slate-950 rounded-3xl overflow-hidden border border-slate-800 shadow-md">
                  <div className="px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-teal-300">
                      🎬 คลิปดูตัวอย่าง หน่วย {unitId} (มีเสียงบรรยาย)
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      กดปุ่มเล่นเพื่อรับชมตัวอย่างก่อนเปิดเคล็ดลับและจับผิด
                    </span>
                  </div>
                  <video
                    key={stageVideos.step3}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full max-h-[460px] bg-black block"
                  >
                    <source src={stageVideos.step3} type="video/mp4" />
                    เบราว์เซอร์ของท่านไม่รองรับการเล่นวิดีโอ HTML5
                  </video>
                </div>
              )}
              <Module3Step3Game
                key={`m3-s3-${unitId}-${userEmail}`}
                unitId={unitId}
                userKey={userEmail}
                onProgressChange={(tipsCount, flawsCount) => {
                  setState(prev => ({
                    ...prev,
                    tappedHotspots: Array.from({ length: tipsCount }, (_, i) => `m3_tip_${i}`),
                    selectedFlaws: Array.from({ length: flawsCount }, (_, i) => `m3_flaw_${i}`)
                  }));
                }}
                onBackToStep2={() => setActiveStage('step2')}
                onGoToStep4={() => setActiveStage('step4')}
              />
            </div>
          ) : (
            <>
              {step3Tab === 'example' && (
            <div className="space-y-4 animate-fade-in">
              {stageVideos?.step3 ? (
                <div className="bg-slate-950 rounded-3xl overflow-hidden border border-slate-800 shadow-md">
                  <div className="px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-teal-300">
                      🎬 คลิปดูตัวอย่าง หน่วย {unitId} (มีเสียงบรรยาย)
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      กดปุ่มเล่นเพื่อดูตัวอย่างการออกแบบชิ้นงาน
                    </span>
                  </div>
                  <video
                    key={stageVideos.step3}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full max-h-[460px] bg-black block"
                  >
                    <source src={stageVideos.step3} type="video/mp4" />
                    เบราว์เซอร์ของท่านไม่รองรับการเล่นวิดีโอ HTML5
                  </video>
                </div>
              ) : (
                <>
                  <UnitStep3VisualMockup unitId={unitId} />

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs sm:text-sm font-extrabold text-slate-900">{blueprint.step3.exampleTitle}</span>
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        แตะดูแล้ว {state.tappedHotspots.length}/{blueprint.step3.hotspots.length} จุด
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {blueprint.step3.hotspots.map((hs, idx) => {
                        const tapped = state.tappedHotspots.includes(hs.id);
                        return (
                          <button
                            key={hs.id}
                            type="button"
                            onClick={() => {
                              if (!tapped) {
                                setState(prev => ({ ...prev, tappedHotspots: [...prev.tappedHotspots, hs.id] }));
                              }
                            }}
                            className={`p-4 rounded-2xl border text-left transition cursor-pointer space-y-2 ${tapped
                              ? 'bg-emerald-50/50 border-emerald-300'
                              : 'bg-slate-50 border-slate-200 hover:border-teal-300'
                              }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-slate-900">
                                {idx + 1}. {hs.field}
                              </span>
                              <span className={`text-[11px] font-bold ${tapped ? 'text-emerald-700' : 'text-teal-700'}`}>
                                {tapped ? '✓ อ่านแล้ว' : 'แตะดูจุดเด่น'}
                              </span>
                            </div>
                            <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 text-xs text-slate-800 whitespace-pre-line">
                              {hs.exampleText}
                            </div>
                            {tapped && (
                              <div className="text-xs font-semibold text-emerald-800 leading-relaxed">
                                💡 {hs.hotspotExplanation}
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setStep3Tab('flaw')}
                  className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  ไปลองจับจุดผิดพลาด <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step3Tab === 'flaw' && (
            <div className="space-y-4 animate-fade-in">
              <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-3">
                <div>
                  <div className="text-xs sm:text-sm font-extrabold text-amber-950">{blueprint.step3.flawActivityTitle}</div>
                  <div className="text-xs text-amber-800 mt-0.5">{blueprint.step3.flawActivityInstruction}</div>
                </div>

                <div className="space-y-2.5">
                  {blueprint.step3.flawItems.map(flaw => {
                    const selected = state.selectedFlaws.includes(flaw.id);
                    return (
                      <button
                        key={flaw.id}
                        type="button"
                        onClick={() => {
                          if (!selected) {
                            setState(prev => ({ ...prev, selectedFlaws: [...prev.selectedFlaws, flaw.id] }));
                          }
                        }}
                        className={`w-full text-left p-3.5 rounded-2xl bg-white border transition cursor-pointer ${selected
                          ? flaw.isFlawed
                            ? 'border-rose-400 ring-2 ring-rose-400/15'
                            : 'border-emerald-400 ring-2 ring-emerald-400/15'
                          : 'border-slate-200 hover:border-amber-400'
                          }`}
                      >
                        <div className="text-xs sm:text-sm font-bold text-slate-900">
                          [{flaw.field}] {flaw.text}
                        </div>
                        {selected && (
                          <div
                            className={`mt-2 text-xs font-bold ${flaw.isFlawed ? 'text-rose-700' : 'text-emerald-700'
                              }`}
                          >
                            {flaw.explanation}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setActiveStage('step2')}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" /> ขั้นที่ 2
                </button>
                <button
                  type="button"
                  onClick={() => setActiveStage('step4')}
                  className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  ถัดไป: ขั้นที่ 4 ลงมือปฏิบัติ <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
            </>
          )}
        </div>
      )}

      {/* =====================================================================
          STAGE 4: ลงมือปฏิบัติ + เหตุการณ์แทรก (คงช่องพิมพ์ครบตามคู่มือเดิม 100%)
         ===================================================================== */}
      {activeStage === 'step4' && (
        <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-7 shadow-xs space-y-5">
          <div>
            <span className="text-xs font-extrabold text-emerald-700">ขั้นที่ 4 จาก 5 • ลงมือปฏิบัติ ({blueprint.step4.timeText})</span>
            <h4 className="text-base sm:text-lg font-black text-slate-900 mt-0.5">{blueprint.step4.goalText}</h4>
            <p className="text-xs text-slate-600 mt-1.5 bg-sky-50/70 border border-sky-200/80 rounded-2xl p-3 leading-relaxed">
              {blueprint.step4.instructionBanner}
            </p>
          </div>

          {unitId === '2.3' && <UnitStep2VisualInfographic unitId="2.3" />}

          {(Object.keys(state.step1SurveyAnswers).length > 0 || crossUnit2_2Summary || unitId === '4.2') && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <div className="font-extrabold text-slate-900">📌 ข้อมูลอ้างอิงประกอบการกรอกแผน</div>
              {Object.entries(state.step1SurveyAnswers).map(([k, v]) =>
                v ? (
                  <div key={k} className="text-slate-700">
                    • จากขั้นที่ 1: <em>“{v}”</em>
                  </div>
                ) : null
              )}
              {crossUnit2_2Summary && (
                <div className="text-indigo-900">
                  • <strong>ผลความพร้อมดิจิทัลจากหน่วย 2.2:</strong> {crossUnit2_2Summary}
                </div>
              )}
              {unitId === '4.2' && (
                <div className="mt-1 p-3 rounded-xl bg-white border border-slate-200 text-slate-600 leading-relaxed">
                  <strong className="text-slate-800 block mb-0.5">📋 แบบวัดความมั่นใจครู 5 ข้อ (1–5):</strong>
                  1) ใช้เครื่องมือในงานประจำได้เอง • 2) แก้ปัญหาเบื้องต้นหรือรู้แหล่งถาม • 3) ช่วยงานเสร็จเร็ว/ดีขึ้นจริง • 4) กล้าลองใช้ในชั้นเรียน • 5) แนะนำเพื่อนครูเบื้องต้นได้
                </div>
              )}
            </div>
          )}

          {/* Practice Form Fields: Module 3 Game | Module 4 Game | Generic Mission Game | Standard Form */}
          {isModule3Unit ? (
            <Module3Step4Game
              key={`m3-s4-${unitId}-${userEmail}`}
              unitId={unitId}
              userKey={userEmail}
              personTitleRegex={PERSON_TITLE_REGEX}
              onSyncToParent={(rubricFormData, urgentReply, urgentOpened) => {
                setState(prev => ({
                  ...prev,
                  formData: { ...prev.formData, ...rubricFormData },
                  injectedReply: urgentReply,
                  draftSaved: urgentOpened || prev.draftSaved
                }));
              }}
            />
          ) : unitId === '4.1' ? (
            <Module4Unit41Game
              key={`m4-41-${userEmail}`}
              userKey={userEmail}
              onSyncToParent={(rubricFormData, injectedReply, isCompleted) => {
                setState(prev => ({
                  ...prev,
                  formData: { ...prev.formData, ...rubricFormData },
                  injectedReply,
                  draftSaved: isCompleted || prev.draftSaved
                }));
              }}
            />
          ) : unitId === '4.2' ? (
            <Module4Unit42Game
              key={`m4-42-${userEmail}`}
              userKey={userEmail}
              onSyncToParent={(rubricFormData, injectedReply, isCompleted) => {
                setState(prev => ({
                  ...prev,
                  formData: { ...prev.formData, ...rubricFormData },
                  injectedReply,
                  draftSaved: isCompleted || prev.draftSaved
                }));
              }}
            />
          ) : step4GameSpecs ? (
            <Step4MissionGame
              fields={blueprint.step4.fields}
              stageSpecs={step4GameSpecs}
              formData={state.formData}
              onUpdateFormData={updater =>
                setState(prev => ({
                  ...prev,
                  formData: updater(prev.formData)
                }))
              }
              personTitleRegex={PERSON_TITLE_REGEX}
              broadVisionRegex={BROAD_VISION_WORDS_REGEX}
              whyNotRegex={WHY_NOT_QUESTION_REGEX}
            />
          ) : (
            <div className="space-y-4">
              {blueprint.step4.fields.map(field => {
                const val = state.formData[field.key] || '';
                const hasTitleWarning = field.warnIfStartsWithPersonTitle && PERSON_TITLE_REGEX.test(val);
                const hasBroadWarning = field.warnIfBroadVisionWords && BROAD_VISION_WORDS_REGEX.test(val);
                const hasWhyNotWarning = field.warnIfWhyNotQuestion && WHY_NOT_QUESTION_REGEX.test(val);

                return (
                  <div key={field.key} className="space-y-1.5">
                    <label className="block text-xs sm:text-sm font-extrabold text-slate-900">{field.label}</label>
                    {field.type === 'select' && field.options ? (
                      <select
                        value={val}
                        onChange={e =>
                          setState(prev => ({
                            ...prev,
                            formData: { ...prev.formData, [field.key]: e.target.value }
                          }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 text-xs sm:text-sm text-slate-900"
                      >
                        {field.options.map(opt => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : field.type === 'text' ? (
                      <input
                        type="text"
                        value={val}
                        onChange={e =>
                          setState(prev => ({
                            ...prev,
                            formData: { ...prev.formData, [field.key]: e.target.value }
                          }))
                        }
                        placeholder={field.placeholder}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 text-xs sm:text-sm text-slate-900"
                      />
                    ) : (
                      <textarea
                        rows={field.rows || 3}
                        value={val}
                        onChange={e =>
                          setState(prev => ({
                            ...prev,
                            formData: { ...prev.formData, [field.key]: e.target.value }
                          }))
                        }
                        placeholder={field.placeholder}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 text-xs sm:text-sm text-slate-900 leading-relaxed"
                      />
                    )}

                    {hasTitleWarning && (
                      <div className="text-xs font-semibold text-amber-700">
                        ⚠️ PDPA: พบคำนำหน้าชื่อบุคคล กรุณาใช้ “บทบาท” หรือ “รหัส” แทนชื่อจริง
                      </div>
                    )}
                    {hasBroadWarning && (
                      <div className="text-xs font-semibold text-amber-700">
                        ⚠️ พบคำขวัญกว้าง (“เป็นเลิศ/ก้าวไกล/ชั้นนำ/สู่สากล”) แนะนำให้ระบุสิ่งที่นักเรียนทำได้จริง
                      </div>
                    )}
                    {hasWhyNotWarning && (
                      <div className="text-xs font-semibold text-amber-700">
                        ⚠️ พบคำถามขึ้นต้น “ทำไมไม่...” แนะนำให้ใช้คำถามเปิด เช่น “เกิดอะไรขึ้นบ้าง / ครูเห็นอะไรในนักเรียน”
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {!isModule3Unit && !isModule4Unit && (
            <>
              <button
                type="button"
                onClick={handleSaveStep4Draft}
                className="w-full py-3 px-4 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs transition"
              >
                <FileText className="w-4 h-4" />
                <span>บันทึกร่าง และเปิดเหตุการณ์แทรก / แชตจำลอง</span>
              </button>

              {/* Injected Event / Role Chat Simulation */}
              {state.draftSaved && (
                <div className="p-5 rounded-2xl bg-amber-50/80 border-2 border-amber-300 space-y-3.5 animate-fade-in">
                  <div className="flex items-center gap-2 text-amber-950 font-extrabold text-sm">
                    <MessageSquare className="w-4 h-4 text-amber-700" />
                    <span>{blueprint.step4.injectedEvent.senderLabel}</span>
                  </div>

                  {activeRoleSequence ? (
                    <div className="space-y-3">
                      <div className="text-xs font-bold text-amber-900">
                        {activeRoleSequence.roleLabel} — ตอบข้อความ 3 ข้อความต่อเนื่อง
                      </div>
                      {activeRoleSequence.messages.map(msg => {
                        const isUnlocked = msg.index === 1 || (state.roleChatReplies[msg.index - 1] || '').trim().length >= 5;
                        if (!isUnlocked) return null;
                        return (
                          <div key={msg.index} className="p-3.5 rounded-xl bg-white border border-amber-200 space-y-2">
                            <div className="text-xs sm:text-sm font-bold text-slate-900">💬 {msg.incomingText}</div>
                            <textarea
                              rows={2}
                              value={state.roleChatReplies[msg.index] || ''}
                              onChange={e =>
                                setState(prev => ({
                                  ...prev,
                                  roleChatReplies: { ...prev.roleChatReplies, [msg.index]: e.target.value }
                                }))
                              }
                              placeholder={`พิมพ์คำตอบข้อความที่ ${msg.index} แบบสองทาง (รับรู้ • ตอบตรงประเด็น • สิ่งที่จะทำต่อพร้อมเวลา • เปิดให้คุยต่อ)...`}
                              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white text-xs sm:text-sm"
                            />
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="p-3.5 rounded-xl bg-white border border-amber-200 text-xs sm:text-sm text-slate-900">
                        💬 <strong>ข้อความที่เข้ามา:</strong> {blueprint.step4.injectedEvent.incomingMessage}
                      </div>
                      <label className="block text-xs font-bold text-amber-950">
                        {blueprint.step4.injectedEvent.replyPrompt}
                      </label>
                      <textarea
                        rows={3}
                        value={state.injectedReply}
                        onChange={e => setState(prev => ({ ...prev, injectedReply: e.target.value }))}
                        placeholder="พิมพ์คำตอบของท่าน และปรับแผนด้านบนได้หากข้อมูลใหม่กระทบแผนเดิม..."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-amber-300 text-xs sm:text-sm"
                      />
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          <div className="flex justify-between pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setActiveStage('step3')}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> ขั้นที่ 3
            </button>
            <button
              type="button"
              onClick={() => {
                handleSaveStep4Draft();
                setActiveStage('step5');
              }}
              className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
            >
              ถัดไป: ขั้นที่ 5 ส่งงาน & สะท้อนคิด <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          STAGE 5: ตรวจสอบ ส่งงาน สะท้อนคิด (คงองค์ประกอบเดิมครบ แต่จัดวางโปร่งสบายตา)
         ===================================================================== */}
      {activeStage === 'step5' && (
        <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-7 shadow-xs space-y-5">
          <div>
            <span className="text-xs font-extrabold text-purple-700">ขั้นที่ 5 จาก 5 • ส่งงาน & สะท้อนคิด ({blueprint.step5.timeText})</span>
            <h4 className="text-base sm:text-lg font-black text-slate-900 mt-0.5">{blueprint.step5.goalText}</h4>
          </div>

          {/* 5.0 สรุปข้อความชิ้นงานรวมทุกด่าน + ปุ่มคัดลอกงานทั้งหมด */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs sm:text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-teal-600" />
                <span>ข้อความชิ้นงานรวมทุกด่าน (พร้อมตรวจและคัดลอก)</span>
              </div>
              <button
                type="button"
                onClick={handleCopyAllWork}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[34px] rounded-xl bg-white hover:bg-teal-50 text-slate-800 border border-slate-300 hover:border-teal-400 text-xs font-bold cursor-pointer transition"
              >
                {copiedAllWork ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">คัดลอกครบทุกด่านแล้ว</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-teal-600" />
                    <span>คัดลอกงานทั้งหมด</span>
                  </>
                )}
              </button>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {blueprint.step4.fields.map((f, idx) => (
                <div key={f.key} className="p-3 rounded-xl bg-white border border-slate-200/80 text-xs">
                  <div className="font-extrabold text-slate-900 mb-1">
                    {idx + 1}. {f.label}
                  </div>
                  <div className="text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {(cleanFormData[f.key] || '').trim() || <span className="text-slate-400">(ยังไม่ได้กรอก)</span>}
                  </div>
                </div>
              ))}
              {state.injectedReply.trim() && (
                <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs">
                  <div className="font-extrabold text-amber-950 mb-1">⚡ คำตอบเหตุการณ์แทรก</div>
                  <div className="text-slate-800 whitespace-pre-wrap leading-relaxed">{state.injectedReply}</div>
                </div>
              )}
            </div>
          </div>

          {/* 5.1 Self-Assessment & Checklist */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
            <div className="text-xs sm:text-sm font-extrabold text-slate-900">
              1. ประเมินตนเองตามเกณฑ์ 4 ข้อ (เต็ม 10 คะแนน) & ตรวจ Checklist
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {unitDef?.rubric.map(r => (
                <div key={r.id} className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-900">{r.title}</span>
                    <span className="text-[11px] font-bold text-slate-400">เต็ม {r.maxScore}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 leading-snug">{r.high.desc}</div>
                  <div className="flex gap-1.5 pt-1">
                    {[r.low.score, r.medium.score, r.high.score].map((sc, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() =>
                          setState(prev => ({ ...prev, selfRatings: { ...prev.selfRatings, [r.id]: sc } }))
                        }
                        className={`flex-1 py-1.5 rounded-lg text-xs font-extrabold border transition cursor-pointer ${state.selfRatings[r.id] === sc
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                      >
                        {sc} คะแนน
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-200/80">
              {autoCheckResults.map((ac, idx) => (
                <div
                  key={idx}
                  className={`flex items-center gap-2 text-xs font-semibold ${ac.passed ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                >
                  {ac.passed ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                  <span>{ac.label}</span>
                </div>
              ))}
              {blueprint.step5.manualChecklistItems.map((mc, idx) => {
                const checked = !!state.manualChecks[idx];
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      setState(prev => ({
                        ...prev,
                        manualChecks: { ...prev.manualChecks, [idx]: !checked }
                      }))
                    }
                    className="w-full text-left flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    {checked ? (
                      <CheckSquare className="w-4 h-4 text-sky-600 shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span>{mc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5.2 Submit & Score + Collapsible Model Answer */}
          {!state.firstSubmitted ? (
            <button
              type="button"
              onClick={handleFirstSubmitWork}
              className="w-full py-3.5 px-5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm transition"
            >
              <Send className="w-4 h-4" />
              <span>ส่งงานหน่วย {unitId} (บันทึกคะแนน & เปิดแนวคำตอบ)</span>
            </button>
          ) : (
            <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-300 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-black text-emerald-950 text-base">
                  ✓ ผลการประเมินชิ้นงาน: {state.firstEvaluation?.totalScore ?? existingSubmission?.totalScore ?? 0} / 10 คะแนน
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveStage('step4')}
                    className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold cursor-pointer"
                  >
                    ✎ ปรับแก้แผน
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveRevisionForPdf}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-emerald-400" /> ดาวน์โหลด PDF (A4)
                  </button>
                </div>
              </div>

              {state.firstEvaluation && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {state.firstEvaluation.feedbacks.map(fb => (
                    <div key={fb.criterionId} className="p-3 rounded-xl bg-white border border-emerald-200/80 text-xs">
                      <div className="font-extrabold text-slate-900">
                        {fb.title}: {fb.score}/{fb.maxScore}
                      </div>
                      <div className="text-slate-600 mt-0.5">{fb.comment}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Collapsible Model Answer */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowModelAnswer(prev => !prev)}
                  className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-white border border-sky-200 text-xs font-extrabold text-sky-900 hover:bg-sky-50 cursor-pointer transition"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-sky-600" />
                    ดูแนวคำตอบและจุดที่ต้องจับ (เปรียบเทียบหลังส่งงาน)
                  </span>
                  {showModelAnswer ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {showModelAnswer && (
                  <div className="mt-2 p-4 rounded-xl bg-sky-50/70 border border-sky-200 text-xs text-slate-800 space-y-2 animate-fade-in">
                    {activeRoleSequence ? (
                      activeRoleSequence.messages.map(m => (
                        <div key={m.index}>
                          <div><strong>ข้อความที่ {m.index}:</strong> {m.goodAnswerGuide}</div>
                          <div className="text-sky-800">จุดที่ต้องจับ: {m.mustCatch}</div>
                        </div>
                      ))
                    ) : (
                      <>
                        <div><strong>แนวคำตอบที่ดี:</strong> {blueprint.step4.injectedEvent.goodResponseGuide}</div>
                        <div className="text-rose-700"><strong>สิ่งที่ควรหลีกเลี่ยง:</strong> {blueprint.step4.injectedEvent.avoidGuide}</div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Special Course-Wide 10-Unit + 4-Module Summary for Unit 4.2 */}
          {blueprint.step5.isFinalCourseUnit && (
            <div className="p-5 rounded-2xl bg-slate-900 text-white space-y-4">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
                <h4 className="text-sm sm:text-base font-extrabold">
                  สรุปผลรวมทั้งหลักสูตร (10 ชิ้นงาน + แบบวัด 4 โมดูล)
                </h4>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="bg-white/10 rounded-xl p-3 space-y-1.5">
                  <div className="font-bold text-amber-300">คะแนนชิ้นงาน 10 หน่วย (เกณฑ์ผ่าน ≥ 80/100)</div>
                  {courseWideSummaryRows.map(row => (
                    <div key={row.id} className="flex justify-between border-b border-white/10 pb-1 last:border-none">
                      <span className="truncate pr-2">{row.title}</span>
                      <span className="font-bold shrink-0">{row.rubricScore !== null ? `${row.rubricScore}/10` : '-'}</span>
                    </div>
                  ))}
                </div>
                <div className="bg-white/10 rounded-xl p-3 space-y-1.5">
                  <div className="font-bold text-emerald-300">พัฒนาการแบบวัดประจำ 4 โมดูล (เต็ม 6/โมดูล)</div>
                  {moduleSjtSummaryRows.map(row => {
                    const delta = row.preScore !== null && row.postScore !== null ? row.postScore - row.preScore : null;
                    return (
                      <div key={row.moduleNumber} className="flex justify-between border-b border-white/10 pb-1.5 last:border-none">
                        <span>Mod {row.moduleNumber}: {row.title}</span>
                        <span className="font-bold shrink-0">
                          {row.preScore !== null ? row.preScore : '-'} → {row.postScore !== null ? row.postScore : '-'}
                          {delta !== null && (
                            <span className={delta >= 0 ? ' text-emerald-400' : ' text-rose-300'}>
                              {' '}({delta >= 0 ? `+${delta}` : delta})
                            </span>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 5.4 Reflection (Both prompts preserved) & Post-Confidence */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3.5">
            <div className="text-xs sm:text-sm font-extrabold text-slate-900">
              2. บันทึกสะท้อนคิด 2 ข้อ & ความมั่นใจหลังเรียน
            </div>

            {crossUnit4_1Vision && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                <strong>วิสัยทัศน์ดิจิทัลจากหน่วย 4.1:</strong> “{crossUnit4_1Vision}”
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">{blueprint.step5.reflectionPrompt1}</label>
                <textarea
                  rows={2}
                  value={state.reflection1}
                  onChange={e => setState(prev => ({ ...prev, reflection1: e.target.value }))}
                  placeholder="พิมพ์บันทึกสะท้อนคิดข้อที่ 1..."
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">{blueprint.step5.reflectionPrompt2}</label>
                <textarea
                  rows={2}
                  value={state.reflection2}
                  onChange={e => setState(prev => ({ ...prev, reflection2: e.target.value }))}
                  placeholder="พิมพ์บันทึกสะท้อนคิดข้อที่ 2..."
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm"
                />
              </div>
            </div>

            <div>
              <div className="text-xs font-bold text-slate-800 mb-2">
                ความมั่นใจหลังเรียน (1–5) {state.preConfidence > 0 ? `[ก่อนเรียน: ระดับ ${state.preConfidence}]` : ''}
              </div>
              <div className="flex flex-wrap gap-2">
                {[1, 2, 3, 4, 5].map(val => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setState(prev => ({ ...prev, postConfidence: val }))}
                    className={`px-4 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${state.postConfidence === val
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                  >
                    ระดับ {val}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setActiveStage('step4')}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> ขั้นที่ 4
            </button>
            <div className="flex items-center gap-2">
              {onBackToDashboard && (
                <button
                  type="button"
                  onClick={onBackToDashboard}
                  className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs cursor-pointer"
                >
                  กลับแดชบอร์ด
                </button>
              )}
              {onNextUnit && (
                <button
                  type="button"
                  disabled={!state.firstSubmitted}
                  onClick={onNextUnit}
                  className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                >
                  <span>{nextUnitLabel || 'ไปหน่วยถัดไป'}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {pdfModalOpen && unitDef && (
        <ArtifactPdfModal
          unit={unitDef}
          submission={{
            unitId,
            formData: {
              ...cleanFormData,
              คำตอบเหตุการณ์แทรก: state.injectedReply
            },
            rubricScores: state.firstEvaluation?.scores || existingSubmission?.rubricScores || {},
            totalScore: state.firstEvaluation?.totalScore ?? existingSubmission?.totalScore ?? 0,
            reflectionNotes: [state.reflection1, state.reflection2].filter(Boolean).join('\n'),
            submittedAt: existingSubmission?.submittedAt || new Date().toISOString()
          }}
          profile={profile}
          onClose={() => setPdfModalOpen(false)}
        />
      )}
    </div>
  );
};

export default UnifiedUnitInteractive;
