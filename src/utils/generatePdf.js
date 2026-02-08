import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

/**
 * Computes global compliance for a single floor (pure function).
 */
function computeFloorCompliance(floor) {
  let allOk = true;
  let hasMeasurements = false;

  floor.sections.forEach(sec => {
    sec.rows.forEach(row => {
      if (row.tempo) {
        hasMeasurements = true;
        if (row.esito === 'KO' || row.tastoProva === false) allOk = false;
      }
    });
  });

  return hasMeasurements && allOk;
}

/**
 * Builds an HTML string for one A4 page using only table-based layout
 * (no CSS grid/flexbox) for maximum html2canvas compatibility.
 */
function buildFloorPageHtml(floor, isCompliant) {
  const h = floor.headerData;

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return dateStr;
  };

  const checkbox = (checked) => checked ? '☑' : '☐';

  const esitoCell = (esito) => {
    if (esito === 'OK') return '<span style="color:#166534;font-weight:bold;">✓ Conf.</span>';
    if (esito === 'KO') return '<span style="color:#991b1b;font-weight:bold;">✗ Non Conf.</span>';
    return '';
  };

  const esitoCellBg = (esito) => {
    if (esito === 'OK') return 'background-color:#dcfce7;';
    if (esito === 'KO') return 'background-color:#fee2e2;';
    return '';
  };

  const sezioneRadio = (value) => {
    return ['Normale', 'Privilegiata', 'UPS', 'G.S.'].map(type =>
      `<span style="margin-right:10px;">${type === value ? '●' : '○'} ${type}</span>`
    ).join('');
  };

  const sectionsHtml = floor.sections.map(section => {
    const rowsHtml = section.rows.map(row => `
      <tr>
        <td style="border:1px solid #d1d5db;padding:3px 4px;text-align:center;">${row.n}</td>
        <td style="border:1px solid #d1d5db;padding:3px 4px;">${row.descrizione || ''}</td>
        <td style="border:1px solid #d1d5db;padding:3px 4px;text-align:center;">${row.modello || ''}</td>
        <td style="border:1px solid #d1d5db;padding:3px 4px;text-align:center;">${row.tipo || ''}</td>
        <td style="border:1px solid #d1d5db;padding:3px 4px;text-align:center;">${row.classe === 'G' ? 'G (Gen)' : row.classe === 'S' ? 'S (Sel)' : 'R (Reg)'}</td>
        <td style="border:1px solid #d1d5db;padding:3px 4px;text-align:center;">${row.idn || ''}</td>
        <td style="border:1px solid #d1d5db;padding:3px 4px;text-align:center;font-family:monospace;">${row.tempo || ''}</td>
        <td style="border:1px solid #d1d5db;padding:3px 4px;text-align:center;">${checkbox(row.tastoProva)}</td>
        <td style="border:1px solid #d1d5db;padding:3px 4px;text-align:center;${esitoCellBg(row.esito)}">${esitoCell(row.esito)}</td>
      </tr>
    `).join('');

    return `
      <tr>
        <td colspan="9" style="border:1px solid #d1d5db;padding:6px;text-align:center;font-weight:bold;text-transform:uppercase;letter-spacing:2px;background-color:#f3f4f6;color:#374151;">
          ${section.title}
        </td>
      </tr>
      ${rowsHtml}
    `;
  }).join('');

  // Entire layout uses tables instead of CSS grid/flex for html2canvas compatibility
  return `
    <div style="font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#1f2937;width:720px;padding:0;box-sizing:border-box;">

      <!-- HEADER -->
      <table style="width:100%;border-collapse:collapse;margin-bottom:12px;border-bottom:2px solid #3b82f6;padding-bottom:10px;">
        <tr>
          <td style="width:35%;vertical-align:top;padding-bottom:10px;">
            <div style="color:#3b82f6;font-weight:bold;font-size:14px;text-transform:uppercase;letter-spacing:1px;">Regione del Veneto</div>
            <div style="font-size:28px;font-weight:800;color:#1f2937;">ULSS<span style="font-size:42px;">6</span></div>
            <div style="color:#6b7280;letter-spacing:3px;font-size:11px;">EUGANEA</div>
          </td>
          <td style="width:65%;vertical-align:top;text-align:right;padding-bottom:10px;">
            <div style="font-size:16px;font-weight:bold;color:#1f2937;">Verifica Protezioni Differenziali</div>
            <div style="font-size:11px;color:#4b5563;">(CEI 64-8/7, V2, Art. 710.62f)</div>
            <div style="margin-top:6px;font-size:11px;font-weight:600;background-color:#eff6ff;display:inline-block;padding:3px 10px;border:1px solid #bfdbfe;">CONTROLLO ANNUALE</div>
          </td>
        </tr>
      </table>

      <!-- FLOOR NAME -->
      <div style="text-align:center;font-size:13px;font-weight:bold;color:#1e40af;margin-bottom:10px;padding:4px;background-color:#eff6ff;">
        ${floor.name}
      </div>

      <!-- FORM FIELDS (table layout) -->
      <table style="width:100%;border-collapse:collapse;margin-bottom:12px;font-size:11px;">
        <tr>
          <td style="width:25%;padding:3px;vertical-align:top;">
            <div style="font-weight:bold;color:#4b5563;font-size:9px;text-transform:uppercase;">Data Verifica</div>
            <div style="border-bottom:1px solid #d1d5db;padding:2px 0;">${formatDate(h.dataVerifica)}</div>
          </td>
          <td style="width:25%;padding:3px;vertical-align:top;">
            <div style="font-weight:bold;color:#4b5563;font-size:9px;text-transform:uppercase;">Semestre Rif.</div>
            <div style="border-bottom:1px solid #d1d5db;padding:2px 0;">${h.semestre || ''}</div>
          </td>
          <td colspan="2" style="width:50%;padding:3px;vertical-align:top;">
            <div style="font-weight:bold;color:#4b5563;font-size:9px;text-transform:uppercase;">Utente</div>
            <div style="border-bottom:1px solid #d1d5db;padding:2px 0;">${h.utente || ''}</div>
          </td>
        </tr>
        <tr>
          <td style="padding:3px;vertical-align:top;">
            <div style="font-weight:bold;color:#4b5563;font-size:9px;text-transform:uppercase;">Blocco</div>
            <div style="border-bottom:1px solid #d1d5db;padding:2px 0;">${h.blocco || ''}</div>
          </td>
          <td style="padding:3px;vertical-align:top;">
            <div style="font-weight:bold;color:#4b5563;font-size:9px;text-transform:uppercase;">Piano</div>
            <div style="border-bottom:1px solid #d1d5db;padding:2px 0;">${h.piano || ''}</div>
          </td>
          <td style="padding:3px;vertical-align:top;">
            <div style="font-weight:bold;color:#4b5563;font-size:9px;text-transform:uppercase;">Reparto</div>
            <div style="border-bottom:1px solid #d1d5db;padding:2px 0;">${h.reparto || ''}</div>
          </td>
          <td style="padding:3px;vertical-align:top;">
            <div style="font-weight:bold;color:#4b5563;font-size:9px;text-transform:uppercase;">Locale</div>
            <div style="border-bottom:1px solid #d1d5db;padding:2px 0;">${h.locale || ''}</div>
          </td>
        </tr>
        <tr>
          <td style="padding:3px;vertical-align:top;">
            <div style="font-weight:bold;color:#4b5563;font-size:9px;text-transform:uppercase;">Cod. Locale</div>
            <div style="border-bottom:1px solid #d1d5db;padding:2px 0;">${h.codLocale || ''}</div>
          </td>
          <td style="padding:3px;vertical-align:top;">
            <div style="font-weight:bold;color:#4b5563;font-size:9px;text-transform:uppercase;">Descrizione QE</div>
            <div style="border-bottom:1px solid #d1d5db;padding:2px 0;">${h.descrizioneQe || ''}</div>
          </td>
          <td style="padding:3px;vertical-align:top;">
            <div style="font-weight:bold;color:#4b5563;font-size:9px;text-transform:uppercase;">Codice QE</div>
            <div style="border-bottom:1px solid #d1d5db;padding:2px 0;">${h.codiceQe || ''}</div>
          </td>
          <td style="padding:3px;vertical-align:top;">
            <div style="font-weight:bold;color:#4b5563;font-size:9px;text-transform:uppercase;">Sezione QE</div>
            <div style="font-size:10px;padding:2px 0;">${sezioneRadio(h.sezioneQe)}</div>
          </td>
        </tr>
      </table>

      <!-- MEASUREMENTS TABLE -->
      <div style="font-size:14px;font-weight:bold;color:#1f2937;margin-bottom:6px;border-bottom:1px solid #d1d5db;padding-bottom:2px;">MISURE EFFETTUATE</div>
      <table style="width:100%;border-collapse:collapse;font-size:11px;margin-bottom:12px;">
        <thead>
          <tr style="background-color:#2563eb;color:white;text-align:center;">
            <th style="border:1px solid #d1d5db;padding:4px;width:30px;">N.</th>
            <th style="border:1px solid #d1d5db;padding:4px;">Descrizione Circuito / Utilizzo</th>
            <th style="border:1px solid #d1d5db;padding:4px;width:70px;">Modello Int.</th>
            <th style="border:1px solid #d1d5db;padding:4px;width:44px;">Tipo</th>
            <th style="border:1px solid #d1d5db;padding:4px;width:55px;">Classe</th>
            <th style="border:1px solid #d1d5db;padding:4px;width:50px;">IΔn [mA]</th>
            <th style="border:1px solid #d1d5db;padding:4px;width:60px;">Tempo [ms]</th>
            <th style="border:1px solid #d1d5db;padding:4px;width:40px;">Tasto</th>
            <th style="border:1px solid #d1d5db;padding:4px;width:70px;">Esito</th>
          </tr>
        </thead>
        <tbody>
          ${sectionsHtml}
        </tbody>
      </table>

      <!-- LEGEND + COMPLIANCE (table layout) -->
      <table style="width:100%;border-collapse:collapse;font-size:11px;margin-top:10px;">
        <tr>
          <td style="width:50%;vertical-align:top;padding-right:12px;">
            <div style="font-weight:bold;border-bottom:1px solid #9ca3af;margin-bottom:6px;padding-bottom:2px;">LEGENDA CLASSI</div>
            <div style="color:#374151;line-height:1.8;">
              <div><strong>G:</strong> Generale (Istantaneo)</div>
              <div><strong>S:</strong> Selettivo (Ritardato)</div>
              <div><strong>R:</strong> Regolabile</div>
            </div>
            <div style="font-weight:bold;border-bottom:1px solid #9ca3af;margin-bottom:6px;padding-bottom:2px;margin-top:12px;">LIMITI NORMATIVI (CEI 64-8)</div>
            <div style="color:#374151;line-height:1.8;">
              <table style="width:100%;"><tr><td>Generale (Idn):</td><td style="text-align:right;font-family:monospace;background-color:#fef9c3;padding:0 4px;">Max 300 ms</td></tr></table>
              <table style="width:100%;"><tr><td>Selettivo (Idn):</td><td style="text-align:right;font-family:monospace;background-color:#fef9c3;padding:0 4px;">Max 500 ms</td></tr></table>
            </div>
          </td>
          <td style="width:50%;vertical-align:top;">
            <div style="border:2px solid #d1d5db;padding:12px;">
              <div style="font-weight:bold;text-align:center;font-size:12px;margin-bottom:10px;text-transform:uppercase;">Esito Verifica Quadro</div>
              <table style="width:100%;margin-bottom:12px;">
                <tr>
                  <td style="text-align:center;padding:4px;">
                    <span style="padding:6px 12px;border:1px solid ${isCompliant ? '#22c55e' : '#d1d5db'};${isCompliant ? 'background-color:#dcfce7;font-weight:bold;' : 'color:#999;'}">${isCompliant ? '☑' : '☐'} CONFORME</span>
                  </td>
                  <td style="text-align:center;padding:4px;">
                    <span style="padding:6px 12px;border:1px solid ${!isCompliant ? '#ef4444' : '#d1d5db'};${!isCompliant ? 'background-color:#fee2e2;font-weight:bold;' : 'color:#999;'}">${!isCompliant ? '☑' : '☐'} NON CONFORME</span>
                  </td>
                </tr>
              </table>
              <div style="margin-bottom:8px;">
                <div style="font-weight:bold;color:#4b5563;font-size:9px;text-transform:uppercase;">Tecnico Verificatore</div>
                <div style="border-bottom:1px solid #d1d5db;padding:2px 0;min-height:16px;">${h.tecnico || ''}</div>
              </div>
              <div style="margin-bottom:8px;">
                <div style="font-weight:bold;color:#4b5563;font-size:9px;text-transform:uppercase;">Strumento Usato</div>
                <div style="border-bottom:1px solid #d1d5db;padding:2px 0;min-height:16px;">${h.strumento || ''}</div>
              </div>
              <div style="margin-top:20px;padding-top:10px;border-top:1px dashed #000;">
                <div style="text-align:center;color:#6b7280;font-style:italic;">Firma del Tecnico</div>
              </div>
            </div>
          </td>
        </tr>
      </table>
    </div>
  `;
}

/**
 * Renders a single DOM element to a canvas using html2canvas.
 */
async function renderToCanvas(element) {
  return html2canvas(element, {
    scale: 2,
    useCORS: true,
    logging: false,
    backgroundColor: '#ffffff',
    width: element.scrollWidth,
    height: element.scrollHeight,
  });
}

/**
 * Generates a PDF with one page per floor.
 * Each floor is rendered separately to a canvas, then added as an image to the PDF.
 */
export async function generateAllFloorsPdf(floors, filename = 'Verifica_Differenziali.pdf') {
  const A4_WIDTH_MM = 210;
  const A4_HEIGHT_MM = 297;
  const MARGIN_MM = 10;
  const CONTENT_WIDTH_MM = A4_WIDTH_MM - MARGIN_MM * 2;
  const CONTENT_HEIGHT_MM = A4_HEIGHT_MM - MARGIN_MM * 2;

  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });

  for (let i = 0; i < floors.length; i++) {
    const floor = floors[i];
    const isCompliant = computeFloorCompliance(floor);

    // Create a visible temporary element
    const wrapper = document.createElement('div');
    wrapper.style.cssText = 'position:absolute;top:0;left:0;background:white;z-index:-1;';
    wrapper.innerHTML = buildFloorPageHtml(floor, isCompliant);
    document.body.appendChild(wrapper);

    // Wait for browser to lay out
    await new Promise(r => setTimeout(r, 100));

    try {
      const canvas = await renderToCanvas(wrapper);
      const imgData = canvas.toDataURL('image/jpeg', 0.95);

      const imgWidthPx = canvas.width;
      const imgHeightPx = canvas.height;

      // Scale image to fit A4 content area width
      const ratio = CONTENT_WIDTH_MM / (imgWidthPx / 2); // /2 because scale:2
      const scaledHeight = (imgHeightPx / 2) * ratio;

      // If content is taller than one page, split across multiple pages
      let yOffset = 0;
      let remainingHeight = scaledHeight;
      let pageIndex = 0;

      while (remainingHeight > 0) {
        if (pageIndex > 0 || i > 0) {
          pdf.addPage();
        }

        const sliceHeight = Math.min(remainingHeight, CONTENT_HEIGHT_MM);

        // Calculate source coordinates for this slice
        const srcY = (yOffset / ratio) * 2; // back to canvas px
        const srcH = (sliceHeight / ratio) * 2;

        // Create a temporary canvas for this slice
        const sliceCanvas = document.createElement('canvas');
        sliceCanvas.width = imgWidthPx;
        sliceCanvas.height = Math.ceil(srcH);
        const ctx = sliceCanvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
        ctx.drawImage(canvas, 0, srcY, imgWidthPx, srcH, 0, 0, imgWidthPx, srcH);

        const sliceImgData = sliceCanvas.toDataURL('image/jpeg', 0.95);
        pdf.addImage(sliceImgData, 'JPEG', MARGIN_MM, MARGIN_MM, CONTENT_WIDTH_MM, sliceHeight);

        yOffset += sliceHeight;
        remainingHeight -= sliceHeight;
        pageIndex++;
      }
    } finally {
      document.body.removeChild(wrapper);
    }
  }

  pdf.save(filename);
}
