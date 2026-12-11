import React, { useState, useEffect } from 'react';
import type { UserProfile, UnitSubmission } from '../types';
import { UNITS_DATA } from '../data/modulesData';
import {
  SAMPLE_SCHOOL_CONTEXT,
  SCHOOL_CHANNELS_TABLE,
  SCENARIO_D_PRACTICE,
  STEP3_HOTSPOTS_D,
  STEP3_FLAWED_PLAN_D,
  STEP4_SCENARIOS_ABC,
  STEP1_BRANCHING_DATA,
  STEP2_INFOGRAPHIC_CARDS,
  STEP2_MATCHING_ITEMS,
  STEP2_CHANNEL_QUIZ
} from '../data/unit1_1Data';
import { EvaluatorEngine } from '../utils/evaluatorEngine';
import { ArtifactPdfModal } from './ArtifactPdfModal';
import { SoundService } from '../services/audio';
import { InteractiveUnitVideoCard, VoiceNarratorButton } from './UnitRichMediaPanel';
import {
  Clock,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Bell,
  MessageSquare,
  Printer,
  Send,
  Eye,
  Radio,
  Globe,
  ShieldCheck,
  Target,
  Info,
  KeyRound
} from 'lucide-react';

interface Props {
  profile: UserProfile | null;
  existingSubmission?: UnitSubmission;
  onSubmitUnit: (sub: UnitSubmission) => void;
  onNextUnit?: () => void;
  nextUnitLabel?: string;
  onBackToDashboard?: () => void;
}

type StageId = 'step1' | 'step2' | 'step3' | 'step4' | 'step5';

interface SelectedChannelEntry {
  channelId: string;
  reason: string;
}

interface PersistedUnit1_1State {
  currentStage: StageId;
  step1StartedAt?: string;
  branch1Choice?: string;
  branch1FirstChoice?: string;
  branch2Choice?: string;
  branch2FirstChoice?: string;
  branch2Attempts: number;
  confidenceBefore: number;

  openedInfographics: string[];
  matchingAnswers: Record<string, string>;
  matchingAttempts: number;
  channelQuizAnswers: Record<string, 'ก' | 'ข' | 'ค'>;

  openedHotspots: string[];
  selectedFlawIds: string[];
  showFlawSolution: boolean;
  flawsFoundBySelf: number;

  selectedScenarioCode: 'A' | 'B' | 'C' | '';
  goalWho: string;
  goalAction: string;
  goalWhen: string;
  goalFullText: string;
  audienceMain: string;
  audienceSub: string;
  keyMessage: string;
  selectedChannels: SelectedChannelEntry[];
  draftSavedAt?: string;
  injectedReply: string;
  editCounts: Record<string, number>;

  selfRubricScores: Record<string, number>;
  manualChecklist: {
    noUnconfirmedOrPdpa: boolean;
    previewChecked: boolean;
    injectedAnsweredConsistent: boolean;
  };
  firstLockedSubmission?: {
    scenarioCode: 'A' | 'B' | 'C';
    goal: string;
    audienceMain: string;
    audienceSub: string;
    keyMessage: string;
    channelsSummary: string;
    injectedReply: string;
    submittedAt: string;
    autoScores: Record<string, number>;
    autoTotal: number;
  };
  hasRevisedOnce: boolean;
  revisedPlan?: {
    goal: string;
    audienceMain: string;
    audienceSub: string;
    keyMessage: string;
    channelsSummary: string;
    injectedReply: string;
  };
  reflectionQ1: string;
  reflectionQ2: string;
  confidenceAfter: number;
}

export const Unit1_1Interactive: React.FC<Props> = ({
  profile,
  existingSubmission,
  onSubmitUnit,
  onNextUnit,
  nextUnitLabel,
  onBackToDashboard
}) => {
  const unit = UNITS_DATA['1.1'];
  const userKey = profile?.id || profile?.name || 'guest';
  const storageKey = `luno_unit_1.1_interactive_v3_${userKey}`;

  const [state, setState] = useState<PersistedUnit1_1State>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        const validStages: StageId[] = ['step1', 'step2', 'step3', 'step4', 'step5'];
        return {
          ...parsed,
          currentStage: validStages.includes(parsed.currentStage) ? parsed.currentStage : 'step1'
        };
      }
    } catch (e) {
      console.error(e);
    }
    return {
      currentStage: existingSubmission ? 'step5' : 'step1',
      branch2Attempts: 0,
      confidenceBefore: 0,
      openedInfographics: [],
      matchingAnswers: {},
      matchingAttempts: 0,
      channelQuizAnswers: {},
      openedHotspots: [],
      selectedFlawIds: [],
      showFlawSolution: false,
      flawsFoundBySelf: 0,
      selectedScenarioCode: '',
      goalWho: '',
      goalAction: '',
      goalWhen: '',
      goalFullText: existingSubmission?.formData?.['เป้าหมาย'] || '',
      audienceMain: existingSubmission?.formData?.['ผู้รับสารหลัก'] || '',
      audienceSub: existingSubmission?.formData?.['ผู้รับสารรอง'] || '',
      keyMessage: existingSubmission?.formData?.['ข้อความหลัก'] || '',
      selectedChannels: [],
      injectedReply: existingSubmission?.formData?.['คำตอบเหตุการณ์แทรก'] || '',
      editCounts: {},
      selfRubricScores: {
        r1_goal: 2,
        r1_message: 3,
        r1_channel: 3,
        r1_reason_event: 2
      },
      manualChecklist: {
        noUnconfirmedOrPdpa: false,
        previewChecked: false,
        injectedAnsweredConsistent: false
      },
      hasRevisedOnce: false,
      reflectionQ1: '',
      reflectionQ2: '',
      confidenceAfter: 0
    };
  });

  const [showUnitInfo, setShowUnitInfo] = useState(false);
  const [showSchoolTableModal, setShowSchoolTableModal] = useState(false);
  const [collapseStep4SchoolInfo, setCollapseStep4SchoolInfo] = useState(true);
  const [step2Tab, setStep2Tab] = useState<'video' | 'cards' | 'practice'>('video');
  const [step3Tab, setStep3Tab] = useState<'example' | 'flaw'>('example');
  const [showModelAnswer, setShowModelAnswer] = useState(false);
  const [activePreviewTab, setActivePreviewTab] = useState<'line' | 'speaker' | 'fb'>('line');
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [matchingFeedback, setMatchingFeedback] = useState<Record<string, { isCorrect: boolean; message: string }>>({});
  const [isEditingPostSubmit, setIsEditingPostSubmit] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch (e) {
      console.error('Failed to auto-save Unit 1.1 state:', e);
    }
  }, [state, storageKey]);

  const updateState = (patch: Partial<PersistedUnit1_1State>) => {
    setState(prev => ({ ...prev, ...patch }));
  };

  const trackFieldEdit = (fieldKey: string) => {
    setState(prev => ({
      ...prev,
      editCounts: {
        ...prev.editCounts,
        [fieldKey]: (prev.editCounts[fieldKey] || 0) + 1
      }
    }));
  };

  const activeScenario = STEP4_SCENARIOS_ABC.find(s => s.code === state.selectedScenarioCode);

  const keyMessageLines = state.keyMessage
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean);
  const keyMessageLineCount = keyMessageLines.length;

  const formattedChannelsText = state.selectedChannels
    .map(entry => {
      const ch = SCHOOL_CHANNELS_TABLE.find(c => c.id === entry.channelId);
      return `${ch?.name || entry.channelId}: ${entry.reason.trim()}`;
    })
    .join('\n');

  const isGoalFilled =
    state.goalFullText.trim().length >= 10 &&
    (state.goalWho.trim().length > 0 || /(ผู้ปกครอง|ครอบครัว|นักเรียน|ครู|ครัวเรือน)/.test(state.goalFullText)) &&
    (state.goalWhen.trim().length > 0 || /(เวลา|ก่อน|ภายใน|วันนี้|พรุ่งนี้|เสาร์|อาทิตย์|จันทร์|พุธ|ศุกร์|น\.|[0-9])/.test(state.goalFullText));

  const isMessageLinesValid = keyMessageLineCount >= 1 && keyMessageLineCount <= 3 && state.keyMessage.trim().length >= 15;

  const isChannelsValid =
    state.selectedChannels.length >= 2 &&
    state.selectedChannels.length <= 3 &&
    state.selectedChannels.every(c => c.reason.trim().length >= 4);

  const isAudienceFilled = state.audienceMain.trim().length >= 4 && state.audienceSub.trim().length >= 4;

  const isInjectedReplyValid =
    !!state.draftSavedAt &&
    state.injectedReply.trim().length >= 8 &&
    state.injectedReply.split(/\r?\n/).filter(l => l.trim()).length <= 2;

  const activePlanForPdf = state.revisedPlan || {
    goal: state.goalFullText,
    audienceMain: state.audienceMain,
    audienceSub: state.audienceSub,
    keyMessage: state.keyMessage,
    channelsSummary: formattedChannelsText,
    injectedReply: state.injectedReply
  };

  const currentFormDataForEval = {
    'รหัสสถานการณ์': state.selectedScenarioCode || 'A',
    'สถานการณ์ที่เลือก': activeScenario ? `เรื่อง ${activeScenario.code}: ${activeScenario.shortLine}` : '',
    'เป้าหมาย': activePlanForPdf.goal,
    'ผู้รับสารหลัก': activePlanForPdf.audienceMain,
    'ผู้รับสารรอง': activePlanForPdf.audienceSub,
    'ข้อความหลัก': activePlanForPdf.keyMessage,
    'ช่องทางและเหตุผล': activePlanForPdf.channelsSummary,
    'คำตอบเหตุการณ์แทรก': activePlanForPdf.injectedReply
  };

  const evalResult = EvaluatorEngine.evaluate('1.1', currentFormDataForEval);

  const stagesMeta: { id: StageId; num: number; shortLabel: string; time: string; isDone: boolean }[] = [
    { id: 'step1', num: 1, shortLabel: 'เปิดสถานการณ์', time: '4 น.', isDone: state.confidenceBefore > 0 && !!state.branch2Choice },
    {
      id: 'step2',
      num: 2,
      shortLabel: 'เรียนรู้',
      time: '7 น.',
      isDone:
        state.openedInfographics.length === 4 &&
        Object.keys(state.matchingAnswers).length === 4 &&
        Object.keys(state.channelQuizAnswers).length === 2
    },
    {
      id: 'step3',
      num: 3,
      shortLabel: 'ดูตัวอย่าง',
      time: '4 น.',
      isDone: state.openedHotspots.length === 4 && (state.selectedFlawIds.length >= 2 || state.showFlawSolution)
    },
    {
      id: 'step4',
      num: 4,
      shortLabel: 'ลงมือปฏิบัติ',
      time: '20 น.',
      isDone: isGoalFilled && isAudienceFilled && isMessageLinesValid && isChannelsValid && isInjectedReplyValid
    },
    {
      id: 'step5',
      num: 5,
      shortLabel: 'ส่งงาน & สะท้อนคิด',
      time: '10 น.',
      isDone: !!state.firstLockedSubmission && state.confidenceAfter > 0
    }
  ];

  const handleSaveStep4Draft = () => {
    if (!state.selectedScenarioCode) {
      alert('กรุณาเลือกสถานการณ์ A, B หรือ C ในขั้น 4.1 ก่อนครับ');
      return;
    }
    if (!state.goalFullText.trim()) {
      alert('กรุณากรอกเป้าหมายในขั้น 4.2 ก่อนบันทึกร่างครับ');
      return;
    }
    if (!isAudienceFilled) {
      alert('กรุณาระบุผู้รับสารหลักและผู้รับสารรองพร้อมสิ่งที่แต่ละกลุ่มต้องรู้ในขั้น 4.3 ครับ');
      return;
    }
    if (!isMessageLinesValid) {
      alert('กรุณาร่างข้อความหลักไม่เกิน 3 บรรทัด (1 ประโยคต่อ 1 บรรทัด) ในขั้น 4.4 ครับ');
      return;
    }
    if (!isChannelsValid) {
      alert('กรุณาเลือกการ์ดช่องทาง 2–3 ใบ และพิมพ์เหตุผลประกอบทุกช่องทางในขั้น 4.5 ครับ');
      return;
    }
    updateState({ draftSavedAt: new Date().toISOString() });
    SoundService.playSuccess();
  };

  const handleLockAndSubmitWork = () => {
    if (!state.selectedScenarioCode) {
      alert('กรุณาเลือกสถานการณ์ A, B หรือ C และกรอกแผนในขั้นที่ 4 ให้ครบก่อนส่งงานครับ');
      updateState({ currentStage: 'step4' });
      return;
    }
    if (!isGoalFilled || !isAudienceFilled || !isMessageLinesValid || !isChannelsValid || !isInjectedReplyValid) {
      alert('ยังมีข้อมูลในขั้นที่ 4 ไม่ครบตามรูปแบบ กรุณาตรวจสอบเป้าหมาย ผู้รับสาร ข้อความ ช่องทาง และคำตอบเหตุการณ์แทรกก่อนส่งงานครับ');
      updateState({ currentStage: 'step4' });
      return;
    }

    const nowIso = new Date().toISOString();
    const locked = state.firstLockedSubmission || {
      scenarioCode: state.selectedScenarioCode,
      goal: state.goalFullText,
      audienceMain: state.audienceMain,
      audienceSub: state.audienceSub,
      keyMessage: state.keyMessage,
      channelsSummary: formattedChannelsText,
      injectedReply: state.injectedReply,
      submittedAt: nowIso,
      autoScores: evalResult.scores,
      autoTotal: evalResult.totalScore
    };

    const combinedReflection = [
      state.reflectionQ1 ? `1) ถ้าย้อนกลับไปขั้นที่ 1 จะตอบต่างไปอย่างไร: ${state.reflectionQ1}` : '',
      state.reflectionQ2 ? `2) เรื่องจริงในโรงเรียนที่จะใช้แผนนี้เป็นเรื่องแรก: ${state.reflectionQ2}` : ''
    ]
      .filter(Boolean)
      .join('\n');

    const unitSub: UnitSubmission = {
      unitId: '1.1',
      formData: {
        ...currentFormDataForEval,
        'ความมั่นใจก่อนเรียน_1ถึง5': state.confidenceBefore,
        'ความมั่นใจหลังเรียน_1ถึง5': state.confidenceAfter,
        'คะแนนประเมินตนเอง': state.selfRubricScores
      },
      rubricScores: locked.autoScores,
      totalScore: locked.autoTotal,
      reflectionNotes: combinedReflection || 'ส่งงานหน่วย 1.1 เรียบร้อยแล้ว',
      submittedAt: locked.submittedAt
    };

    updateState({ firstLockedSubmission: locked });
    onSubmitUnit(unitSub);
    SoundService.playSuccess();
  };

  const handleSaveReflectionAndRevision = () => {
    if (!state.firstLockedSubmission) return;
    const combinedReflection = [
      state.reflectionQ1 ? `1) ถ้าย้อนกลับไปขั้นที่ 1 จะตอบต่างไปอย่างไร: ${state.reflectionQ1}` : '',
      state.reflectionQ2 ? `2) เรื่องจริงในโรงเรียนที่จะใช้แผนนี้เป็นเรื่องแรก: ${state.reflectionQ2}` : ''
    ]
      .filter(Boolean)
      .join('\n');

    const unitSub: UnitSubmission = {
      unitId: '1.1',
      formData: {
        ...currentFormDataForEval,
        'ฉบับส่งครั้งแรก_ล็อกคะแนน': state.firstLockedSubmission,
        'ความมั่นใจก่อนเรียน_1ถึง5': state.confidenceBefore,
        'ความมั่นใจหลังเรียน_1ถึง5': state.confidenceAfter
      },
      rubricScores: state.firstLockedSubmission.autoScores,
      totalScore: state.firstLockedSubmission.autoTotal,
      reflectionNotes: combinedReflection,
      submittedAt: state.firstLockedSubmission.submittedAt
    };
    onSubmitUnit(unitSub);
    SoundService.playSuccess();
  };

  return (
    <div className="space-y-4">
      {/* Compact Light Unit Header + Collapsible Info & Channel Table + 5-Stage Stepper */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-slate-900 text-white">
                หน่วย 1.1
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                <Clock className="w-3.5 h-3.5" /> ~45 นาที
              </span>
              {state.firstLockedSubmission && (
                <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" /> ชิ้นงาน {state.firstLockedSubmission.autoTotal}/10
                </span>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              หน่วย 1.1 การวางแผนในการสื่อสาร
            </h2>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              onClick={() => setShowSchoolTableModal(prev => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-bold text-xs transition cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 text-teal-600" />
              {showSchoolTableModal ? 'ซ่อนตารางช่องทาง' : 'ตารางช่องทาง'}
            </button>
            <button
              type="button"
              onClick={() => setShowUnitInfo(prev => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold text-xs transition cursor-pointer"
            >
              <span>รายละเอียดหน่วย</span>
              {showUnitInfo ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setShowPdfModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-emerald-400" /> PDF
            </button>
          </div>
        </div>

        {/* Collapsible Unit Info */}
        {showUnitInfo && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 text-xs animate-fade-in">
            <div className="lg:col-span-2 bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 space-y-1">
              <div className="font-extrabold text-slate-800 flex items-center gap-1.5">
                <Target className="w-4 h-4 text-amber-600" /> จุดประสงค์การเรียนรู้:
              </div>
              <ol className="list-decimal list-inside text-slate-600 space-y-0.5 pl-1">
                <li>ระบุเป้าหมายและผู้รับสารหลัก–รองของสถานการณ์ได้</li>
                <li>เลือกช่องทาง 2–3 ช่องจากข้อมูลการเข้าถึง พร้อมเหตุผลได้</li>
                <li>เขียนข้อความไม่เกิน 3 ประโยคที่ปฏิบัติได้ทันที และตอบเหตุการณ์แทรกได้</li>
              </ol>
            </div>
            <div className="bg-amber-50/60 border border-amber-200/80 rounded-2xl p-3.5 text-amber-950 space-y-1">
              <div className="font-extrabold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-700" /> PDPA & บันทึกร่างอัตโนมัติ
              </div>
              <p className="text-[11px] text-amber-900/90 leading-relaxed">
                ระบบบันทึกร่างอัตโนมัติ ออกกลางคันแล้วทำต่อได้ และห้ามเปิดเผยชื่อหรือข้อมูลสุขภาพเด็กในแผนสื่อสาร
              </p>
            </div>
          </div>
        )}

        {/* Collapsible School Channel Reference Table */}
        {showSchoolTableModal && (
          <div className="bg-teal-50/40 border border-teal-200 rounded-2xl p-4 space-y-2.5 animate-fade-in">
            <div className="text-xs font-extrabold text-teal-950">🏫 ข้อมูลโรงเรียนบ้านตัวอย่างและตาราง 7 ช่องทาง</div>
            <p className="text-xs text-slate-700">{SAMPLE_SCHOOL_CONTEXT}</p>
            <div className="overflow-x-auto bg-white rounded-xl border border-slate-200">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 text-left">
                    <th className="p-2 border border-slate-200">ช่องทาง</th>
                    <th className="p-2 border border-slate-200">ความเร็ว</th>
                    <th className="p-2 border border-slate-200">เข้าถึงใคร</th>
                    <th className="p-2 border border-slate-200">ข้อจำกัด</th>
                  </tr>
                </thead>
                <tbody>
                  {SCHOOL_CHANNELS_TABLE.map(ch => (
                    <tr key={ch.id} className="hover:bg-slate-50">
                      <td className="p-2 border border-slate-200 font-bold text-slate-900">{ch.name}</td>
                      <td className="p-2 border border-slate-200 text-slate-700">{ch.speed}</td>
                      <td className="p-2 border border-slate-200 text-slate-700">{ch.reach}</td>
                      <td className="p-2 border border-slate-200 text-slate-600">{ch.limitation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Clean 5-Stage Stepper */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {stagesMeta.map(st => {
            const isActive = state.currentStage === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => updateState({ currentStage: st.id })}
                className={`px-3 py-2.5 rounded-2xl border text-left transition cursor-pointer flex items-center gap-2 ${
                  isActive
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : st.isDone
                    ? 'bg-emerald-50/70 text-emerald-950 border-emerald-200 hover:bg-emerald-100/60'
                    : 'bg-slate-50 text-slate-600 border-slate-200/80 hover:bg-slate-100'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0 ${
                    isActive
                      ? 'bg-amber-400 text-slate-900'
                      : st.isDone
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {st.isDone && !isActive ? '✓' : st.num}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold truncate">{st.shortLabel}</div>
                  <div className={`text-[10px] ${isActive ? 'text-slate-300' : 'text-slate-400'}`}>{st.time}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          STAGE 1: เปิดสถานการณ์ (เรื่อง D ฝึก)
      ===================================================================== */}
      {state.currentStage === 'step1' && (
        <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-7 shadow-xs space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="text-xs font-extrabold text-amber-700">ขั้นที่ 1 จาก 5 • เปิดสถานการณ์ (4 นาที)</span>
              <h3 className="text-base sm:text-lg font-black text-slate-900 mt-0.5">
                สถานการณ์ฝึก: {SCENARIO_D_PRACTICE.shortLine}
              </h3>
            </div>
            <VoiceNarratorButton
              text={`แจ้งเตือนด่วนจากสำนักงานเขตพื้นที่การศึกษา ${SCENARIO_D_PRACTICE.fullCard}`}
              label="ฟังเสียงสถานการณ์"
            />
          </div>

          {/* 🎬 คลิปวิดีโอเปิดสถานการณ์หน่วย 1.1 ขั้นที่ 1 (มีเสียงบรรยาย) */}
          <div className="bg-slate-950 rounded-3xl overflow-hidden border border-slate-800 shadow-md">
            <div className="px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-amber-300">
                🎬 คลิปเปิดสถานการณ์ หน่วย 1.1 (มีเสียงบรรยาย)
              </span>
              <span className="text-[11px] font-semibold text-slate-400">
                กดปุ่มเล่นเพื่อรับชมก่อนตอบคำถาม
              </span>
            </div>
            <video
              controls
              playsInline
              preload="metadata"
              className="w-full max-h-[460px] bg-black block"
            >
              <source src="/videos/unit1_1_step1.mp4" type="video/mp4" />
              เบราว์เซอร์ของท่านไม่รองรับการเล่นวิดีโอ HTML5
            </video>
          </div>

          {/* Notification Mockup */}
          <div className="bg-slate-900 text-white rounded-3xl p-5 border border-slate-800 shadow-md space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-bold text-amber-300">แจ้งเตือนด่วนจาก สพป.</div>
                  <div className="text-sm font-extrabold text-white">เรื่อง : {SCENARIO_D_PRACTICE.shortLine}</div>
                </div>
              </div>
              <div className="bg-rose-500/20 border border-rose-400/40 rounded-xl px-3 py-1.5 text-xs font-black text-rose-200 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-rose-400" /> 13.00 น. → เส้นตาย 18.00 น.
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-100 leading-relaxed bg-slate-800/80 p-3.5 rounded-2xl border border-slate-700">
              {SCENARIO_D_PRACTICE.fullCard}
            </p>
            <div className="text-xs text-slate-300">
              <strong>บริบท:</strong> โรงเรียนมี 60 ครัวเรือน (มี LINE 46 ครัวเรือน / ไม่มี LINE 12 ครัวเรือน)
            </div>
          </div>

          {/* Branching Questions */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="space-y-2">
              <div className="text-xs sm:text-sm font-extrabold text-slate-900">{STEP1_BRANCHING_DATA.layer1.question}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {STEP1_BRANCHING_DATA.layer1.options.map(opt => {
                  const isSelected = state.branch1Choice === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        updateState({
                          branch1Choice: opt.id,
                          branch1FirstChoice: state.branch1FirstChoice || opt.id
                        })
                      }
                      className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                        isSelected
                          ? opt.isCorrect
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                            : 'bg-amber-50 border-amber-400 text-amber-950'
                          : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                      }`}
                    >
                      <div className="font-extrabold text-xs sm:text-sm">{opt.label}</div>
                      {isSelected && (
                        <div className="mt-2 pt-2 border-t border-black/10 text-xs space-y-1">
                          <div><strong>ผลที่ตามมา:</strong> {opt.consequence}</div>
                          <div className="text-slate-600">💡 {opt.reflection}</div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {state.branch1Choice && (
              <div className="space-y-2.5 pt-3 border-t border-slate-200">
                <div className="text-xs sm:text-sm font-extrabold text-slate-900">{STEP1_BRANCHING_DATA.layer2.question}</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {STEP1_BRANCHING_DATA.layer2.options.map(opt => {
                    const isSelected = state.branch2Choice === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateState({
                            branch2Choice: opt.id,
                            branch2FirstChoice: state.branch2FirstChoice || opt.id,
                            branch2Attempts: state.branch2Attempts + 1
                          })
                        }
                        className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-50 border-indigo-400 text-indigo-950'
                            : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                        }`}
                      >
                        <div className="font-extrabold text-xs sm:text-sm">{opt.label}</div>
                        {isSelected && (
                          <div className="mt-2 pt-2 border-t border-indigo-200 text-xs space-y-1">
                            <div><strong>ผลที่ตามมา:</strong> {opt.consequence}</div>
                            <div className="text-indigo-800">💡 {opt.reflection}</div>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {state.branch2Attempts >= 1 && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-950">
                    <strong>✓ ข้อแนะนำ:</strong> {STEP1_BRANCHING_DATA.layer2.recommendedAnswer}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Confidence 1-5 */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5">
            <div className="text-xs sm:text-sm font-extrabold text-slate-900">
              ความมั่นใจในการวางแผนสื่อสารของท่านในตอนนี้ (1–5)
            </div>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5].map(score => (
                <button
                  key={score}
                  type="button"
                  onClick={() => updateState({ confidenceBefore: score })}
                  className={`px-4 py-2 rounded-xl font-extrabold text-xs border transition cursor-pointer ${
                    state.confidenceBefore === score
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  ระดับ {score} {score === 1 ? '(น้อยที่สุด)' : score === 5 ? '(มั่นใจมาก)' : ''}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              disabled={!state.branch2Choice || state.confidenceBefore === 0}
              onClick={() => updateState({ currentStage: 'step2' })}
              className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm disabled:opacity-40 cursor-pointer flex items-center gap-1.5"
            >
              ถัดไป: ขั้นที่ 2 เรียนรู้ <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          STAGE 2: เรียนรู้ (3-Tab Sub-Stepper)
      ===================================================================== */}
      {state.currentStage === 'step2' && (
        <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-7 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-extrabold text-indigo-700">ขั้นที่ 2 จาก 5 • เรียนรู้ (7 นาที)</span>
              <h3 className="text-base sm:text-lg font-black text-slate-900 mt-0.5">
                แผนสื่อสาร 4 ช่อง & เกณฑ์เลือกช่องทาง
              </h3>
            </div>
            <div className="inline-flex p-1 rounded-2xl bg-slate-100 border border-slate-200/80 gap-1">
              {[
                { id: 'video' as const, label: '🎬 1. ดูคลิปสรุป' },
                { id: 'cards' as const, label: '📊 2. แผน 4 ช่อง' },
                { id: 'practice' as const, label: '🎯 3. ฝึกจับคู่' }
              ].map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStep2Tab(t.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                    step2Tab === t.id ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {step2Tab === 'video' && (
            <div className="space-y-4 animate-fade-in">
              <InteractiveUnitVideoCard unitId="1.1" />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setStep2Tab('cards')}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  ดูองค์ประกอบแผน 4 ช่อง <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step2Tab === 'cards' && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex items-center justify-between">
                <span className="text-xs sm:text-sm font-extrabold text-slate-900">
                  แตะเปิดอ่านองค์ประกอบแผน 4 ช่อง ({state.openedInfographics.length}/4 ช่อง)
                </span>
                <VoiceNarratorButton
                  text="องค์ประกอบแผนสื่อสาร 4 ช่อง ได้แก่ 1 เป้าหมาย ระบุใคร ทำอะไร ภายในเมื่อไร 2 ผู้รับสาร แยกผู้รับหลักและผู้รับรอง 3 ข้อมูลหลัก ไม่เกิน 3 ประโยค และ 4 ช่องทาง เลือก 2 ถึง 3 ช่องทางที่ถึงเร็วพอ ตรงกลุ่ม และตอบกลับได้"
                  label="ฟังเสียงสรุป"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {STEP2_INFOGRAPHIC_CARDS.map(card => {
                  const isOpened = state.openedInfographics.includes(card.id);
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => {
                        if (!isOpened) {
                          updateState({ openedInfographics: [...state.openedInfographics, card.id] });
                        }
                      }}
                      className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                        isOpened
                          ? 'bg-sky-50/70 border-sky-300 text-slate-900'
                          : 'bg-slate-50 border-slate-200 hover:border-sky-300 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-extrabold text-sm text-sky-950">{card.title}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isOpened ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {isOpened ? '✓ อ่านแล้ว' : 'แตะเปิดอ่าน'}
                        </span>
                      </div>
                      <div className="text-xs text-sky-800 font-semibold">{card.questionHint}</div>
                      {isOpened && (
                        <div className="mt-2 pt-2 border-t border-sky-200/80 text-xs space-y-1 text-slate-700">
                          <div className="font-bold text-slate-900">{card.summary}</div>
                          <div>{card.detail}</div>
                        </div>
                      )}
                    </button>
                  );
                })}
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
                  ไปฝึกจับคู่ & เลือกช่องทาง <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step2Tab === 'practice' && (
            <div className="space-y-5 animate-fade-in">
              {/* Matching 4 items */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="text-xs sm:text-sm font-extrabold text-slate-900">
                  1) จับคู่ข้อความ 4 ข้อกับองค์ประกอบแผน (กรณีแจ้งตรวจสุขภาพฟันนักเรียน)
                </div>
                <div className="space-y-2.5">
                  {STEP2_MATCHING_ITEMS.map((item, idx) => {
                    const chosen = state.matchingAnswers[item.id];
                    const fb = matchingFeedback[item.id];
                    return (
                      <div key={item.id} className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2">
                        <div className="text-xs sm:text-sm font-bold text-slate-900">
                          {idx + 1}. {item.text}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {['เป้าหมาย', 'ผู้รับสาร', 'ข้อมูลหลัก', 'ช่องทาง'].map(slot => {
                            const isSelected = chosen === slot;
                            const isRight = isSelected && slot === item.correctSlot;
                            return (
                              <button
                                key={slot}
                                type="button"
                                onClick={() => {
                                  const correct = slot === item.correctSlot;
                                  updateState({
                                    matchingAnswers: { ...state.matchingAnswers, [item.id]: slot },
                                    matchingAttempts: state.matchingAttempts + 1
                                  });
                                  setMatchingFeedback(prev => ({
                                    ...prev,
                                    [item.id]: {
                                      isCorrect: correct,
                                      message: correct ? item.correctReason : `ยังไม่ตรง (${item.wrongHint})`
                                    }
                                  }));
                                }}
                                className={`px-3 py-1 rounded-xl text-xs font-bold border transition cursor-pointer ${
                                  isSelected
                                    ? isRight
                                      ? 'bg-emerald-600 text-white border-emerald-600'
                                      : 'bg-rose-600 text-white border-rose-600'
                                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                                }`}
                              >
                                {slot}
                              </button>
                            );
                          })}
                        </div>
                        {fb && (
                          <div
                            className={`text-xs font-semibold px-3 py-1.5 rounded-xl ${
                              fb.isCorrect ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
                            }`}
                          >
                            {fb.message}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Channel Quiz 2 items */}
              <div className="bg-indigo-50/40 border border-indigo-200 rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-extrabold text-slate-900">
                    2) ทดลองเลือกช่องทาง 2 ข้อจากตาราง
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowSchoolTableModal(prev => !prev)}
                    className="text-xs font-bold text-teal-700 bg-white border border-teal-200 px-3 py-1 rounded-lg cursor-pointer"
                  >
                    📊 {showSchoolTableModal ? 'ซ่อนตาราง' : 'เปิดดูตารางช่องทางด้านบน'}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {STEP2_CHANNEL_QUIZ.map(q => {
                    const ans = state.channelQuizAnswers[q.id];
                    const isCorrect = ans === q.correctLabel;
                    return (
                      <div key={q.id} className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2">
                        <div className="text-xs sm:text-sm font-bold text-slate-900">{q.question}</div>
                        <div className="space-y-1.5">
                          {q.options.map(opt => (
                            <button
                              key={opt.label}
                              type="button"
                              onClick={() =>
                                updateState({
                                  channelQuizAnswers: { ...state.channelQuizAnswers, [q.id]: opt.label as 'ก' | 'ข' | 'ค' }
                                })
                              }
                              className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                                ans === opt.label
                                  ? opt.label === q.correctLabel
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-rose-600 text-white border-rose-600'
                                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              {opt.label}) {opt.text}
                            </button>
                          ))}
                        </div>
                        {ans && (
                          <div
                            className={`text-xs p-2 rounded-xl font-medium ${
                              isCorrect ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-900'
                            }`}
                          >
                            <strong>{isCorrect ? '✓ ถูกต้อง:' : `เฉลย ${q.correctLabel}:`}</strong> {q.explanation}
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
                  onClick={() => updateState({ currentStage: 'step1' })}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" /> ขั้นที่ 1
                </button>
                <button
                  type="button"
                  onClick={() => updateState({ currentStage: 'step3' })}
                  className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm cursor-pointer flex items-center gap-1.5"
                >
                  ถัดไป: ขั้นที่ 3 ดูตัวอย่าง <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          STAGE 3: ดูตัวอย่าง (2-Tab Sub-Stepper)
      ===================================================================== */}
      {state.currentStage === 'step3' && (
        <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-7 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-extrabold text-teal-700">ขั้นที่ 3 จาก 5 • ดูตัวอย่าง (4 นาที)</span>
              <h3 className="text-base sm:text-lg font-black text-slate-900 mt-0.5">
                แผนตัวอย่างเรื่อง D & ฝึกหาจุดบกพร่อง
              </h3>
            </div>
            <div className="inline-flex p-1 rounded-2xl bg-slate-100 border border-slate-200/80 gap-1">
              <button
                type="button"
                onClick={() => setStep3Tab('example')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  step3Tab === 'example' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                🔍 1. แผนตัวอย่างดี ({state.openedHotspots.length}/4)
              </button>
              <button
                type="button"
                onClick={() => setStep3Tab('flaw')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  step3Tab === 'flaw' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                ⚡ 2. จับจุดผิด ({state.flawsFoundBySelf}/2)
              </button>
            </div>
          </div>

          {step3Tab === 'example' && (
            <div className="space-y-3 animate-fade-in">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {STEP3_HOTSPOTS_D.map((hs, i) => {
                  const isOpened = state.openedHotspots.includes(hs.id);
                  return (
                    <button
                      key={hs.id}
                      type="button"
                      onClick={() => {
                        if (!isOpened) {
                          updateState({ openedHotspots: [...state.openedHotspots, hs.id] });
                        }
                      }}
                      className={`p-4 rounded-2xl border text-left transition cursor-pointer space-y-2 ${
                        isOpened ? 'bg-emerald-50/50 border-emerald-300' : 'bg-slate-50 border-slate-200 hover:border-teal-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-teal-800 bg-teal-100 px-2 py-0.5 rounded-lg">
                          ช่อง {i + 1}: {hs.field}
                        </span>
                        <span className="text-[11px] font-bold text-slate-500">
                          {isOpened ? '✓ อ่านแล้ว' : 'แตะดูจุดเด่น'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-900 font-semibold whitespace-pre-line bg-white p-2.5 rounded-xl border border-slate-200/80">
                        {hs.exampleText}
                      </p>
                      {isOpened && (
                        <div className="text-xs font-semibold text-emerald-800">
                          💡 {hs.hotspotExplanation}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setStep3Tab('flaw')}
                  className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  ไปฝึกหาจุดบกพร่อง <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step3Tab === 'flaw' && (
            <div className="space-y-4 animate-fade-in">
              <div className="bg-rose-50/50 border border-rose-200 rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs sm:text-sm font-extrabold text-rose-950">
                      หาจุดผิด 2 จุดในแผนที่มีข้อบกพร่อง (เรื่อง D)
                    </div>
                    <p className="text-xs text-rose-800">พบด้วยตนเองแล้ว {state.flawsFoundBySelf}/2 จุด</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateState({ showFlawSolution: true })}
                    className="px-3 py-1 rounded-xl bg-white hover:bg-rose-100 text-rose-800 border border-rose-300 font-bold text-xs cursor-pointer"
                  >
                    ดูเฉลยทั้งหมด
                  </button>
                </div>

                <div className="space-y-2.5">
                  {STEP3_FLAWED_PLAN_D.map(item => {
                    const isSelected = state.selectedFlawIds.includes(item.id);
                    const reveal = isSelected || state.showFlawSolution || state.selectedFlawIds.length >= 2;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (!isSelected) {
                            const nextIds = [...state.selectedFlawIds, item.id];
                            const newlyFound = item.isFlawed ? state.flawsFoundBySelf + 1 : state.flawsFoundBySelf;
                            updateState({
                              selectedFlawIds: nextIds,
                              flawsFoundBySelf: Math.min(2, newlyFound)
                            });
                          }
                        }}
                        className={`w-full text-left p-3.5 rounded-2xl border transition cursor-pointer ${
                          reveal
                            ? item.isFlawed
                              ? 'bg-rose-100/80 border-rose-400 text-rose-950'
                              : 'bg-white border-emerald-300 text-slate-800'
                            : 'bg-white hover:border-rose-300 border-slate-200 text-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-extrabold text-xs text-slate-700">ช่อง: {item.field}</span>
                          <span className="text-[11px] font-bold text-slate-500">
                            {reveal ? (item.isFlawed ? '⚠️ พบจุดบกพร่อง' : '✓ ถูกต้อง') : 'แตะหากพบจุดผิด'}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm whitespace-pre-line font-medium text-slate-900">{item.text}</p>
                        {reveal && (
                          <div
                            className={`mt-2 pt-2 border-t text-xs font-bold ${
                              item.isFlawed ? 'border-rose-300 text-rose-900' : 'border-emerald-200 text-emerald-800'
                            }`}
                          >
                            {item.reason}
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
                  onClick={() => updateState({ currentStage: 'step2' })}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" /> ขั้นที่ 2
                </button>
                <button
                  type="button"
                  onClick={() => updateState({ currentStage: 'step4' })}
                  className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm cursor-pointer flex items-center gap-1.5"
                >
                  ถัดไป: ขั้นที่ 4 ลงมือปฏิบัติ <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          STAGE 4: ลงมือปฏิบัติ (20 นาที) — คงช่องพิมพ์ครบตามคู่มือเดิม 100%
      ===================================================================== */}
      {state.currentStage === 'step4' && (
        <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-7 shadow-xs space-y-5">
          <div>
            <span className="text-xs font-extrabold text-emerald-700">ขั้นที่ 4 จาก 5 • ลงมือปฏิบัติ (20 นาที)</span>
            <h3 className="text-base sm:text-lg font-black text-slate-900 mt-0.5">
              สร้างแผนสื่อสาร 1 หน้า และตอบเหตุการณ์แทรก
            </h3>
          </div>

          {/* 4.1 Choose A, B, or C */}
          <div className="space-y-3">
            <div className="text-xs sm:text-sm font-extrabold text-slate-900">
              1) เลือกสถานการณ์ A, B หรือ C
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {STEP4_SCENARIOS_ABC.map(sc => {
                const isSelected = state.selectedScenarioCode === sc.code;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => updateState({ selectedScenarioCode: sc.code as 'A' | 'B' | 'C' })}
                    className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-50/90 border-indigo-500 ring-2 ring-indigo-500/20 text-slate-900'
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={`text-xs font-extrabold px-2 py-0.5 rounded-lg ${
                          isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        เรื่อง {sc.code}
                      </span>
                      {isSelected && <CheckCircle2 className="w-4 h-4 text-indigo-600" />}
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">{sc.shortLine}</div>
                  </button>
                );
              })}
            </div>

            {activeScenario && (
              <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 space-y-3">
                <div>
                  <div className="text-[11px] font-bold text-amber-300">การ์ดสถานการณ์เต็ม • เรื่อง {activeScenario.code}</div>
                  <p className="text-xs sm:text-sm font-bold text-white mt-1 leading-relaxed">{activeScenario.fullCard}</p>
                </div>

                <div className="bg-white/10 rounded-xl p-3 border border-white/15">
                  <button
                    type="button"
                    onClick={() => setCollapseStep4SchoolInfo(prev => !prev)}
                    className="w-full flex items-center justify-between text-left text-xs font-bold text-amber-300 cursor-pointer"
                  >
                    <span>📊 ข้อมูลโรงเรียนและตาราง 7 ช่องทาง</span>
                    {collapseStep4SchoolInfo ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                  </button>
                  {!collapseStep4SchoolInfo && (
                    <div className="mt-2.5 space-y-2 text-xs text-slate-200">
                      <p>{SAMPLE_SCHOOL_CONTEXT}</p>
                      <div className="overflow-x-auto bg-slate-900/90 rounded-xl border border-slate-700">
                        <table className="w-full text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-800 text-slate-200 text-left">
                              <th className="p-2 border border-slate-700">ช่องทาง</th>
                              <th className="p-2 border border-slate-700">ความเร็ว</th>
                              <th className="p-2 border border-slate-700">เข้าถึงใคร</th>
                              <th className="p-2 border border-slate-700">ข้อจำกัด</th>
                            </tr>
                          </thead>
                          <tbody>
                            {SCHOOL_CHANNELS_TABLE.map(c => (
                              <tr key={c.id}>
                                <td className="p-2 border border-slate-700 font-bold text-white">{c.name}</td>
                                <td className="p-2 border border-slate-700">{c.speed}</td>
                                <td className="p-2 border border-slate-700 text-emerald-300">{c.reach}</td>
                                <td className="p-2 border border-slate-700 text-amber-200">{c.limitation}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 4.2 Goal */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs sm:text-sm font-extrabold text-slate-900">
                2) เป้าหมาย: “ให้ [ใคร] ทราบ/ทำ [อะไร] ภายใน [เมื่อไร]”
              </label>
              <span className={`text-xs font-bold ${isGoalFilled ? 'text-emerald-700' : 'text-amber-700'}`}>
                {isGoalFilled ? '✓ ครบถ้วน' : 'กรอกให้ครบ'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <span className="text-[11px] font-bold text-slate-600 block mb-1">ให้ [ใคร]:</span>
                <input
                  type="text"
                  value={state.goalWho}
                  onChange={e => {
                    const who = e.target.value;
                    trackFieldEdit('goal');
                    updateState({ goalWho: who, goalFullText: `ให้${who} ${state.goalAction} ภายใน${state.goalWhen}`.trim() });
                  }}
                  placeholder="เช่น ผู้ปกครองทุกครัวเรือน"
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm"
                />
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-600 block mb-1">ทราบ/ทำ [อะไร]:</span>
                <input
                  type="text"
                  value={state.goalAction}
                  onChange={e => {
                    const act = e.target.value;
                    trackFieldEdit('goal');
                    updateState({ goalAction: act, goalFullText: `ให้${state.goalWho} ${act} ภายใน${state.goalWhen}`.trim() });
                  }}
                  placeholder="เช่น ทราบว่าปิดเรียนและงดส่งเด็ก"
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm"
                />
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-600 block mb-1">ภายใน [เมื่อไร]:</span>
                <input
                  type="text"
                  value={state.goalWhen}
                  onChange={e => {
                    const wh = e.target.value;
                    trackFieldEdit('goal');
                    updateState({ goalWhen: wh, goalFullText: `ให้${state.goalWho} ${state.goalAction} ภายใน${wh}`.trim() });
                  }}
                  placeholder="เช่น ก่อน 07.00 น. วันนี้"
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm"
                />
              </div>
            </div>

            <input
              type="text"
              value={state.goalFullText}
              onChange={e => {
                trackFieldEdit('goal');
                updateState({ goalFullText: e.target.value });
              }}
              placeholder="ประโยคเป้าหมายฉบับเต็ม (แก้ไขเรียบเรียงได้โดยตรง)..."
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-900"
            />
          </div>

          {/* 4.3 Audience */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="text-xs sm:text-sm font-extrabold text-slate-900">
              3) ผู้รับสารหลัก และผู้รับสารรอง พร้อมสิ่งที่ต้องรู้/ทำ
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {[
                'ผู้ปกครองทุกครัวเรือน',
                'ผู้ปกครองและผู้ดูแลเด็กเล็กในตำบล',
                'ผู้สูงอายุที่ดูแลนักเรียน',
                'ครูประจำชั้นทุกคน',
                'ผู้ปกครองนักเรียนปัจจุบัน'
              ].map(chip => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    if (!state.audienceMain) updateState({ audienceMain: `${chip} (ต้องรู้: )` });
                    else if (!state.audienceSub) updateState({ audienceSub: `${chip} (ต้องช่วย: )` });
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-50 text-slate-700 border border-slate-200 font-semibold cursor-pointer"
                >
                  + {chip}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">ผู้รับสารหลัก:</label>
                <input
                  type="text"
                  value={state.audienceMain}
                  onChange={e => {
                    trackFieldEdit('audienceMain');
                    updateState({ audienceMain: e.target.value });
                  }}
                  placeholder="เช่น ผู้ปกครองทุกครัวเรือน (ต้องรู้ว่า...)"
                  className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs sm:text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">ผู้รับสารรอง:</label>
                <input
                  type="text"
                  value={state.audienceSub}
                  onChange={e => {
                    trackFieldEdit('audienceSub');
                    updateState({ audienceSub: e.target.value });
                  }}
                  placeholder="เช่น ครูประจำชั้น (ต้องช่วยแจ้งบ้านที่ไม่มีไลน์...)"
                  className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs sm:text-sm"
                />
              </div>
            </div>
          </div>

          {/* 4.4 Key Message + Preview */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs sm:text-sm font-extrabold text-slate-900">
                4) ร่างข้อความหลัก (1 ประโยคต่อ 1 บรรทัด ไม่เกิน 3 บรรทัด)
              </label>
              <div className="flex items-center gap-2 text-xs font-bold">
                <span
                  className={`px-2.5 py-0.5 rounded-full ${
                    keyMessageLineCount >= 1 && keyMessageLineCount <= 3
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {keyMessageLineCount}/3 บรรทัด
                </span>
                <span className="text-slate-500">{state.keyMessage.length} ตัวอักษร</span>
              </div>
            </div>

            <textarea
              rows={3}
              value={state.keyMessage}
              onChange={e => {
                trackFieldEdit('keyMessage');
                updateState({ keyMessage: e.target.value });
              }}
              placeholder={
                'บรรทัดที่ 1: สิ่งที่เกิดขึ้น/เปลี่ยนแปลง...\nบรรทัดที่ 2: สิ่งที่ผู้ปกครองต้องปฏิบัติทันที...\nบรรทัดที่ 3: เวลาที่จะแจ้งข้อมูลถัดไป หรือช่องทางติดต่อ...'
              }
              className="w-full bg-white border border-slate-200 rounded-2xl p-3.5 text-xs sm:text-sm text-slate-900"
            />

            {/* Live Channel Preview */}
            <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-indigo-600" /> พรีวิวข้อความบนช่องทางจริง
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setActivePreviewTab('line')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      activePreviewTab === 'line' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    💬 LINE
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePreviewTab('speaker')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      activePreviewTab === 'speaker' ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    📢 หอกระจายข่าว
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePreviewTab('fb')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      activePreviewTab === 'fb' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    🌐 Facebook
                  </button>
                </div>
              </div>

              {activePreviewTab === 'line' && (
                <div className="bg-[#8cabd9] rounded-xl p-3 text-xs space-y-1.5">
                  <div className="bg-white rounded-xl p-3 max-w-md text-slate-900 whitespace-pre-line">
                    {state.keyMessage.trim() || '(ยังไม่ได้พิมพ์ข้อความหลัก)'}
                  </div>
                  <div className="text-[11px] font-bold text-slate-900 bg-white/85 rounded-lg px-2.5 py-1 flex justify-between">
                    <span>ความยาว LINE (แนะนำไม่เกิน 220 ตัวอักษร)</span>
                    <span className={state.keyMessage.length > 220 ? 'text-rose-700' : 'text-emerald-800'}>
                      {state.keyMessage.length}/220
                    </span>
                  </div>
                </div>
              )}

              {activePreviewTab === 'speaker' && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs space-y-1.5">
                  <div className="font-bold text-amber-900 flex items-center gap-1">
                    <Radio className="w-3.5 h-3.5" /> สคริปต์อ่านออกไมค์ (~{Math.max(5, Math.round(state.keyMessage.length / 5))} วินาที)
                  </div>
                  <div className="bg-white rounded-lg p-2.5 border border-amber-200 whitespace-pre-line">
                    “ประกาศจากโรงเรียนบ้านตัวอย่าง... {state.keyMessage.trim() || '(ยังไม่ได้พิมพ์ข้อความหลัก)'}”
                  </div>
                </div>
              )}

              {activePreviewTab === 'fb' && (
                <div className="bg-slate-100 border border-slate-200 rounded-xl p-3 text-xs space-y-1.5">
                  <div className="font-bold text-blue-900 flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5" /> โพสต์เพจโรงเรียนบ้านตัวอย่าง
                  </div>
                  <div className="bg-white rounded-lg p-2.5 border border-slate-200 whitespace-pre-line">
                    {state.keyMessage.trim() || '(ยังไม่ได้พิมพ์ข้อความหลัก)'}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 4.5 Channels */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-extrabold text-slate-900">
                5) เลือกช่องทาง 2–3 ช่องทาง พร้อมเหตุผลใบละ 1 บรรทัด
              </span>
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${isChannelsValid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                เลือกแล้ว {state.selectedChannels.length}/3 ช่องทาง
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {SCHOOL_CHANNELS_TABLE.map(ch => {
                const selectedIdx = state.selectedChannels.findIndex(c => c.channelId === ch.id);
                const isSelected = selectedIdx !== -1;
                return (
                  <div
                    key={ch.id}
                    className={`p-3 rounded-2xl border transition ${
                      isSelected ? 'bg-teal-50/90 border-teal-500' : 'bg-white border-slate-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        trackFieldEdit('channels');
                        if (isSelected) {
                          updateState({
                            selectedChannels: state.selectedChannels.filter(c => c.channelId !== ch.id)
                          });
                        } else {
                          if (state.selectedChannels.length >= 3) {
                            alert('เลือกได้ไม่เกิน 3 ช่องทางครับ');
                            return;
                          }
                          updateState({
                            selectedChannels: [...state.selectedChannels, { channelId: ch.id, reason: '' }]
                          });
                        }
                      }}
                      className="w-full text-left flex items-start justify-between gap-2 cursor-pointer"
                    >
                      <div>
                        <div className="text-xs font-extrabold text-slate-900">{ch.name}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{ch.speed} • {ch.reach}</div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center text-xs font-bold shrink-0 ${
                          isSelected ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        {isSelected ? '✓' : '+'}
                      </span>
                    </button>

                    {isSelected && (
                      <input
                        type="text"
                        value={state.selectedChannels[selectedIdx].reason}
                        onChange={e => {
                          trackFieldEdit('channels');
                          const next = [...state.selectedChannels];
                          next[selectedIdx] = { ...next[selectedIdx], reason: e.target.value };
                          updateState({ selectedChannels: next });
                        }}
                        placeholder="เหตุผล 1 บรรทัด (อ้างข้อมูลจากตาราง)..."
                        className="mt-2 w-full bg-white border border-teal-300 rounded-xl px-2.5 py-1.5 text-xs"
                      />
                    )}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleSaveStep4Draft}
              className="w-full py-3 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <CheckCircle2 className="w-4 h-4" /> บันทึกร่างแผน และเปิดเหตุการณ์แทรก
            </button>
          </div>

          {/* 4.6 Injected Event */}
          {state.draftSavedAt && activeScenario?.injectedEvent && (
            <div className="bg-amber-50/90 border-2 border-amber-400 rounded-2xl p-4 sm:p-5 space-y-3 animate-fade-in">
              <div className="flex items-center gap-2 text-amber-950 font-black text-sm">
                <MessageSquare className="w-4 h-4 text-amber-700" />
                <span>6) เหตุการณ์แทรก (ตอบไม่เกิน 2 บรรทัดโดยไม่ขัดกับแผน)</span>
              </div>
              <div className="bg-white border border-amber-300 rounded-xl p-3.5 text-xs sm:text-sm font-bold text-slate-900">
                💬 {activeScenario.injectedEvent.incomingMessage}
              </div>
              <textarea
                rows={2}
                value={state.injectedReply}
                onChange={e => {
                  trackFieldEdit('injectedReply');
                  updateState({ injectedReply: e.target.value });
                }}
                placeholder="พิมพ์ข้อความตอบกลับไม่เกิน 2 ประโยค..."
                className="w-full bg-white border border-amber-300 rounded-xl p-3 text-xs sm:text-sm"
              />
            </div>
          )}

          <div className="flex justify-between pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => updateState({ currentStage: 'step3' })}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> ขั้นที่ 3
            </button>
            <button
              type="button"
              disabled={!isInjectedReplyValid}
              onClick={() => updateState({ currentStage: 'step5' })}
              className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm disabled:opacity-40 cursor-pointer flex items-center gap-1.5"
            >
              ถัดไป: ขั้นที่ 5 ส่งงาน & สะท้อนคิด <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          STAGE 5: ตรวจสอบ ส่งงาน สะท้อนคิด (คงองค์ประกอบเดิมครบ)
      ===================================================================== */}
      {state.currentStage === 'step5' && (
        <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-7 shadow-xs space-y-5">
          <div>
            <span className="text-xs font-extrabold text-purple-700">ขั้นที่ 5 จาก 5 • ส่งงาน & สะท้อนคิด (10 นาที)</span>
            <h3 className="text-base sm:text-lg font-black text-slate-900 mt-0.5">
              ตรวจสอบแผน ส่งงาน เทียบแนวคำตอบ และบันทึก PDF
            </h3>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Summary of Learner Plan */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2 text-xs">
              <div className="font-extrabold text-slate-900 text-sm flex items-center justify-between">
                <span>📄 แผนของท่าน (เรื่อง {state.selectedScenarioCode || '-'})</span>
                {!state.firstLockedSubmission && (
                  <button
                    type="button"
                    onClick={() => updateState({ currentStage: 'step4' })}
                    className="text-indigo-600 underline font-bold cursor-pointer"
                  >
                    แก้ไขในขั้นที่ 4
                  </button>
                )}
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                <strong className="text-slate-500">เป้าหมาย:</strong> {activePlanForPdf.goal || '-'}
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                <strong className="text-slate-500">ผู้รับสาร:</strong> หลัก: {activePlanForPdf.audienceMain || '-'} | รอง: {activePlanForPdf.audienceSub || '-'}
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-slate-200 whitespace-pre-line">
                <strong className="text-slate-500">ข้อความหลัก:</strong> {'\n'}{activePlanForPdf.keyMessage || '-'}
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-slate-200 whitespace-pre-line">
                <strong className="text-slate-500">ช่องทาง + เหตุผล:</strong> {'\n'}{activePlanForPdf.channelsSummary || '-'}
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-amber-200 whitespace-pre-line">
                <strong className="text-amber-800">คำตอบเหตุการณ์แทรก:</strong> {'\n'}{activePlanForPdf.injectedReply || '-'}
              </div>
            </div>

            {/* Rubric Self-Assessment + Checklist */}
            <div className="space-y-3">
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5">
                <div className="text-xs font-extrabold text-slate-900">1. ประเมินตนเอง 4 เกณฑ์ (เต็ม 10 คะแนน)</div>
                {unit.rubric.map(crit => {
                  const currentSelf = state.selfRubricScores[crit.id] ?? crit.high.score;
                  return (
                    <div key={crit.id} className="bg-white border border-slate-200 rounded-xl p-2.5 text-xs space-y-1.5">
                      <div className="flex justify-between font-bold text-slate-900">
                        <span>{crit.title}</span>
                        <span className="text-indigo-700">{currentSelf}/{crit.maxScore}</span>
                      </div>
                      <div className="flex gap-1.5">
                        {[crit.low.score, crit.medium.score, crit.high.score].map(val => (
                          <button
                            key={val}
                            type="button"
                            onClick={() =>
                              updateState({ selfRubricScores: { ...state.selfRubricScores, [crit.id]: val } })
                            }
                            className={`flex-1 py-1 rounded-lg font-bold border cursor-pointer ${
                              currentSelf === val
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-slate-50 text-slate-600 border-slate-200'
                            }`}
                          >
                            {val} คะแนน
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-1.5 text-xs">
                <div className="font-extrabold text-slate-900">Checklist ก่อนส่งงาน</div>
                <div className={isGoalFilled ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                  {isGoalFilled ? '☑' : '☐'} เป้าหมายครบ ใคร ทำอะไร เมื่อไร
                </div>
                <div className={isMessageLinesValid ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                  {isMessageLinesValid ? '☑' : '☐'} ข้อความหลักไม่เกิน 3 บรรทัด
                </div>
                <div className={isChannelsValid ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                  {isChannelsValid ? '☑' : '☐'} เลือกช่องทาง 2–3 ช่องพร้อมเหตุผล
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={state.manualChecklist.noUnconfirmedOrPdpa}
                    onChange={e =>
                      updateState({ manualChecklist: { ...state.manualChecklist, noUnconfirmedOrPdpa: e.target.checked } })
                    }
                  />
                  <span>ไม่มีข้อมูลที่ยังไม่ยืนยัน หรือข้อมูลส่วนบุคคล/สุขภาพเด็ก</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={state.manualChecklist.previewChecked}
                    onChange={e =>
                      updateState({ manualChecklist: { ...state.manualChecklist, previewChecked: e.target.checked } })
                    }
                  />
                  <span>ตรวจพรีวิวแล้ว ข้อความไม่ยาวเกินช่องทาง</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={state.manualChecklist.injectedAnsweredConsistent}
                    onChange={e =>
                      updateState({ manualChecklist: { ...state.manualChecklist, injectedAnsweredConsistent: e.target.checked } })
                    }
                  />
                  <span>ตอบเหตุการณ์แทรกแล้วและไม่ขัดกับแผน</span>
                </label>
              </div>
            </div>
          </div>

          {/* Submit Work */}
          {!state.firstLockedSubmission ? (
            <button
              type="button"
              onClick={handleLockAndSubmitWork}
              className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm"
            >
              <Send className="w-4 h-4" /> ส่งงานหน่วย 1.1 (บันทึกคะแนน & เปิดแนวคำตอบ)
            </button>
          ) : (
            <div className="space-y-4">
              <div className="bg-emerald-50/70 border border-emerald-300 rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-black text-emerald-950 text-base">
                    ✓ ส่งงานแล้ว • คะแนนชิ้นงาน {state.firstLockedSubmission.autoTotal} / 10 คะแนน
                  </div>
                  <div className="flex items-center gap-2">
                    {!state.hasRevisedOnce && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditingPostSubmit(true);
                          if (!state.revisedPlan) {
                            updateState({
                              revisedPlan: {
                                goal: state.goalFullText,
                                audienceMain: state.audienceMain,
                                audienceSub: state.audienceSub,
                                keyMessage: state.keyMessage,
                                channelsSummary: formattedChannelsText,
                                injectedReply: state.injectedReply
                              }
                            });
                          }
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs cursor-pointer"
                      >
                        ✏️ แก้ไขแผนก่อนโหลด PDF
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowPdfModal(true)}
                      className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5 text-emerald-400" /> ดาวน์โหลด PDF
                    </button>
                  </div>
                </div>

                {/* Collapsible Model Answer */}
                {activeScenario && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowModelAnswer(prev => !prev)}
                      className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-white border border-sky-200 text-xs font-extrabold text-sky-900 hover:bg-sky-50 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5 text-sky-600" />
                        ดูแนวคำตอบต้นแบบและจุดที่ต้องจับ (เรื่อง {activeScenario.code})
                      </span>
                      {showModelAnswer ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                    {showModelAnswer && (
                      <div className="mt-2.5 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs animate-fade-in">
                        <div className="bg-white rounded-xl p-3.5 border border-emerald-200 space-y-1.5">
                          <div className="font-extrabold text-emerald-900">🎯 จุดที่ต้องจับให้ได้</div>
                          <ul className="list-disc list-inside text-slate-700 space-y-0.5">
                            {activeScenario.mustCatchPoints?.map((pt, idx) => (
                              <li key={idx}>{pt.text}</li>
                            ))}
                          </ul>
                          <div className="font-extrabold text-rose-800 pt-1">⚠️ ข้อผิดพลาดที่ควรระวัง</div>
                          <ul className="list-disc list-inside text-rose-900 space-y-0.5">
                            {activeScenario.hiddenPitfalls?.map((pf, idx) => (
                              <li key={idx}>{pf}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="bg-white rounded-xl p-3.5 border border-emerald-200 space-y-1.5">
                          <div className="font-extrabold text-indigo-900">✅ แผนต้นแบบเรื่อง {activeScenario.code}</div>
                          <div><strong>เป้าหมาย:</strong> {activeScenario.modelAnswer?.goal}</div>
                          <div className="whitespace-pre-line"><strong>ข้อความหลัก:</strong> {'\n'}{activeScenario.modelAnswer?.keyMessage}</div>
                          <div className="whitespace-pre-line"><strong>ช่องทาง:</strong> {'\n'}{activeScenario.modelAnswer?.channelsAndReasons}</div>
                          {activeScenario.injectedEvent && (
                            <div className="pt-1 border-t border-slate-100">
                              <strong>เหตุการณ์แทรก:</strong> {activeScenario.injectedEvent.goodResponseGuide}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {isEditingPostSubmit && state.revisedPlan && (
                  <div className="bg-white border border-amber-300 rounded-xl p-4 space-y-2.5 text-xs">
                    <div className="font-extrabold text-amber-900">แก้ไขแผนสำหรับพิมพ์ใบงาน PDF</div>
                    <input
                      type="text"
                      value={state.revisedPlan.goal}
                      onChange={e => updateState({ revisedPlan: { ...state.revisedPlan!, goal: e.target.value } })}
                      className="w-full border border-slate-200 rounded-lg px-3 py-1.5"
                    />
                    <textarea
                      rows={3}
                      value={state.revisedPlan.keyMessage}
                      onChange={e => updateState({ revisedPlan: { ...state.revisedPlan!, keyMessage: e.target.value } })}
                      className="w-full border border-slate-200 rounded-lg p-2.5"
                    />
                    <textarea
                      rows={2}
                      value={state.revisedPlan.channelsSummary}
                      onChange={e => updateState({ revisedPlan: { ...state.revisedPlan!, channelsSummary: e.target.value } })}
                      className="w-full border border-slate-200 rounded-lg p-2.5"
                    />
                    <textarea
                      rows={2}
                      value={state.revisedPlan.injectedReply}
                      onChange={e => updateState({ revisedPlan: { ...state.revisedPlan!, injectedReply: e.target.value } })}
                      className="w-full border border-slate-200 rounded-lg p-2.5"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditingPostSubmit(false);
                          updateState({ hasRevisedOnce: true });
                          handleSaveReflectionAndRevision();
                        }}
                        className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                      >
                        ✓ บันทึกฉบับแก้ไข
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* 5.4 Reflection (Both prompts preserved) */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="text-xs sm:text-sm font-extrabold text-slate-900">
                  2. สะท้อนคิด 2 ข้อ & ความมั่นใจหลังเรียน
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-800 block mb-1">
                      1) “ถ้าย้อนกลับไปขั้นที่ 1 ท่านจะตอบต่างไปอย่างไร”
                    </label>
                    <textarea
                      rows={2}
                      value={state.reflectionQ1}
                      onChange={e => updateState({ reflectionQ1: e.target.value })}
                      placeholder="เช่น จะวางแผนให้ครูช่วยโทรแจ้งบ้านที่ไม่มีไลน์..."
                      className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-800 block mb-1">
                      2) “เรื่องใดในโรงเรียนของท่านที่จะใช้แผนแบบนี้เป็นเรื่องแรก”
                    </label>
                    <textarea
                      rows={2}
                      value={state.reflectionQ2}
                      onChange={e => updateState({ reflectionQ2: e.target.value })}
                      placeholder="ระบุเรื่องจริงในโรงเรียนที่จะนำแผน 4 ช่องไปใช้..."
                      className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs sm:text-sm"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-700">ความมั่นใจหลังเรียน:</span>
                  {[1, 2, 3, 4, 5].map(sc => (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => {
                        updateState({ confidenceAfter: sc });
                        setTimeout(handleSaveReflectionAndRevision, 50);
                      }}
                      className={`px-3.5 py-1.5 rounded-xl font-extrabold text-xs border cursor-pointer ${
                        state.confidenceAfter === sc
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      ระดับ {sc}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => updateState({ currentStage: 'step4' })}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> ขั้นที่ 4
            </button>
            <div className="flex items-center gap-2">
              {onBackToDashboard && (
                <button
                  type="button"
                  onClick={onBackToDashboard}
                  className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs cursor-pointer"
                >
                  กลับแดชบอร์ด
                </button>
              )}
              {onNextUnit && (
                <button
                  type="button"
                  disabled={!state.firstLockedSubmission}
                  onClick={() => {
                    handleSaveReflectionAndRevision();
                    onNextUnit();
                  }}
                  className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm disabled:opacity-40 cursor-pointer flex items-center gap-1.5"
                >
                  <span>{nextUnitLabel || 'ไปหน่วยถัดไป: หน่วย 1.2'}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {showPdfModal && (
        <ArtifactPdfModal
          unit={unit}
          submission={{
            unitId: '1.1',
            formData: currentFormDataForEval,
            rubricScores: state.firstLockedSubmission?.autoScores || evalResult.scores,
            totalScore: state.firstLockedSubmission?.autoTotal || evalResult.totalScore,
            reflectionNotes: [
              state.reflectionQ1 ? `1) ถ้าย้อนกลับไปขั้นที่ 1 ท่านจะตอบต่างไปอย่างไร: ${state.reflectionQ1}` : '',
              state.reflectionQ2 ? `2) เรื่องใดในโรงเรียนของท่านที่จะใช้แผนแบบนี้เป็นเรื่องแรก: ${state.reflectionQ2}` : ''
            ]
              .filter(Boolean)
              .join('\n'),
            submittedAt: state.firstLockedSubmission?.submittedAt || new Date().toISOString()
          }}
          profile={profile}
          onClose={() => setShowPdfModal(false)}
        />
      )}
    </div>
  );
};
