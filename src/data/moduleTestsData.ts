/**
 * ============================================================================
 * 📝 แบบวัดสถานการณ์ (SJT) ประจำ 4 โมดูล ฉบับปรับปรุงตามผล IOC ผู้เชี่ยวชาญ
 * - โครงสร้าง: 4 องค์ประกอบ × 6 ข้อปรนัย = 24 ข้อ/ฉบับ (คู่ขนาน ฉบับ ก / ฉบับ ข = 48 ข้อ)
 * - คัดเลือกข้อที่ได้คะแนน IOC สูงสุด (รวมครบทั้ง 8 คู่ที่ได้ +1 ทั้งสองฉบับ)
 *   พร้อมปรับบริบทดิจิทัลให้สอดคล้องกับนิยามศัพท์เฉพาะฉบับปรับปรุง 100%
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
  globalNumber: number; // 1..24 across all 4 modules
  unitId: string;
  unitLabel: string;
  unitIndicator: string;
  originalIocNote: string;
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
  operationalDefinition: string;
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

export const REVISED_OPERATIONAL_DEFINITIONS: Record<ModuleNumber, string> = {
  1: 'การที่ผู้บริหารสถานศึกษาใช้เทคโนโลยีดิจิทัลในการวางแผนสื่อสาร ถ่ายทอดข้อมูลข่าวสาร และประสานงานกับครู บุคลากร นักเรียน ผู้ปกครอง และหน่วยงานภายนอกได้อย่างรวดเร็ว ถูกต้อง ทั่วถึง เปิดโอกาสให้เกิดการสื่อสารสองทางเพื่อสร้างเครือข่ายพันธมิตรความร่วมมือ ตลอดจนสื่อสารภาพลักษณ์ของสถานศึกษาผ่านสื่อดิจิทัลอย่างสร้างสรรค์และรับผิดชอบตามหลักจริยธรรม กฎหมายคุ้มครองข้อมูลส่วนบุคคล (PDPA) และลิขสิทธิ์',
  2: 'การที่ผู้บริหารสถานศึกษาส่งเสริม สนับสนุน และโค้ชครูให้เลือกใช้เทคโนโลยีดิจิทัลในการจัดการเรียนการสอนได้อย่างเหมาะสมกับบริบทสถานศึกษาขนาดเล็ก วางแผนจัดสภาพแวดล้อมและโครงสร้างพื้นฐานดิจิทัลให้พร้อมใช้งานจริงเพื่อเอื้อต่อการเรียนรู้ ตลอดจนใช้เครื่องมือดิจิทัลและข้อมูลจากการวัดและประเมินผลในการติดตามและตัดสินใจพัฒนาผู้เรียนอย่างเป็นระบบ',
  3: 'การที่ผู้บริหารสถานศึกษาพัฒนาตนเองให้เป็นผู้นำต้นแบบด้านดิจิทัล รู้เท่าทันและตรวจสอบความถูกต้องของข้อมูลและปัญญาประดิษฐ์ (AI) ก่อนนำไปใช้ ถ่ายทอดทักษะดิจิทัลสู่ทีมครู บริหารจัดการพื้นที่ทำงานร่วมกันและเอกสารบนระบบคลาวด์อย่างปลอดภัยและมีประสิทธิภาพ ตลอดจนขับเคลื่อนชุมชนแห่งการเรียนรู้ทางวิชาชีพ (PLC) ผ่านช่องทางออนไลน์ร่วมกับครูและเครือข่ายสถานศึกษาอย่างต่อเนื่อง',
  4: 'การที่ผู้บริหารสถานศึกษาร่วมกับผู้มีส่วนได้ส่วนเสียสร้างและขับเคลื่อนวิสัยทัศน์เชิงดิจิทัลที่มุ่งเน้นผลลัพธ์ต่อผู้เรียนและสอดคล้องกับบริบทของสถานศึกษา ปลูกฝังค่านิยม จริยธรรม และวัฒนธรรมองค์กรที่เปิดรับการเปลี่ยนแปลงด้านดิจิทัล ตลอดจนสร้างแรงจูงใจและเจตคติเชิงบวกให้ครูและบุคลากรมีความมั่นใจในการนำเทคโนโลยีดิจิทัลไปประยุกต์ใช้อย่างยั่งยืน'
};

function cleanScenarioTitle(title: string): string {
  return title
    .replace(/^สถานการณ์\s*\d+\s*:\s*/u, '')
    .replace(/\s*\(ข้อ[^)]+\)/gu, '')
    .trim();
}

function cleanQuestionText(text: string): string {
  return text.replace(/^(?:ข้อ\s*\d+[.)]?\s*|\d+[.)]\s*)/u, '').trim();
}

type RawItemPatch = Partial<
  Pick<ModuleSJTItem, 'scenarioTitle' | 'scenarioContext' | 'questionText' | 'options' | 'correctLabel' | 'explanation' | 'distractorNote'>
>;

function pickOneMcq(
  source: SJTQuestion[],
  questionNumber: number,
  meta: {
    globalNumber: number;
    unitId: string;
    unitLabel: string;
    unitIndicator: string;
    originalIocNote: string;
    showSchoolChannelTable?: boolean;
    patch?: RawItemPatch;
  }
): Omit<ModuleSJTItem, 'index'> {
  const q = source.find(item => item.number === questionNumber && item.type === 'mcq');
  if (!q || !q.options || !q.correctLabel) {
    throw new Error(`Missing MCQ #${questionNumber} in unit ${meta.unitId}`);
  }
  return {
    globalNumber: meta.globalNumber,
    unitId: meta.unitId,
    unitLabel: meta.unitLabel,
    unitIndicator: meta.unitIndicator,
    originalIocNote: meta.originalIocNote,
    scenarioTitle: meta.patch?.scenarioTitle ?? cleanScenarioTitle(q.scenarioTitle),
    scenarioContext: meta.patch?.scenarioContext ?? q.scenarioContext,
    questionText: meta.patch?.questionText ?? cleanQuestionText(q.questionText),
    options: meta.patch?.options ?? q.options,
    correctLabel: meta.patch?.correctLabel ?? q.correctLabel,
    explanation: meta.patch?.explanation ?? q.explanation,
    distractorNote: meta.patch?.distractorNote ?? q.distractorNote,
    skillMeasured: q.skillMeasured,
    showSchoolChannelTable: meta.showSchoolChannelTable
  };
}

function renumber(items: Omit<ModuleSJTItem, 'index'>[]): ModuleSJTItem[] {
  return items.map((item, idx) => ({
    ...item,
    index: idx + 1
  }));
}

export const MODULE_SJT_TESTS: Record<ModuleNumber, ModuleSJTConfig> = {
  // ==========================================================================
  // MODULE 1: การสื่อสารเชิงดิจิทัล (ข้อ 1–6)
  // ==========================================================================
  1: {
    moduleNumber: 1,
    title: 'Module 1: การสื่อสารเชิงดิจิทัล',
    shortTitle: 'การสื่อสารเชิงดิจิทัล',
    operationalDefinition: REVISED_OPERATIONAL_DEFINITIONS[1],
    accent: 'amber',
    estimatedMinutes: 4,
    unitCoverageText: 'ครอบคลุมหน่วย 1.1, 1.2 และ 1.3 (หน่วยละ 2 ข้อ)',
    formA: renumber([
      pickOneMcq(U1_1_A, 2, {
        globalNumber: 1,
        unitId: '1.1',
        unitLabel: 'หน่วย 1.1 วางแผนสื่อสาร',
        unitIndicator: 'เลือกชุดช่องทางสื่อสารดิจิทัลและช่องทางเสริมให้เข้าถึงกลุ่มเป้าหมายครบถ้วนทันเวลา',
        originalIocNote: 'เดิม 1.1 ข้อ 2 (IOC ก=+1, ข=+1)',
        showSchoolChannelTable: true
      }),
      pickOneMcq(U1_1_A, 3, {
        globalNumber: 2,
        unitId: '1.1',
        unitLabel: 'หน่วย 1.1 วางแผนสื่อสาร',
        unitIndicator: 'ตอบกลับข้อซักถามในกลุ่มไลน์อย่างถูกต้อง ชัดเจน ระบุเวลาและช่องทาง ไม่คาดเดาข้อมูล',
        originalIocNote: 'เดิม 1.1 ข้อ 3 (IOC ก=+1, ข=+1)',
        showSchoolChannelTable: true
      }),
      pickOneMcq(UNIT_1_2_BLUEPRINT.sjtFormA, 4, {
        globalNumber: 3,
        unitId: '1.2',
        unitLabel: 'หน่วย 1.2 เครือข่ายพันธมิตร',
        unitIndicator: 'วางแผนเปิดช่องทางดิจิทัลสื่อสารสองทางกับเครือข่ายผู้ปกครองที่เหมาะสมและทำได้จริง',
        originalIocNote: 'เดิม 1.2 ข้อ 4 (ปรับบริบทเน้นช่องทางดิจิทัลสองทาง)',
        patch: {
          scenarioTitle: 'เปิดช่องทางดิจิทัลสื่อสารสองทางกับเครือข่ายผู้ปกครอง',
          scenarioContext:
            'โรงเรียน ก (สมมติ) มีกลุ่มไลน์ผู้ปกครองซึ่งที่ผ่านมาโรงเรียนใช้โพสต์ประกาศฝ่ายเดียว 15 ครั้งใน 1 เดือน เมื่อผู้ปกครองถามเรื่องการรับส่งนักเรียน 6 ครั้ง ได้รับคำตอบเพียง 1 ครั้ง ผู้อำนวยการจึงต้องการเปิดช่องทางดิจิทัลสื่อสารสองทางกับผู้ปกครองอย่างเป็นระบบ',
          questionText: 'แผนเปิดช่องทางดิจิทัลสื่อสารสองทางกับผู้ปกครองข้อใดครบถ้วนและทำได้จริงที่สุดสำหรับโรงเรียนขนาดเล็ก'
        }
      }),
      pickOneMcq(UNIT_1_2_BLUEPRINT.sjtFormA, 5, {
        globalNumber: 4,
        unitId: '1.2',
        unitLabel: 'หน่วย 1.2 เครือข่ายพันธมิตร',
        unitIndicator: 'ตอบกลับข้อร้องเรียนบนสื่อดิจิทัลสาธารณะแบบสองทาง พร้อมย้ายข้อมูลส่วนบุคคลไปช่องทางส่วนตัว',
        originalIocNote: 'เดิม 1.2 ข้อ 5 (ปรับให้สอดคล้องนิยามสื่อสารสองทางและ PDPA)',
        patch: {
          scenarioTitle: 'ตอบข้อร้องเรียนบนเพจเฟซบุ๊กโรงเรียนแบบสองทาง'
        }
      }),
      pickOneMcq(UNIT_1_3_BLUEPRINT.sjtFormA, 3, {
        globalNumber: 5,
        unitId: '1.3',
        unitLabel: 'หน่วย 1.3 ภาพลักษณ์ & PDPA',
        unitIndicator: 'เลือกใช้สื่อเสียงประกอบคลิปประชาสัมพันธ์โรงเรียนบนสื่อดิจิทัลอย่างถูกลิขสิทธิ์',
        originalIocNote: 'เดิม 1.3 ข้อ 3 (IOC ก=+1, ข=+1)'
      }),
      pickOneMcq(UNIT_1_3_BLUEPRINT.sjtFormA, 4, {
        globalNumber: 6,
        unitId: '1.3',
        unitLabel: 'หน่วย 1.3 ภาพลักษณ์ & PDPA',
        unitIndicator: 'จัดการภาพกิจกรรมนักเรียนก่อนเผยแพร่บนเพจโรงเรียนตามหลักความยินยอม PDPA',
        originalIocNote: 'เดิม 1.3 ข้อ 4 (IOC ก=+1, ข=+1)'
      })
    ]),
    formB: renumber([
      pickOneMcq(U1_1_B, 2, {
        globalNumber: 1,
        unitId: '1.1',
        unitLabel: 'หน่วย 1.1 วางแผนสื่อสาร',
        unitIndicator: 'เลือกชุดช่องทางสื่อสารดิจิทัลและช่องทางเสริมให้เข้าถึงกลุ่มเป้าหมายครบถ้วนทันเวลา',
        originalIocNote: 'เดิม 1.1 ข้อ 2 (IOC ก=+1, ข=+1)',
        showSchoolChannelTable: true
      }),
      pickOneMcq(U1_1_B, 3, {
        globalNumber: 2,
        unitId: '1.1',
        unitLabel: 'หน่วย 1.1 วางแผนสื่อสาร',
        unitIndicator: 'ตอบกลับข้อซักถามในกลุ่มไลน์อย่างถูกต้อง ชัดเจน ระบุเวลาและช่องทาง ไม่คาดเดาข้อมูล',
        originalIocNote: 'เดิม 1.1 ข้อ 3 (IOC ก=+1, ข=+1)',
        showSchoolChannelTable: true
      }),
      pickOneMcq(UNIT_1_2_BLUEPRINT.sjtFormB, 4, {
        globalNumber: 3,
        unitId: '1.2',
        unitLabel: 'หน่วย 1.2 เครือข่ายพันธมิตร',
        unitIndicator: 'วางแผนเปิดช่องทางดิจิทัลสื่อสารสองทางกับเครือข่ายครูที่เหมาะสมและทำได้จริง',
        originalIocNote: 'เดิม 1.2 ข้อ 4 (ปรับตัวเลือกให้ชัดเจนว่าเป็นช่องทางดิจิทัลสองทาง)',
        patch: {
          scenarioTitle: 'เปิดช่องทางดิจิทัลสื่อสารสองทางกับเครือข่ายครู',
          scenarioContext:
            'โรงเรียน ข (สมมติ) ใช้กลุ่มไลน์ครูสำหรับแจ้งคำสั่งฝ่ายเดียว ที่ผ่านมาครู 4 คนเสนอเรื่องลดภาระงานเอกสารในกลุ่มแต่ไม่ได้รับคำตอบ และมีครู 1 คนยื่นขอย้าย ผู้อำนวยการจึงต้องการปรับกลุ่มไลน์และช่องทางดิจิทัลให้เป็นการสื่อสารสองทางกับครูอย่างเป็นระบบ',
          questionText: 'แผนเปิดช่องทางดิจิทัลสื่อสารสองทางกับครูข้อใดครบถ้วนและทำได้จริงที่สุดสำหรับโรงเรียนขนาดเล็ก',
          options: [
            { label: 'ก', text: 'สร้างวัฒนธรรมการสื่อสารแบบมีส่วนร่วมให้เข้มแข็งขึ้นตลอดปีการศึกษา โดยให้ครูทุกคนร่วมมือกัน' },
            { label: 'ข', text: 'จ้างบริษัทภายนอกพัฒนาแอปพลิเคชันรับฟังความคิดเห็นครูแบบครบวงจร ภายในเดือนหน้า' },
            {
              label: 'ค',
              text: 'เปิดช่องรับข้อเสนอผ่านแบบฟอร์มออนไลน์และกลุ่มไลน์ครูทุกวันจันทร์ เริ่มสัปดาห์หน้า และ ผอ.แจ้งผลดำเนินการกลับในกลุ่มทุกวันศุกร์'
            },
            { label: 'ง', text: 'ส่งคำสั่งและประกาศในกลุ่มไลน์ครูให้ชัดเจนขึ้นทุกเช้า 07.30 น. เริ่มสัปดาห์หน้า โดย ผอ.เป็นผู้ส่ง' }
          ],
          correctLabel: 'ค',
          explanation: 'ใช้เครื่องมือดิจิทัลที่มีอยู่ (แบบฟอร์มออนไลน์ + กลุ่มไลน์) ระบุรอบเวลาและผู้รับผิดชอบในการแจ้งผลกลับชัดเจน ทำได้จริงในโรงเรียนขนาดเล็ก'
        }
      }),
      pickOneMcq(UNIT_1_2_BLUEPRINT.sjtFormB, 5, {
        globalNumber: 4,
        unitId: '1.2',
        unitLabel: 'หน่วย 1.2 เครือข่ายพันธมิตร',
        unitIndicator: 'ตอบกลับข้อร้องเรียนในกลุ่มไลน์ผู้ปกครองแบบสองทาง พร้อมย้ายข้อมูลส่วนบุคคลไปช่องทางส่วนตัว',
        originalIocNote: 'เดิม 1.2 ข้อ 5 (ปรับให้สอดคล้องนิยามสื่อสารสองทางและ PDPA)',
        patch: {
          scenarioTitle: 'ตอบข้อร้องเรียนในกลุ่มไลน์ผู้ปกครองแบบสองทาง'
        }
      }),
      pickOneMcq(UNIT_1_3_BLUEPRINT.sjtFormB, 3, {
        globalNumber: 5,
        unitId: '1.3',
        unitLabel: 'หน่วย 1.3 ภาพลักษณ์ & PDPA',
        unitIndicator: 'เลือกใช้สื่อเสียงประกอบคลิปประชาสัมพันธ์โรงเรียนบนสื่อดิจิทัลอย่างถูกลิขสิทธิ์',
        originalIocNote: 'เดิม 1.3 ข้อ 3 (IOC ก=+1, ข=+1)'
      }),
      pickOneMcq(UNIT_1_3_BLUEPRINT.sjtFormB, 4, {
        globalNumber: 6,
        unitId: '1.3',
        unitLabel: 'หน่วย 1.3 ภาพลักษณ์ & PDPA',
        unitIndicator: 'จัดการภาพกิจกรรมนักเรียนก่อนเผยแพร่บนเพจโรงเรียนตามหลักความยินยอม PDPA',
        originalIocNote: 'เดิม 1.3 ข้อ 4 (IOC ก=+1, ข=+1)'
      })
    ])
  },

  // ==========================================================================
  // MODULE 2: การสร้างวิถีการเรียนรู้เชิงดิจิทัล (ข้อ 7–12)
  // ==========================================================================
  2: {
    moduleNumber: 2,
    title: 'Module 2: การสร้างวิถีการเรียนรู้เชิงดิจิทัล',
    shortTitle: 'วิถีการเรียนรู้เชิงดิจิทัล',
    operationalDefinition: REVISED_OPERATIONAL_DEFINITIONS[2],
    accent: 'indigo',
    estimatedMinutes: 4,
    unitCoverageText: 'ครอบคลุมหน่วย 2.1, 2.2 และ 2.3 (หน่วยละ 2 ข้อ)',
    formA: renumber([
      pickOneMcq(UNIT_2_1_BLUEPRINT.sjtFormA, 2, {
        globalNumber: 7,
        unitId: '2.1',
        unitLabel: 'หน่วย 2.1 โค้ชครูด้วยเทคโนโลยี',
        unitIndicator: 'เลือกเครื่องมือดิจิทัลเพื่อการจัดการเรียนการสอนให้สอดคล้องกับปัญหาและบริบทโรงเรียน',
        originalIocNote: 'เดิม 2.1 ข้อ 2 (IOC ก=0, ข=+1)',
        patch: {
          scenarioContext:
            'โรงเรียนบ้านหนองแวง (สมมติ) มีนักเรียน 58 คน มีแท็บเล็ต 6 เครื่อง อินเทอร์เน็ตในห้องสมุดใช้ได้ดี ครู ว. สอนวิทยาศาสตร์ ป.4–6 ใช้ Gmail และ Google Docs คล่อง แต่ประสบปัญหาใบงานกระดาษหายบ่อยและติดตามการส่งงานของนักเรียนไม่ทัน'
        }
      }),
      pickOneMcq(UNIT_2_1_BLUEPRINT.sjtFormA, 4, {
        globalNumber: 8,
        unitId: '2.1',
        unitLabel: 'หน่วย 2.1 โค้ชครูด้วยเทคโนโลยี',
        unitIndicator: 'วางแผนการโค้ชครู 3 ครั้งในการนำเทคโนโลยีดิจิทัลมาใช้สอนจริงในชั้นเรียนอย่างเป็นขั้นตอน',
        originalIocNote: 'เดิม 2.1 ข้อ 4 (IOC ก=+1, ข=+1)',
        patch: {
          scenarioContext:
            'ผู้อำนวยการตกลงกับครู ป. (สอนภาษาไทยควบชั้น ป.1–2) ว่าจะเริ่มให้นักเรียน ป.2 เรียนบทเรียน DLTV ตามชั้น ระหว่างที่ครูฝึกอ่านกับ ป.1 โดยวางแผนโค้ชครู 3 ครั้งภายใน 1 เดือน'
        }
      }),
      pickOneMcq(UNIT_2_2_BLUEPRINT.sjtFormA, 4, {
        globalNumber: 9,
        unitId: '2.2',
        unitLabel: 'หน่วย 2.2 สภาพแวดล้อมดิจิทัล',
        unitIndicator: 'จัดลำดับความสำคัญในการแก้ปัญหาสภาพแวดล้อมและโครงสร้างพื้นฐานดิจิทัลที่กระทบการเรียนรู้มากที่สุด',
        originalIocNote: 'เดิม 2.2 ข้อ 4 (ปรับเชื่อมนิยามสภาพแวดล้อมดิจิทัล)'
      }),
      pickOneMcq(UNIT_2_2_BLUEPRINT.sjtFormA, 6, {
        globalNumber: 10,
        unitId: '2.2',
        unitLabel: 'หน่วย 2.2 สภาพแวดล้อมดิจิทัล',
        unitIndicator: 'เสนอแนวทางปรับปรุงสภาพแวดล้อมดิจิทัลภายใน 1 เดือนที่ทำได้จริง มีผู้รับผิดชอบและตัวชี้วัด',
        originalIocNote: 'เดิม 2.2 ข้อ 6 (IOC ก=0, ข=+1)',
        patch: {
          scenarioContext:
            'จากผลสำรวจความพร้อมดิจิทัล พบปัญหาอันดับ 1 คือ กล่องรับสัญญาณ DLTV ของห้อง ป.4–6 เสียทั้ง 3 ห้องมา 1 เดือน ทำให้นักเรียน 3 ชั้นไม่ได้เรียน DLTV ช่างในตำบลซ่อมได้ค่าใช้จ่ายรวมประมาณ 1,500 บาท'
        }
      }),
      pickOneMcq(UNIT_2_3_BLUEPRINT.sjtFormA, 2, {
        globalNumber: 11,
        unitId: '2.3',
        unitLabel: 'หน่วย 2.3 วัดและประเมินผล',
        unitIndicator: 'ออกแบบแบบฟอร์มออนไลน์เก็บข้อมูลผู้เรียน/ผู้ปกครองอย่างคุ้มครองข้อมูลส่วนบุคคลเท่าที่จำเป็น',
        originalIocNote: 'เดิม 2.3 ข้อ 2 (IOC ก=+1, ข=+1)',
        patch: {
          scenarioContext:
            'ผู้อำนวยการโรงเรียนบ้านนาดี (สมมติ) สร้างแบบฟอร์มออนไลน์ให้ผู้ปกครอง 60 ครอบครัวตอบ เพื่อสำรวจสาเหตุการมาสายของนักเรียน ป.1–6 และใช้วางแผนแก้ปัญหาการเดินทาง'
        }
      }),
      pickOneMcq(UNIT_2_3_BLUEPRINT.sjtFormA, 5, {
        globalNumber: 12,
        unitId: '2.3',
        unitLabel: 'หน่วย 2.3 วัดและประเมินผล',
        unitIndicator: 'ตีความและตรวจสอบความครบถ้วนของข้อมูลจากแบบฟอร์มออนไลน์อย่างรอบคอบก่อนตัดสินใจ',
        originalIocNote: 'เดิม 2.3 ข้อ 5 (IOC ก=+1, ข=+1)',
        patch: {
          scenarioContext:
            'แบบฟอร์มออนไลน์เรื่องการมาสายมีผู้ปกครองตอบ 46 จาก 60 ครอบครัว (ขาดอีก 14 ครอบครัว) พบว่ากลุ่มบ้านไกลเกิน 5 กม. มาสาย 6 จาก 9 คน ครูคนหนึ่งเสนอว่า “ผู้ปกครอง 14 ครอบครัวที่ไม่ตอบ คงไม่มีปัญหาเลยไม่ตอบ”'
        }
      })
    ]),
    formB: renumber([
      pickOneMcq(UNIT_2_1_BLUEPRINT.sjtFormB, 2, {
        globalNumber: 7,
        unitId: '2.1',
        unitLabel: 'หน่วย 2.1 โค้ชครูด้วยเทคโนโลยี',
        unitIndicator: 'เลือกเครื่องมือดิจิทัลเพื่อการจัดการเรียนการสอนให้สอดคล้องกับปัญหาและบริบทโรงเรียน',
        originalIocNote: 'เดิม 2.1 ข้อ 2 (IOC ก=0, ข=+1)',
        patch: {
          scenarioContext:
            'โรงเรียนบ้านโนนงาม (สมมติ) มีนักเรียน 72 คน ทุกห้องมีทีวีรับสัญญาณ DLTV ได้ ครู ล. จบเอกสังคมศึกษาแต่ต้องสอนภาษาอังกฤษ ป.4–6 ใช้โทรศัพท์ได้พื้นฐาน และกังวลว่าไม่มั่นใจการออกเสียงทำให้นักเรียนไม่ค่อยได้ฝึกฟังและพูด'
        }
      }),
      pickOneMcq(UNIT_2_1_BLUEPRINT.sjtFormB, 4, {
        globalNumber: 8,
        unitId: '2.1',
        unitLabel: 'หน่วย 2.1 โค้ชครูด้วยเทคโนโลยี',
        unitIndicator: 'วางแผนการโค้ชครู 3 ครั้งในการนำเทคโนโลยีดิจิทัลมาใช้สอนจริงในชั้นเรียนอย่างเป็นขั้นตอน',
        originalIocNote: 'เดิม 2.1 ข้อ 4 (IOC ก=+1, ข=+1)',
        patch: {
          scenarioContext:
            'ผู้อำนวยการตกลงกับครู ท. (สอนการงานอาชีพและศิลปะ ป.5) ว่าจะเริ่มใช้ Canva บนแท็บเล็ตให้นักเรียนทำโปสเตอร์แนะนำผลิตภัณฑ์ชุมชนเป็นกลุ่ม โดยวางแผนโค้ชครู 3 ครั้งภายใน 1 เดือน'
        }
      }),
      pickOneMcq(UNIT_2_2_BLUEPRINT.sjtFormB, 4, {
        globalNumber: 9,
        unitId: '2.2',
        unitLabel: 'หน่วย 2.2 สภาพแวดล้อมดิจิทัล',
        unitIndicator: 'จัดลำดับความสำคัญในการแก้ปัญหาสภาพแวดล้อมและโครงสร้างพื้นฐานดิจิทัลที่กระทบการเรียนรู้มากที่สุด',
        originalIocNote: 'เดิม 2.2 ข้อ 4 (ปรับเชื่อมนิยามสภาพแวดล้อมดิจิทัล)'
      }),
      pickOneMcq(UNIT_2_2_BLUEPRINT.sjtFormB, 6, {
        globalNumber: 10,
        unitId: '2.2',
        unitLabel: 'หน่วย 2.2 สภาพแวดล้อมดิจิทัล',
        unitIndicator: 'เสนอแนวทางปรับปรุงสภาพแวดล้อมดิจิทัลภายใน 1 เดือนที่ทำได้จริง มีผู้รับผิดชอบและตัวชี้วัด',
        originalIocNote: 'เดิม 2.2 ข้อ 6 (IOC ก=0, ข=+1)',
        patch: {
          scenarioContext:
            'จากผลสำรวจความพร้อมดิจิทัล พบปัญหาอันดับ 1 คือ คอมพิวเตอร์ 10 เครื่องที่ใช้ได้อยู่ในห้องที่ล็อกไว้ ใช้เฉพาะคาบวิทยาการคำนวณ ป.6 สัปดาห์ละ 1 คาบ เพราะกุญแจอยู่กับครูคนเดียว'
        }
      }),
      pickOneMcq(UNIT_2_3_BLUEPRINT.sjtFormB, 2, {
        globalNumber: 11,
        unitId: '2.3',
        unitLabel: 'หน่วย 2.3 วัดและประเมินผล',
        unitIndicator: 'ออกแบบแบบฟอร์มออนไลน์เก็บข้อมูลผู้เรียน/ผู้ปกครองอย่างคุ้มครองข้อมูลส่วนบุคคลเท่าที่จำเป็น',
        originalIocNote: 'เดิม 2.3 ข้อ 2 (IOC ก=+1, ข=+1)',
        patch: {
          scenarioContext:
            'ผู้อำนวยการโรงเรียนบ้านคำม่วง (สมมติ) สร้างแบบฟอร์มออนไลน์ให้ผู้ปกครอง 70 ครอบครัวตอบ เพื่อสำรวจความพร้อมอุปกรณ์และอินเทอร์เน็ตที่บ้านก่อนพิจารณามอบหมายการบ้านออนไลน์'
        }
      }),
      pickOneMcq(UNIT_2_3_BLUEPRINT.sjtFormB, 5, {
        globalNumber: 12,
        unitId: '2.3',
        unitLabel: 'หน่วย 2.3 วัดและประเมินผล',
        unitIndicator: 'ตีความและตรวจสอบความครบถ้วนของข้อมูลจากแบบฟอร์มออนไลน์อย่างรอบคอบก่อนตัดสินใจ',
        originalIocNote: 'เดิม 2.3 ข้อ 5 (IOC ก=+1, ข=+1)',
        patch: {
          scenarioContext:
            'แบบฟอร์มออนไลน์เรื่องการเรียนออนไลน์ที่บ้านมีผู้ปกครองตอบ 52 จาก 70 ครอบครัว (ขาดอีก 18 ครอบครัว) พบว่าหมู่ 3 บนเขาใช้อินเทอร์เน็ตได้เพียง 4 จาก 12 คน ครูคนหนึ่งเสนอว่า “ผู้ปกครอง 18 ครอบครัวที่ไม่ตอบ คงไม่สนใจเลยไม่ตอบ ตัดทิ้งได้”'
        }
      })
    ])
  },

  // ==========================================================================
  // MODULE 3: การพัฒนาสู่ความเป็นมืออาชีพ (ข้อ 13–18)
  // ==========================================================================
  3: {
    moduleNumber: 3,
    title: 'Module 3: การพัฒนาสู่ความเป็นมืออาชีพ',
    shortTitle: 'ความเป็นมืออาชีพ & ทีมงาน',
    operationalDefinition: REVISED_OPERATIONAL_DEFINITIONS[3],
    accent: 'rose',
    estimatedMinutes: 4,
    unitCoverageText: 'ครอบคลุมหน่วย 3.1 และ 3.2 (หน่วยละ 3 ข้อ)',
    formA: renumber([
      pickOneMcq(UNIT_3_1_BLUEPRINT.sjtFormA, 3, {
        globalNumber: 13,
        unitId: '3.1',
        unitLabel: 'หน่วย 3.1 ผู้นำต้นแบบ & AI',
        unitIndicator: 'ปฏิบัติตนเป็นต้นแบบในการตรวจสอบความน่าเชื่อถือของข้อมูล/ลิงก์ดิจิทัลก่อนเผยแพร่ในทีม',
        originalIocNote: 'เดิม 3.1 ข้อ 3 (IOC ก=+1, ข=0)',
        patch: {
          scenarioContext:
            'ครูส่งข้อความในไลน์กลุ่มครูว่า “สพฐ. ให้โรงเรียนกรอกข้อมูลนักเรียนผ่านลิงก์นี้ภายในวันนี้” โดยลิงก์เป็นแบบฟอร์มภายนอกที่ไม่ได้อยู่บนเว็บไซต์ทางการของหน่วยงาน'
        }
      }),
      pickOneMcq(UNIT_3_1_BLUEPRINT.sjtFormA, 5, {
        globalNumber: 14,
        unitId: '3.1',
        unitLabel: 'หน่วย 3.1 ผู้นำต้นแบบ & AI',
        unitIndicator: 'ส่งเสริมให้ครูตรวจสอบความถูกต้องของข้อมูลที่สร้างจากปัญญาประดิษฐ์ (AI) กับแหล่งต้นฉบับก่อนเผยแพร่',
        originalIocNote: 'เดิม 3.1 ข้อ 5 (ปรับเชื่อมนิยามรู้เท่าทัน AI)',
        patch: {
          scenarioTitle: 'ตรวจสอบข้อเท็จจริงจากปัญญาประดิษฐ์ (AI) ในทีมครู',
          scenarioContext:
            'ครูใช้ AI ช่วยเขียนข้อความประชาสัมพันธ์สรุปผลแบบสอบถามผู้ปกครอง โดย AI ระบุว่า “ผู้ปกครองพึงพอใจ 98%” แต่ผลจริงจากแบบสอบถามของโรงเรียนคือ 86%'
        }
      }),
      pickOneMcq(UNIT_3_1_BLUEPRINT.sjtFormA, 6, {
        globalNumber: 15,
        unitId: '3.1',
        unitLabel: 'หน่วย 3.1 ผู้นำต้นแบบ & AI',
        unitIndicator: 'ถ่ายทอดทักษะดิจิทัลที่ตนเองทดลองใช้จริงให้ทีมครูลงมือปฏิบัติได้ภายในเวลาจำกัด',
        originalIocNote: 'เดิม 3.1 ข้อ 6 (ปรับเชื่อมนิยามถ่ายทอดทักษะดิจิทัลสู่ทีม)'
      }),
      pickOneMcq(UNIT_3_2_BLUEPRINT.sjtFormA, 3, {
        globalNumber: 16,
        unitId: '3.2',
        unitLabel: 'หน่วย 3.2 ทำงานร่วมกัน & PLC',
        unitIndicator: 'กำหนดมาตรฐานการตั้งชื่อและแก้ไขไฟล์ร่วมกันบนระบบคลาวด์เพื่อลดความซ้ำซ้อนของทีม',
        originalIocNote: 'เดิม 3.2 ข้อ 3 (IOC ก=-1, ข=+1 • เชื่อมนิยามระบบคลาวด์ทีม)'
      }),
      pickOneMcq(UNIT_3_2_BLUEPRINT.sjtFormA, 4, {
        globalNumber: 17,
        unitId: '3.2',
        unitLabel: 'หน่วย 3.2 ทำงานร่วมกัน & PLC',
        unitIndicator: 'กำหนดสิทธิ์การเข้าถึงโฟลเดอร์งานร่วมกันของทีมบนคลาวด์ตามบทบาทอย่างปลอดภัย',
        originalIocNote: 'เดิม 3.2 ข้อ 4 (ปรับเชื่อมนิยามบริหารพื้นที่ทำงานคลาวด์อย่างปลอดภัย)',
        patch: {
          scenarioContext:
            'ทีมครู 5 คนตกลงใช้โฟลเดอร์ออนไลน์กลาง (Google Drive/OneDrive) เก็บเอกสารงานวันวิทยาศาสตร์ ผู้อำนวยการต้องกำหนดสิทธิ์การเข้าถึงไฟล์ให้ปลอดภัยและทำงานร่วมกันได้คล่องตัว'
        }
      }),
      pickOneMcq(UNIT_3_2_BLUEPRINT.sjtFormA, 6, {
        globalNumber: 18,
        unitId: '3.2',
        unitLabel: 'หน่วย 3.2 ทำงานร่วมกัน & PLC',
        unitIndicator: 'ออกแบบและขับเคลื่อนวงรอบชุมชนแห่งการเรียนรู้ทางวิชาชีพ (PLC) ออนไลน์ข้ามโรงเรียนเครือข่าย',
        originalIocNote: 'เดิม 3.2 ข้อ 6 (ย้ายคำว่า PLC ออนไลน์มาตรงนิยามองค์ประกอบ 3)'
      })
    ]),
    formB: renumber([
      pickOneMcq(UNIT_3_1_BLUEPRINT.sjtFormB, 3, {
        globalNumber: 13,
        unitId: '3.1',
        unitLabel: 'หน่วย 3.1 ผู้นำต้นแบบ & AI',
        unitIndicator: 'ปฏิบัติตนเป็นต้นแบบในการตรวจสอบความน่าเชื่อถือของข้อมูล/ข่าวสารดิจิทัลก่อนเผยแพร่ในทีม',
        originalIocNote: 'เดิม 3.1 ข้อ 3 (IOC ก=+1, ข=0)',
        patch: {
          scenarioContext:
            'เพจเฟซบุ๊กที่ไม่รู้จักแหล่งที่มาโพสต์ว่า “ประกาศใหม่ ปรับเกณฑ์การประเมินวิทยฐานะครู มีผลเดือนหน้า” และครูขอให้ผู้อำนวยการแจ้งเรื่องนี้ในที่ประชุมครูพรุ่งนี้'
        }
      }),
      pickOneMcq(UNIT_3_1_BLUEPRINT.sjtFormB, 5, {
        globalNumber: 14,
        unitId: '3.1',
        unitLabel: 'หน่วย 3.1 ผู้นำต้นแบบ & AI',
        unitIndicator: 'ส่งเสริมให้ครูตรวจสอบความถูกต้องของข้อมูลที่สรุปจากปัญญาประดิษฐ์ (AI) กับหนังสือต้นฉบับก่อนส่งต่อ',
        originalIocNote: 'เดิม 3.1 ข้อ 5 (ปรับเชื่อมนิยามรู้เท่าทัน AI)',
        patch: {
          scenarioTitle: 'ตรวจสอบข้อเท็จจริงจากปัญญาประดิษฐ์ (AI) ในทีมครู',
          scenarioContext:
            'ครูใช้ AI สรุปหนังสือราชการเรื่องการส่งรายงาน โดย AI ระบุให้ส่งภายในวันที่ 30 กันยายน แต่เมื่อตรวจเทียบกับหนังสือฉบับจริงระบุกำหนดส่งวันที่ 15 กันยายน'
        }
      }),
      pickOneMcq(UNIT_3_1_BLUEPRINT.sjtFormB, 6, {
        globalNumber: 15,
        unitId: '3.1',
        unitLabel: 'หน่วย 3.1 ผู้นำต้นแบบ & AI',
        unitIndicator: 'ถ่ายทอดทักษะดิจิทัลที่ตนเองทดลองใช้จริงให้ทีมครูลงมือปฏิบัติได้ภายในเวลาจำกัด',
        originalIocNote: 'เดิม 3.1 ข้อ 6 (ปรับเชื่อมนิยามถ่ายทอดทักษะดิจิทัลสู่ทีม)'
      }),
      pickOneMcq(UNIT_3_2_BLUEPRINT.sjtFormB, 3, {
        globalNumber: 16,
        unitId: '3.2',
        unitLabel: 'หน่วย 3.2 ทำงานร่วมกัน & PLC',
        unitIndicator: 'กำหนดมาตรฐานการตั้งชื่อและแก้ไขไฟล์ร่วมกันบนระบบคลาวด์เพื่อลดความซ้ำซ้อนของทีม',
        originalIocNote: 'เดิม 3.2 ข้อ 3 (IOC ก=-1, ข=+1 • เชื่อมนิยามระบบคลาวด์ทีม)'
      }),
      pickOneMcq(UNIT_3_2_BLUEPRINT.sjtFormB, 4, {
        globalNumber: 17,
        unitId: '3.2',
        unitLabel: 'หน่วย 3.2 ทำงานร่วมกัน & PLC',
        unitIndicator: 'กำหนดสิทธิ์การเข้าถึงโฟลเดอร์งานร่วมกันของทีมบนคลาวด์ตามบทบาทอย่างปลอดภัย',
        originalIocNote: 'เดิม 3.2 ข้อ 4 (ปรับเชื่อมนิยามบริหารพื้นที่ทำงานคลาวด์อย่างปลอดภัย)',
        patch: {
          scenarioContext:
            'ทีมจัดทำแผนปฏิบัติการ 5 คนตกลงใช้โฟลเดอร์ออนไลน์กลาง (Google Drive/OneDrive) เก็บไฟล์แผนปฏิบัติการประจำปี ผู้อำนวยการต้องกำหนดสิทธิ์การเข้าถึงให้ปลอดภัยและทำงานร่วมกันได้'
        }
      }),
      pickOneMcq(UNIT_3_2_BLUEPRINT.sjtFormB, 6, {
        globalNumber: 18,
        unitId: '3.2',
        unitLabel: 'หน่วย 3.2 ทำงานร่วมกัน & PLC',
        unitIndicator: 'ออกแบบและขับเคลื่อนวงรอบชุมชนแห่งการเรียนรู้ทางวิชาชีพ (PLC) ออนไลน์ข้ามโรงเรียนเครือข่าย',
        originalIocNote: 'เดิม 3.2 ข้อ 6 (ย้ายคำว่า PLC ออนไลน์มาตรงนิยามองค์ประกอบ 3)'
      })
    ])
  },

  // ==========================================================================
  // MODULE 4: การสร้างค่านิยมเชิงดิจิทัล (ข้อ 19–24)
  // ==========================================================================
  4: {
    moduleNumber: 4,
    title: 'Module 4: การสร้างค่านิยมเชิงดิจิทัล',
    shortTitle: 'วิสัยทัศน์ & เจตคติเชิงบวก',
    operationalDefinition: REVISED_OPERATIONAL_DEFINITIONS[4],
    accent: 'violet',
    estimatedMinutes: 4,
    unitCoverageText: 'ครอบคลุมหน่วย 4.1 และ 4.2 (หน่วยละ 3 ข้อ)',
    formA: renumber([
      pickOneMcq(UNIT_4_1_BLUEPRINT.sjtFormA, 1, {
        globalNumber: 19,
        unitId: '4.1',
        unitLabel: 'หน่วย 4.1 วิสัยทัศน์ดิจิทัล',
        unitIndicator: 'ร่างวิสัยทัศน์เชิงดิจิทัลที่มุ่งเน้นผลลัพธ์ต่อผู้เรียนและสะท้อนบริบทเฉพาะของสถานศึกษา',
        originalIocNote: 'เดิม 4.1 ข้อ 1 (IOC ก=0, ข=+1 • เพิ่มคำว่าวิสัยทัศน์ในนิยามแล้ว)'
      }),
      pickOneMcq(UNIT_4_1_BLUEPRINT.sjtFormA, 3, {
        globalNumber: 20,
        unitId: '4.1',
        unitLabel: 'หน่วย 4.1 วิสัยทัศน์ดิจิทัล',
        unitIndicator: 'กำหนดเป้าหมายเชิงประจักษ์ที่วัดผลความสำเร็จของวิสัยทัศน์ดิจิทัลได้ชัดเจน',
        originalIocNote: 'เดิม 4.1 ข้อ 3 (IOC ก=0, ข=+1)',
        patch: {
          scenarioContext:
            'โรงเรียนบ้านโนนแดง (สมมติ) มีปัญหานักเรียนอ่านจับใจความต่ำกว่าเกณฑ์ จึงกำหนดวิสัยทัศน์ดิจิทัล 3 ปีว่า “นักเรียนบ้านโนนแดงใช้เทคโนโลยีค้นคว้า อ่าน และเล่าเรื่องผ้าทอของชุมชนได้อย่างมั่นใจ”'
        }
      }),
      pickOneMcq(UNIT_4_1_BLUEPRINT.sjtFormA, 6, {
        globalNumber: 21,
        unitId: '4.1',
        unitLabel: 'หน่วย 4.1 วิสัยทัศน์ดิจิทัล',
        unitIndicator: 'สื่อสารและขับเคลื่อนวิสัยทัศน์เชิงดิจิทัลอย่างมีส่วนร่วมและรายงานความก้าวหน้าต่อเนื่อง',
        originalIocNote: 'เดิม 4.1 ข้อ 6 (IOC ก=0, ข=+1)',
        patch: {
          scenarioContext:
            'หลังจากเปิดรับฟังความคิดเห็นจากครู ผู้ปกครอง นักเรียน และกรรมการสถานศึกษาจนได้วิสัยทัศน์ดิจิทัลฉบับสมบูรณ์แล้ว ผู้อำนวยการต้องสื่อสารและขับเคลื่อนวิสัยทัศน์สู่การปฏิบัติ'
        }
      }),
      pickOneMcq(UNIT_4_2_BLUEPRINT.sjtFormA, 3, {
        globalNumber: 22,
        unitId: '4.2',
        unitLabel: 'หน่วย 4.2 เจตคติเชิงบวก (TAM)',
        unitIndicator: 'ออกแบบกิจกรรม Quick Win ที่ช่วยลดภาระงานจริงเพื่อสร้างการรับรู้ประโยชน์และเจตคติเชิงบวก',
        originalIocNote: 'เดิม 4.2 ข้อ 3 (IOC ก=+1, ข=0)'
      }),
      pickOneMcq(UNIT_4_2_BLUEPRINT.sjtFormA, 4, {
        globalNumber: 23,
        unitId: '4.2',
        unitLabel: 'หน่วย 4.2 เจตคติเชิงบวก (TAM)',
        unitIndicator: 'จัดบรรยากาศการเรียนรู้เทคโนโลยีที่ปลอดภัย ผิดพลาดได้ เพื่อสร้างความมั่นใจให้ครู',
        originalIocNote: 'เดิม 4.2 ข้อ 4 (ปรับเชื่อมนิยามสร้างแรงจูงใจและความมั่นใจ)',
        patch: {
          scenarioContext:
            'ผู้อำนวยการวางแผนจัดกิจกรรมสร้างแรงจูงใจครั้งแรกให้ครูอาวุโส 4 คนลองใช้แบบฟอร์มออนไลน์เช็กชื่อนักเรียนแทนการสรุปด้วยมือ เพื่อให้ครูเกิดความมั่นใจและไม่กลัวการลองใช้เทคโนโลยี'
        }
      }),
      pickOneMcq(UNIT_4_2_BLUEPRINT.sjtFormA, 5, {
        globalNumber: 24,
        unitId: '4.2',
        unitLabel: 'หน่วย 4.2 เจตคติเชิงบวก (TAM)',
        unitIndicator: 'ติดตามรับฟังอุปสรรค ปรับการสนับสนุน และเสริมแรงเชิงบวกเพื่อรักษาวัฒนธรรมเปิดรับดิจิทัล',
        originalIocNote: 'เดิม 4.2 ข้อ 5 (แก้ไขข้อผิดพลาดพิมพ์ตกในฉบับ ข แล้ว)',
        patch: {
          scenarioContext:
            'หลังจัดกิจกรรมสร้างแรงจูงใจการใช้แบบฟอร์มเช็กชื่อออนไลน์ครั้งแรก มีครูอาวุโสมาเข้าร่วมเพียง 1 จาก 4 คน ผู้อำนวยการควรดำเนินการอย่างไรเพื่อรักษาบรรยากาศเชิงบวกและจูงใจครู'
        }
      })
    ]),
    formB: renumber([
      pickOneMcq(UNIT_4_1_BLUEPRINT.sjtFormB, 1, {
        globalNumber: 19,
        unitId: '4.1',
        unitLabel: 'หน่วย 4.1 วิสัยทัศน์ดิจิทัล',
        unitIndicator: 'ร่างวิสัยทัศน์เชิงดิจิทัลที่มุ่งเน้นผลลัพธ์ต่อผู้เรียนและสะท้อนบริบทเฉพาะของสถานศึกษา',
        originalIocNote: 'เดิม 4.1 ข้อ 1 (IOC ก=0, ข=+1 • เพิ่มคำว่าวิสัยทัศน์ในนิยามแล้ว)'
      }),
      pickOneMcq(UNIT_4_1_BLUEPRINT.sjtFormB, 3, {
        globalNumber: 20,
        unitId: '4.1',
        unitLabel: 'หน่วย 4.1 วิสัยทัศน์ดิจิทัล',
        unitIndicator: 'กำหนดเป้าหมายเชิงประจักษ์ที่วัดผลความสำเร็จของวิสัยทัศน์ดิจิทัลได้ชัดเจน',
        originalIocNote: 'เดิม 4.1 ข้อ 3 (IOC ก=0, ข=+1)',
        patch: {
          scenarioContext:
            'โรงเรียนบ้านดงเย็น (สมมติ) มีปัญหานักเรียนไม่กล้าสื่อสารภาษาอังกฤษ จึงกำหนดวิสัยทัศน์ดิจิทัล 3 ปีว่า “นักเรียนบ้านดงเย็นใช้เทคโนโลยีฝึกสื่อสารภาษาอังกฤษ และแนะนำป่าชุมชนแก่ผู้มาเยือนได้อย่างมั่นใจ”'
        }
      }),
      pickOneMcq(UNIT_4_1_BLUEPRINT.sjtFormB, 6, {
        globalNumber: 21,
        unitId: '4.1',
        unitLabel: 'หน่วย 4.1 วิสัยทัศน์ดิจิทัล',
        unitIndicator: 'สื่อสารและขับเคลื่อนวิสัยทัศน์เชิงดิจิทัลอย่างมีส่วนร่วมและรายงานความก้าวหน้าต่อเนื่อง',
        originalIocNote: 'เดิม 4.1 ข้อ 6 (IOC ก=0, ข=+1)',
        patch: {
          scenarioContext:
            'หลังจากเปิดรับฟังความคิดเห็นจากครู ผู้ปกครอง นักเรียน และชุมชนจนได้วิสัยทัศน์ดิจิทัลฉบับสมบูรณ์แล้ว ผู้อำนวยการต้องสื่อสารและขับเคลื่อนวิสัยทัศน์สู่การปฏิบัติ'
        }
      }),
      pickOneMcq(UNIT_4_2_BLUEPRINT.sjtFormB, 3, {
        globalNumber: 22,
        unitId: '4.2',
        unitLabel: 'หน่วย 4.2 เจตคติเชิงบวก (TAM)',
        unitIndicator: 'ออกแบบกิจกรรม Quick Win ที่ช่วยลดภาระงานจริงเพื่อสร้างการรับรู้ประโยชน์และเจตคติเชิงบวก',
        originalIocNote: 'เดิม 4.2 ข้อ 3 (IOC ก=+1, ข=0)'
      }),
      pickOneMcq(UNIT_4_2_BLUEPRINT.sjtFormB, 4, {
        globalNumber: 23,
        unitId: '4.2',
        unitLabel: 'หน่วย 4.2 เจตคติเชิงบวก (TAM)',
        unitIndicator: 'จัดบรรยากาศการเรียนรู้เทคโนโลยีที่ปลอดภัย ผิดพลาดได้ เพื่อสร้างความมั่นใจให้ครู',
        originalIocNote: 'เดิม 4.2 ข้อ 4 (ปรับเชื่อมนิยามสร้างแรงจูงใจและความมั่นใจ)',
        patch: {
          scenarioContext:
            'ผู้อำนวยการวางแผนจัดกิจกรรมสร้างแรงจูงใจครั้งแรกให้ครู 3 คนลองใช้แม่แบบหนังสือแจ้งผู้ปกครองที่เติมชื่อนักเรียนอัตโนมัติแทนการพิมพ์ใหม่ทีละฉบับ เพื่อให้ครูเกิดความมั่นใจในการใช้เทคโนโลยี'
        }
      }),
      pickOneMcq(UNIT_4_2_BLUEPRINT.sjtFormB, 5, {
        globalNumber: 24,
        unitId: '4.2',
        unitLabel: 'หน่วย 4.2 เจตคติเชิงบวก (TAM)',
        unitIndicator: 'ติดตามรับฟังอุปสรรค ปรับการสนับสนุน และเสริมแรงเชิงบวกเพื่อรักษาวัฒนธรรมเปิดรับดิจิทัล',
        originalIocNote: 'เดิม 4.2 ข้อ 5 (แก้ไขข้อผิดพลาดพิมพ์ตกในฉบับ ข สมบูรณ์แล้ว)',
        patch: {
          scenarioContext:
            'หลังกิจกรรมครั้งที่ 2 ครู 1 คนแจ้งว่า “ลองทำเองที่ห้องแล้วไฟล์หาย เลยกลับไปพิมพ์แบบเดิม” ผู้อำนวยการควรดำเนินการอย่างไรเพื่อช่วยแก้ปัญหาและรักษาความมั่นใจของครู'
        }
      })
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
  return `luno_module_${moduleNum}_sjt_v2_${userKey || 'guest'}`;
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
