import React, { useEffect, useMemo, useRef } from 'react';
import type { UserProfile, UserProgress } from '../types';
import { loadModuleSJTResult, type ModuleNumber } from '../utils/moduleSjtStorage';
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
          เกียรติบัตร A4 แนวนอน — ดีไซน์โปร่ง โล่ง อ่านง่ายตามแบบคณะศึกษาศาสตร์ มข.
          โทนสี LUNO Executive (กรมท่า #0f2342 • เขียวมรกต #0d9488 • ทอง #c59b27)
          ฟอนต์ Prompt สะอาด คมชัด อ่านง่ายทุกบรรทัด
         ===================================================================== */}
      <div
        id="certificate-printable"
        className="cert-display relative overflow-hidden w-full max-w-[297mm] md:aspect-[297/210] mx-auto rounded-[18px] bg-[#ffffff] shadow-2xl text-center text-[#0f172a] flex flex-col justify-between p-6 sm:p-10 print:rounded-none print:shadow-none print:m-0"
        style={{
          fontFamily: '"Anuphan", "Sarabun", sans-serif',
          backgroundImage:
            'radial-gradient(circle at 50% 42%, rgba(255,255,255,1) 35%, rgba(237,245,247,0.75) 100%)'
        }}
      >
        {/* ริบบิ้นเรขาคณิตมุมล่างซ้ายและขวา (สไตล์เดียวกับแบบอ้างอิง โทน Navy–Teal–Gold) */}
        <svg
          className="absolute bottom-0 left-0 w-36 sm:w-52 h-auto pointer-events-none select-none"
          viewBox="0 0 220 340"
          fill="none"
          preserveAspectRatio="none"
        >
          <path d="M0 70 L52 125 L52 280 L110 340 L0 340 Z" fill="#0d9488" fillOpacity="0.16" />
          <path d="M0 120 L38 160 L38 295 L82 340 L0 340 Z" fill="#0d9488" fillOpacity="0.82" />
          <path d="M0 185 L26 212 L26 312 L54 340 L0 340 Z" fill="#0f2342" />
          <path d="M0 95 L44 140 L44 288 L95 340" stroke="#c59b27" strokeWidth="2.5" />
        </svg>

        <svg
          className="absolute bottom-0 right-0 w-36 sm:w-52 h-auto pointer-events-none select-none scale-x-[-1]"
          viewBox="0 0 220 340"
          fill="none"
          preserveAspectRatio="none"
        >
          <path d="M0 70 L52 125 L52 280 L110 340 L0 340 Z" fill="#0d9488" fillOpacity="0.16" />
          <path d="M0 120 L38 160 L38 295 L82 340 L0 340 Z" fill="#0d9488" fillOpacity="0.82" />
          <path d="M0 185 L26 212 L26 312 L54 340 L0 340 Z" fill="#0f2342" />
          <path d="M0 95 L44 140 L44 288 L95 340" stroke="#c59b27" strokeWidth="2.5" />
        </svg>

        {/* กรอบเส้นบางเปิดช่องด้านบนรับตราสัญลักษณ์ (แบบเดียวกับตัวอย่าง) */}
        <div
          className="absolute inset-5 sm:inset-8 pointer-events-none"
          style={{
            borderLeft: '2px solid #0d9488',
            borderRight: '2px solid #0d9488',
            borderBottom: '2px solid #0d9488'
          }}
        />
        {/* เส้นบนฝั่งซ้ายและขวาพร้อมหัวเพชร (◆) เว้นช่องกลางสำหรับตราสัญลักษณ์ 3 ตรา */}
        <div className="absolute top-5 sm:top-8 left-5 sm:left-8 right-5 sm:right-8 flex items-center justify-between pointer-events-none">
          <div className="flex items-center w-[26%] sm:w-[30%]">
            <div className="flex-1 h-[2px] bg-[#0d9488]" />
            <div className="w-2.5 h-2.5 rotate-45 border-2 border-[#c59b27] bg-white shrink-0" />
          </div>
          <div className="flex items-center w-[26%] sm:w-[30%]">
            <div className="w-2.5 h-2.5 rotate-45 border-2 border-[#c59b27] bg-white shrink-0" />
            <div className="flex-1 h-[2px] bg-[#0d9488]" />
          </div>
        </div>

        {/* ลายน้ำตราสัญลักษณ์จางมากด้านหลัง */}
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none select-none"
          style={{ opacity: 0.035 }}
        >
          <img
            src="./logos/kku-logo.png"
            alt=""
            aria-hidden="true"
            className="w-64 h-64 sm:w-80 sm:h-80 object-contain"
          />
        </div>

        {/* เลขที่เกียรติบัตร (มุมขวาบนเรียบร้อย ไม่รบกวนสายตา) */}
        <div className="absolute top-7 sm:top-10 right-8 sm:right-12 z-20 text-[11px] sm:text-xs font-semibold text-slate-500">
          เลขที่ {certCode}
        </div>

        {/* เนื้อหาหลัก — กระชับ โปร่ง โล่ง เว้นระยะห่างแต่ละบรรทัดให้อ่านสบายตาทั้งหน้าจอและ PDF */}
        <div className="cert-body relative z-10 flex-1 flex flex-col justify-between px-6 sm:px-14 pt-1 pb-3 sm:pb-5">
          {/* 1. ส่วนบน: ตราสัญลักษณ์ 3 หน่วยงาน + ชื่อหน่วยงาน + คำนำ */}
          <div className="cert-top space-y-3 sm:space-y-3.5">
            <div className="cert-logos flex items-center justify-center gap-6 sm:gap-9 -mt-1 sm:-mt-2">
              <img
                src="./logos/kku-logo.png"
                alt="ตราสัญลักษณ์มหาวิทยาลัยขอนแก่น"
                className="h-13 sm:h-[70px] w-auto object-contain"
              />
              <img
                src="./logos/ed-kku-logo.jpg"
                alt="ตราสัญลักษณ์คณะศึกษาศาสตร์ มหาวิทยาลัยขอนแก่น"
                className="h-13 sm:h-[70px] w-auto object-contain rounded-full"
              />
              <img
                src="./logos/obec-logo.jpg"
                alt="ตราสัญลักษณ์สำนักงานคณะกรรมการการศึกษาขั้นพื้นฐาน สพป.ขอนแก่น เขต 1"
                className="h-13 sm:h-[70px] w-auto object-contain"
              />
            </div>

            <div className="cert-heading-group space-y-2 sm:space-y-2.5">
              <h2 className="cert-faculty text-xl sm:text-[29px] font-bold text-[#0f2342] tracking-tight leading-normal">
                คณะศึกษาศาสตร์ มหาวิทยาลัยขอนแก่น
              </h2>
              <p className="cert-present text-sm sm:text-[18px] font-medium text-slate-700 leading-relaxed">
                ขอมอบเกียรติบัตรนี้เพื่อแสดงว่า
              </p>
            </div>

            {/* เส้นคั่นหัวเพชรกลางหน้า */}
            <div className="cert-divider flex items-center justify-center pt-0.5">
              <div className="w-2 h-2 rotate-45 border-2 border-[#c59b27] bg-white" />
              <div className="w-36 sm:w-52 h-[2px] bg-[#0d9488]" />
              <div className="w-2 h-2 rotate-45 border-2 border-[#c59b27] bg-white" />
            </div>
          </div>

          {/* 2. ส่วนกลาง: ขยับชื่อผู้รับเกียรติบัตรขึ้นเด่นใต้เส้นคั่น และเว้นระยะห่างแต่ละบรรทัดโปร่งสบายตา */}
          <div className="cert-mid flex flex-col items-center -mt-2 sm:-mt-3 my-2">
            <div className="cert-recipient space-y-2 sm:space-y-2.5 mb-6 sm:mb-8">
              <div className="cert-name text-2xl sm:text-[38px] font-bold text-[#0f2342] tracking-tight leading-normal">
                {profile.name}
              </div>
              {profile.school && (
                <div className="cert-school text-sm sm:text-[17px] font-medium text-slate-600 leading-relaxed">
                  {profile.school}
                </div>
              )}
            </div>

            <div className="cert-program space-y-2 sm:space-y-2.5">
              <div className="cert-program-label text-base sm:text-[20px] font-bold text-[#0f2342] leading-relaxed">
                ได้ผ่านการพัฒนาตามโปรแกรม
              </div>
              <div className="cert-program-title text-base sm:text-[22px] font-semibold text-[#0d9488] leading-relaxed">
                “ภาวะผู้นำดิจิทัลสำหรับผู้บริหารสถานศึกษาขนาดเล็ก (LUNO)”
              </div>
            </div>

            <div className="cert-date text-sm sm:text-[16px] font-medium text-slate-700 pt-4 sm:pt-5 leading-relaxed">
              ให้ไว้ ณ วันที่ {certDate}
            </div>
          </div>

          {/* 3. ส่วนล่าง: ผู้ลงนาม 2 ท่าน สมมาตรชัดเจนพร้อมลายเซ็นจริง */}
          <div className="cert-sigs grid grid-cols-2 gap-6 sm:gap-12 max-w-4xl mx-auto w-full pt-2 items-start">
            {/* ผู้ลงนามที่ 1 */}
            <div className="flex flex-col items-center text-center">
              <div className="cert-sig-line h-11 sm:h-13 w-48 sm:w-56 border-b border-dotted border-slate-500 mb-2 flex items-end justify-center pb-0.5">
                <img
                  src="./signatures/sign-issara.jpg"
                  alt="ลายเซ็น รศ.ดร.อิศรา ก้านจักร"
                  className="max-h-11 sm:max-h-13 w-auto object-contain mix-blend-multiply select-none pointer-events-none"
                />
              </div>
              <div className="cert-sig-name text-xs sm:text-[15px] font-semibold text-[#0f2342] leading-relaxed">
                (รองศาสตราจารย์ ดร.อิศรา ก้านจักร)
              </div>
              <div className="cert-sig-role text-[11px] sm:text-[13px] font-normal text-slate-600 leading-relaxed mt-1">
                คณบดีคณะศึกษาศาสตร์
                <br />
                มหาวิทยาลัยขอนแก่น
              </div>
            </div>

            {/* ผู้ลงนามที่ 2 */}
            <div className="flex flex-col items-center text-center">
              <div className="cert-sig-line h-11 sm:h-13 w-48 sm:w-56 border-b border-dotted border-slate-500 mb-2 flex items-end justify-center pb-0.5">
                <img
                  src="./signatures/sign-dawruwan.jpg"
                  alt="ลายเซ็น ผศ.ดร.ดาวรุวรรณ ถวิลการ"
                  className="max-h-10 sm:max-h-12 w-auto object-contain mix-blend-multiply select-none pointer-events-none"
                />
              </div>
              <div className="cert-sig-name text-xs sm:text-[15px] font-semibold text-[#0f2342] leading-relaxed">
                (ผู้ช่วยศาสตราจารย์ ดร.ดาวรุวรรณ ถวิลการ)
              </div>
              <div className="cert-sig-role text-[11px] sm:text-[13px] font-normal text-slate-600 leading-relaxed mt-1">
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
