/**
 * ============================================================================
 * 🖨️ ระบบช่วยพิมพ์เอกสารและเกียรติบัตร (Reliable A4 Print / PDF Helper)
 * ============================================================================
 * สร้าง Iframe สำหรับพิมพ์โดยเฉพาะพร้อมคัดลอกสไตล์และฟอนต์ทั้งหมด
 * และรอให้รูปภาพ (ตราสัญลักษณ์) + Google Fonts โหลดครบจริงก่อนสั่ง window.print()
 */

export function printElementById(
  elementId: string,
  documentTitle?: string,
  orientation: 'portrait' | 'landscape' = 'portrait'
): void {
  const sourceElement = document.getElementById(elementId);
  if (!sourceElement) {
    window.print();
    return;
  }

  // ลบ iframe พิมพ์เก่าถ้ามีค้างอยู่
  const existingIframe = document.getElementById('luno-print-iframe');
  if (existingIframe && existingIframe.parentNode) {
    existingIframe.parentNode.removeChild(existingIframe);
  }

  const iframe = document.createElement('iframe');
  iframe.id = 'luno-print-iframe';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentWindow?.document;
  if (!iframeDoc || !iframe.contentWindow) {
    window.print();
    return;
  }

  // รวบรวม <style> และ <link rel="stylesheet"> ทั้งหมดจากหน้าหลัก
  const styleNodes = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'));
  const stylesHtml = styleNodes.map(node => node.outerHTML).join('\n');

  const printTitle = documentTitle || document.title || 'LUNO_Document';
  const pageMargin = orientation === 'landscape' ? '5mm' : '10mm 12mm';

  iframeDoc.open();
  iframeDoc.write(`
    <!DOCTYPE html>
    <html lang="th">
      <head>
        <meta charset="UTF-8" />
        <base href="${window.location.href}" />
        <title>${printTitle}</title>
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Anuphan:wght@400;500;600;700&family=Sarabun:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,700&display=swap" rel="stylesheet">
        ${stylesHtml}
        <style>
          @page {
            size: A4 ${orientation};
            margin: ${pageMargin};
          }
          html {
            font-size: 14px !important;
          }
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            color: #0f172a !important;
            font-family: 'Sarabun', 'TH Sarabun New', 'TH SarabunPSK', sans-serif !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            width: 100% !important;
            height: auto !important;
            overflow: visible !important;
          }
          body * {
            visibility: visible !important;
          }
          #printable-artifact {
            position: static !important;
            width: 100% !important;
            max-width: 186mm !important;
            min-height: 273mm !important;
            margin: 0 auto !important;
            padding: 6mm 8mm !important;
            box-sizing: border-box !important;
            box-shadow: none !important;
            border: none !important;
            overflow: visible !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
          }
          #certificate-printable {
            position: relative !important;
            width: 286mm !important;
            max-width: 286mm !important;
            height: 199mm !important;
            min-height: 199mm !important;
            max-height: 199mm !important;
            margin: 0 auto !important;
            padding: 10mm 14mm !important;
            box-sizing: border-box !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            overflow: hidden !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
            page-break-after: avoid !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          #certificate-printable .cert-body {
            padding: 2mm 10mm 4mm 10mm !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
            height: 100% !important;
          }
          #certificate-printable .cert-logos {
            gap: 10mm !important;
            margin-top: -1mm !important;
          }
          #certificate-printable .cert-logos img {
            height: 20mm !important;
            width: auto !important;
          }
          #certificate-printable .cert-heading-group {
            margin-top: 4mm !important;
          }
          #certificate-printable .cert-faculty {
            font-size: 25pt !important;
            line-height: 1.55 !important;
            margin: 0 !important;
          }
          #certificate-printable .cert-present {
            font-size: 16pt !important;
            line-height: 1.65 !important;
            margin-top: 2.5mm !important;
            margin-bottom: 0 !important;
          }
          #certificate-printable .cert-divider {
            margin-top: 3.5mm !important;
          }
          #certificate-printable .cert-mid {
            margin-top: -2mm !important;
            margin-bottom: 1mm !important;
          }
          #certificate-printable .cert-recipient {
            margin-bottom: 8mm !important;
          }
          #certificate-printable .cert-name {
            font-size: 30pt !important;
            line-height: 1.5 !important;
          }
          #certificate-printable .cert-school {
            font-size: 15pt !important;
            line-height: 1.65 !important;
            margin-top: 2.5mm !important;
          }
          #certificate-printable .cert-program-label {
            font-size: 16.5pt !important;
            line-height: 1.65 !important;
          }
          #certificate-printable .cert-program-title {
            font-size: 18.5pt !important;
            line-height: 1.65 !important;
            margin-top: 2mm !important;
          }
          #certificate-printable .cert-date {
            font-size: 14.5pt !important;
            line-height: 1.65 !important;
            padding-top: 5mm !important;
          }
          #certificate-printable .cert-sigs {
            padding-top: 2mm !important;
            gap: 14mm !important;
          }
          #certificate-printable .cert-sig-line {
            height: 15mm !important;
            width: 58mm !important;
            margin-bottom: 2.5mm !important;
          }
          #certificate-printable .cert-sig-line img {
            max-height: 14.5mm !important;
          }
          #certificate-printable .cert-sig-name {
            font-size: 13pt !important;
            line-height: 1.6 !important;
          }
          #certificate-printable .cert-sig-role {
            font-size: 11.5pt !important;
            line-height: 1.65 !important;
            margin-top: 1.5mm !important;
          }
          .cert-display {
            font-family: 'Anuphan', 'Sarabun', 'TH Sarabun New', sans-serif !important;
          }
          .print-avoid-break, .rounded-2xl, .rounded-xl, .page-break-avoid {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
        </style>
      </head>
      <body>
        ${sourceElement.outerHTML}
      </body>
    </html>
  `);
  iframeDoc.close();

  // รอให้รูปภาพทั้งหมดและฟอนต์โหลดครบก่อนสั่งพิมพ์ (พร้อม timeout ป้องกันค้าง 3 วินาที)
  const triggerPrint = (() => {
    let fired = false;
    return () => {
      if (fired) return;
      fired = true;
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        window.print();
      }
    };
  })();

  const imgs = Array.from(iframeDoc.images || []);
  const imgPromises = imgs.map(img =>
    img.complete
      ? Promise.resolve()
      : new Promise<void>(resolve => {
          img.addEventListener('load', () => resolve(), { once: true });
          img.addEventListener('error', () => resolve(), { once: true });
        })
  );

  const fontPromise =
    iframeDoc.fonts && iframeDoc.fonts.ready ? iframeDoc.fonts.ready.catch(() => {}) : Promise.resolve();

  const safetyTimer = window.setTimeout(triggerPrint, 2800);

  Promise.all([...imgPromises, fontPromise]).then(() => {
    window.clearTimeout(safetyTimer);
    window.setTimeout(triggerPrint, 180);
  });
}
