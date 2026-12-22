/**
 * ============================================================================
 * 🎮 ข้อมูลกลาง Module 3 (หน่วย 3.1 และ 3.2) — เชื่อมขั้นที่ 3 และขั้นที่ 4 เป็น 4 ด่านเดียวกัน
 * เก็บข้อมูลทั้งหมดในอ็อบเจกต์เดียว (MODULE3_DATA) แยกจากโค้ดแสดงผลเพื่อแก้ไขเนื้อหาได้ง่าย
 * ============================================================================
 */

export interface M3FieldDef {
  id: string;
  label: string;
  placeholder: string;
  chips?: string[];
}

export interface M3RepeatGroupDef {
  id: string;
  title: string;
  itemLabel: string;
  min: number;
  max: number;
  fields: M3FieldDef[];
}

export interface M3BoxDef {
  id: string;
  title?: string;
  fields?: M3FieldDef[];
  repeats?: M3RepeatGroupDef[];
  tailFields?: M3FieldDef[];
}

export interface M3ExampleRow {
  label: string;
  value: string;
}

export interface M3StageDef {
  id: string;
  num: number;
  icon: string;
  title: string;
  shortTitle: string;
  boxes: M3BoxDef[];
  exampleHeader: string;
  exampleRows: M3ExampleRow[];
  tip: string;
}

export interface M3FlawCardDef {
  id: string;
  title: string;
  badExample: string;
  explanation: string;
}

export interface M3UnitGameConfig {
  unitId: '3.1' | '3.2';
  title: string;
  stages: M3StageDef[];
  flawTitle: string;
  flawCards: M3FlawCardDef[];
  urgentEvent: {
    sender: string;
    message: string;
    prompt: string;
    placeholder: string;
  };
}

export const M3_STORAGE_KEY = 'luno-m3';

export interface M3StoredData {
  values: Record<string, string>;
  repeatCounts: Record<string, number>;
  tipsOpened: Record<string, boolean>;
  flawsFound: Record<string, boolean>;
  urgentReplies: Record<string, string>;
  urgentOpened: Record<string, boolean>;
  composedByUnit: Record<string, Record<string, string>>;
}

export function createEmptyM3Storage(): M3StoredData {
  return {
    values: {},
    repeatCounts: {},
    tipsOpened: {},
    flawsFound: {},
    urgentReplies: {},
    urgentOpened: {},
    composedByUnit: {}
  };
}

export function loadM3Storage(userKey?: string): M3StoredData {
  const key = userKey ? `${M3_STORAGE_KEY}_${userKey}` : M3_STORAGE_KEY;
  try {
    const raw = localStorage.getItem(key) || localStorage.getItem(M3_STORAGE_KEY);
    if (!raw) return createEmptyM3Storage();
    const parsed = JSON.parse(raw);
    return {
      values: parsed.values || {},
      repeatCounts: parsed.repeatCounts || {},
      tipsOpened: parsed.tipsOpened || {},
      flawsFound: parsed.flawsFound || {},
      urgentReplies: parsed.urgentReplies || {},
      urgentOpened: parsed.urgentOpened || {},
      composedByUnit: parsed.composedByUnit || {}
    };
  } catch {
    return createEmptyM3Storage();
  }
}

export function saveM3Storage(data: M3StoredData, userKey?: string): void {
  const payload = JSON.stringify(data);
  try {
    localStorage.setItem(M3_STORAGE_KEY, payload);
    if (userKey) {
      localStorage.setItem(`${M3_STORAGE_KEY}_${userKey}`, payload);
    }
  } catch {
    // ignore storage quota errors
  }
}

export function isMultiAppendLabel(label: string): boolean {
  return label.includes('ไม่เกิน') || label.includes('≥');
}

export function applyM3Chip(current: string, chip: string, label: string): string {
  if (!isMultiAppendLabel(label)) return chip;
  const trimmed = current.trim();
  if (!trimmed) return chip;
  const parts = trimmed.split(/\s*,\s*/).filter(Boolean);
  if (parts.includes(chip)) return trimmed;
  return `${trimmed}, ${chip}`;
}

export function m3FieldKey(unitId: string, boxId: string, fieldId: string): string {
  return `${unitId}|${boxId}~0~${fieldId}`;
}

export function m3TailKey(unitId: string, boxId: string, fieldId: string): string {
  return `${unitId}|${boxId}~t~${fieldId}`;
}

export function m3RepeatKey(unitId: string, repeatId: string, setIdx: number, fieldId: string): string {
  return `${unitId}|${repeatId}~${setIdx}~${fieldId}`;
}

export function m3RepeatCountKey(unitId: string, repeatId: string): string {
  return `${unitId}|${repeatId}~n`;
}

export function getM3RepeatCount(
  data: M3StoredData,
  unitId: string,
  rep: M3RepeatGroupDef
): number {
  const stored = data.repeatCounts[m3RepeatCountKey(unitId, rep.id)];
  if (typeof stored === 'number' && !Number.isNaN(stored)) {
    return Math.max(rep.min, Math.min(rep.max, stored));
  }
  return rep.min;
}

export function isM3StageDone(
  unitId: string,
  stage: M3StageDef,
  data: M3StoredData
): boolean {
  const val = (k: string) => (data.values[k] || '').trim();

  for (const box of stage.boxes) {
    if (box.fields) {
      for (const f of box.fields) {
        if (!val(m3FieldKey(unitId, box.id, f.id))) return false;
      }
    }
    if (box.repeats) {
      for (const rep of box.repeats) {
        for (let i = 0; i < rep.min; i++) {
          for (const f of rep.fields) {
            if (!val(m3RepeatKey(unitId, rep.id, i, f.id))) return false;
          }
        }
      }
    }
    if (box.tailFields) {
      for (const f of box.tailFields) {
        if (!val(m3TailKey(unitId, box.id, f.id))) return false;
      }
    }
  }
  return true;
}

export function composeM3Box(unitId: string, box: M3BoxDef, data: M3StoredData): string {
  const val = (k: string) => (data.values[k] || '').trim();
  const lines: string[] = [];

  if (box.fields) {
    for (const f of box.fields) {
      const v = val(m3FieldKey(unitId, box.id, f.id));
      if (v) lines.push(`${f.label}: ${v}`);
    }
  }

  if (box.repeats) {
    for (const rep of box.repeats) {
      const count = getM3RepeatCount(data, unitId, rep);
      for (let i = 0; i < count; i++) {
        const parts = rep.fields
          .map(f => {
            const v = val(m3RepeatKey(unitId, rep.id, i, f.id));
            return v ? `${f.label} ${v}` : '';
          })
          .filter(Boolean);
        if (parts.length > 0) {
          lines.push(`${rep.itemLabel} ${i + 1}: ${parts.join(' | ')}`);
        }
      }
    }
  }

  if (box.tailFields) {
    for (const f of box.tailFields) {
      const v = val(m3TailKey(unitId, box.id, f.id));
      if (v) lines.push(`${f.label}: ${v}`);
    }
  }

  return lines.join('\n').trim();
}

export function composeM3Stage(unitId: string, stage: M3StageDef, data: M3StoredData): string {
  const parts: string[] = [];
  stage.boxes.forEach((box, idx) => {
    const text = composeM3Box(unitId, box, data);
    if (!text) return;
    if (stage.boxes.length > 1 && box.title) {
      parts.push(`${idx + 1}) ${box.title}\n${text}`);
    } else {
      parts.push(text);
    }
  });
  return parts.join('\n\n').trim();
}

/**
 * แปลงข้อความรวมจาก 4 ด่านของ Module 3 เข้าคีย์รูบริกเดิมของ EvaluatorEngine (eval3_1 / eval3_2)
 */
export function composeM3RubricFormData(
  unitId: '3.1' | '3.2',
  data: M3StoredData
): Record<string, string> {
  const cfg = MODULE3_DATA[unitId];
  if (unitId === '3.1') {
    const s1 = composeM3Stage('3.1', cfg.stages[0], data);
    const s2 = composeM3Stage('3.1', cfg.stages[1], data);
    const s3Box1 = composeM3Box('3.1', cfg.stages[2].boxes[0], data);
    const s3Box2 = composeM3Box('3.1', cfg.stages[2].boxes[1], data);
    const s4 = composeM3Stage('3.1', cfg.stages[3], data);

    return {
      เครื่องมือและเป้าหมายที่วัดได้เทียบแบบเดิม: s1,
      บันทึกช่อง1_ผลเทียบเป้าหมายมีตัวเลข_และไฟล์ชิ้นงาน: s2,
      บันทึกช่อง2_สิ่งที่ติดขัดและวิธีแก้: s3Box1,
      บันทึกช่อง3_ข้อมูลที่ตรวจ_แหล่งที่ใช้ตรวจ_และส่วนที่AIช่วย: s3Box2,
      แผนถ่ายทอดให้ทีม10นาที_4ช่วงพร้อมนาทีและวันติดตาม: s4
    };
  }

  // Unit 3.2
  const s1Box1 = composeM3Box('3.2', cfg.stages[0].boxes[0], data);
  const s1Box2 = composeM3Box('3.2', cfg.stages[0].boxes[1], data);
  const s2Box1 = composeM3Box('3.2', cfg.stages[1].boxes[0], data);
  const s2Box2 = composeM3Box('3.2', cfg.stages[1].boxes[1], data);
  const s3 = composeM3Stage('3.2', cfg.stages[2], data);
  const s4 = composeM3Stage('3.2', cfg.stages[3], data);

  const combinedTeamTools = [s1Box1, s3].filter(Boolean).join('\n');

  return {
    งานทีม_สมาชิก_บทบาท_และเครื่องมือที่ใช้ได้รวมไม่เกิน3แอป: combinedTeamTools,
    ส่วนที่1_การสื่อสาร_ใคร_แจ้งอะไร_ช่องทาง_เมื่อไร_และข้อห้าม: s1Box2,
    ส่วนที่2_การแบ่งปันไฟล์_ที่เก็บกลางบัญชีโรงเรียน_ชื่อไฟล์_สิทธิ์ตามบทบาท: s2Box1,
    ส่วนที่3_การติดตามงาน_เครื่องมือเดียว_รายการงาน_กำหนดส่ง_ผู้ตรวจ: s2Box2,
    แผนPLCออนไลน์ข้ามโรงเรียน_1วงรอบ4สัปดาห์: s4
  };
}

export const MODULE3_DATA: Record<'3.1' | '3.2', M3UnitGameConfig> = {
  '3.1': {
    unitId: '3.1',
    title: 'หน่วย 3.1 การเป็นผู้นำต้นแบบด้านดิจิทัลในทีม',
    stages: [
      {
        id: 'goal',
        num: 1,
        icon: '🎯',
        title: 'เลือกงานจริงและตั้งเป้าหมาย',
        shortTitle: 'งานจริง & เป้าหมาย',
        boxes: [
          {
            id: 'goal',
            fields: [
              {
                id: 'task',
                label: 'งานจริง',
                placeholder: 'เช่น ทำป้ายประกาศประชุมผู้ปกครอง / สรุปแบบสอบถาม'
              },
              {
                id: 'old_time',
                label: 'ปกติใช้เวลา',
                placeholder: 'เช่น 60 นาที / 1 ชั่วโมง',
                chips: ['30 นาที', '1 ชั่วโมง', '2 ชั่วโมง']
              },
              {
                id: 'tool',
                label: 'ใช้เครื่องมือ',
                placeholder: 'เลือกเครื่องมือที่ยังไม่เคยใช้ 1 อย่าง',
                chips: ['Canva', 'Google Forms', 'Google Sheets', 'ChatGPT/Gemini']
              },
              {
                id: 'action',
                label: 'ทำงาน',
                placeholder: 'เช่น ออกแบบป้ายประกาศ 1 แบบ / สร้างแบบสอบถามออนไลน์ 1 ชุด'
              },
              {
                id: 'metric',
                label: 'ให้ได้ผล (วัดได้)',
                placeholder: 'เช่น เสร็จภายใน 20 นาที / สรุปกราฟได้ทันที'
              },
              {
                id: 'replace_old',
                label: 'แทนแบบเดิม',
                placeholder: 'เช่น แทนการทำใน Word ที่ใช้เวลา 60 นาที'
              }
            ]
          }
        ],
        exampleHeader: 'ตัวอย่างโรงเรียนบ้านตัวอย่าง — ขั้นตั้งเป้าหมาย',
        exampleRows: [
          { label: 'งานจริง', value: 'ทำป้ายประกาศประชุมผู้ปกครอง' },
          { label: 'ปกติใช้เวลา', value: '60 นาที (ทำในโปรแกรม Word)' },
          { label: 'ใช้เครื่องมือ', value: 'Canva' },
          { label: 'ทำงาน', value: 'ออกแบบป้ายประกาศประชุมผู้ปกครอง 1 แบบ' },
          { label: 'ให้ได้ผล (วัดได้)', value: 'ให้เสร็จใน 20 นาที' },
          { label: 'แทนแบบเดิม', value: 'แทน Word เดิมที่ใช้เวลา 60 นาที' }
        ],
        tip: 'เป้าหมายวัดได้และเทียบกับของเดิมชัดเจน ทำให้รู้หลังลองใช้ว่าเครื่องมือนี้คุ้มค่าที่จะสอนทีมต่อหรือไม่'
      },
      {
        id: 'measure',
        num: 2,
        icon: '📈',
        title: 'ลงมือใช้และวัดผล',
        shortTitle: 'ลงมือใช้ & วัดผล',
        boxes: [
          {
            id: 'measure',
            fields: [
              {
                id: 'artifact',
                label: 'ลิงก์หรือคำอธิบายชิ้นงาน',
                placeholder: 'เช่น ไฟล์ภาพป้ายประกาศ 1 แบบ (ไม่มีภาพระบุตัวนักเรียน) หรือวางลิงก์ชิ้นงาน'
              },
              {
                id: 'actual_time',
                label: 'เวลาที่ใช้จริง',
                placeholder: 'เช่น 35 นาที'
              },
              {
                id: 'target',
                label: 'เป้าหมาย',
                placeholder: 'เช่น เสร็จใน 20 นาที'
              },
              {
                id: 'actual_result',
                label: 'ผลจริง',
                placeholder: 'เช่น เสร็จ 1 แบบ ใช้ 35 นาที ช้ากว่าเป้า 15 นาที แต่เร็วกว่าวิธีเดิม 25 นาที'
              },
              {
                id: 'hit_target',
                label: 'ถึงเป้าไหม',
                placeholder: 'เลือกผลเทียบเป้าหมายตามจริง',
                chips: ['ถึงเป้า', 'ใกล้เป้า', 'ไม่ถึงเป้า']
              }
            ]
          }
        ],
        exampleHeader: 'ตัวอย่างโรงเรียนบ้านตัวอย่าง — บันทึกผลเทียบเป้าตามจริง',
        exampleRows: [
          { label: 'ลิงก์หรือคำอธิบายชิ้นงาน', value: 'ไฟล์ภาพป้ายประกาศประชุมผู้ปกครอง 1 แบบ (ไม่มีภาพระบุตัวนักเรียน)' },
          { label: 'เวลาที่ใช้จริง', value: '35 นาที' },
          { label: 'เป้าหมาย', value: '20 นาที' },
          { label: 'ผลจริง', value: 'เสร็จ 1 แบบ ใช้ 35 นาที ช้ากว่าเป้า แต่เร็วกว่าเดิม 25 นาที' },
          { label: 'ถึงเป้าไหม', value: 'ไม่ถึงเป้า (แต่เร็วกว่าวิธีเดิมมาก)' }
        ],
        tip: 'บอกตามจริงแม้ไม่ถึงเป้า การเปิดเผยเวลาจริงทำให้ครูเชื่อถือและเห็นว่าผู้บริหารลงมือทำจริง'
      },
      {
        id: 'verify',
        num: 3,
        icon: '🔎',
        title: 'สะท้อนสิ่งที่ติดขัดและตรวจข้อมูล',
        shortTitle: 'ติดขัด & ตรวจข้อมูล',
        boxes: [
          {
            id: 'obstacles',
            title: 'สะท้อนสิ่งที่ติดขัดและวิธีแก้',
            repeats: [
              {
                id: 'issue',
                title: 'จุดที่ติดขัดระหว่างทดลองใช้',
                itemLabel: 'จุด',
                min: 1,
                max: 3,
                fields: [
                  {
                    id: 'stuck',
                    label: 'สิ่งที่ติดขัด',
                    placeholder: 'เช่น หาแม่แบบภาษาไทยไม่เจอ / ตัวอักษรซ้อนบนมือถือ'
                  },
                  {
                    id: 'fix',
                    label: 'วิธีแก้',
                    placeholder: 'เช่น ค้นคำว่า “ประกาศ” แล้วเปลี่ยนฟอนต์ภาษาไทยเอง'
                  }
                ]
              }
            ]
          },
          {
            id: 'factcheck',
            title: 'ตรวจสอบความถูกต้องของข้อมูลและส่วนที่ AI ช่วย',
            repeats: [
              {
                id: 'verify',
                title: 'รายการตรวจสอบข้อมูล',
                itemLabel: 'รายการ',
                min: 1,
                max: 4,
                fields: [
                  {
                    id: 'what',
                    label: 'ข้อมูลที่ตรวจ',
                    placeholder: 'เลือกหรือพิมพ์ข้อมูลที่ตรวจ',
                    chips: ['ตัวเลข', 'วันที่', 'ชื่อหน่วยงาน', 'อ้างอิง']
                  },
                  {
                    id: 'source',
                    label: 'ตรวจกับแหล่งใด',
                    placeholder: 'ระบุแหล่งต้นทางทางการที่ใช้ตรวจเทียบ',
                    chips: ['หนังสือราชการ', 'DMC', 'ปฏิทินโรงเรียน']
                  },
                  {
                    id: 'fixed',
                    label: 'สิ่งที่แก้',
                    placeholder: 'เช่น AI เขียน “หอประชุม” จึงแก้เป็น “ห้องสมุดโรงเรียน”'
                  },
                  {
                    id: 'human',
                    label: 'ส่วนที่คนตัดสินใจ',
                    placeholder: 'เช่น ผอ. ตรวจทานข้อความสุดท้ายและยืนยันความถูกต้องก่อนเผยแพร่'
                  }
                ]
              }
            ]
          }
        ],
        exampleHeader: 'ตัวอย่างโรงเรียนบ้านตัวอย่าง — สิ่งที่ติดขัดและการตรวจข้อมูล/AI',
        exampleRows: [
          { label: '1) สิ่งที่ติดขัด → วิธีแก้', value: 'หาแม่แบบภาษาไทยไม่เจอ → ค้นคำว่า “ประกาศ” แล้วเปลี่ยนฟอนต์ภาษาไทยเอง' },
          { label: '2) ข้อมูลที่ตรวจ & แหล่งตรวจ', value: 'ตรวจวันเวลากับหนังสือเชิญประชุมจริงและปฏิทินโรงเรียน' },
          { label: 'ส่วนที่แก้จาก AI', value: 'AI เขียน “หอประชุม” แต่โรงเรียนไม่มี → แก้เป็น “ห้องสมุดโรงเรียน” และใช้ภาพฟรีในคลัง Canva' }
        ],
        tip: 'บอกให้ชัดเจนว่าตรวจอะไร กับแหล่งต้นทางใด และแก้อะไร (ไม่เขียนสั้นๆ แค่ว่า “ตรวจแล้ว”)'
      },
      {
        id: 'teach10',
        num: 4,
        icon: '🧑‍🏫',
        title: 'แผนถ่ายทอดให้ทีม 10 นาที',
        shortTitle: 'แผนสอนทีม 10 นาที',
        boxes: [
          {
            id: 'teach10',
            fields: [
              {
                id: 'participants',
                label: 'ผู้เข้าร่วม',
                placeholder: 'เช่น ครู 6 คน ในที่ประชุมครูประจำสัปดาห์'
              },
              {
                id: 'single_skill',
                label: 'ทักษะเดียว',
                placeholder: 'เช่น การแก้ข้อความและวันที่ในแม่แบบประกาศ Canva บนมือถือ'
              },
              {
                id: 'four_parts',
                label: '4 ช่วงพร้อมนาที (ลงมือทำ ≥ ครึ่ง)',
                placeholder: 'เช่น ดูป้ายจริง 1 นาที, สาธิต 2 นาที, ครูลงมือ 6 นาที, นัดใช้จริง 1 นาที',
                chips: [
                  'ดูผลงานจริง 1 นาที',
                  'สาธิตทักษะเดียว 2 นาที',
                  'ครูลงมือทำเอง 6 นาที',
                  'นัดหมายใช้จริง 1 นาที'
                ]
              },
              {
                id: 'teach_date',
                label: 'วันที่',
                placeholder: 'เช่น วันศุกร์นี้ เวลา 15.30–15.40 น.'
              },
              {
                id: 'followup',
                label: 'การติดตาม',
                placeholder: 'เช่น วันศุกร์ถัดไป ดูชิ้นงานป้ายประกาศที่ครูนำไปใช้จริงคนละ 1 ชิ้น'
              }
            ]
          }
        ],
        exampleHeader: 'ตัวอย่างโรงเรียนบ้านตัวอย่าง — แผนถ่ายทอดให้ทีม 10 นาที',
        exampleRows: [
          { label: 'ผู้เข้าร่วม', value: 'ครู 6 คน ในประชุมวันศุกร์' },
          { label: 'ทักษะเดียว', value: 'แก้ข้อความในแม่แบบประกาศบนมือถือ' },
          { label: '4 ช่วงพร้อมนาที (ลงมือทำ ≥ ครึ่ง)', value: 'ดูป้ายจริง 1 นาที → สาธิต 2 นาที → ครูลงมือ 6 นาที → นัดใช้ 1 นาที' },
          { label: 'วันที่ & การติดตาม', value: 'สอนวันศุกร์นี้ • ติดตามศุกร์ถัดไปให้ครูส่งป้ายที่นำไปใช้จริงคนละ 1 ชิ้น' }
        ],
        tip: 'ครูลงมือทำเองต้องมากกว่าครึ่งของเวลา (อย่างน้อย 5–6 นาทีจาก 10 นาที) และต้องกำหนดวันติดตามผลชัดเจน'
      }
    ],
    flawTitle: 'ด่านจับผิด 🔍 — แตะเปิดจุดผิดทั้ง 3 ข้อในแผนถ่ายทอดที่มีข้อบกพร่อง',
    flawCards: [
      {
        id: 'f31_1',
        title: 'จุดผิดที่ 1 • เนื้อหาที่สอนใน 10 นาที',
        badExample: 'สอนฟังก์ชันทั้ง 12 อย่างของแอป Padlet ให้ครบในครั้งเดียว',
        explanation: 'มากเกินสำหรับ 10 นาที ควรเลือกเพียง “ทักษะเดียว” ที่แก้ปัญหางานจริงของทีม'
      },
      {
        id: 'f31_2',
        title: 'จุดผิดที่ 2 • วิธีการสอน',
        badExample: 'ผอ. สาธิตบนจอใหญ่รวดเดียว 10 นาทีเต็ม โดยให้ครูนั่งดูและจดตาม',
        explanation: 'ครูไม่ได้ลงมือทำเองเลย (ช่วงครูลงมือทำต้องมีอย่างน้อยครึ่งหนึ่งของเวลา คือ ≥ 5 นาที)'
      },
      {
        id: 'f31_3',
        title: 'จุดผิดที่ 3 • การติดตามหลังสอน',
        badExample: 'จบแล้วพูดว่า “ใครสนใจก็ไปลองทำต่อเองที่บ้านนะครับ”',
        explanation: 'ไม่มีการนัดหมายนำไปใช้กับงานจริง และไม่มีกำหนดวันติดตามผล'
      }
    ],
    urgentEvent: {
      sender: '⚡ เหตุการณ์ด่วน — ข้อความจากครูในทีม',
      message:
        '“ผอ.คะ มีคนส่งภาพข่าวในไลน์กลุ่มครูว่า ‘ด่วน! เลื่อนเปิดภาคเรียนทั่วประเทศ 2 สัปดาห์’ มาจากเพจที่ไม่รู้จัก หนูทำป้ายแจ้งผู้ปกครองด้วย Canva แบบที่ ผอ. สอนไว้แล้ว ส่งเลยไหมคะ”',
      prompt: 'พิมพ์คำตอบถึงครู (ไม่เกิน 3 ประโยค) เพื่อเป็นแบบอย่างในการตรวจสอบข้อมูลก่อนเผยแพร่โดยไม่ตำหนิครู:',
      placeholder: 'เช่น ขอบคุณที่ครูลงมือทำป้ายด้วย Canva และถามก่อนส่งครับ ขอให้ชะลอไว้ก่อนเพื่อตรวจสอบกับหนังสือราชการและเพจทางการของ สพฐ./เขตพื้นที่ ถ้าไม่มีประกาศทางการเราจะไม่ส่งต่อครับ'
    }
  },

  '3.2': {
    unitId: '3.2',
    title: 'หน่วย 3.2 การทำงานร่วมกันด้วยเทคโนโลยีดิจิทัล',
    stages: [
      {
        id: 'team_comm',
        num: 1,
        icon: '👥',
        title: 'ทีมและการสื่อสาร',
        shortTitle: 'ทีม & สื่อสาร',
        boxes: [
          {
            id: 'team',
            title: 'งานทีมและบทบาทสมาชิก',
            fields: [
              {
                id: 'team_task',
                label: 'งานทีม',
                placeholder: 'เช่น จัดทำรายงาน SAR ปีการศึกษา 2569 / แผนปฏิบัติการประจำปี'
              }
            ],
            repeats: [
              {
                id: 'member',
                title: 'สมาชิกในทีม (ใช้ตำแหน่ง/รหัสแทนชื่อจริง)',
                itemLabel: 'สมาชิก',
                min: 2,
                max: 6,
                fields: [
                  {
                    id: 'pos',
                    label: 'ตำแหน่ง',
                    placeholder: 'เช่น ผอ. / ครูวิชาการ / ครูประจำชั้น ป.1–3',
                    chips: ['ผู้อำนวยการ', 'ครูวิชาการ', 'ครูประจำชั้น', 'ครูธุรการ']
                  },
                  {
                    id: 'role',
                    label: 'บทบาท',
                    placeholder: 'เช่น เจ้าของไฟล์กลาง / ผู้เขียนมาตรฐาน 1 / ผู้อนุมัติ'
                  },
                  {
                    id: 'tool',
                    label: 'เครื่องมือที่ใช้',
                    placeholder: 'เช่น LINE, Google Drive, Google Sheets',
                    chips: ['LINE', 'Google Drive', 'Google Sheets', 'Google Meet']
                  }
                ]
              }
            ]
          },
          {
            id: 'comm',
            title: 'ตารางการสื่อสารและกติกาข้อห้าม',
            repeats: [
              {
                id: 'topic',
                title: 'เรื่องที่สื่อสารในทีม',
                itemLabel: 'เรื่อง',
                min: 2,
                max: 4,
                fields: [
                  {
                    id: 'who',
                    label: 'ใคร',
                    placeholder: 'เช่น ครูวิชาการ / ผอ.'
                  },
                  {
                    id: 'what',
                    label: 'แจ้งอะไร',
                    placeholder: 'เช่น แจ้งกำหนดส่งและส่งลิงก์โฟลเดอร์กลาง'
                  },
                  {
                    id: 'channel',
                    label: 'ช่องทาง',
                    placeholder: 'เช่น LINE กลุ่มทีม',
                    chips: ['LINE กลุ่มทีม', 'Google Meet', 'ตาราง Sheets']
                  },
                  {
                    id: 'when',
                    label: 'เมื่อไร',
                    placeholder: 'เช่น ทุกเช้าวันจันทร์ 08.30 น.'
                  }
                ]
              }
            ],
            tailFields: [
              {
                id: 'forbidden',
                label: 'เรื่องใดห้ามใช้ช่องทางใด',
                placeholder: 'เช่น ห้ามส่งไฟล์เอกสารต้นฉบับในแชตไลน์ ให้ส่งเฉพาะลิงก์โฟลเดอร์กลางเท่านั้น',
                chips: ['ห้ามส่งไฟล์ต้นฉบับในแชตไลน์ (ส่งเฉพาะลิงก์)', 'ห้ามส่งข้อมูลนักเรียนในแชตสาธารณะ']
              }
            ]
          }
        ],
        exampleHeader: 'ตัวอย่างโรงเรียนบ้านตัวอย่าง — ทีมจัดทำ SAR และการสื่อสาร',
        exampleRows: [
          { label: 'งานทีม & สมาชิก', value: 'จัดทำรายงาน SAR • ผอ. (อนุมัติ) | ครูวิชาการ (เจ้าของไฟล์กลาง) | ครูประจำชั้น 4 คน (ผู้เขียนมาตรฐาน 1–3)' },
          { label: 'การสื่อสาร', value: 'ครูวิชาการแจ้งกำหนดส่งและส่งลิงก์ไฟล์ในไลน์กลุ่มทีมทุกเช้าวันจันทร์' },
          { label: 'เรื่องใดห้ามใช้ช่องทางใด', value: 'ห้ามส่งไฟล์ต้นฉบับในแชตไลน์ เพื่อป้องกันไฟล์หลายเวอร์ชันและไฟล์หมดอายุ' }
        ],
        tip: 'แยกหน้าที่ให้ชัด: แชตไลน์ใช้แจ้งเตือน คุยสั้น และส่งลิงก์เท่านั้น ไม่ใช้เป็นที่เก็บไฟล์ต้นฉบับ'
      },
      {
        id: 'files_track',
        num: 2,
        icon: '🗂',
        title: 'แบ่งปันไฟล์และติดตามงาน',
        shortTitle: 'ไฟล์ & ติดตามงาน',
        boxes: [
          {
            id: 'files',
            title: 'การแบ่งปันไฟล์ร่วม',
            fields: [
              {
                id: 'storage_account',
                label: 'ที่เก็บกลางและบัญชีเจ้าของ',
                placeholder: 'เช่น Google Drive ของบัญชีโรงเรียน (school@...) ไม่ใช่บัญชีส่วนตัว',
                chips: ['Google Drive บัญชีโรงเรียน', 'OneDrive บัญชีโรงเรียน']
              },
              {
                id: 'folder_structure',
                label: 'โครงโฟลเดอร์',
                placeholder: 'เช่น SAR-2569 / มาตรฐานที่ 1, มาตรฐานที่ 2, มาตรฐานที่ 3'
              },
              {
                id: 'file_naming',
                label: 'รูปแบบชื่อไฟล์',
                placeholder: 'เช่น ปี_มาตรฐาน_เรื่อง (2569_ม1_ผลสัมฤทธิ์) แก้ในไฟล์ต้นฉบับเดียว',
                chips: ['ปี_มาตรฐาน_เรื่อง (แก้ไฟล์ต้นฉบับเดียว)', 'ปี_กลุ่มงาน_ชื่องาน']
              },
              {
                id: 'permissions',
                label: 'ตารางสิทธิ์',
                placeholder: 'เช่น ผู้เขียน = แก้ไขเฉพาะส่วนตน | ครูอื่น = ผู้ดู | กรรมการ = แสดงความคิดเห็น (ไม่เปิดทุกคนแก้ไขได้)'
              },
              {
                id: 'file_owner',
                label: 'เจ้าของไฟล์ 1 คน',
                placeholder: 'เช่น ครูวิชาการ (ดูแลโฟลเดอร์กลางผ่านบัญชีโรงเรียน)',
                chips: ['ครูวิชาการ (1 คน)', 'ครูธุรการ (1 คน)']
              }
            ]
          },
          {
            id: 'track',
            title: 'การติดตามงาน (ตารางเดียว)',
            fields: [
              {
                id: 'track_tool',
                label: 'เครื่องมือติดตามงาน',
                placeholder: 'เช่น ตาราง Google Sheets 1 แผ่น',
                chips: ['Google Sheets 1 แผ่น', 'Excel Online 1 แผ่น']
              },
              {
                id: 'task_list',
                label: 'รายการงาน',
                placeholder: 'เช่น มาตรฐานที่ 1, มาตรฐานที่ 2, มาตรฐานที่ 3, สรุปเล่ม SAR'
              },
              {
                id: 'owner_due_status',
                label: 'ผู้รับผิดชอบ/กำหนดส่ง/สถานะ',
                placeholder: 'เช่น ระบุตำแหน่งผู้รับผิดชอบ + กำหนดส่งวันที่ 20 + สถานะ (ยังไม่เริ่ม/กำลังทำ/ส่งแล้ว)'
              },
              {
                id: 'reviewer_day',
                label: 'ใครตรวจและวันใด',
                placeholder: 'เช่น ครูวิชาการตรวจทุกวันพุธ 15.30 น. และ ผอ. ตรวจรวมทุกวันศุกร์'
              }
            ]
          }
        ],
        exampleHeader: 'ตัวอย่างโรงเรียนบ้านตัวอย่าง — แบ่งปันไฟล์และตารางติดตามงาน',
        exampleRows: [
          { label: '1) ที่เก็บกลาง & บัญชีโรงเรียน', value: 'โฟลเดอร์ SAR-2569 ใน Google Drive บัญชีโรงเรียน • เจ้าของไฟล์ 1 คน: ครูวิชาการ' },
          { label: 'ชื่อไฟล์ & สิทธิ์', value: 'ปี_มาตรฐาน_เรื่อง (แก้ไฟล์เดียว) • ผู้เขียน = แก้ไขเฉพาะมาตรฐานตน, ครูอื่น = ผู้ดู' },
          { label: '2) การติดตามงาน', value: 'Google Sheets 1 แผ่น: มาตรฐาน – ผู้รับผิดชอบ – กำหนดส่ง – สถานะ • ครูวิชาการตรวจทุกวันพุธ' }
        ],
        tip: 'ไฟล์ต้องอยู่ในบัญชีของโรงเรียนเพื่อไม่ให้สูญหายเมื่อครูย้าย และมีตารางติดตามงานเพียง 1 แผ่นให้ทุกคนดูสถานะได้ใน 1 นาที'
      },
      {
        id: 'tools_support',
        num: 3,
        icon: '📱',
        title: 'รวมเครื่องมือและดูแลคนที่ไม่ถนัด',
        shortTitle: 'เครื่องมือ & คู่หู',
        boxes: [
          {
            id: 'tools_support',
            fields: [
              {
                id: 'tools_max3',
                label: 'เครื่องมือในผัง (ไม่เกิน 3)',
                placeholder: 'เลือกไม่เกิน 3 เครื่องมือ (แตะตัวช่วยเพื่อเลือกเพิ่มได้)',
                chips: ['LINE', 'Google Drive', 'Google Sheets', 'Google Meet', 'OneDrive']
              },
              {
                id: 'unskilled_support',
                label: 'ทางรองรับสมาชิกที่ไม่ถนัด',
                placeholder: 'เช่น ระบบคู่หู: ครูที่ไม่ถนัด Drive ส่งไฟล์ให้คู่หูนำขึ้นโฟลเดอร์กลางภายในวันเดียวกันพร้อมค่อยๆ สอน',
                chips: ['ระบบคู่หู (Buddy) นำขึ้นโฟลเดอร์กลางภายในวันเดียวกัน', 'จัดช่วงฝึกสั้น 10 นาทีเปิดดูไฟล์บนมือถือ']
              }
            ]
          }
        ],
        exampleHeader: 'ตัวอย่างโรงเรียนบ้านตัวอย่าง — ใช้ไม่เกิน 3 แอปและรองรับสมาชิก',
        exampleRows: [
          { label: 'เครื่องมือในผัง (ไม่เกิน 3)', value: 'LINE, Google Drive, Google Sheets (รวม 3 แอป)' },
          { label: 'ทางรองรับสมาชิกที่ไม่ถนัด', value: 'ครูที่ใช้ Drive บนโทรศัพท์ไม่คล่อง ส่งไฟล์ให้คู่หูในทีมนำขึ้นโฟลเดอร์กลางภายในวันเดียวกัน โดยไม่ยกเลิกระบบกลาง' }
        ],
        tip: 'ใช้เครื่องมือให้น้อยที่สุด (ไม่เกิน 3 แอป) และใช้ระบบคู่หูช่วยสมาชิกที่ไม่ถนัดโดยไม่ทำลายระบบโฟลเดอร์กลาง'
      },
      {
        id: 'plc',
        num: 4,
        icon: '🔁',
        title: 'แผน PLC ออนไลน์ 1 วงรอบ',
        shortTitle: 'แผน PLC ออนไลน์',
        boxes: [
          {
            id: 'plc',
            fields: [
              {
                id: 'student_issue',
                label: 'ประเด็นจากปัญหานักเรียน',
                placeholder: 'เช่น นักเรียน ป.4–6 อ่านแผนที่ไม่เป็น / อ่านคำควบกล้ำไม่คล่อง'
              },
              {
                id: 'try_in_class',
                label: 'สิ่งที่ลอง',
                placeholder: 'เช่น กิจกรรมแผนที่ชุมชน / ฝึกอ่านออกเสียงคู่ 10 นาทีต้นคาบในสัปดาห์ที่ 2–3'
              },
              {
                id: 'evidence_folder',
                label: 'หลักฐานและโฟลเดอร์ร่วม',
                placeholder: 'เช่น ภาพงานนักเรียน 3 ระดับ (ดี/กลาง/ต้องช่วย) เก็บในโฟลเดอร์ Drive ร่วม “PLC-แผนที่”'
              },
              {
                id: 'online_meet',
                label: 'นัดออนไลน์',
                placeholder: 'เช่น Google Meet 45 นาที พุธ 15.30 น. (สัปดาห์ที่ 1 ตกลง และสัปดาห์ที่ 4 ดูงานนักเรียนร่วมกัน)'
              },
              {
                id: 'director_support',
                label: 'การสนับสนุนของผู้บริหาร',
                placeholder: 'เช่น ประสาน ผอ. 3 โรงเรียนในเครือข่าย และจัดตารางไม่ให้มีประชุมอื่นชนเวลา PLC'
              }
            ]
          }
        ],
        exampleHeader: 'ตัวอย่างโรงเรียนบ้านตัวอย่าง — แผน PLC ออนไลน์ข้ามโรงเรียน 4 สัปดาห์',
        exampleRows: [
          { label: 'ประเด็นจากปัญหานักเรียน', value: 'ครูสังคม ป.4–6 จาก 3 โรงเรียนในกลุ่มเครือข่าย • ปัญหานักเรียนอ่านแผนที่ไม่เป็น' },
          { label: 'สิ่งที่ลอง & หลักฐาน', value: 'ลองกิจกรรม “แผนที่ชุมชน” สัปดาห์ 2–3 เก็บภาพงานนักเรียน 3 ระดับลงโฟลเดอร์ร่วม PLC-แผนที่' },
          { label: 'นัดออนไลน์ & การสนับสนุน ผอ.', value: 'ประชุม Google Meet 45 นาที สัปดาห์ 1 และ 4 (พุธ 15.30 น.) • ผอ. 3 โรงเรียนจัดเวลาไม่ชนคาบสอน' }
        ],
        tip: 'PLC ออนไลน์ที่มีคุณภาพต้องเริ่มจากปัญหานักเรียน นำไปลองในห้องจริง และนำหลักฐานงานนักเรียนมาดูร่วมกัน (ไม่ใช่แค่ส่งใบงานในกลุ่มไลน์)'
      }
    ],
    flawTitle: 'ด่านจับผิด 🔍 — แตะเปิดจุดผิดทั้ง 3 ข้อในผังงานทีมที่มีข้อบกพร่อง',
    flawCards: [
      {
        id: 'f32_1',
        title: 'จุดผิดที่ 1 • จำนวนเครื่องมือที่ใช้',
        badExample: 'ใช้พร้อมกัน 5 แอป ได้แก่ LINE, Facebook Messenger, Trello, Google Drive และอีเมล',
        explanation: 'ใช้แอปมากเกินไปและซ้ำหน้าที่กัน จนสมาชิกตามไม่ทัน (ควรใช้ไม่เกิน 3 แอป)'
      },
      {
        id: 'f32_2',
        title: 'จุดผิดที่ 2 • การแบ่งปันไฟล์',
        badExample: '“ให้ทุกคนส่งไฟล์งานเข้าในไลน์กลุ่ม ใครว่างและสะดวกรวมไฟล์ก็ช่วยรวมได้เลย”',
        explanation: 'ไม่มีที่เก็บไฟล์กลางในบัญชีโรงเรียน และไม่มีเจ้าของไฟล์กลาง 1 คนที่รับผิดชอบชัดเจน'
      },
      {
        id: 'f32_3',
        title: 'จุดผิดที่ 3 • การติดตามงาน',
        badExample: 'มีรายการงานและชื่อผู้รับผิดชอบ แต่ไม่ได้ระบุกำหนดวันส่งและวันที่ผู้ตรวจจะติดตาม',
        explanation: 'ไม่มีกำหนดวันส่งและรอบตรวจ ทำให้ไม่รู้ว่างานใดล่าช้าหรือเสร็จทันเวลา'
      }
    ],
    urgentEvent: {
      sender: '⚡ เหตุการณ์ด่วน — ข้อความจากครูวิชาการ',
      message:
        '“ผอ.คะ ไฟล์ของงานเราไฟล์หนึ่งหายจากโฟลเดอร์กลาง และมีครู 2 คนทำสำเนาไปแก้คนละไฟล์ ตอนนี้ข้อมูลไม่ตรงกันค่ะ”',
      prompt: 'ระบุ (1) สิ่งที่ต้องทำทันทีเพื่อกู้ไฟล์และรวมข้อมูล และ (2) การปรับผัง 1 จุดเพื่อป้องกันไม่ให้เกิดซ้ำโดยไม่ตำหนิบุคคล:',
      placeholder: 'เช่น 1) ให้เจ้าของไฟล์กลางกู้ไฟล์จากถังขยะ (Trash) และนำเนื้อหาจากสำเนา 2 ไฟล์มารวมในต้นฉบับเดียว 2) ปรับสิทธิ์ “ผู้แก้ไข” เฉพาะผู้รับผิดชอบและย้ำกติกาแก้ในไฟล์ต้นฉบับเดียวโดยไม่ตำหนิใคร'
    }
  }
};
