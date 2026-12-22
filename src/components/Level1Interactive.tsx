import React, { useState } from 'react';
import type { UserProfile, UserProgress, UnitSubmission } from '../types';
import { ApiService } from '../services/api';
import { Unit1_1Interactive } from './Unit1_1Interactive';
import { UnifiedUnitInteractive } from './UnifiedUnitInteractive';
import { ModuleSJTTestView } from './ModuleSJTTestView';
import { UNIT_1_2_BLUEPRINT, UNIT_1_3_BLUEPRINT } from '../data/unit1_2_to_1_3Data';
import { loadModuleSJTResult, type ModuleSJTStoredResult } from '../utils/moduleSjtStorage';
import { CurriculumModal } from './CurriculumModal';
import { showToast } from '../utils/uiFeedback';
import { CheckCircle2, BookOpen, ArrowRight, Lock, ClipboardCheck, Award } from 'lucide-react';

interface Props {
  onPassLevel: () => void;
  onBackToDashboard?: () => void;
  onProgressChange?: (nextProgress: UserProgress) => void;
  adminUnlocked?: boolean;
  initialTab?: string;
}

type Mod1Tab = 'pretest' | '1.1' | '1.2' | '1.3' | 'posttest';
const VALID_MOD1_TABS: Mod1Tab[] = ['pretest', '1.1', '1.2', '1.3', 'posttest'];

export const Level1Interactive: React.FC<Props> = ({
  onPassLevel,
  onBackToDashboard,
  onProgressChange,
  adminUnlocked = false,
  initialTab
}) => {
  const [profile] = useState<UserProfile | null>(() => ApiService.getLocalProfile());
  const userKey = profile?.id || profile?.name || 'guest';
  const [showCurriculumModal, setShowCurriculumModal] = useState(false);

  const [submissions, setSubmissions] = useState<Record<string, UnitSubmission>>(() => {
    const prog = ApiService.getLocalProgress();
    return prog.unitSubmissions || {};
  });

  const [sjtResult, setSjtResult] = useState<ModuleSJTStoredResult>(() =>
    loadModuleSJTResult(userKey, 1)
  );

  const isCompleted1_1 = !!submissions['1.1'];
  const isCompleted1_2 = !!submissions['1.2'];
  const isCompleted1_3 = !!submissions['1.3'];
  const allUnitsDone = isCompleted1_1 && isCompleted1_2 && isCompleted1_3;
  const preUnlocked = sjtResult.preSubmitted || isCompleted1_1;
  const allCompleted = allUnitsDone && sjtResult.postSubmitted;

  const [activeTab, setActiveTab] = useState<Mod1Tab>(() => {
    if (initialTab && VALID_MOD1_TABS.includes(initialTab as Mod1Tab)) {
      return initialTab as Mod1Tab;
    }
    if (!sjtResult.preSubmitted && !submissions['1.1']) return 'pretest';
    if (!submissions['1.1']) return '1.1';
    if (!submissions['1.2']) return '1.2';
    if (!submissions['1.3']) return '1.3';
    return 'posttest';
  });

  const handleUnitSubmit = (sub: UnitSubmission) => {
    let updatedProg = ApiService.saveUnitSubmission(sub);
    setSubmissions(updatedProg.unitSubmissions || {});

    const completedUnits = updatedProg.completedUnits || [];
    const hasAllUnits =
      completedUnits.includes('1.1') && completedUnits.includes('1.2') && completedUnits.includes('1.3');
    if (hasAllUnits && sjtResult.postSubmitted) {
      updatedProg = ApiService.completeStep('level-1', 'level-2');
    }
    onProgressChange?.(updatedProg);
  };

  const handleSjtComplete = (nextRes: ModuleSJTStoredResult) => {
    setSjtResult(nextRes);
    let updatedProg = ApiService.getLocalProgress();
    if (nextRes.postSubmitted && allUnitsDone) {
      updatedProg = ApiService.completeStep('level-1', 'level-2');
    }
    onProgressChange?.(updatedProg);
  };

  const navItems: {
    id: Mod1Tab;
    tag: string;
    title: string;
    done: boolean;
    locked: boolean;
    lockMsg: string;
    scoreText?: string;
    isTest?: boolean;
  }[] = [
    {
      id: 'pretest',
      tag: 'ก่อนเรียน • 6 ข้อ',
      title: 'แบบวัดก่อนเรียน',
      done: sjtResult.preSubmitted,
      locked: false,
      lockMsg: '',
      scoreText: sjtResult.preSubmitted ? `${sjtResult.preScore}/6` : undefined,
      isTest: true
    },
    {
      id: '1.1',
      tag: 'หน่วย 1.1',
      title: 'วางแผนสื่อสาร',
      done: isCompleted1_1,
      locked: !adminUnlocked && !preUnlocked,
      lockMsg: 'กรุณาทำแบบวัดก่อนเรียน Module 1 (6 ข้อ) ก่อนเริ่มหน่วย 1.1 ครับ',
      scoreText: isCompleted1_1 ? `${submissions['1.1']?.totalScore}/10` : undefined
    },
    {
      id: '1.2',
      tag: 'หน่วย 1.2',
      title: 'เครือข่ายพันธมิตร',
      done: isCompleted1_2,
      locked: !adminUnlocked && !isCompleted1_1,
      lockMsg: 'กรุณาส่งงานหน่วย 1.1 ให้เรียบร้อยก่อนเข้าสู่หน่วย 1.2 ครับ',
      scoreText: isCompleted1_2 ? `${submissions['1.2']?.totalScore}/10` : undefined
    },
    {
      id: '1.3',
      tag: 'หน่วย 1.3',
      title: 'ภาพลักษณ์ & PDPA',
      done: isCompleted1_3,
      locked: !adminUnlocked && !isCompleted1_2,
      lockMsg: 'กรุณาส่งงานหน่วย 1.2 ให้เรียบร้อยก่อนเข้าสู่หน่วย 1.3 ครับ',
      scoreText: isCompleted1_3 ? `${submissions['1.3']?.totalScore}/10` : undefined
    },
    {
      id: 'posttest',
      tag: 'หลังเรียน • 6 ข้อ',
      title: 'แบบวัดหลังเรียน',
      done: sjtResult.postSubmitted,
      locked: !adminUnlocked && !allUnitsDone,
      lockMsg: 'กรุณาทำครบทั้ง 3 หน่วย (1.1–1.3) ก่อนทำแบบวัดหลังเรียน Module 1 ครับ',
      scoreText: sjtResult.postSubmitted ? `${sjtResult.postScore}/6` : undefined,
      isTest: true
    }
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-4 pb-16">
      {/* Compact Module 1 Navigation Bar */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-4 sm:p-5 shadow-xs space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-50 text-amber-800 border border-amber-200">
              MODULE 1
            </span>
            <h1 className="text-base sm:text-xl font-black text-slate-900 tracking-tight">
              การสื่อสารเชิงดิจิทัล (Digital Communication)
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setShowCurriculumModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs border border-slate-200 transition cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-600" /> โครงสร้างหลักสูตร
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {navItems.map(item => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.locked) {
                    showToast(`🔒 ${item.lockMsg}`, 'warning');
                    return;
                  }
                  setActiveTab(item.id);
                }}
                className={`p-3 rounded-2xl border text-left transition ${
                  item.locked
                    ? 'bg-slate-50 border-slate-200 opacity-55 cursor-not-allowed text-slate-400'
                    : active
                    ? 'bg-[#fff9e6] border-amber-400 ring-2 ring-amber-400/20 text-slate-900 shadow-2xs cursor-pointer'
                    : item.done
                    ? 'bg-emerald-50/50 border-emerald-200 hover:bg-emerald-50 text-slate-700 cursor-pointer'
                    : 'bg-slate-50 border-slate-200/80 hover:border-slate-300 text-slate-700 cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-0.5">
                  <span className="text-[11px] font-bold text-amber-800 flex items-center gap-1">
                    {item.id === 'pretest' && <ClipboardCheck className="w-3 h-3" />}
                    {item.id === 'posttest' && <Award className="w-3 h-3" />}
                    {item.tag}
                  </span>
                  {item.done ? (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-emerald-700">
                      <CheckCircle2 className="w-3 h-3" /> {item.scoreText}
                    </span>
                  ) : item.locked ? (
                    <Lock className="w-3 h-3 text-slate-400" />
                  ) : null}
                </div>
                <div className="text-xs font-extrabold text-slate-900 truncate">{item.title}</div>
              </button>
            );
          })}
        </div>
      </div>

      {allCompleted && (
        <div className="bg-[#eef8f5] border border-[#d2f0e6] rounded-3xl p-5 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white shadow-xs flex items-center justify-center text-teal-600 shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <div className="font-extrabold text-slate-900 text-sm sm:text-base">
                ยอดเยี่ยม! ผ่าน Module 1 ครบ 3 หน่วย + แบบวัดหลังเรียนแล้ว
              </div>
              <p className="text-xs text-teal-800 font-semibold">
                ชิ้นงานรวม {(submissions['1.1']?.totalScore || 0) + (submissions['1.2']?.totalScore || 0) + (submissions['1.3']?.totalScore || 0)}/30 • แบบวัดก่อน {sjtResult.preScore}/6 → หลัง {sjtResult.postScore}/6
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onPassLevel}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm shadow-sm transition cursor-pointer shrink-0"
          >
            เข้าสู่ Module 2 <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {activeTab === 'pretest' && (
        <ModuleSJTTestView
          moduleNumber={1}
          mode="pre"
          userKey={userKey}
          onComplete={handleSjtComplete}
          onContinueAction={() => setActiveTab('1.1')}
          continueLabel="เริ่มเรียนหน่วย 1.1: การวางแผนสื่อสาร →"
        />
      )}

      {activeTab === '1.1' && (
        <Unit1_1Interactive
          profile={profile}
          existingSubmission={submissions['1.1']}
          onSubmitUnit={handleUnitSubmit}
          onNextUnit={() => setActiveTab('1.2')}
          nextUnitLabel="ไปหน่วย 1.2: เครือข่ายพันธมิตร"
          onBackToDashboard={onBackToDashboard}
        />
      )}

      {activeTab === '1.2' && (
        <UnifiedUnitInteractive
          blueprint={UNIT_1_2_BLUEPRINT}
          profile={profile}
          existingSubmission={submissions['1.2']}
          allSubmissions={submissions}
          onSubmitUnit={handleUnitSubmit}
          onNextUnit={() => setActiveTab('1.3')}
          nextUnitLabel="ไปหน่วย 1.3: ภาพลักษณ์ & PDPA"
          onBackToDashboard={onBackToDashboard}
        />
      )}

      {activeTab === '1.3' && (
        <UnifiedUnitInteractive
          blueprint={UNIT_1_3_BLUEPRINT}
          profile={profile}
          existingSubmission={submissions['1.3']}
          allSubmissions={submissions}
          onSubmitUnit={handleUnitSubmit}
          onNextUnit={() => setActiveTab('posttest')}
          nextUnitLabel="ไปแบบวัดหลังเรียน Module 1 (6 ข้อ)"
          onBackToDashboard={onBackToDashboard}
        />
      )}

      {activeTab === 'posttest' && (
        <ModuleSJTTestView
          moduleNumber={1}
          mode="post"
          userKey={userKey}
          onComplete={handleSjtComplete}
          onContinueAction={onPassLevel}
          continueLabel="เข้าสู่ Module 2 →"
        />
      )}

      <CurriculumModal isOpen={showCurriculumModal} onClose={() => setShowCurriculumModal(false)} />
    </div>
  );
};
