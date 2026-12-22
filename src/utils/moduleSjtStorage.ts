/**
 * ============================================================================
 * 💾 Lightweight LocalStorage Helper สำหรับแบบวัดสถานการณ์ (SJT) ประจำ 4 โมดูล
 * แยกออกมาจาก moduleTestsData.ts เพื่อไม่ให้ App/ApiService/Dashboard/Certificate
 * ดึงไฟล์ข้อสอบและเนื้อหาทั้ง 10 หน่วย (~770 KB) เข้ามาใน Bundle หน้าแรก
 * ============================================================================
 */

export type ModuleNumber = 1 | 2 | 3 | 4;

export const MODULE_SHORT_TITLES: Record<ModuleNumber, string> = {
  1: 'การสื่อสารเชิงดิจิทัล',
  2: 'วิถีการเรียนรู้เชิงดิจิทัล',
  3: 'ความเป็นมืออาชีพ & ทีมงาน',
  4: 'วิสัยทัศน์ & เจตคติเชิงบวก'
};

export interface ModuleSJTStoredResult {
  assignedPreForm: 'A' | 'B';
  preSubmitted: boolean;
  preAnswers: Record<number, 'ก' | 'ข' | 'ค' | 'ง'>;
  preScore: number;
  postSubmitted: boolean;
  postAnswers: Record<number, 'ก' | 'ข' | 'ค' | 'ง'>;
  postScore: number;
}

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
