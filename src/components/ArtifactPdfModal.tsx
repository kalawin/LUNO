import React from 'react';
import type { UnitDefinition, UnitSubmission, UserProfile } from '../types';
import { Printer, X, Award, CheckCircle, FileText, School, Calendar, User } from 'lucide-react';
import { printElementById } from '../utils/printHelper';

interface Props {
  unit: UnitDefinition;
  submission: UnitSubmission;
  profile: UserProfile | null;
  onClose: () => void;
}

/** คีย์ภายในหรือคีย์ซ้ำที่ไม่ควรนำไปแสดงเป็นกล่องคำตอบซ้ำในใบงาน PDF */
const HIDDEN_META_KEYS = new Set([
  'สะท้อนคิด_1',
  'สะท้อนคิด_2',
  'ความมั่นใจก่อนเรียน',
  'ความมั่นใจหลังเรียน',
  'รหัสสถานการณ์'
]);

/** แปลงชื่อคีย์ข้อมูลดิบของทุกหน่วย (1.1–4.2) เป็นชื่อหัวข้อใบงานภาษาไทยที่อ่านง่ายเป็นทางการ */
const FRIENDLY_FIELD_LABELS: Record<string, string> = {
  // หน่วย 1.1
  สถานการณ์ที่เลือก: 'สถานการณ์ที่เลือกฝึกปฏิบัติ',
  เป้าหมาย: 'เป้าหมายการสื่อสาร (ใคร–ทำอะไร–เมื่อไร)',
  ผู้รับสารหลัก: 'ผู้รับสารหลักและสิ่งที่ต้องรู้',
  ผู้รับสารรอง: 'ผู้รับสารรองและสิ่งที่ต้องรู้',
  ข้อความหลัก: 'ข้อความหลัก (กระชับไม่เกิน 3 บรรทัด)',
  ช่องทางและเหตุผล: 'ช่องทางที่เลือกและเหตุผลประกอบ',

  // หน่วย 1.2
  ผังกลุ่ม1_ครูและบุคลากร: 'กลุ่มที่ 1: ครูและบุคลากร',
  ผังกลุ่ม2_ผู้ปกครอง: 'กลุ่มที่ 2: ผู้ปกครอง',
  ผังกลุ่ม3_ชุมชนและอปท: 'กลุ่มที่ 3: ชุมชนและ อปท.',
  ผังกลุ่ม4_หน่วยงานภายนอก: 'กลุ่มที่ 4: หน่วยงานภายนอก',
  กลุ่มที่เลือกพัฒนา: 'กลุ่มเป้าหมายที่เลือกพัฒนาการสื่อสารสองทาง',
  เหตุผลที่เลือกกลุ่มนี้_อ้างหลักฐานจากผัง: 'เหตุผลที่เลือก (อ้างหลักฐานจากผังเครือข่าย)',
  แผนเปิดช่องทางสองทาง_1ข้อ: 'แผนเปิดช่องทางสองทาง 1 ข้อ',

  // หน่วย 1.3
  กิจกรรมและกลุ่มเป้าหมาย: 'กิจกรรมจริงและกลุ่มเป้าหมาย',
  ข้อความหลัก4ส่วน_ใคร_ทำอะไร_ผลต่อผู้เรียน_คำเชิญชวน: 'ข้อความหลัก 4 ส่วน (ใคร–ทำอะไร–ผลต่อผู้เรียน–คำเชิญชวน)',
  ตารางตรวจความยินยอม_PDPA: 'ตารางตรวจความยินยอมตามหลัก PDPA',
  ตารางแหล่งที่มาและสัญญาอนุญาต: 'ตารางแหล่งที่มาและสัญญาอนุญาตสื่อ',
  รูปแบบชิ้นงานและบรรทัดเครดิต: 'รูปแบบชิ้นงานและบรรทัดเครดิตท้ายชิ้นงาน',

  // หน่วย 2.1
  รหัสครู_วิชา_ชั้น_อุปกรณ์และเน็ตที่ใช้ได้จริง: 'ข้อมูลครูเป้าหมาย บริบทอุปกรณ์ และปัญหาการสอนหลัก',
  เครื่องมือที่เลือกและเหตุผล2ข้อ: 'เครื่องมือดิจิทัลที่เลือกและเหตุผล 2 ข้อ',
  แผนโค้ช3ครั้ง_วัตถุประสงค์_ครูทำ_ผอสนับสนุน_เวลา: 'แผนการโค้ชครู 3 ครั้ง (4–6 สัปดาห์)',
  ตัวชี้วัดความสำเร็จ_เวลา_พฤติกรรม_จำนวน_หลักฐาน: 'ตัวชี้วัดความสำเร็จและหลักฐานตรวจสอบ',
  คำถามเปิด3ข้อ_สำหรับการโค้ชครั้งที่3: 'คำถามเปิด 3 ข้อสำหรับการโค้ชครั้งที่ 3',

  // หน่วย 2.2
  ข้อมูลด้าน1_อุปกรณ์_ทะเบียน_ใช้ได้จริง_ใช้ต่อสัปดาห์: 'ด้านที่ 1: ข้อมูลอุปกรณ์ (ตามทะเบียน / ใช้ได้จริง / ใช้ต่อสัปดาห์)',
  ข้อมูลด้าน2_อินเทอร์เน็ต3จุดในเวลาเรียน: 'ด้านที่ 2: ผลทดสอบอินเทอร์เน็ต 3 จุดในเวลาเรียน',
  ข้อมูลด้าน3_แหล่งเรียนรู้ดิจิทัลและชั้นที่ใช้จริง: 'ด้านที่ 3: แหล่งเรียนรู้ดิจิทัลและการใช้งานจริง',
  ระดับความพร้อม1ถึง5_ทั้ง3ด้านพร้อมอ้างตัวเลข: 'ระดับความพร้อม (1–5) ทั้ง 3 ด้านพร้อมตัวเลขอ้างอิง',
  การจัดลำดับ3อันดับ_พร้อมเหตุผลอ้างข้อมูล: 'การจัดลำดับปัญหา 3 อันดับพร้อมเหตุผลอ้างข้อมูล',
  ข้อเสนอการดำเนินการภายใน1เดือน_3อันดับ: 'ข้อเสนอการดำเนินการภายใน 1 เดือน (3 อันดับ)',

  // หน่วย 2.3
  ส่วนก_การตัดสินใจ_วัตถุประสงค์_ข้อมูลที่ต้องรู้3อย่าง: 'ส่วน ก: การตัดสินใจ วัตถุประสงค์ และข้อมูลที่ต้องรู้ 3 อย่าง',
  ส่วนก_ร่างคำถามไม่เกิน10ข้อ_และข้อความแจ้งPDPAหัวฟอร์ม: 'ส่วน ก: ร่างคำถาม (≤ 10 ข้อ) และข้อความแจ้ง PDPA หัวฟอร์ม',
  ส่วนข_ผลที่พบ2ข้อพร้อมตัวเลข_และข้อจำกัดของข้อมูล1ข้อ: 'ส่วน ข: ผลวิเคราะห์ข้อมูล 2 ข้อพร้อมตัวเลข และข้อจำกัด 1 ข้อ',
  ส่วนข_การตัดสินใจ1ข้อ_พร้อมข้อมูลที่จะดูซ้ำเพื่อติดตามผล: 'ส่วน ข: การตัดสินใจ 1 ข้อและข้อมูลที่จะติดตามผลซ้ำ',

  // หน่วย 3.1
  เครื่องมือและเป้าหมายที่วัดได้เทียบแบบเดิม: 'ด่าน 1: เครื่องมือที่เลือกและเป้าหมายวัดผลเทียบแบบเดิม',
  บันทึกช่อง1_ผลเทียบเป้าหมายมีตัวเลข_และไฟล์ชิ้นงาน: 'ด่าน 2: ผลการใช้จริงเทียบเป้าหมายและชิ้นงาน',
  บันทึกช่อง2_สิ่งที่ติดขัดและวิธีแก้: 'ด่าน 3ก: สิ่งที่ติดขัดระหว่างทดลองใช้และวิธีแก้',
  บันทึกช่อง3_ข้อมูลที่ตรวจ_แหล่งที่ใช้ตรวจ_และส่วนที่AIช่วย: 'ด่าน 3ข: การตรวจสอบความถูกต้องของข้อมูลและส่วนที่ AI ช่วย',
  แผนถ่ายทอดให้ทีม10นาที_4ช่วงพร้อมนาทีและวันติดตาม: 'ด่าน 4: แผนถ่ายทอดให้ทีม 10 นาที (4 ช่วง) และการติดตามผล',

  // หน่วย 3.2
  งานทีม_สมาชิก_บทบาท_และเครื่องมือที่ใช้ได้รวมไม่เกิน3แอป: 'ด่าน 1ก & 3: งานทีม สมาชิก บทบาท และเครื่องมือ (≤ 3 แอป)',
  ส่วนที่1_การสื่อสาร_ใคร_แจ้งอะไร_ช่องทาง_เมื่อไร_และข้อห้าม: 'ด่าน 1ข: กติกาการสื่อสารในทีมและข้อห้ามช่องทาง',
  ส่วนที่2_การแบ่งปันไฟล์_ที่เก็บกลางบัญชีโรงเรียน_ชื่อไฟล์_สิทธิ์ตามบทบาท: 'ด่าน 2ก: ระบบแบ่งปันไฟล์กลาง โครงโฟลเดอร์ ชื่อไฟล์ และสิทธิ์',
  ส่วนที่3_การติดตามงาน_เครื่องมือเดียว_รายการงาน_กำหนดส่ง_ผู้ตรวจ: 'ด่าน 2ข: ระบบติดตามงาน กำหนดส่ง และผู้ตรวจสถานะ',
  แผนPLCออนไลน์ข้ามโรงเรียน_1วงรอบ4สัปดาห์: 'ด่าน 4: แผน PLC ออนไลน์ 1 วงรอบ',

  // หน่วย 4.1
  บริบทโรงเรียน3ข้อ_และคำตอบนำทาง3ด้าน: 'ขั้น 1: บริบทโรงเรียนและคลังร่างวิสัยทัศน์ต้นแบบ',
  วิสัยทัศน์ดิจิทัล_1ถึง2ประโยค_เน้นผู้เรียนและบริบท: 'ขั้น 2: วิสัยทัศน์ดิจิทัลของสถานศึกษา (ฉบับปรับปรุง)',
  เป้าหมายที่วัดได้_2ถึง3ข้อ_ครบ5องค์ประกอบ: 'เกณฑ์ตรวจสอบคุณภาพวิสัยทัศน์และเป้าหมาย',
  แผนการมีส่วนร่วม1ครั้งก่อนประกาศ_อย่างน้อย3กลุ่ม: 'ขั้น 3: การสื่อสารรับฟังความเห็น 3 กลุ่มก่อนประกาศใช้',

  // หน่วย 4.2
  กลุ่มครูที่กังวล_สาเหตุตามTAM_และวิธีไม่บังคับ: 'ขั้น 1: การวิเคราะห์สาเหตุความกังวลของครู 3 กลุ่ม (TAM)',
  ตารางกิจกรรม3เดือน_ลดงาน_quickwin_ลองปลอดภัย_เพื่อนเล่า_ชมผลงาน: 'ขั้น 2: แผนกิจกรรมสร้างวัฒนธรรมดิจิทัล 3 เดือน',
  ตัวชี้วัดและวิธีติดตามผลก่อนหลัง: 'ขั้น 3: ตัวชี้วัดความสำเร็จที่วัดได้จริงก่อน–หลัง',

  // เหตุการณ์แทรกทุกหน่วย
  คำตอบเหตุการณ์แทรก: 'การตอบสนองต่อเหตุการณ์แทรก / แชตจำลอง'
};

export const ArtifactPdfModal: React.FC<Props> = ({
  unit,
  submission,
  profile,
  onClose
}) => {
  const handlePrint = () => {
    printElementById('printable-artifact', `LUNO_Unit_${unit.id}_${profile?.name || 'Artifact'}`, 'portrait');
  };

  const formDataEntries = Object.entries(submission.formData || {}).filter(
    ([key]) => !key.includes('~') && !HIDDEN_META_KEYS.has(key)
  );

  const formatFieldLabel = (key: string) => {
    if (FRIENDLY_FIELD_LABELS[key]) return FRIENDLY_FIELD_LABELS[key];
    return key
      .replace(/^ตรวจ_/, 'รายการตรวจสอบ PDPA: ')
      .replace(/_/g, ' ');
  };

  const formattedDate = new Date(submission.submittedAt).toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });

  const rubricCols = Math.min(4, Math.max(2, unit.rubric.length));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-slate-900/65 backdrop-blur-xs overflow-y-auto animate-fade-in print:static print:p-0 print:m-0 print:bg-white print:overflow-visible print:block print:inset-auto print:h-auto">
      <div className="relative w-full max-w-5xl bg-slate-100 border border-slate-200/90 rounded-[28px] shadow-2xl overflow-hidden my-3 max-h-[95vh] flex flex-col print:border-none print:shadow-none print:max-h-none print:m-0 print:w-full print:rounded-none print:bg-white">
        {/* Modal Top Bar (Hidden when printing) */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 bg-white print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center font-bold shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-extrabold text-slate-900 text-sm sm:text-base truncate">
                  เอกสารใบงานและสรุปผลงานประจำหน่วย (One-Page A4)
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  จัดพอดี 1 หน้า A4 อัตโนมัติ
                </span>
              </div>
              <p className="text-xs text-slate-500">
                ขนาดมาตรฐาน A4 แนวตั้ง (210 × 297 มม.) — กดปุ่มพิมพ์แล้วเลือก “บันทึกเป็น PDF (Save as PDF)”
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer shadow-sm"
            >
              <Printer className="w-4 h-4 text-emerald-400" /> สั่งพิมพ์ A4 / บันทึก PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่าง"
              className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable A4 Preview Area */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 flex justify-center bg-slate-200/80 print:p-0 print:bg-white print:overflow-visible">
          {/* Printable A4 Portrait Sheet (210mm x 297mm) */}
          <div
            id="printable-artifact"
            className="art-sheet w-full max-w-[210mm] min-h-[285mm] bg-white text-slate-900 shadow-xl border border-slate-300/80 mx-auto p-[10mm_12mm] box-border flex flex-col justify-between print:shadow-none print:border-none"
          >
            {/* Top + Body Content */}
            <div className="art-main space-y-3">
              {/* 1. Header Banner */}
              <div className="art-header border-b-2 border-teal-700 pb-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-teal-800 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-full">
                      LUNO DIGITAL LEADERSHIP PLATFORM · MODULE {unit.moduleNumber} · หน่วย {unit.id}
                    </span>
                    <h1 className="art-title text-lg font-black text-slate-900 mt-1 leading-snug">
                      {unit.title}
                    </h1>
                    <p className="art-outcome text-[11px] text-slate-600 mt-0.5 leading-snug">
                      <strong>ผลลัพธ์ประจำหน่วย:</strong> {unit.outcome}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 font-black text-xs">
                      <Award className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>คะแนน: {submission.totalScore}/10</span>
                    </div>
                  </div>
                </div>

                {/* Metadata Bar (Fixed 3 columns in both preview & print) */}
                <div className="art-meta-grid grid grid-cols-3 gap-2 mt-2.5 pt-2 border-t border-slate-200 text-[11px] text-slate-700">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <User className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                    <span className="truncate">
                      <strong>ผู้บริหาร:</strong> {profile?.name || '................................'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <School className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                    <span className="truncate">
                      <strong>สถานศึกษา:</strong> {profile?.school || '................................'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 justify-end min-w-0">
                    <Calendar className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                    <span className="truncate">
                      <strong>วันที่:</strong> {formattedDate}
                    </span>
                  </div>
                </div>
              </div>

              {/* 2. Form Content Section (Smart 2-col for short answers / full-width for long answers) */}
              <div className="art-section space-y-2">
                <h2 className="art-section-heading text-xs font-extrabold text-slate-800 border-l-4 border-teal-700 pl-2">
                  รายละเอียดใบงานและแผนปฏิบัติการ (Action Worksheet &amp; Artifact)
                </h2>

                <div className="art-fields-grid grid grid-cols-2 gap-2">
                  {formDataEntries.map(([key, val]) => {
                    let formattedVal = '';
                    if (typeof val === 'boolean') {
                      formattedVal = val ? '☑ ผ่านการตรวจสอบตามมาตรฐานแล้ว' : '☐ ยังไม่ได้ตรวจสอบ';
                    } else if (typeof val === 'object' && val !== null) {
                      formattedVal = JSON.stringify(val, null, 2);
                    } else {
                      formattedVal = String(val || '').trim();
                    }

                    const isLong =
                      formattedVal.length > 95 ||
                      formattedVal.includes('\n') ||
                      key === 'คำตอบเหตุการณ์แทรก' ||
                      formDataEntries.length <= 4;

                    return (
                      <div
                        key={key}
                        className={`art-field-card bg-slate-50/90 border border-slate-200 rounded-lg px-2.5 py-2 page-break-avoid ${
                          isLong ? 'col-span-2' : 'col-span-1'
                        }`}
                      >
                        <div className="art-field-label text-[10.5px] font-extrabold text-teal-800 mb-0.5 leading-tight">
                          {formatFieldLabel(key)}
                        </div>
                        {formattedVal ? (
                          <div className="art-field-val text-[11.5px] font-medium text-slate-800 whitespace-pre-wrap leading-snug break-words">
                            {formattedVal}
                          </div>
                        ) : (
                          <div className="text-[10.5px] text-slate-400 italic py-0.5">
                            — ยังไม่ได้ระบุ —
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3. Reflection Section (Compact) */}
              <div className="art-reflection bg-teal-50/50 border border-teal-200/80 rounded-lg px-3 py-2 page-break-avoid">
                <h3 className="text-[11px] font-extrabold text-teal-900 mb-0.5">
                  💭 บันทึกสะท้อนคิดและการนำไปปรับใช้จริงในสถานศึกษา (Reflection Notes)
                </h3>
                {submission.reflectionNotes ? (
                  <p className="text-[11px] text-teal-950 whitespace-pre-wrap leading-snug italic">
                    {submission.reflectionNotes}
                  </p>
                ) : (
                  <p className="text-[10.5px] text-slate-400 italic">
                    ........................................................................................................................................................................
                  </p>
                )}
              </div>

              {/* 4. Rubric Evaluation Summary (Single horizontal row) */}
              <div className="art-rubric border-t border-slate-200 pt-2 page-break-avoid">
                <h3 className="text-[11px] font-extrabold text-slate-800 mb-1.5 flex items-center gap-1.5">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>สรุปผลการประเมินตามเกณฑ์รูบริก (รวม {submission.totalScore}/10 คะแนน)</span>
                </h3>
                <div
                  className="art-rubric-grid grid gap-1.5"
                  style={{ gridTemplateColumns: `repeat(${rubricCols}, minmax(0, 1fr))` }}
                >
                  {unit.rubric.map(item => {
                    const score = submission.rubricScores[item.id] ?? 0;
                    return (
                      <div
                        key={item.id}
                        className="bg-slate-50 rounded-lg px-2 py-1.5 border border-slate-200/90 text-[10.5px] leading-tight"
                      >
                        <div className="font-bold text-slate-700 line-clamp-2">{item.title}</div>
                        <div className="text-slate-500 mt-0.5">
                          ได้ <strong className="text-teal-700 font-black">{score}</strong>/{item.maxScore} คะแนน
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bottom: Official Signature Block + Footer */}
            <div className="art-bottom pt-2 mt-2 border-t border-slate-200 page-break-avoid">
              <div className="art-sig-grid grid grid-cols-2 gap-8 text-center text-[11px] text-slate-700 pt-2">
                <div>
                  <p className="font-semibold text-slate-500 mb-5">
                    ลงชื่อ ............................................................
                  </p>
                  <p className="font-bold text-slate-800">
                    ({profile?.name || '............................................................'})
                  </p>
                  <p className="text-[10.5px] text-slate-500">ผู้จัดทำแผนพัฒนา / ผู้บริหารสถานศึกษา</p>
                  <p className="text-[10px] text-slate-400">วันที่ {formattedDate}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-500 mb-5">
                    ลงชื่อ ............................................................
                  </p>
                  <p className="font-bold text-slate-800">(คณะกรรมการประเมิน / ผู้ทรงคุณวุฒิ)</p>
                  <p className="text-[10.5px] text-slate-500">ผู้รับรองแผนงานและสมรรถนะดิจิทัล</p>
                  <p className="text-[10px] text-slate-400">วันที่ ....... / ....... / ...........</p>
                </div>
              </div>

              <div className="art-footer mt-2 pt-1.5 border-t border-slate-100 text-center text-[9.5px] text-slate-400">
                เอกสารขนาดมาตรฐาน A4 (210 × 297 มม.) · หลักฐานเชิงประจักษ์การพัฒนาภาวะผู้นำดิจิทัลสำหรับผู้บริหารสถานศึกษาขนาดเล็ก · แพลตฟอร์ม LUNO
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
