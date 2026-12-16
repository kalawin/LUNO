/**
 * ============================================================================
 * 🎮 สเปกเกมขั้นที่ 4 ลงมือปฏิบัติ (Mission-Stage Game Specs)
 * เก็บช่องย่อยใน formData ด้วยคีย์ "คีย์~i~j", "คีย์~h~j", "คีย์~t~j", "คีย์~n"
 * และรวมข้อความเต็มไว้ที่ formData[คีย์] เสมอ เพื่อให้รูบริก/ขั้นที่ 5/PDF ทำงานต่อได้ 100%
 * ============================================================================
 */

/** [ป้ายชื่อช่อง, ตัวอย่าง/placeholder, คำช่วย (optional)] */
export type Step4SubFieldSpec = [label: string, placeholder: string, chips?: string[]];

export interface Step4StageSpec {
  /** ไอคอนของด่านบนแผนที่ภารกิจ */
  ic: string;
  /** ชื่อสั้นแสดงบนแผนที่ด่าน */
  shortTitle: string;
  /** คำแนะนำสั้นๆ ของด่าน (optional) */
  guide?: string;
  /** ช่องเติมในหนึ่งชุด */
  s: Step4SubFieldSpec[];
  /** จำนวนชุดขั้นต่ำ (ไม่ใส่ = ด่านชุดเดียว) */
  r?: number;
  /** จำนวนชุดสูงสุดที่กดเพิ่มได้ */
  mx?: number;
  /** ชื่อชุดต่อด้วยเลขลำดับ เช่น "ปัญหาที่" -> ปัญหาที่ 1, 2 */
  rl?: string;
  /** ชื่อชุดแบบกำหนดตายตัว ใช้แทน rl และไม่มีปุ่มเพิ่ม */
  fix?: string[];
  /** ช่องที่กรอกครั้งเดียวก่อนชุดซ้ำ */
  head?: Step4SubFieldSpec[];
  /** ช่องที่กรอกครั้งเดียวหลังชุดซ้ำ */
  tail?: Step4SubFieldSpec[];
  /** รวมแต่ละชุดเป็นบรรทัดสั้น */
  line?: 1;
  /** ต่อทุกช่องเป็นประโยคเดียว (เช่น วิสัยทัศน์) */
  vision?: 1;
  /** ตรวจเตือนเวลา 10 นาทีสำหรับแผนถ่ายทอด (เฉพาะด่านแผนสอน 10 นาที หน่วย 3.1) */
  checkTenMinTeachPlan?: boolean;
}

const MULTI_SELECT_LABEL_KEYWORDS = ['≥', 'ไม่เกิน', 'ช่วง', 'คั่น', 'กลุ่มที่ร่วม', 'สนับสนุน'];

export function isMultiSelectChipLabel(label: string): boolean {
  return MULTI_SELECT_LABEL_KEYWORDS.some(kw => label.includes(kw));
}

export function applyHelperChip(currentValue: string, chip: string, label: string): string {
  if (!isMultiSelectChipLabel(label)) {
    return chip;
  }
  const trimmed = currentValue.trim();
  if (!trimmed) return chip;
  const parts = trimmed.split(/\s*,\s*/).filter(Boolean);
  if (parts.includes(chip)) return trimmed;
  return `${trimmed}, ${chip}`;
}

export function hasSubKeysForField(formData: Record<string, string>, fieldKey: string): boolean {
  const prefix = `${fieldKey}~`;
  return Object.entries(formData).some(([k, v]) => {
    if (!k.startsWith(prefix)) return false;
    if (k === `${fieldKey}~n`) return false;
    return (v || '').trim().length > 0;
  });
}

export function getStageSetCount(spec: Step4StageSpec, formData: Record<string, string>, fieldKey: string): number {
  if (spec.fix && spec.fix.length > 0) return spec.fix.length;
  const minSets = spec.r || 1;
  const maxSets = spec.mx || minSets;
  const stored = parseInt(formData[`${fieldKey}~n`] || '', 10);
  if (!Number.isNaN(stored)) {
    return Math.max(minSets, Math.min(maxSets, stored));
  }
  return minSets;
}

export function getStageMinSetCount(spec: Step4StageSpec): number {
  if (spec.fix && spec.fix.length > 0) return spec.fix.length;
  return spec.r || 1;
}

/**
 * รวมข้อความจากช่องย่อยของด่านตามกฎ gCompose เพื่อบันทึกไว้ที่ formData[fieldKey]
 */
export function composeStageText(
  spec: Step4StageSpec,
  formData: Record<string, string>,
  fieldKey: string
): string {
  const getVal = (k: string) => (formData[k] || '').trim();
  const lines: string[] = [];

  if (spec.vision === 1) {
    const tokens: string[] = [];
    (spec.head || []).forEach((_, j) => {
      const v = getVal(`${fieldKey}~h~${j}`);
      if (v) tokens.push(v);
    });
    spec.s.forEach((_, j) => {
      const v = getVal(`${fieldKey}~0~${j}`);
      if (v) tokens.push(v);
    });
    (spec.tail || []).forEach((_, j) => {
      const v = getVal(`${fieldKey}~t~${j}`);
      if (v) tokens.push(v);
    });
    return tokens.join(' ').trim();
  }

  // Head fields
  (spec.head || []).forEach((sub, j) => {
    const v = getVal(`${fieldKey}~h~${j}`);
    if (v) lines.push(`${sub[0]}: ${v}`);
  });

  const isMultiSet = Boolean((spec.fix && spec.fix.length > 0) || spec.r);
  const setCount = getStageSetCount(spec, formData, fieldKey);

  if (!isMultiSet) {
    // ด่านชุดเดียว: เขียน "ป้าย: ค่า" บรรทัดละช่อง
    spec.s.forEach((sub, j) => {
      const v = getVal(`${fieldKey}~0~${j}`);
      if (v) lines.push(`${sub[0]}: ${v}`);
    });
  } else {
    // ด่านหลายชุด: เขียนชุดละบรรทัด (ชุดที่ว่างทั้งชุดไม่ถูกเขียน)
    for (let i = 0; i < setCount; i++) {
      const vals = spec.s.map((_, j) => getVal(`${fieldKey}~${i}~${j}`));
      if (vals.every(v => !v)) continue;

      if (spec.line === 1) {
        if (vals.length >= 2 && vals[0] && vals[1]) {
          lines.push(`${vals[0]} (${vals[1]})`);
        } else {
          lines.push(vals.filter(Boolean).join(' '));
        }
      } else {
        const prefix = spec.fix ? spec.fix[i] : `${spec.rl || 'ชุดที่'} ${i + 1}`;
        const body = spec.s
          .map((sub, j) => (vals[j] ? `${sub[0]} ${vals[j]}` : ''))
          .filter(Boolean)
          .join(' | ');
        if (body) lines.push(`${prefix}: ${body}`);
      }
    }
  }

  // Tail fields
  (spec.tail || []).forEach((sub, j) => {
    const v = getVal(`${fieldKey}~t~${j}`);
    if (v) lines.push(`${sub[0]}: ${v}`);
  });

  return lines.join('\n').trim();
}

/**
 * ตรวจเงื่อนไขผ่านด่าน (ได้ ⭐) ตามกฎ gDone
 */
export function isStageDone(
  spec: Step4StageSpec | undefined,
  formData: Record<string, string>,
  fieldKey: string
): boolean {
  const rawMain = (formData[fieldKey] || '').trim();

  // ด่านที่ไม่มีสเปกย่อย -> ช่องเดียว
  if (!spec) {
    return rawMain.length > 0;
  }

  const hasSub = hasSubKeysForField(formData, fieldKey);
  // คำตอบเดิมก่อนมีเกม (มี formData[key] แต่ยังไม่เคยกรอกช่องย่อย ~) ยังนับว่าผ่านด่าน
  if (!hasSub && rawMain.length > 0) {
    return true;
  }

  const getVal = (k: string) => (formData[k] || '').trim();

  // ตรวจ head ทุกช่อง
  if (spec.head && !spec.head.every((_, j) => getVal(`${fieldKey}~h~${j}`).length > 0)) {
    return false;
  }

  // ตรวจชุดขั้นต่ำ 0 .. minSets - 1 ทุกช่อง
  const minSets = getStageMinSetCount(spec);
  for (let i = 0; i < minSets; i++) {
    const setOk = spec.s.every((_, j) => getVal(`${fieldKey}~${i}~${j}`).length > 0);
    if (!setOk) return false;
  }

  // ตรวจ tail ทุกช่อง
  if (spec.tail && !spec.tail.every((_, j) => getVal(`${fieldKey}~t~${j}`).length > 0)) {
    return false;
  }

  return true;
}

/**
 * สเปกเกมขั้นที่ 4 ของแต่ละหน่วย (จัดเป็น STEP4_GAME_SPECS[รหัสหน่วย][คีย์ช่องงาน])
 */
export const STEP4_GAME_SPECS: Record<string, Record<string, Step4StageSpec>> = {
  '3.1': {
    เครื่องมือและเป้าหมายที่วัดได้เทียบแบบเดิม: {
      ic: '🎯',
      shortTitle: 'เครื่องมือ & เป้าหมาย',
      guide: 'เลือกเครื่องมือดิจิทัลที่ยังไม่เคยใช้ 1 อย่าง และตั้งเป้าหมายที่วัดเป็นตัวเลขได้เทียบกับวิธีเดิม',
      s: [
        [
          'เครื่องมือดิจิทัลที่ยังไม่เคยใช้',
          'เช่น Canva, Google Forms, Google Sites, Padlet หรือพิมพ์ด้วยเสียง',
          ['Canva', 'Google Forms', 'Google Sites', 'Padlet', 'พิมพ์ด้วยเสียง (Voice Typing)']
        ],
        [
          'งานจริงที่จะทำ (เสร็จได้ในวันเดียว)',
          'ระบุงานจริงขนาดเล็กของโรงเรียนท่าน 1 งาน',
          ['ป้ายประกาศประชุมผู้ปกครอง', 'แบบสอบถามความพึงพอใจ', 'สรุปรายงานประชุมครู', 'หน้าเว็บประชาสัมพันธ์กิจกรรม']
        ],
        [
          'เป้าหมายที่วัดได้ (เวลาหรือผลลัพธ์ใหม่)',
          'เช่น ทำเสร็จ 1 ชิ้นภายใน 20 นาที',
          ['ทำเสร็จ 1 ชิ้นภายใน 20 นาที', 'สรุปผลได้ภายใน 30 นาที', 'จัดทำเสร็จภายใน 15 นาที']
        ],
        [
          'เทียบกับวิธีและเวลาแบบเดิม',
          'เช่น แทนวิธีเดิมที่ใช้เวลา 60 นาที',
          ['แทนทำใน Word เดิม 60 นาที', 'แทนนับกระดาษเดิม 120 นาที', 'แทนพิมพ์เองเดิม 45 นาที']
        ]
      ]
    },

    บันทึกช่อง1_ผลเทียบเป้าหมายมีตัวเลข_และไฟล์ชิ้นงาน: {
      ic: '⏱️',
      shortTitle: 'ผลเทียบเป้า & ชิ้นงาน',
      guide: 'บันทึกชิ้นงานที่ได้และเวลาที่ใช้จริงเป็นตัวเลขอย่างตรงไปตรงมา พร้อมตรวจ PDPA',
      s: [
        [
          'ชิ้นงานจริงที่ได้ (1 ชิ้น)',
          'ระบุชื่อชิ้นงานและรูปแบบไฟล์/ลิงก์/ภาพหน้าจอ',
          ['ไฟล์ภาพป้ายประกาศ 1 ชิ้น', 'ลิงก์แบบสอบถามออนไลน์ 1 ชุด', 'ไฟล์เอกสารสรุป 1 ฉบับ', 'หน้าเว็บประชาสัมพันธ์ 1 หน้า']
        ],
        [
          'การตรวจ PDPA ของชิ้นงาน',
          'ยืนยันว่าไม่มีภาพหรือข้อมูลที่ระบุตัวนักเรียนโดยไม่ยินยอม',
          ['ไม่มีภาพหรือชื่อที่ระบุตัวนักเรียน', 'เบลอหน้า/ใช้ภาพทั่วไปแล้ว', 'ได้รับความยินยอมจากผู้ปกครองแล้ว']
        ],
        [
          'เวลาที่ใช้จริง (นาที)',
          'ระบุตัวเลขเวลาที่ใช้จริง เช่น 35 นาที',
          ['20 นาที', '30 นาที', '35 นาที', '45 นาที', '60 นาที']
        ],
        [
          'ผลเทียบเป้าหมายและวิธีเดิม (บอกตามจริง)',
          'เช่น ช้ากว่าเป้า 15 นาที แต่เร็วกว่าวิธีเดิม 25 นาที',
          ['ทำได้ตรงตามเป้าที่ตั้งไว้', 'ช้ากว่าเป้าเล็กน้อย แต่เร็วกว่าวิธีเดิมมาก', 'เร็วกว่าเป้าและประหยัดเวลาจากเดิม']
        ]
      ]
    },

    บันทึกช่อง2_สิ่งที่ติดขัดและวิธีแก้: {
      ic: '🔧',
      shortTitle: 'จุดติดขัด & วิธีแก้',
      guide: 'เล่าสิ่งที่ติดขัดจริงและวิธีแก้ (เพิ่มได้สูงสุด 3 ประเด็น) เพื่อให้ทีมเห็นว่าการลองผิดลองถูกเป็นเรื่องปกติ',
      r: 1,
      mx: 3,
      rl: 'ปัญหาที่',
      s: [
        [
          'สิ่งที่ติดขัดระหว่างทดลองใช้',
          'ระบุจุดที่ติดจริงตอนลงมือทำ',
          ['หาแม่แบบภาษาไทยที่อ่านง่ายไม่เจอ', 'ตัวอักษรซ้อนกันเมื่อเปิดบนมือถือ', 'ตั้งค่าสิทธิ์การแชร์ยังไม่คล่อง', 'ปรับรูปแบบตาราง/กราฟไม่ตรงใจ']
        ],
        [
          'วิธีที่ท่านใช้แก้ไข',
          'ทำอย่างไรจึงแก้ปัญหานั้นได้',
          ['ค้นด้วยคำสั้นๆ แล้วเปลี่ยนฟอนต์ภาษาไทยเอง', 'ทดสอบดูบนมือถือแล้วปรับขนาดตัวอักษร', 'ดูวิธีตั้งค่าสั้นๆ แล้วปรับสิทธิ์ใหม่', 'เลือกใช้แม่แบบเรียบง่ายแทน']
        ],
        [
          'ข้อแนะนำที่จะบอกทีมล่วงหน้า',
          'จุดที่จะช่วยลดความกังวลให้ครูเมื่อถ่ายทอด',
          ['เริ่มจากแม่แบบที่ ผอ. เตรียมไว้ก่อน', 'ตรวจดูหน้าจอมือถือก่อนกดส่งทุกครั้ง', 'เน้นใช้ทีละ 1 ทักษะไม่ต้องจำหลายฟังก์ชัน']
        ]
      ]
    },

    บันทึกช่อง3_ข้อมูลที่ตรวจ_แหล่งที่ใช้ตรวจ_และส่วนที่AIช่วย: {
      ic: '🔍',
      shortTitle: 'ตรวจข้อมูล & AI',
      guide: 'ระบุข้อมูลที่ตรวจ แหล่งต้นทางทางการที่ใช้ตรวจเทียบ และส่วนที่ตรวจแก้จาก AI (ไม่เขียนแค่ “ตรวจแล้ว”)',
      s: [
        [
          'ข้อมูลที่ตรวจสอบก่อนใช้/เผยแพร่',
          'เช่น วัน เวลา สถานที่ ตัวเลข หรือข้อความ',
          ['วัน เวลา และสถานที่จัดกิจกรรม', 'ตัวเลขสถิติและจำนวนนักเรียน', 'เนื้อหาและถ้อยคำประกาศ', 'ลิขสิทธิ์ภาพประกอบและแหล่งที่มา']
        ],
        [
          'แหล่งต้นทางทางการที่ใช้ตรวจเทียบ',
          'ตรวจเทียบกับเอกสารหรือระบบทางการใด',
          ['หนังสือราชการฉบับจริงของโรงเรียน/เขตพื้นที่', 'ปฏิทินปฏิบัติงานของโรงเรียน', 'ระบบฐานข้อมูล DMC ของโรงเรียน', 'เว็บไซต์ทางการของ สพฐ./สพป.']
        ],
        [
          'ส่วนที่ AI ช่วยร่างและจุดที่ท่านตรวจแก้',
          'ระบุสิ่งที่แก้จากร่าง AI หรือการตรวจแหล่งภาพ/ข้อความด้วยตนเอง',
          ['แก้สถานที่ที่ AI ร่างไม่ตรงกับบริบทโรงเรียน', 'ตรวจแก้วันที่และตัวเลขจากร่าง AI ให้ตรงเอกสารจริง', 'เปลี่ยนภาพจากผลค้นหาเป็นภาพฟรีปลอดลิขสิทธิ์', 'ไม่ได้ใช้ AI แต่ตรวจทานต้นฉบับและแหล่งภาพเองครบ']
        ]
      ]
    },

    แผนถ่ายทอดให้ทีม10นาที_4ช่วงพร้อมนาทีและวันติดตาม: {
      ic: '🎤',
      shortTitle: 'แผนสอนทีม 10 นาที',
      guide: 'วางแผนถ่ายทอดให้ทีมครบ 4 ช่วง รวมไม่เกิน 10 นาที โดยช่วงที่ครูลงมือทำเองต้อง ≥ 5 นาที และมีวันติดตามผล',
      checkTenMinTeachPlan: true,
      head: [
        [
          'กลุ่มที่ร่วมและโอกาสที่สอน',
          'เช่น ครู 6 คน ในประชุมครูประจำสัปดาห์',
          ['ครูทุกคนในประชุมประจำสัปดาห์', 'ครูประจำชั้น 5–6 คน หลังเลิกเรียน', 'คณะครูในวง PLC วันศุกร์']
        ],
        [
          'ทักษะเดียวที่เลือกสอน (โฟกัส 1 ทักษะ)',
          'เลือกทักษะเดียวที่ครูทำตามได้ทันทีใน 10 นาที',
          ['แก้ข้อความและวันที่ในแม่แบบประกาศ', 'สร้างแบบสอบถามสั้น 5 ข้อและดูผลสรุป', 'พิมพ์รายงานด้วยเสียงบนมือถือ', 'แชร์ไฟล์และตั้งสิทธิ์ดู/แก้ไขให้ปลอดภัย']
        ]
      ],
      fix: [
        'ช่วงที่ 1 ดูผลงานจริง (แนะนำ 1 น.)',
        'ช่วงที่ 2 สาธิตทักษะเดียว (แนะนำ 2 น.)',
        'ช่วงที่ 3 ครูลงมือทำเอง (≥ 5 น.)',
        'ช่วงที่ 4 นัดหมายใช้จริง (แนะนำ 1 น.)'
      ],
      s: [
        [
          'จำนวนนาที',
          'ระบุตัวเลข เช่น 1 นาที, 2 นาที, 6 นาที',
          ['1 นาที', '2 นาที', '5 นาที', '6 นาที']
        ],
        [
          'กิจกรรมที่ทำในช่วงนี้',
          'ระบุชัดว่าผู้บริหารหรือครูทำอะไร',
          ['ให้ดูชิ้นงานจริงที่ ผอ. ทำเองและเล่าจุดที่ติดขัด', 'สาธิตขั้นตอนสั้นๆ เพียง 1 ทักษะบนจอ', 'ครูลงมือทำกับงานจริงบนมือถือ ผอ. เดินช่วย', 'นัดหมายงานที่จะนำไปใช้จริงและกำหนดวันติดตาม']
        ]
      ],
      tail: [
        [
          'วันและเวลาที่จะสอนทีมจริง',
          'เช่น วันศุกร์นี้ 15.30–15.40 น.',
          ['วันศุกร์นี้ 15.30–15.40 น.', 'วันจันทร์หน้า หลังเลิกเรียน 15.40 น.', 'วันพุธหน้า ก่อนเริ่มประชุมครู']
        ],
        [
          'การติดตามการนำไปใช้ (วันและหลักฐาน)',
          'ระบุวันติดตามและชิ้นงานที่ครูนำมาแลกเปลี่ยน',
          ['วันศุกร์ถัดไป ดูชิ้นงานที่ครูนำไปใช้จริงคนละ 1 ชิ้น', 'สัปดาห์หน้า แลกเปลี่ยนผลงาน 5 นาทีในกลุ่มไลน์ครู', 'อีก 7 วัน ให้ครูส่งภาพหน้าจองานจริง 1 ชิ้น']
        ]
      ]
    }
  }
};
