/**
 * ============================================================================
 * 🎮 ข้อมูลกลาง Module 4 (หน่วย 4.1 วิสัยทัศน์ และ หน่วย 4.2 เจตคติ)
 * เปลี่ยนกิจกรรมขั้นที่ 4 จาก “เขียนยาว” เป็น “เลือก แก้ ลาก และคุย”
 * แยกข้อมูลทั้งหมดไว้ด้านบนไฟล์เพื่อแก้ไขเนื้อหาได้ง่าย และเชื่อมเข้าคีย์รูบริกเดิม 100%
 * ============================================================================
 */

// ========================== หน่วย 4.1: ข้อมูล ==========================

export type VisionPartKey = 'who' | 'do' | 'tech';

export interface M4SchoolPreset {
  id: string;
  name: string;
  context: string;
  draft: Record<VisionPartKey, string>;
}

export const M4_1_SCHOOL_PRESETS: M4SchoolPreset[] = [
  {
    id: 'agri',
    name: 'โรงเรียนเกษตร',
    context: 'ชุมชนปลูกข้าวและผัก นักเรียน 60 คน แท็บเล็ต 15 เครื่อง',
    draft: {
      who: 'โรงเรียนดิจิทัลชั้นนำ',
      do: 'มุ่งสู่ความเป็นเลิศ',
      tech: 'ด้วยนวัตกรรม'
    }
  },
  {
    id: 'tourism',
    name: 'โรงเรียนชุมชนท่องเที่ยว',
    context: 'ใกล้แหล่งท่องเที่ยววัฒนธรรม นักเรียน 85 คน มีอินเทอร์เน็ตทุกห้อง',
    draft: {
      who: 'สถานศึกษาแห่งความทันสมัย',
      do: 'พัฒนาคุณภาพอย่างยั่งยืน',
      tech: 'ก้าวทันโลก'
    }
  },
  {
    id: 'multigrade',
    name: 'โรงเรียนคละชั้น',
    context: 'ครู 4 คน สอนคละชั้น ใช้ DLTV ทุกชั้น นักเรียน 40 คน',
    draft: {
      who: 'โรงเรียนคุณภาพ',
      do: 'ผู้เรียนเป็นคนดี เก่ง มีสุข',
      tech: 'ในยุคดิจิทัล'
    }
  }
];

export const M4_1_PART_META: Record<
  VisionPartKey,
  { title: string; placeholder: string; chips: string[] }
> = {
  who: {
    title: 'ใคร (ผู้เรียน)',
    placeholder: 'เช่น นักเรียนทุกคน / นักเรียนชั้น ป.4–6 โรงเรียนบ้าน...',
    chips: ['นักเรียนทุกคน', 'นักเรียน ป.4–6', 'นักเรียนบ้านตัวอย่าง']
  },
  do: {
    title: 'ทำอะไรได้ (เห็นได้ วัดได้)',
    placeholder: 'เช่น เล่าเรื่องชุมชนเป็นคลิปสั้นได้ / ค้นข้อมูลและบอกแหล่งที่มาได้',
    chips: [
      'เล่าเรื่องชุมชนเป็นคลิปสั้นได้',
      'ค้นข้อมูลและบอกแหล่งที่มาได้',
      'บันทึกผลผลิตในสมุดออนไลน์ได้',
      'เรียนซ่อมเองจากสื่อได้'
    ]
  },
  tech: {
    title: 'ผ่าน/ด้วยเทคโนโลยีอย่างไร',
    placeholder: 'เช่น ผ่านแท็บเล็ตของโรงเรียน / ด้วย DLTV และคลังสื่อออนไลน์',
    chips: [
      'ผ่านแท็บเล็ตของโรงเรียน',
      'ด้วย DLTV และคลังสื่อออนไลน์',
      'ผ่าน Canva และ Google Sites'
    ]
  }
};

export const M4_1_BROAD_WORDS = [
  'ชั้นนำ',
  'เลิศ',
  'ทันสมัย',
  'ยั่งยืน',
  'คุณภาพ',
  'ยุคดิจิทัล',
  'นวัตกรรม',
  'ก้าวทันโลก',
  'ดี เก่ง มีสุข'
];

export interface M4ChatPrompt {
  id: string;
  role: string;
  icon: string;
  question: string;
}

export const M4_1_CHAT_PROMPTS: M4ChatPrompt[] = [
  {
    id: 'board',
    role: 'กรรมการสถานศึกษา (ผู้ใหญ่บ้าน)',
    icon: '🏛️',
    question: '“วิสัยทัศน์ใหม่นี้ ลูกหลานในหมู่บ้านจะได้อะไรครับ”'
  },
  {
    id: 'parent',
    role: 'ผู้ปกครอง',
    icon: '👨‍👩‍👧',
    question: '“ต้องซื้อแท็บเล็ตให้ลูกเองไหมคะ บ้านเราไม่มีเงิน”'
  },
  {
    id: 'senior',
    role: 'ครูอาวุโส',
    icon: '👩‍🏫',
    question: '“ทำทุกปีแล้วก็เงียบ ปีนี้จะต่างจากเดิมยังไงคะ”'
  }
];

// ========================== หน่วย 4.2: ข้อมูล ==========================

export const M4_2_CAUSE_OPTIONS = [
  'ไม่เห็นประโยชน์',
  'คิดว่าใช้ยาก',
  'กลัวผิดพลาด',
  'ไม่มีเวลา'
] as const;

export type M4CauseOption = (typeof M4_2_CAUSE_OPTIONS)[number];

export interface M4TeacherCase {
  id: string;
  icon: string;
  name: string;
  quote: string;
  correctCause: M4CauseOption;
  explanation: string;
}

export const M4_2_TEACHER_CASES: M4TeacherCase[] = [
  {
    id: 't1',
    icon: '👩‍🏫',
    name: 'ครู ก. (สอน 20 ปี)',
    quote: '“ทำแบบเดิมเด็กก็สอบผ่านทุกปีนะคะ จะเปลี่ยนทำไม”',
    correctCause: 'ไม่เห็นประโยชน์',
    explanation: 'ครู ก. ยังไม่เห็นว่าเทคโนโลยีช่วยงานของตนอย่างไร → เริ่มจากให้เห็นผลกับงานของตัวเอง'
  },
  {
    id: 't2',
    icon: '🧑‍🏫',
    name: 'ครู ข. (ครูใหม่)',
    quote: '“กลัวกดผิดแล้วข้อมูลนักเรียนหายค่ะ”',
    correctCause: 'กลัวผิดพลาด',
    explanation: 'ครู ข. กลัวผิดพลาด → ให้ลองกับข้อมูลสมมติก่อน ไม่ประเมินผล'
  },
  {
    id: 't3',
    icon: '👨‍🏫',
    name: 'ครู ค. (ครูประจำชั้น 2 ชั้น)',
    quote: '“แค่สอนกับทำเอกสารก็ไม่ทันแล้วครับ”',
    correctCause: 'ไม่มีเวลา',
    explanation: 'ครู ค. ไม่มีเวลา → ต้องลดงานอื่นให้ และเลือกเครื่องมือที่ประหยัดเวลาจริง'
  }
];

export type M4CalendarSlotId = 'm1' | 'm2' | 'm3' | 'no';

export const M4_2_CALENDAR_SLOTS: {
  id: M4CalendarSlotId;
  label: string;
  isReject?: boolean;
}[] = [
  { id: 'm1', label: 'เดือนที่ 1' },
  { id: 'm2', label: 'เดือนที่ 2' },
  { id: 'm3', label: 'เดือนที่ 3' },
  { id: 'no', label: '🚫 ไม่ใช้', isReject: true }
];

export interface M4PlanCard {
  id: string;
  text: string;
  correctSlot: M4CalendarSlotId;
  explanation: string;
}

export const M4_2_PLAN_CARDS: M4PlanCard[] = [
  {
    id: 'c_quickwin',
    text: '⚡ quick win: ใช้ Google Forms สรุปคะแนนแทนการนับมือ',
    correctSlot: 'm1',
    explanation: 'งานที่เสียเวลามากที่สุด เห็นผลเร็ว'
  },
  {
    id: 'c_sandbox',
    text: '🧪 ลองกับข้อมูลสมมติ จับคู่บัดดี้',
    correctSlot: 'm1',
    explanation: 'ทำให้ปลอดภัยที่จะลอง เหมาะกับคนกลัวผิดพลาด'
  },
  {
    id: 'c_reduce',
    text: '🗂 ลดงานเอกสาร 1 ชิ้น ให้มีเวลาลอง',
    correctSlot: 'm1',
    explanation: 'ต้องทำตั้งแต่เดือนแรก ครูจึงมีเวลา'
  },
  {
    id: 'c_peer',
    text: '🌟 ครูต้นแบบเล่าผลจริงในที่ประชุม',
    correctSlot: 'm2',
    explanation: 'เมื่อมีคนใช้แล้ว ให้เห็นผลจากเพื่อนครู'
  },
  {
    id: 'c_praise',
    text: '📣 ชมผลงานครูในกลุ่มครู',
    correctSlot: 'm3',
    explanation: 'เสริมแรงหลังมีผลงาน ทำให้ใช้ต่อเนื่อง'
  },
  {
    id: 'c_order',
    text: '📜 ออกคำสั่งให้ทุกคนใช้ภายในเดือนนี้',
    correctSlot: 'no',
    explanation: 'บังคับทำให้ยิ่งรู้สึกว่างานเพิ่ม'
  },
  {
    id: 'c_5tools',
    text: '🏫 อบรมเครื่องมือ 5 ชนิดเต็มวัน',
    correctSlot: 'no',
    explanation: 'มากเกินไป ยิ่งยืนยันว่าเทคโนโลยียาก'
  }
];

export interface M4KpiOption {
  id: string;
  text: string;
  shouldCheck: boolean;
}

export const M4_2_KPI_OPTIONS: M4KpiOption[] = [
  {
    id: 'kpi_behavior',
    text: 'ครูใช้ Google Forms เองอย่างน้อย 2 ครั้งในเดือนที่ 2 (นับจากระบบ)',
    shouldCheck: true
  },
  {
    id: 'kpi_happy',
    text: 'ครูมีความสุขมากขึ้น',
    shouldCheck: false
  },
  {
    id: 'kpi_confidence',
    text: 'คะแนนความมั่นใจของครู (1–5) ก่อน–หลัง เพิ่มขึ้น',
    shouldCheck: true
  },
  {
    id: 'kpi_training',
    text: 'ผู้บริหารจัดอบรมครบ 3 ครั้ง',
    shouldCheck: false
  }
];

// ========================== การบันทึกข้อมูล (luno-m4) ==========================

export const M4_STORAGE_KEY = 'luno-m4';

export interface M4Unit41State {
  step: 1 | 2 | 3;
  pick: string | null;
  fix: Record<VisionPartKey, string>;
  sel: VisionPartKey | null;
  chat: string[];
}

export interface M4Unit42State {
  step: 1 | 2 | 3;
  ans: Record<string, string>;
  place: Record<string, M4CalendarSlotId>;
  sel: string | null;
  checked: boolean;
  kpi: Record<string, boolean>;
  kpiShow: boolean;
}

export interface M4StoredRoot {
  u41: M4Unit41State;
  u42: M4Unit42State;
}

export function createInitialM41State(): M4Unit41State {
  return {
    step: 1,
    pick: null,
    fix: { who: '', do: '', tech: '' },
    sel: null,
    chat: []
  };
}

export function createInitialM42State(): M4Unit42State {
  return {
    step: 1,
    ans: {},
    place: {},
    sel: null,
    checked: false,
    kpi: {},
    kpiShow: false
  };
}

export function createInitialM4Root(): M4StoredRoot {
  return {
    u41: createInitialM41State(),
    u42: createInitialM42State()
  };
}

export function loadM4Storage(userKey?: string): M4StoredRoot {
  const key = userKey ? `${M4_STORAGE_KEY}_${userKey}` : M4_STORAGE_KEY;
  try {
    const raw = localStorage.getItem(key) || localStorage.getItem(M4_STORAGE_KEY);
    if (!raw) return createInitialM4Root();
    const parsed = JSON.parse(raw);
    return {
      u41: {
        ...createInitialM41State(),
        ...(parsed.u41 || {}),
        fix: {
          who: '',
          do: '',
          tech: '',
          ...(parsed.u41?.fix || {})
        },
        chat: Array.isArray(parsed.u41?.chat) ? parsed.u41.chat : []
      },
      u42: {
        ...createInitialM42State(),
        ...(parsed.u42 || {}),
        ans: parsed.u42?.ans || {},
        place: parsed.u42?.place || {},
        kpi: parsed.u42?.kpi || {}
      }
    };
  } catch {
    return createInitialM4Root();
  }
}

export function saveM4Storage(root: M4StoredRoot, userKey?: string): void {
  const payload = JSON.stringify(root);
  try {
    localStorage.setItem(M4_STORAGE_KEY, payload);
    if (userKey) {
      localStorage.setItem(`${M4_STORAGE_KEY}_${userKey}`, payload);
    }
  } catch {
    // ignore storage quota errors
  }
}

// ========================== ฟังก์ชันคำนวณ & แปลงเข้ารูบริก ==========================

export function hasBroadVisionWord(sentence: string): boolean {
  return M4_1_BROAD_WORDS.some(word => sentence.includes(word));
}

export function countThaiSentences(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  // ตัดประโยคด้วย . ! ? ขึ้นบรรทัดใหม่ หรือคำลงท้าย ค่ะ / ครับ / คะ
  const normalized = trimmed
    .replace(/([.!?]+|\r?\n+)/g, '|')
    .replace(/(ค่ะ|ครับ|คะ)(?=\s|$|[.,!?])/g, '$1|');
  const segments = normalized
    .split('|')
    .map(s => s.trim())
    .filter(Boolean);
  return Math.max(1, segments.length);
}

export function getUnit41VisionChecks(state: M4Unit41State) {
  const preset = M4_1_SCHOOL_PRESETS.find(p => p.id === state.pick) || null;
  const whoText = state.fix.who.trim() || preset?.draft.who || '';
  const doText = state.fix.do.trim() || preset?.draft.do || '';
  const techText = state.fix.tech.trim() || preset?.draft.tech || '';
  const sentence = [whoText, doText, techText].filter(Boolean).join(' ').trim();

  const hasWho = state.fix.who.trim().length > 0;
  const hasDo = state.fix.do.trim().length > 0;
  const hasTech = state.fix.tech.trim().length > 0;
  const noBroad = sentence.length > 0 && !hasBroadVisionWord(sentence);
  const allValid = hasWho && hasDo && hasTech && noBroad;

  return { preset, whoText, doText, techText, sentence, hasWho, hasDo, hasTech, noBroad, allValid };
}

export function composeUnit41RubricFormData(state: M4Unit41State): {
  formData: Record<string, string>;
  injectedReply: string;
} {
  const { preset, whoText, doText, techText, sentence } = getUnit41VisionChecks(state);

  const contextStr = preset
    ? `โรงเรียนต้นแบบที่ใกล้เคียง: ${preset.name} (${preset.context})`
    : '';

  const goalStr =
    state.fix.who.trim() && state.fix.do.trim() && state.fix.tech.trim()
      ? `เป้าหมายที่วัดได้ 1 (ด้านผู้เรียน): ภายใน 1 ปีการศึกษา ${whoText} อย่างน้อย 75% สามารถ${doText} ${techText} วัดจากชิ้นงานและบันทึกการเรียนรู้\nเป้าหมายที่วัดได้ 2 (ด้านครู): ภายใน 1 ภาคเรียน ครูทุกคนออกแบบกิจกรรมเชื่อมโยงวิสัยทัศน์อย่างน้อยสัปดาห์ละ 1 ครั้ง`
      : '';

  const chatLines = state.chat
    .map((reply, idx) => {
      const prompt = M4_1_CHAT_PROMPTS[idx];
      if (!prompt || !reply.trim()) return '';
      return `${idx + 1}) ${prompt.role} ถาม: ${prompt.question}\n   ผอ. ตอบ: ${reply.trim()}`;
    })
    .filter(Boolean);

  const participateStr =
    chatLines.length > 0
      ? `เวทีรับฟังความเห็น 3 กลุ่มก่อนประกาศใช้ (กรรมการสถานศึกษา, ผู้ปกครอง, ครูอาวุโส):\n${chatLines.join('\n')}`
      : '';

  const commStr =
    chatLines.length >= 3
      ? 'สื่อสารผ่านเวทีกรรมการสถานศึกษา กลุ่มผู้ปกครอง และที่ประชุมครู พร้อมสรุปผล “ท่านเสนอ – เราปรับ” และรายงานความก้าวหน้าทุกสิ้นภาคเรียน'
      : '';

  const replyStr = chatLines.join('\n');

  return {
    formData: {
      บริบทโรงเรียน3ข้อ_และคำตอบนำทาง3ด้าน: contextStr,
      วิสัยทัศน์ดิจิทัล_1ถึง2ประโยค_เน้นผู้เรียนและบริบท: sentence,
      เป้าหมายที่วัดได้_2ถึง3ข้อ_ครบ5องค์ประกอบ: goalStr,
      แผนการมีส่วนร่วม1ครั้งก่อนประกาศ_อย่างน้อย3กลุ่ม: participateStr,
      แผนสื่อสารวิสัยทัศน์และรอบรายงานความก้าวหน้า: commStr
    },
    injectedReply: replyStr
  };
}

export function composeUnit42RubricFormData(state: M4Unit42State): {
  formData: Record<string, string>;
  injectedReply: string;
} {
  const analyzedLines = M4_2_TEACHER_CASES.filter(
    t => state.ans[t.id] === t.correctCause
  ).map(t => `${t.name} พูดว่า ${t.quote} → สาเหตุหลัก: ${t.correctCause} (${t.explanation})`);

  const bySlot = (slot: M4CalendarSlotId) =>
    M4_2_PLAN_CARDS.filter(c => state.place[c.id] === slot).map(c => c.text);

  const m1 = bySlot('m1');
  const m2 = bySlot('m2');
  const m3 = bySlot('m3');
  const rejected = bySlot('no');

  const quickWinCard = M4_2_PLAN_CARDS.find(c => c.id === 'c_quickwin' && state.place[c.id] === 'm1');
  const reduceCard = M4_2_PLAN_CARDS.find(c => c.id === 'c_reduce' && state.place[c.id] === 'm1');

  const quickWinStr = quickWinCard
    ? `${quickWinCard.text} (${quickWinCard.explanation}) • สอนและลองใช้จบใน 30 นาที`
    : '';

  const plan3mParts: string[] = [];
  if (m1.length) plan3mParts.push(`• เดือนที่ 1: ${m1.join(' | ')}`);
  if (m2.length) plan3mParts.push(`• เดือนที่ 2: ${m2.join(' | ')}`);
  if (m3.length) plan3mParts.push(`• เดือนที่ 3: ${m3.join(' | ')}`);
  if (rejected.length) plan3mParts.push(`• กิจกรรมที่งดใช้: ${rejected.join(' | ')}`);

  const supportStr = reduceCard
    ? `ผู้บริหารและคู่หูบัดดี้ช่วยสนับสนุน • ${reduceCard.text} (${reduceCard.explanation})`
    : m1.length
    ? 'จัดระบบคู่หูบัดดี้และลดงานเอกสารที่ไม่จำเป็นในเดือนแรกเพื่อให้ครูมีเวลาลอง'
    : '';

  const chosenKpis = M4_2_KPI_OPTIONS.filter(k => state.kpi[k.id]).map((k, i) => `${i + 1}) ${k.text}`);

  const allPlacedCorrect = M4_2_PLAN_CARDS.every(c => state.place[c.id] === c.correctSlot);
  const autoAdjustReply = allPlacedCorrect
    ? 'จัดระบบคู่หูบัดดี้และช่วงลองข้อมูลสมมติอย่างต่อเนื่อง โดยหลีกเลี่ยงการออกคำสั่งบังคับและการอบรม 5 เครื่องมือเต็มวัน เพื่อให้ครูมีผู้ช่วยและไม่เกิดภาระเพิ่ม'
    : '';

  return {
    formData: {
      กลุ่มครู_หลักฐานคำพูดหรือการกระทำจริง_และสาเหตุหลัก: analyzedLines.join('\n'),
      QuickWin_งานที่ลด_เครื่องมือ_เวลาที่ประหยัด_สอนจบใน30นาที: quickWinStr,
      แผนกิจกรรม3ครั้งใน3เดือน_สิ่งที่ทำ_พื้นที่ปลอดภัย_ครูต้นแบบ_การชื่นชม: plan3mParts.join('\n'),
      ตัวชี้วัด2ถึง3ข้อ_พฤติกรรมที่นับได้_และความมั่นใจก่อนหลังพร้อมวิธีเก็บ: chosenKpis.join('\n'),
      ผู้รับผิดชอบ_ทรัพยากร_และสิ่งที่ผอลดงานให้ครูมีเวลา: supportStr
    },
    injectedReply: autoAdjustReply
  };
}
