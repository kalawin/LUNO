/**
 * ============================================================================
 * 📝 แบบวัดสถานการณ์ (SJT) ประจำ 4 โมดูล (ก่อนเรียน–หลังเรียน โมดูลละ 6 ข้อปรนัย)
 * คัดสรรแบบคู่ขนาน ฉบับ ก / ฉบับ ข โดยตรงจากคลังข้อสอบ SJT ของแต่ละหน่วย
 * เพื่อลดภาระการสอบจาก 20 ครั้ง (140 ข้อ) เหลือ 8 ครั้ง (48 ข้อปรนัยล้วน)
 * ============================================================================
 */

import { SJT_FORM_A as U1_1_A, SJT_FORM_B as U1_1_B, type SJTQuestion } from './unit1_1Data';
import { UNIT_1_2_BLUEPRINT, UNIT_1_3_BLUEPRINT } from './unit1_2_to_1_3Data';
import { UNIT_2_1_BLUEPRINT, UNIT_2_2_BLUEPRINT, UNIT_2_3_BLUEPRINT } from './unit2_1_to_2_3Data';
import { UNIT_3_1_BLUEPRINT, UNIT_3_2_BLUEPRINT } from './unit3_1_to_3_2Data';
import { UNIT_4_1_BLUEPRINT, UNIT_4_2_BLUEPRINT } from './unit4_1_to_4_2Data';

export type ModuleNumber = 1 | 2 | 3 | 4;

export interface ModuleSJTItem {
  index: number; // 1..6
  unitId: string;
  unitLabel: string;
  scenarioTitle: string;
  scenarioContext: string;
  questionText: string;
  options: { label: 'ก' | 'ข' | 'ค' | 'ง'; text: string }[];
  correctLabel: 'ก' | 'ข' | 'ค' | 'ง';
  explanation: string;
  distractorNote: string;
  skillMeasured: string;
  showSchoolChannelTable?: boolean;
}

export interface ModuleSJTConfig {
  moduleNumber: ModuleNumber;
  title: string;
  shortTitle: string;
  accent: 'amber' | 'indigo' | 'rose' | 'violet';
  estimatedMinutes: number;
  unitCoverageText: string;
  formA: ModuleSJTItem[];
  formB: ModuleSJTItem[];
}

export interface ModuleSJTStoredResult {
  assignedPreForm: 'A' | 'B';
  preSubmitted: boolean;
  preAnswers: Record<number, 'ก' | 'ข' | 'ค' | 'ง'>;
  preScore: number;
  postSubmitted: boolean;
  postAnswers: Record<number, 'ก' | 'ข' | 'ค' | 'ง'>;
  postScore: number;
}

function cleanScenarioTitle(title: string): string {
  return title
    .replace(/^สถานการณ์\s*\d+\s*:\s*/u, '')
    .replace(/\s*\(ข้อ[^)]+\)/gu, '')
    .trim();
}

function cleanQuestionText(text: string): string {
  return text.replace(/^(?:ข้อ\s*\d+[.)]?\s*|\d+[.)]\s*)/u, '').trim();
}

function pickMcqs(
  source: SJTQuestion[],
  questionNumbers: number[],
  unitId: string,
  unitLabel: string,
  showSchoolChannelTable = false
): Omit<ModuleSJTItem, 'index'>[] {
  return questionNumbers
    .map(num => source.find(q => q.number === num && q.type === 'mcq'))
    .filter((q): q is SJTQuestion => !!q && !!q.options && !!q.correctLabel)
    .map(q => ({
      unitId,
      unitLabel,
      scenarioTitle: cleanScenarioTitle(q.scenarioTitle),
      scenarioContext: q.scenarioContext,
      questionText: cleanQuestionText(q.questionText),
      options: q.options!,
      correctLabel: q.correctLabel!,
      explanation: q.explanation,
      distractorNote: q.distractorNote,
      skillMeasured: q.skillMeasured,
      showSchoolChannelTable
    }));
}

function renumber(items: Omit<ModuleSJTItem, 'index'>[]): ModuleSJTItem[] {
  return items.map((item, idx) => ({
    ...item,
    index: idx + 1
  }));
}

export const MODULE_SJT_TESTS: Record<ModuleNumber, ModuleSJTConfig> = {
  1: {
    moduleNumber: 1,
    title: 'Module 1: การสื่อสารเชิงดิจิทัล',
    shortTitle: 'การสื่อสารเชิงดิจิทัล',
    accent: 'amber',
    estimatedMinutes: 4,
    unitCoverageText: 'ครอบคลุมหน่วย 1.1, 1.2 และ 1.3 (หน่วยละ 2 ข้อ)',
    formA: renumber([
      ...pickMcqs(U1_1_A, [1, 2], '1.1', 'หน่วย 1.1 วางแผนสื่อสาร', true),
      ...pickMcqs(UNIT_1_2_BLUEPRINT.sjtFormA, [1, 5], '1.2', 'หน่วย 1.2 เครือข่ายพันธมิตร'),
      ...pickMcqs(UNIT_1_3_BLUEPRINT.sjtFormA, [1, 2], '1.3', 'หน่วย 1.3 ภาพลักษณ์ & PDPA')
    ]),
    formB: renumber([
      ...pickMcqs(U1_1_B, [1, 2], '1.1', 'หน่วย 1.1 วางแผนสื่อสาร', true),
      ...pickMcqs(UNIT_1_2_BLUEPRINT.sjtFormB, [1, 5], '1.2', 'หน่วย 1.2 เครือข่ายพันธมิตร'),
      ...pickMcqs(UNIT_1_3_BLUEPRINT.sjtFormB, [1, 2], '1.3', 'หน่วย 1.3 ภาพลักษณ์ & PDPA')
    ])
  },
  2: {
    moduleNumber: 2,
    title: 'Module 2: การสร้างวิถีการเรียนรู้เชิงดิจิทัล',
    shortTitle: 'วิถีการเรียนรู้เชิงดิจิทัล',
    accent: 'indigo',
    estimatedMinutes: 4,
    unitCoverageText: 'ครอบคลุมหน่วย 2.1, 2.2 และ 2.3 (หน่วยละ 2 ข้อ)',
    formA: renumber([
      ...pickMcqs(UNIT_2_1_BLUEPRINT.sjtFormA, [1, 2], '2.1', 'หน่วย 2.1 โค้ชครูด้วยเทคโนโลยี'),
      ...pickMcqs(UNIT_2_2_BLUEPRINT.sjtFormA, [1, 2], '2.2', 'หน่วย 2.2 สภาพแวดล้อมดิจิทัล'),
      ...pickMcqs(UNIT_2_3_BLUEPRINT.sjtFormA, [1, 2], '2.3', 'หน่วย 2.3 วัดและประเมินผล')
    ]),
    formB: renumber([
      ...pickMcqs(UNIT_2_1_BLUEPRINT.sjtFormB, [1, 2], '2.1', 'หน่วย 2.1 โค้ชครูด้วยเทคโนโลยี'),
      ...pickMcqs(UNIT_2_2_BLUEPRINT.sjtFormB, [1, 2], '2.2', 'หน่วย 2.2 สภาพแวดล้อมดิจิทัล'),
      ...pickMcqs(UNIT_2_3_BLUEPRINT.sjtFormB, [1, 2], '2.3', 'หน่วย 2.3 วัดและประเมินผล')
    ])
  },
  3: {
    moduleNumber: 3,
    title: 'Module 3: การพัฒนาสู่ความเป็นมืออาชีพ',
    shortTitle: 'ความเป็นมืออาชีพ & ทีมงาน',
    accent: 'rose',
    estimatedMinutes: 4,
    unitCoverageText: 'ครอบคลุมหน่วย 3.1 และ 3.2 (หน่วยละ 3 ข้อ)',
    formA: renumber([
      ...pickMcqs(UNIT_3_1_BLUEPRINT.sjtFormA, [1, 2, 3], '3.1', 'หน่วย 3.1 ผู้นำต้นแบบ & AI'),
      ...pickMcqs(UNIT_3_2_BLUEPRINT.sjtFormA, [3, 4, 5], '3.2', 'หน่วย 3.2 ทำงานร่วมกัน & PLC')
    ]),
    formB: renumber([
      ...pickMcqs(UNIT_3_1_BLUEPRINT.sjtFormB, [1, 2, 3], '3.1', 'หน่วย 3.1 ผู้นำต้นแบบ & AI'),
      ...pickMcqs(UNIT_3_2_BLUEPRINT.sjtFormB, [3, 4, 5], '3.2', 'หน่วย 3.2 ทำงานร่วมกัน & PLC')
    ])
  },
  4: {
    moduleNumber: 4,
    title: 'Module 4: การสร้างค่านิยมเชิงดิจิทัล',
    shortTitle: 'วิสัยทัศน์ & เจตคติเชิงบวก',
    accent: 'violet',
    estimatedMinutes: 4,
    unitCoverageText: 'ครอบคลุมหน่วย 4.1 และ 4.2 (หน่วยละ 3 ข้อ)',
    formA: renumber([
      ...pickMcqs(UNIT_4_1_BLUEPRINT.sjtFormA, [1, 2, 3], '4.1', 'หน่วย 4.1 วิสัยทัศน์ดิจิทัล'),
      ...pickMcqs(UNIT_4_2_BLUEPRINT.sjtFormA, [3, 4, 5], '4.2', 'หน่วย 4.2 เจตคติเชิงบวก (TAM)')
    ]),
    formB: renumber([
      ...pickMcqs(UNIT_4_1_BLUEPRINT.sjtFormB, [1, 2, 3], '4.1', 'หน่วย 4.1 วิสัยทัศน์ดิจิทัล'),
      ...pickMcqs(UNIT_4_2_BLUEPRINT.sjtFormB, [3, 4, 5], '4.2', 'หน่วย 4.2 เจตคติเชิงบวก (TAM)')
    ])
  }
};

export function hashModuleFormAssignment(userKey: string, moduleNum: ModuleNumber): 'A' | 'B' {
  const str = `${userKey || 'guest'}_mod_${moduleNum}`;
  let sum = 0;
  for (let i = 0; i < str.length; i++) {
    sum = (sum * 31 + str.charCodeAt(i)) % 997;
  }
  return sum % 2 === 0 ? 'A' : 'B';
}

export function getModuleSJTStorageKey(userKey: string, moduleNum: ModuleNumber): string {
  return `luno_module_${moduleNum}_sjt_v1_${userKey || 'guest'}`;
}

export function loadModuleSJTResult(userKey: string, moduleNum: ModuleNumber): ModuleSJTStoredResult {
  const key = getModuleSJTStorageKey(userKey, moduleNum);
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        assignedPreForm: parsed.assignedPreForm || hashModuleFormAssignment(userKey, moduleNum),
        preSubmitted: !!parsed.preSubmitted,
        preAnswers: parsed.preAnswers || {},
        preScore: typeof parsed.preScore === 'number' ? parsed.preScore : 0,
        postSubmitted: !!parsed.postSubmitted,
        postAnswers: parsed.postAnswers || {},
        postScore: typeof parsed.postScore === 'number' ? parsed.postScore : 0
      };
    }
  } catch {
    // ignore
  }
  return {
    assignedPreForm: hashModuleFormAssignment(userKey, moduleNum),
    preSubmitted: false,
    preAnswers: {},
    preScore: 0,
    postSubmitted: false,
    postAnswers: {},
    postScore: 0
  };
}

export function saveModuleSJTResult(userKey: string, moduleNum: ModuleNumber, data: ModuleSJTStoredResult): void {
  try {
    localStorage.setItem(getModuleSJTStorageKey(userKey, moduleNum), JSON.stringify(data));
  } catch {
    // ignore
  }
}
