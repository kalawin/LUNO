import React, { useEffect, useMemo, useRef } from 'react';
import type { UserProfile, UserProgress } from '../types';
import { loadModuleSJTResult, type ModuleNumber } from '../data/moduleTestsData';
import { Award, Printer, TrendingUp, BarChart3, Radar, Home, CheckCircle2, FileCheck2 } from 'lucide-react';
import {
  Chart,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  RadarController,
  RadialLinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { printElementById } from '../utils/printHelper';

// Register Chart.js components
Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  RadarController,
  RadialLinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler
);

interface CertificateViewProps {
  profile: UserProfile;
  progress: UserProgress;
  onBackToDashboard?: () => void;
}

const MODULE_UNIT_MAP: Record<ModuleNumber, string[]> = {
  1: ['1.1', '1.2', '1.3'],
  2: ['2.1', '2.2', '2.3'],
  3: ['3.1', '3.2'],
  4: ['4.1', '4.2']
};

function formatFormalThaiDate(rawDate?: string): string {
  if (rawDate && rawDate.includes('พุทธศักราช')) return rawDate;
  const today = new Date();
  const thMonths = [
    'มกราคม',
    'กุมภาพันธ์',
    'มีนาคม',
    'เมษายน',
    'พฤษภาคม',
    'มิถุนายน',
    'กรกฎาคม',
    'สิงหาคม',
    'กันยายน',
    'ตุลาคม',
    'พฤศจิกายน',
    'ธันวาคม'
  ];
  return `${today.getDate()} ${thMonths[today.getMonth()]} พุทธศักราช ${today.getFullYear() + 543}`;
}

export const CertificateView: React.FC<CertificateViewProps> = ({
  profile,
  progress,
  onBackToDashboard
}) => {
  const barChartRef = useRef<HTMLCanvasElement | null>(null);
  const radarChartRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstances = useRef<{ bar?: Chart; radar?: Chart }>({});

  // ดึงคะแนนจริงจากแบบวัด SJT ประจำ 4 โมดูล (6 ข้อ × 4 โมดูล = เต็ม 24 คะแนน) + คะแนนชิ้นงาน 10 หน่วย (เต็ม 100 คะแนน)
  const analytics = useMemo(() => {
    const userKey = profile.id || profile.name || 'guest';
    const subs = progress.unitSubmissions || {};

    const perModule = ([1, 2, 3, 4] as ModuleNumber[]).map(m => {
      const sjt = loadModuleSJTResult(userKey, m);
      const unitIds = MODULE_UNIT_MAP[m];
      const unitMax = unitIds.length * 10;
      const unitSum = unitIds.reduce((acc, id) => acc + (subs[id]?.totalScore || 0), 0);
      const hasUnitScores = unitIds.some(id => typeof subs[id]?.totalScore === 'number');

      // คำนวณสมรรถนะร้อยละของมิตินั้น (เฉลี่ยจาก Post-test 6 ข้อ และชิ้นงานของโมดูล)
      const sjtPct = sjt.postSubmitted ? Math.round((sjt.postScore / 6) * 100) : null;
      const unitPct = hasUnitScores ? Math.round((unitSum / unitMax) * 100) : null;
      let combinedPct = 0;
      if (sjtPct !== null && unitPct !== null) {
        combinedPct = Math.round((sjtPct + unitPct) / 2);
      } else if (sjtPct !== null) {
        combinedPct = sjtPct;
      } else if (unitPct !== null) {
        combinedPct = unitPct;
      }

      return {
        moduleNumber: m,
        preScore: sjt.preSubmitted ? sjt.preScore : 0,
        postScore: sjt.postSubmitted ? sjt.postScore : 0,
        preDone: sjt.preSubmitted,
        postDone: sjt.postSubmitted,
        unitSum,
        unitMax,
        combinedPct
      };
    });

    const preTotal = perModule.reduce((s, r) => s + r.preScore, 0);
    const postTotal = perModule.reduce((s, r) => s + r.postScore, 0);
    const rubricTotal = perModule.reduce((s, r) => s + r.unitSum, 0);
    const hasAnyRealData =
      perModule.some(r => r.preDone || r.postDone || r.unitSum > 0);
    const diff = postTotal - preTotal;
    const growthPct = Math.round((diff / 24) * 100);

    return {
      perModule,
      preTotal,
      postTotal,
      maxScore: 24,
      rubricTotal,
      diff,
      growthPct,
      hasAnyRealData
    };
  }, [profile.id, profile.name, progress.unitSubmissions]);

  const certCode = useMemo(() => {
    if (progress.certCode) return progress.certCode;
    const seed = (profile.id || '2026').replace(/\D/g, '').slice(-6) || '256901';
    return `LUNO-2569-${seed}`;
  }, [progress.certCode, profile.id]);

  const certDate = useMemo(
    () => formatFormalThaiDate(progress.completionDate),
    [progress.completionDate]
  );

  const handlePrint = () => {
    printElementById('certificate-printable', `LUNO_Certificate_${profile.name}`, 'landscape');
  };

  useEffect(() => {
    const fontFamily = 'Sarabun, "TH Sarabun New", sans-serif';

    // 1. กราฟแท่งเปรียบเทียบ Pre-test vs Post-test รายโมดูล (เต็ม 6/โมดูล รวม 24 คะแนน)
    if (barChartRef.current) {
      if (chartInstances.current.bar) {
        chartInstances.current.bar.destroy();
      }

      chartInstances.current.bar = new Chart(barChartRef.current, {
        type: 'bar',
        data: {
          labels: ['โมดูล 1', 'โมดูล 2', 'โมดูล 3', 'โมดูล 4'],
          datasets: [
            {
              label: 'ก่อนเรียน (เต็ม 6)',
              data: analytics.perModule.map(m => m.preScore),
              backgroundColor: '#cbd5e1',
              borderColor: '#94a3b8',
              borderWidth: 1.5,
              borderRadius: 8,
              maxBarThickness: 32
            },
            {
              label: 'หลังเรียน (เต็ม 6)',
              data: analytics.perModule.map(m => m.postScore),
              backgroundColor: '#0d9488',
              borderColor: '#0f766e',
              borderWidth: 1.5,
              borderRadius: 8,
              maxBarThickness: 32
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: {
              beginAtZero: true,
              max: 6,
              ticks: {
                stepSize: 1,
                color: '#64748b',
                font: { size: 13, family: fontFamily }
              },
              grid: { color: '#f1f5f9' }
            },
            x: {
              ticks: {
                color: '#0f172a',
                font: { size: 13, family: fontFamily, weight: 'bold' }
              },
              grid: { display: false }
            }
          },
          plugins: {
            legend: {
              position: 'top',
              labels: {
                color: '#334155',
                font: { size: 13, family: fontFamily, weight: 'bold' },
                usePointStyle: true,
                pointStyle: 'circle'
              }
            },
            tooltip: {
              backgroundColor: '#0f172a',
              padding: 10,
              cornerRadius: 10,
              titleFont: { size: 14, family: fontFamily },
              bodyFont: { size: 13, family: fontFamily }
            }
          }
        }
      });
    }

    // 2. กราฟเรดาร์สมรรถนะ 4 มิติ (อิงจากผลจริงรายโมดูล)
    if (radarChartRef.current) {
      if (chartInstances.current.radar) {
        chartInstances.current.radar.destroy();
      }

      const radarData = analytics.hasAnyRealData
        ? analytics.perModule.map(m => m.combinedPct)
        : [0, 0, 0, 0];

      chartInstances.current.radar = new Chart(radarChartRef.current, {
        type: 'radar',
        data: {
          labels: [
            '1. สื่อสารเชิงดิจิทัล',
            '2. วิถีการเรียนรู้ดิจิทัล',
            '3. ความเป็นมืออาชีพ',
            '4. ค่านิยมเชิงดิจิทัล'
          ],
          datasets: [
            {
              label: 'ระดับสมรรถนะที่บรรลุ (%)',
              data: radarData,
              fill: true,
              backgroundColor: 'rgba(13, 148, 136, 0.2)',
              borderColor: '#0d9488',
              borderWidth: 2.5,
              pointBackgroundColor: '#ffffff',
              pointBorderColor: '#0f2342',
              pointBorderWidth: 2,
              pointRadius: 4.5,
              pointHoverBackgroundColor: '#0d9488',
              pointHoverBorderColor: '#ffffff'
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            r: {
              angleLines: { color: '#e2e8f0' },
              grid: { color: '#e2e8f0' },
              pointLabels: {
                color: '#0f172a',
                font: { size: 13, family: fontFamily, weight: 'bold' }
              },
              ticks: { backdropColor: 'transparent', color: '#64748b', stepSize: 20 },
              min: 0,
              max: 100
            }
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#0f172a',
              padding: 10,
              cornerRadius: 10,
              titleFont: { size: 14, family: fontFamily },
              bodyFont: { size: 13, family: fontFamily }
            }
          }
        }
      });
    }

    const currentCharts = chartInstances.current;
    return () => {
      if (currentCharts.bar) currentCharts.bar.destroy();
      if (currentCharts.radar) currentCharts.radar.destroy();
    };
  }, [analytics]);

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in pb-12">
      {/* Action Bar (ซ่อนตอนพิมพ์) */}
      <div className="print:hidden flex flex-col sm:flex-row items-center justify-between gap-4 p-5 sm:p-6 rounded-[28px] bg-white border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#0f2342] via-[#0d9488] to-[#c59b27] text-white flex items-center justify-center font-bold shadow-md shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-extrabold text-slate-900 text-base sm:text-lg">
                เกียรติบัตรรับรองสมรรถนะผู้นำดิจิทัล (LUNO)
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" /> พร้อมพิมพ์ A4 แนวนอน
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              กดปุ่มด้านขวาเพื่อพิมพ์หรือบันทึกเกียรติบัตรเป็นไฟล์ PDF (แนะนำตั้งค่าแนวนอน / Landscape และเปิด Background graphics)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 sm:flex-none px-5 py-3 rounded-2xl bg-[#0f2342] hover:bg-slate-800 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
          >
            <Printer className="w-4 h-4 text-[#d4af37]" />
            <span>พิมพ์เกียรติบัตร A4 / PDF</span>
          </button>
          {onBackToDashboard && (
            <button
              type="button"
              onClick={onBackToDashboard}
              className="p-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
              title="กลับหน้าภาพรวม"
            >
              <Home className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* การ์ดสรุปคะแนน 4 โมดูล (เต็ม 24 คะแนน) + คะแนนชิ้นงานรวม (เต็ม 100 คะแนน) */}
      <div className="print:hidden grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-5 rounded-[24px] bg-white border border-slate-200/80 text-center shadow-xs">
          <span className="text-xs text-slate-500 font-bold">ก่อนเรียน (4 โมดูล)</span>
          <div className="text-3xl sm:text-4xl font-black text-slate-700 mt-1.5">
            {analytics.preTotal}{' '}
            <span className="text-sm font-semibold text-slate-400">/ {analytics.maxScore}</span>
          </div>
        </div>

        <div className="p-5 rounded-[24px] bg-teal-50/60 border border-teal-200 text-center shadow-xs">
          <span className="text-xs text-teal-800 font-bold">หลังเรียน (4 โมดูล)</span>
          <div className="text-3xl sm:text-4xl font-black text-[#0d9488] mt-1.5">
            {analytics.postTotal}{' '}
            <span className="text-sm font-semibold text-teal-600">/ {analytics.maxScore}</span>
          </div>
        </div>

        <div className="p-5 rounded-[24px] bg-emerald-50/60 border border-emerald-200 text-center shadow-xs">
          <span className="text-xs text-emerald-800 font-bold inline-flex items-center justify-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600" /> พัฒนาการ
          </span>
          <div className="text-3xl sm:text-4xl font-black text-emerald-700 mt-1.5">
            {analytics.diff >= 0 ? `+${analytics.diff}` : analytics.diff}{' '}
            <span className="text-xs sm:text-sm font-bold text-emerald-600">
              ({analytics.diff >= 0 ? `+${analytics.growthPct}%` : `${analytics.growthPct}%`})
            </span>
          </div>
        </div>

        <div className="p-5 rounded-[24px] bg-amber-50/60 border border-amber-200 text-center shadow-xs">
          <span className="text-xs text-amber-900 font-bold inline-flex items-center justify-center gap-1">
            <FileCheck2 className="w-3.5 h-3.5 text-amber-700" /> ชิ้นงาน 10 หน่วย
          </span>
          <div className="text-3xl sm:text-4xl font-black text-amber-800 mt-1.5">
            {analytics.rubricTotal}{' '}
            <span className="text-sm font-semibold text-amber-600">/ 100</span>
          </div>
        </div>
      </div>

      {/* กราฟเปรียบเทียบคะแนน 4 โมดูล (24 คะแนน) & สมรรถนะ 4 มิติ */}
      <div className="print:hidden grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="p-6 rounded-[28px] bg-white border border-slate-200/80 shadow-xs">
          <h4 className="font-extrabold text-slate-900 text-sm sm:text-base mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#0d9488]" />
            <span>คะแนนก่อน–หลังเรียน 4 โมดูล (รวมเต็ม 24 คะแนน)</span>
          </h4>
          <div className="relative h-64 w-full">
            <canvas ref={barChartRef} />
          </div>
        </div>

        <div className="p-6 rounded-[28px] bg-white border border-slate-200/80 shadow-xs">
          <h4 className="font-extrabold text-slate-900 text-sm sm:text-base mb-4 flex items-center gap-2">
            <Radar className="w-5 h-5 text-[#0d9488]" />
            <span>สมรรถนะภาวะผู้นำดิจิทัล 4 มิติ (%)</span>
          </h4>
          <div className="relative h-64 w-full">
            <canvas ref={radarChartRef} />
          </div>
        </div>
      </div>

      {/* =====================================================================
          เกียรติบัตร A4 แนวนอน — สไตล์ LUNO Executive (Navy & Teal-Gold)
          ฟอนต์ Noto Serif Thai (หัวเรื่องและชื่อ) + Sarabun (เนื้อหาและผู้ลงนาม)
         ===================================================================== */}
      <div
        id="certificate-printable"
        className="relative overflow-hidden w-full max-w-[297mm] md:aspect-[297/210] mx-auto rounded-[18px] bg-[#fefdfb] shadow-2xl text-center text-[#0f2342] flex flex-col justify-between p-5 sm:p-8 print:rounded-none print:shadow-none print:m-0"
        style={{
          border: '10px solid #0f2342',
          backgroundImage:
            'radial-gradient(circle at 50% 45%, rgba(13,148,136,0.045) 0%, rgba(197,155,39,0.03) 45%, rgba(254,253,251,1) 80%)'
        }}
      >
        {/* แถบสีมรกต–ทองตกแต่งขอบบนและขอบล่าง */}
        <div
          className="absolute top-0 left-0 right-0 h-1.5 pointer-events-none"
          style={{ background: 'linear-gradient(90deg, #0f2342 0%, #0d9488 28%, #d4af37 50%, #0d9488 72%, #0f2342 100%)' }}
        />
        <div
          className="absolute bottom-0 left-0 right-0 h-1.5 pointer-events-none"
          style={{ background: 'linear-gradient(90deg, #0f2342 0%, #0d9488 28%, #d4af37 50%, #0d9488 72%, #0f2342 100%)' }}
        />

        {/* กรอบทองสองชั้นด้านใน */}
        <div
          className="absolute inset-2.5 sm:inset-3.5 pointer-events-none rounded-[8px]"
          style={{ border: '2px solid #c59b27' }}
        />
        <div
          className="absolute inset-4 sm:inset-5 pointer-events-none rounded-[5px]"
          style={{ border: '1px solid rgba(13, 148, 136, 0.45)' }}
        />

        {/* ลวดลายมุมกรอบทั้ง 4 มุม (SVG คมชัดทุกขนาดและตอนพิมพ์ PDF) */}
        <svg className="absolute top-3 left-3 w-12 h-12 sm:w-16 sm:h-16 pointer-events-none" viewBox="0 0 64 64" fill="none">
          <path d="M4 44V4H44" stroke="#c59b27" strokeWidth="3" />
          <path d="M12 36V12H36" stroke="#0d9488" strokeWidth="1.5" />
          <rect x="4" y="4" width="8" height="8" fill="#0f2342" />
          <circle cx="12" cy="12" r="2.5" fill="#d4af37" />
        </svg>
        <svg className="absolute top-3 right-3 w-12 h-12 sm:w-16 sm:h-16 pointer-events-none scale-x-[-1]" viewBox="0 0 64 64" fill="none">
          <path d="M4 44V4H44" stroke="#c59b27" strokeWidth="3" />
          <path d="M12 36V12H36" stroke="#0d9488" strokeWidth="1.5" />
          <rect x="4" y="4" width="8" height="8" fill="#0f2342" />
          <circle cx="12" cy="12" r="2.5" fill="#d4af37" />
        </svg>
        <svg className="absolute bottom-3 left-3 w-12 h-12 sm:w-16 sm:h-16 pointer-events-none scale-y-[-1]" viewBox="0 0 64 64" fill="none">
          <path d="M4 44V4H44" stroke="#c59b27" strokeWidth="3" />
          <path d="M12 36V12H36" stroke="#0d9488" strokeWidth="1.5" />
          <rect x="4" y="4" width="8" height="8" fill="#0f2342" />
          <circle cx="12" cy="12" r="2.5" fill="#d4af37" />
        </svg>
        <svg className="absolute bottom-3 right-3 w-12 h-12 sm:w-16 sm:h-16 pointer-events-none scale-x-[-1] scale-y-[-1]" viewBox="0 0 64 64" fill="none">
          <path d="M4 44V4H44" stroke="#c59b27" strokeWidth="3" />
          <path d="M12 36V12H36" stroke="#0d9488" strokeWidth="1.5" />
          <rect x="4" y="4" width="8" height="8" fill="#0f2342" />
          <circle cx="12" cy="12" r="2.5" fill="#d4af37" />
        </svg>

        {/* ลายน้ำตราสัญลักษณ์จางๆ ตรงกลางหลังข้อความ */}
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none select-none"
          style={{ opacity: 0.04 }}
        >
          <img
            src="./logos/kku-logo.png"
            alt=""
            aria-hidden="true"
            className="w-64 h-64 sm:w-80 sm:h-80 object-contain"
          />
        </div>

        {/* เนื้อหาหลักภายในกรอบเกียรติบัตร */}
        <div className="relative z-10 flex-1 flex flex-col justify-between px-4 sm:px-10 py-3 sm:py-5">
          {/* แถวบนสุด: เลขที่เกียรติบัตรมุมขวาบน */}
          <div className="flex justify-end">
            <div className="text-[11px] sm:text-xs font-bold tracking-wide text-[#0f2342]/80 bg-white/80 px-3 py-0.5 rounded-full border border-[#c59b27]/40">
              เลขที่ {certCode}
            </div>
          </div>

          {/* ส่วนหัว: ตราสัญลักษณ์ 3 หน่วยงาน (โปร่งสะอาด ไม่มีกรอบกล่อง) + ชื่อหน่วยงาน + หัวเรื่อง */}
          <div className="space-y-2 sm:space-y-2.5">
            <div className="flex items-center justify-center gap-7 sm:gap-11">
              <img
                src="./logos/kku-logo.png"
                alt="ตราสัญลักษณ์มหาวิทยาลัยขอนแก่น"
                className="h-14 sm:h-[74px] w-auto object-contain"
              />
              <img
                src="./logos/ed-kku-logo.jpg"
                alt="ตราสัญลักษณ์คณะศึกษาศาสตร์ มหาวิทยาลัยขอนแก่น"
                className="h-14 sm:h-[74px] w-auto object-contain rounded-full"
              />
              <img
                src="./logos/obec-logo.jpg"
                alt="ตราสัญลักษณ์สำนักงานคณะกรรมการการศึกษาขั้นพื้นฐาน สพป.ขอนแก่น เขต 1"
                className="h-14 sm:h-[74px] w-auto object-contain"
              />
            </div>

            <div className="text-xs sm:text-sm font-bold text-[#0f2342]/85 tracking-wide leading-snug">
              มหาวิทยาลัยขอนแก่น • คณะศึกษาศาสตร์ มหาวิทยาลัยขอนแก่น • สำนักงานเขตพื้นที่การศึกษาประถมศึกษาขอนแก่น เขต 1
            </div>

            <div className="pt-0.5">
              <h2
                className="cert-serif text-3xl sm:text-[42px] font-bold tracking-wide text-[#0f2342] leading-tight"
                style={{ fontFamily: '"Noto Serif Thai", "Sarabun", serif' }}
              >
                เกียรติบัตร
              </h2>
              <div className="flex items-center justify-center gap-2.5 mt-1">
                <span className="h-[1.5px] w-14 sm:w-20 bg-gradient-to-r from-transparent to-[#c59b27]" />
                <span className="text-xs sm:text-sm font-extrabold text-[#0d9488] tracking-wide">
                  รับรองสมรรถนะภาวะผู้นำดิจิทัลสำหรับผู้บริหารสถานศึกษาขนาดเล็ก
                </span>
                <span className="h-[1.5px] w-14 sm:w-20 bg-gradient-to-l from-transparent to-[#c59b27]" />
              </div>
            </div>
          </div>

          {/* ส่วนกลาง: ชื่อผู้รับเกียรติบัตร + สถานศึกษา + ข้อความรับรอง */}
          <div className="space-y-2 sm:space-y-2.5 my-2">
            <p className="text-xs sm:text-sm text-slate-600 font-semibold">
              ขอมอบเกียรติบัตรฉบับนี้ให้ไว้เพื่อแสดงว่า
            </p>

            <div>
              <div
                className="cert-serif text-2xl sm:text-[36px] font-bold text-[#0f2342] inline-block px-8 pb-1.5 leading-tight"
                style={{
                  fontFamily: '"Noto Serif Thai", "Sarabun", serif',
                  borderBottom: '2px solid #c59b27'
                }}
              >
                {profile.name}
              </div>
            </div>

            <p className="text-sm sm:text-base text-[#0d9488] font-extrabold">
              {profile.school || 'สถานศึกษาขนาดเล็ก'}
            </p>

            <p className="text-xs sm:text-[15px] text-slate-700 max-w-3xl mx-auto leading-relaxed font-medium">
              ได้ผ่านการพัฒนาตามโปรแกรมเสริมสร้างภาวะผู้นำดิจิทัลสำหรับผู้บริหารสถานศึกษาขนาดเล็ก (LUNO)
              ครบทั้ง 4 โมดูล 10 หน่วยการเรียนรู้ ได้แก่ การสื่อสารเชิงดิจิทัล การสร้างวิถีการเรียนรู้เชิงดิจิทัล
              การพัฒนาสู่ความเป็นมืออาชีพ และการสร้างค่านิยมเชิงดิจิทัล เป็นผลสำเร็จตามเกณฑ์มาตรฐานของหลักสูตร
            </p>

            <p className="text-xs sm:text-sm font-bold text-[#0f2342]/90 pt-0.5">
              ให้ไว้ ณ วันที่ {certDate}
            </p>
          </div>

          {/* ส่วนลงนาม 2 ท่านแบบสมมาตรกึ่งกลางด้านล่าง */}
          <div className="grid grid-cols-2 gap-6 sm:gap-12 pt-1 sm:pt-2 max-w-4xl mx-auto w-full items-start">
            {/* ผู้ลงนามที่ 1 */}
            <div className="flex flex-col items-center text-center">
              <div className="h-12 sm:h-14 w-48 sm:w-56 border-b border-dotted border-slate-400 mb-1.5 flex items-end justify-center pb-0.5">
                <img
                  src="./signatures/sign-issara.jpg"
                  alt="ลายเซ็น รศ.ดร.อิศรา ก้านจักร"
                  className="max-h-12 sm:max-h-14 w-auto object-contain mix-blend-multiply select-none pointer-events-none"
                />
              </div>
              <div className="text-xs sm:text-sm font-extrabold text-[#0f2342]">
                (รศ.ดร.อิศรา ก้านจักร)
              </div>
              <div className="text-[11px] sm:text-xs font-semibold text-slate-600 leading-snug mt-0.5">
                คณบดีคณะศึกษาศาสตร์
                <br />
                มหาวิทยาลัยขอนแก่น
              </div>
            </div>

            {/* ผู้ลงนามที่ 2 */}
            <div className="flex flex-col items-center text-center">
              <div className="h-12 sm:h-14 w-48 sm:w-56 border-b border-dotted border-slate-400 mb-1.5 flex items-end justify-center pb-0.5">
                <img
                  src="./signatures/sign-dawruwan.jpg"
                  alt="ลายเซ็น ผศ.ดร.ดาวรุวรรณ ถวิลการ"
                  className="max-h-11 sm:max-h-13 w-auto object-contain mix-blend-multiply select-none pointer-events-none"
                />
              </div>
              <div className="text-xs sm:text-sm font-extrabold text-[#0f2342]">
                (ผศ.ดร.ดาวรุวรรณ ถวิลการ)
              </div>
              <div className="text-[11px] sm:text-xs font-semibold text-slate-600 leading-snug mt-0.5">
                ประธานคณะกรรมการบริหารหลักสูตรศึกษาศาสตรมหาบัณฑิต
                <br />
                สาขาวิชาการบริหารการศึกษา คณะศึกษาศาสตร์ มหาวิทยาลัยขอนแก่น
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
