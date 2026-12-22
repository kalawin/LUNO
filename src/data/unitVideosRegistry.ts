export interface UnitStageVideos {
  step1?: string;
  step2?: string;
  step3?: string;
}

/**
 * แหล่งข้อมูลกลางสำหรับคลิปวิดีโอ MP4 จริงของทุกหน่วย (1.1–4.2)
 * ใช้ร่วมกันระหว่าง UnifiedUnitInteractive และหน้าตรวจสถานะสื่อในโหมดผู้ดูแลระบบ
 */
export const UNIT_STAGE_VIDEOS: Record<string, UnitStageVideos> = {
  '1.1': {
    step1: './videos/unit1_1_step1.mp4',
    step2: './videos/unit1_1_step2.mp4',
    step3: './videos/unit1_1_step3.mp4'
  },
  '1.2': {
    step1: './videos/unit1_2_step1.mp4',
    step2: './videos/unit1_2_step2.mp4',
    step3: './videos/unit1_2_step3.mp4'
  },
  '1.3': {
    step1: './videos/unit1_3_step1.mp4',
    step2: './videos/unit1_3_step2.mp4',
    step3: './videos/unit1_3_step3.mp4'
  },
  '2.1': {
    step1: './videos/unit2_1_step1.mp4?v=2',
    step2: './videos/unit2_1_step2.mp4?v=2',
    step3: './videos/unit2_1_step3.mp4?v=2'
  },
  '2.2': {
    step1: './videos/unit2_2_step1.mp4',
    step2: './videos/unit2_2_step2.mp4',
    step3: './videos/unit2_2_step3.mp4'
  },
  '2.3': {
    step1: './videos/unit2_3_step1.mp4',
    step2: './videos/unit2_3_step2.mp4',
    step3: './videos/unit2_3_step3.mp4'
  },
  '3.1': {
    step1: './videos/unit3_1_step1.mp4',
    step2: './videos/unit3_1_step2.mp4',
    step3: './videos/unit3_1_step3.mp4'
  },
  '3.2': {
    step1: './videos/unit3_2_step1.mp4',
    step2: './videos/unit3_2_step2.mp4',
    step3: './videos/unit3_2_step3.mp4'
  },
  '4.1': {
    step1: './videos/unit4_1_step1.mp4',
    step2: './videos/unit4_1_step2.mp4',
    step3: './videos/unit4_1_step3.mp4'
  },
  '4.2': {
    step1: './videos/unit4_2_step1.mp4',
    step2: './videos/unit4_2_step2.mp4',
    step3: './videos/unit4_2_step3.mp4'
  }
};

export interface UnitCatalogItem {
  unitId: string;
  moduleStep: 'level-1' | 'level-2' | 'level-3' | 'level-4';
  moduleLabel: string;
  title: string;
}

export const ALL_UNITS_CATALOG: UnitCatalogItem[] = [
  { unitId: '1.1', moduleStep: 'level-1', moduleLabel: 'M1', title: 'การวางแผนในการสื่อสาร' },
  { unitId: '1.2', moduleStep: 'level-1', moduleLabel: 'M1', title: 'การสร้างเครือข่ายพันธมิตร' },
  { unitId: '1.3', moduleStep: 'level-1', moduleLabel: 'M1', title: 'การสร้างภาพลักษณ์องค์กร & PDPA' },
  { unitId: '2.1', moduleStep: 'level-2', moduleLabel: 'M2', title: 'การโค้ชครูด้วยเทคโนโลยี' },
  { unitId: '2.2', moduleStep: 'level-2', moduleLabel: 'M2', title: 'สภาพแวดล้อมการเรียนรู้ดิจิทัล' },
  { unitId: '2.3', moduleStep: 'level-2', moduleLabel: 'M2', title: 'การวัดและประเมินผลด้วยข้อมูล' },
  { unitId: '3.1', moduleStep: 'level-3', moduleLabel: 'M3', title: 'การเป็นผู้นำต้นแบบ & AI' },
  { unitId: '3.2', moduleStep: 'level-3', moduleLabel: 'M3', title: 'การทำงานร่วมกัน & PLC ออนไลน์' },
  { unitId: '4.1', moduleStep: 'level-4', moduleLabel: 'M4', title: 'การสร้างวิสัยทัศน์ดิจิทัล' },
  { unitId: '4.2', moduleStep: 'level-4', moduleLabel: 'M4', title: 'การสร้างเจตคติเชิงบวก (TAM)' }
];
