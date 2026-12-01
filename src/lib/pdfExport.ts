import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { AppState } from '../types/domain';
import { computeExecutiveMetrics, MODE_LABELS } from './storage';
import { formatDateBR, formatDateTimeBR, formatPercent, getRiskLevel, getRiskLevelColors } from './utils';
import { NETDEFESA_LOGO_PATH } from '../components/ui/BrandLogo';

const NAVY_DARK: [number, number, number] = [6, 17, 33]; // #061121
const NAVY_SURFACE: [number, number, number] = [15, 34, 61]; // #0F223D
const EMERALD: [number, number, number] = [16, 185, 129]; // #10B981
const CYAN: [number, number, number] = [6, 182, 212]; // #06B6D4
const SLATE_TEXT: [number, number, number] = [30, 41, 59];
const MUTED_TEXT: [number, number, number] = [100, 116, 139];
const BORDER_LIGHT: [number, number, number] = [215, 224, 236];

function getLastAutoTableY(doc: jsPDF, fallback: number): number {
  const internal = doc as unknown as { lastAutoTable?: { finalY?: number } };
  return internal.lastAutoTable?.finalY ?? fallback;
}

function drawSectionHeading(doc: jsPDF, y: number, numberStr: string, title: string): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  let cursorY = y;
  if (cursorY > pageHeight - 42) {
    doc.addPage();
    cursorY = 22;
  }

  doc.setFillColor(...EMERALD);
  doc.rect(14, cursorY - 4.2, 3.2, 6, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(...NAVY_DARK);
  doc.text(`${numberStr}. ${title}`, 20, cursorY);

  doc.setDrawColor(...BORDER_LIGHT);
  doc.setLineWidth(0.3);
  doc.line(14, cursorY + 2.5, 196, cursorY + 2.5);

  return cursorY + 8;
}

async function loadTrimmedLogoDataUrl(): Promise<string | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (!w || !h) {
          resolve(null);
          return;
        }
        const side = Math.min(w, h);
        const sx = Math.round((w - side) / 2);
        const sy = Math.round((h - side) / 2);
        const outSize = 320;
        const canvas = document.createElement('canvas');
        canvas.width = outSize;
        canvas.height = outSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, sx, sy, side, side, 0, 0, outSize, outSize);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = NETDEFESA_LOGO_PATH;
  });
}

function drawInstitutionalHeader(
  doc: jsPDF,
  logoDataUrl: string | null,
  state: AppState,
  subtitle: string,
  emissionDateTime: string
): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFillColor(...NAVY_DARK);
  doc.rect(0, 0, pageWidth, 42, 'F');

  doc.setFillColor(...EMERALD);
  doc.rect(0, 42, pageWidth * 0.58, 1.8, 'F');
  doc.setFillColor(...CYAN);
  doc.rect(pageWidth * 0.58, 42, pageWidth * 0.42, 1.8, 'F');

  if (logoDataUrl) {
    doc.addImage(logoDataUrl, 'PNG', 12, 7, 26, 26);
  } else {
    doc.setDrawColor(...EMERALD);
    doc.setFillColor(...NAVY_SURFACE);
    doc.setLineWidth(0.9);
    doc.roundedRect(14, 9, 14, 16, 2.5, 2.5, 'FD');
  }

  const brandTextX = logoDataUrl ? 41 : 32;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16.5);
  doc.setTextColor(255, 255, 255);
  doc.text('NetDefesa Agro Lab', brandTextX, 15.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(186, 230, 253);
  doc.text(subtitle, brandTextX, 21.5);

  doc.setFontSize(7.8);
  doc.setTextColor(148, 163, 184);
  doc.text(`Modo: ${MODE_LABELS[state.mode]}  |  Código: ${state.projectCode}`, brandTextX, 27.5);
  doc.text(`Etapa Atual: ${state.projectStage}`, brandTextX, 32.5);
  doc.text(`Emissão: ${emissionDateTime}  |  ${state.meetingContext}`, brandTextX, 37.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(...(state.mode === 'demo' ? [251, 191, 36] as [number, number, number] : EMERALD));
  doc.text(
    state.mode === 'demo' ? 'MODO DEMONSTRAÇÃO' : 'PROJETO REAL · NEWON/CEDRA',
    pageWidth - 14,
    14.5,
    { align: 'right' }
  );
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(203, 213, 225);
  doc.text(
    state.mode === 'demo' ? 'DADOS SIMULADOS / FICTÍCIOS' : 'POC PENDENTE DE APROVAÇÃO',
    pageWidth - 14,
    19.8,
    { align: 'right' }
  );
}

function applyPaginationFooter(doc: jsPDF, state: AppState): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const totalPages = doc.getNumberOfPages();
  const modeTag =
    state.mode === 'demo'
      ? 'Modo Demonstração (dados simulados/fictícios)'
      : 'Projeto Real Newon/CEDRA (Discovery Tech · PoC pendente)';

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...BORDER_LIGHT);
    doc.setLineWidth(0.3);
    doc.line(14, pageHeight - 14, pageWidth - 14, pageHeight - 14);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(...MUTED_TEXT);
    doc.text(
      `NetDefesa Agro Lab (${state.projectCode}) · ${modeTag}`,
      14,
      pageHeight - 9.2
    );

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...NAVY_SURFACE);
    doc.text(`Página ${i} de ${totalPages}`, pageWidth - 14, pageHeight - 9.2, {
      align: 'right',
    });
  }
}

export async function exportExecutivePdfReport(state: AppState): Promise<string> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const logoDataUrl = await loadTrimmedLogoDataUrl();
  const pageHeight = doc.internal.pageSize.getHeight();
  const metrics = computeExecutiveMetrics(state);
  const now = new Date();
  const emissionDateTime = formatDateTimeBR(now.toISOString());
  const dateStamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;

  drawInstitutionalHeader(
    doc,
    logoDataUrl,
    state,
    'Relatório Executivo de Segurança Cibernética em IoT Agrícola',
    emissionDateTime
  );

  // ========================
  // AVISO EXPLÍCITO DE MODO / DADOS SIMULADOS E RIGOR TÉCNICO
  // ========================
  let y = 50;
  const isDemo = state.mode === 'demo';
  doc.setFillColor(isDemo ? 255 : 240, isDemo ? 251 : 253, isDemo ? 235 : 250);
  doc.setDrawColor(...(isDemo ? ([217, 119, 6] as [number, number, number]) : EMERALD));
  doc.setLineWidth(0.35);
  doc.roundedRect(14, y, 182, 16, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(isDemo ? 146 : 6, isDemo ? 64 : 95, isDemo ? 14 : 70);
  doc.text(
    isDemo
      ? 'IDENTIFICAÇÃO DE DADOS FICTÍCIOS / SIMULADOS (MODO DEMONSTRAÇÃO):'
      : 'PROJETO REAL — NEWON/CEDRA (ETAPA: DISCOVERY TECH · POC PENDENTE):',
    18,
    y + 4.8
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(30, 41, 59);
  const noticeLines = isDemo
    ? [
        'Indicadores, responsáveis, riscos, prazos, telemetria satelital e evidências deste modo são fictícios/simulados para demonstração.',
        'Rigor técnico: HMAC-SHA256 provê integridade/autenticidade (não confidencialidade). Conformidade ISA/IEC 62443 não é declarada sem evidência real.',
      ]
    : [
        'Esta base contém exclusivamente dados reais do programa CEDRA/Newon (Deep Dive 02/12/2026, 15h–16h), sem mistura com dados simulados.',
        'Aprovação e execução da PoC permanecem pendentes. HMAC-SHA256 (integridade) é distinto de criptografia de confidencialidade; ISA/IEC 62443 exige evidências.',
      ];
  doc.text(noticeLines[0], 18, y + 9.2);
  doc.text(noticeLines[1], 18, y + 13.2);

  y += 22;

  // ========================
  // 1. RESUMO EXECUTIVO E KPIs
  // ========================
  y = drawSectionHeading(doc, y, '1', 'Resumo Executivo e Indicadores Consolidados');

  const kpiCards = [
    {
      label: isDemo ? 'Postura Cibern. (Sim.)' : 'Postura Cibernética',
      value: metrics.cyberPostureScore !== null ? `${metrics.cyberPostureScore}/100` : 'Pendente',
      sub:
        metrics.compliancePct !== null
          ? `Conformidade: ${formatPercent(metrics.compliancePct)}`
          : 'Aguardando levantamento',
      accent: EMERALD,
    },
    {
      label: isDemo ? 'Entrega Satelital (Sim.)' : 'Entrega / Enlace',
      value:
        metrics.satAvailabilityPct !== null
          ? formatPercent(metrics.satAvailabilityPct)
          : 'Pendente',
      sub: metrics.latestLabOrigin ? `Origem: ${metrics.latestLabOrigin}` : 'Sem medição registrada',
      accent: CYAN,
    },
    {
      label: isDemo ? 'Integridade HMAC (Sim.)' : 'Integridade HMAC',
      value:
        metrics.hmacIntegrityPct !== null
          ? formatPercent(metrics.hmacIntegrityPct)
          : 'Pendente',
      sub: 'Autenticidade (não confid.)',
      accent: EMERALD,
    },
    {
      label: 'Riscos Críticos Abertos',
      value: metrics.totalRisks > 0 ? String(metrics.criticalRisksOpen) : 'Pendente',
      sub:
        metrics.totalRisks > 0
          ? `${metrics.mitigatedRisks}/${metrics.totalRisks} riscos mitigados`
          : '0 riscos cadastrados',
      accent:
        metrics.criticalRisksOpen > 0
          ? ([220, 38, 38] as [number, number, number])
          : EMERALD,
    },
  ];

  const cardW = 43.2;
  const cardGap = 3;
  kpiCards.forEach((card, idx) => {
    const x = 14 + idx * (cardW + cardGap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(...BORDER_LIGHT);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, cardW, 22, 1.5, 1.5, 'FD');

    doc.setFillColor(...card.accent);
    doc.rect(x, y, cardW, 1.6, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.4);
    doc.setTextColor(...MUTED_TEXT);
    doc.text(card.label, x + 3, y + 6.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...NAVY_DARK);
    doc.text(card.value, x + 3, y + 14);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(...MUTED_TEXT);
    doc.text(card.sub, x + 3, y + 19.2);
  });

  y += 28;

  const summaryText = isDemo
    ? `Este relatório consolida a base demonstrativa da ${state.farmName} (${state.projectCode}). Estão catalogados ${metrics.totalAssets} ativos fictícios e ${metrics.totalRisks} riscos simulados. Os resultados ilustram a separação entre integridade/autenticidade via HMAC-SHA256 e criptografia de confidencialidade via AES-GCM/TLS 1.3. Nenhuma certificação ISA/IEC 62443 é declarada sem evidências reais.`
    : `Este relatório consolida o estado real do projeto ${state.farmName} (${state.projectCode}), preparado para o ${state.meetingContext}. A etapa atual é "${state.projectStage}" e a aprovação e execução da PoC permanecem pendentes. Até o momento há ${metrics.discoveryAnswered}/${metrics.discoveryTotal} questões de Discovery Tech respondidas (${metrics.discoveryValidated} validadas, ${metrics.discoveryTotalLinks} vínculos RF/RNF/RN/Riscos/CT), ${metrics.totalAssets} ativo(s), ${metrics.totalRisks} risco(s) e ${metrics.totalRequirements} requisito(s) de engenharia cadastrados.`;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.6);
  doc.setTextColor(...SLATE_TEXT);
  const splitSummary = doc.splitTextToSize(summaryText, 182);
  doc.text(splitSummary, 14, y);
  y += splitSummary.length * 4.2 + 6;

  // ========================
  // 2. INVENTÁRIO DE ATIVOS
  // ========================
  y = drawSectionHeading(doc, y, '2', `Inventário de Ativos IoT (${state.assets.length})`);

  if (state.assets.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED_TEXT);
    doc.text('Pendente de levantamento — nenhum ativo real cadastrado até o momento.', 14, y + 2);
    y += 10;
  } else {
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [['ID', 'Ativo', 'Camada', 'Protocolo', 'Localização', 'Criticidade', 'Status']],
      body: state.assets.map((a) => [
        a.id,
        a.name,
        a.layer,
        a.protocol,
        a.location,
        a.criticality,
        a.status,
      ]),
      styles: {
        fontSize: 7.3,
        cellPadding: 2.1,
        textColor: SLATE_TEXT,
        lineColor: BORDER_LIGHT,
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: NAVY_SURFACE,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
    y = getLastAutoTableY(doc, y + 24) + 10;
  }

  // ========================
  // 3. MATRIZ DE RISCOS 5x5
  // ========================
  if (y > pageHeight - 95) {
    doc.addPage();
    y = 22;
  }

  y = drawSectionHeading(doc, y, '3', 'Matriz de Riscos 5×5 (Probabilidade × Impacto)');

  const gridStartX = 30;
  const gridStartY = y + 4;
  const cellW = 19;
  const cellH = 11.2;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...NAVY_DARK);
  doc.text('Probabilidade', 14, gridStartY - 1);

  for (let rowIdx = 0; rowIdx < 5; rowIdx++) {
    const prob = 5 - rowIdx;
    const cy = gridStartY + rowIdx * cellH;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(...MUTED_TEXT);
    doc.text(`P${prob}`, gridStartX - 6, cy + cellH / 2 + 1.2, { align: 'right' });

    for (let colIdx = 0; colIdx < 5; colIdx++) {
      const impact = colIdx + 1;
      const cx = gridStartX + colIdx * cellW;
      const level = getRiskLevel(prob, impact);
      const colors = getRiskLevelColors(level);
      const count = state.risks.filter(
        (r) => r.probability === prob && r.impact === impact
      ).length;

      doc.setFillColor(...colors.pdfRgb);
      doc.setDrawColor(255, 255, 255);
      doc.setLineWidth(0.5);
      doc.rect(cx, cy, cellW, cellH, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(count > 0 ? 8.8 : 7);
      doc.setTextColor(255, 255, 255);
      doc.text(count > 0 ? `${count} (${prob * impact})` : `${prob * impact}`, cx + cellW / 2, cy + cellH / 2 + 1.5, {
        align: 'center',
      });
    }
  }

  for (let colIdx = 0; colIdx < 5; colIdx++) {
    const impact = colIdx + 1;
    const cx = gridStartX + colIdx * cellW + cellW / 2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(...MUTED_TEXT);
    doc.text(`I${impact}`, cx, gridStartY + 5 * cellH + 4.5, { align: 'center' });
  }

  const legendX = 132;
  let legendY = gridStartY + 2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.3);
  doc.setTextColor(...NAVY_DARK);
  doc.text('Semáforo de Criticidade', legendX, legendY);
  legendY += 5.5;

  (
    [
      { level: 'Crítico', range: 'Score 15–25', colorName: 'Vermelho', rgb: [220, 38, 38] as [number, number, number] },
      { level: 'Alto', range: 'Score 10–14', colorName: 'Âmbar', rgb: [217, 119, 6] as [number, number, number] },
      { level: 'Médio', range: 'Score 5–9', colorName: 'Ciano', rgb: [8, 145, 178] as [number, number, number] },
      { level: 'Baixo', range: 'Score 1–4', colorName: 'Verde', rgb: [5, 150, 105] as [number, number, number] },
    ] as const
  ).forEach((item) => {
    const count = state.risks.filter(
      (r) => getRiskLevel(r.probability, r.impact) === item.level
    ).length;
    doc.setFillColor(...item.rgb);
    doc.roundedRect(legendX, legendY - 3.2, 4.5, 4.5, 0.8, 0.8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...SLATE_TEXT);
    doc.text(`${item.level} (${item.colorName})`, legendX + 7, legendY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.3);
    doc.setTextColor(...MUTED_TEXT);
    doc.text(`${item.range} · ${count} risco(s)`, legendX + 7, legendY + 3.8);
    legendY += 11.2;
  });

  y = gridStartY + 5 * cellH + 12;

  if (state.risks.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [['ID', 'Risco / Cenário', 'Ativo', 'Vetor de Ameaça', 'P×I', 'Nível', 'Status']],
      body: state.risks.map((r) => [
        r.id,
        r.title,
        r.assetName,
        r.threatVector,
        `${r.probability}×${r.impact} (${r.probability * r.impact})`,
        getRiskLevel(r.probability, r.impact),
        r.status,
      ]),
      styles: { fontSize: 7.2, cellPadding: 2, textColor: SLATE_TEXT, lineColor: BORDER_LIGHT, lineWidth: 0.2 },
      headStyles: { fillColor: NAVY_SURFACE, textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
    y = getLastAutoTableY(doc, y + 28) + 10;
  } else {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.2);
    doc.setTextColor(...MUTED_TEXT);
    doc.text('Nenhum risco real cadastrado ainda — aguardando levantamento do Discovery Tech.', 14, y + 2);
    y += 10;
  }

  // ========================
  // 4. CONTROLES E REQUISITOS
  // ========================
  y = drawSectionHeading(doc, y, '4', 'Controles Recomendados e Requisitos de Engenharia');

  if (state.requirements.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.2);
    doc.setTextColor(...MUTED_TEXT);
    doc.text(
      'Requisitos técnicos pendentes de definição e validação. Conformidade ISA/IEC 62443 somente será declarada mediante evidência vinculada.',
      14,
      y + 2
    );
    y += 10;
  } else {
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [['Código', 'Controle / Requisito', 'Categoria', 'Norma / Ref.', 'Evid.', 'Status']],
      body: state.requirements.map((req) => [
        req.code,
        req.title,
        req.category,
        req.standardRef,
        String(req.evidences.length),
        req.status,
      ]),
      styles: { fontSize: 7.2, cellPadding: 2, textColor: SLATE_TEXT, lineColor: BORDER_LIGHT, lineWidth: 0.2 },
      headStyles: { fillColor: NAVY_SURFACE, textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
    y = getLastAutoTableY(doc, y + 26) + 10;
  }

  // ========================
  // 5. RESPONSÁVEIS, PRAZOS E STATUS (ETAPAS + MITIGAÇÕES)
  // ========================
  y = drawSectionHeading(doc, y, '5', 'Responsáveis, Prazos e Status (Etapas do Projeto e Mitigações)');

  const actionRows: string[][] = [
    ...state.pocPhases.map((p) => [
      `Etapa ${p.order}`,
      p.name,
      p.owner || 'Pendente',
      p.dueDate ? formatDateBR(p.dueDate) : 'Pendente',
      `${p.status} (${p.progress}%)`,
    ]),
    ...state.risks.map((r) => [
      `Mitigação ${r.id}`,
      r.mitigationPlan,
      r.owner || 'Pendente',
      r.dueDate ? formatDateBR(r.dueDate) : 'Pendente',
      r.status,
    ]),
  ];

  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    head: [['Origem', 'Ação / Entrega', 'Responsável', 'Prazo', 'Status']],
    body: actionRows,
    styles: { fontSize: 7.2, cellPadding: 2, textColor: SLATE_TEXT, lineColor: BORDER_LIGHT, lineWidth: 0.2 },
    headStyles: { fillColor: NAVY_SURFACE, textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  applyPaginationFooter(doc, state);

  const fileName = `NetDefesa-Agro-Lab-Relatorio-Executivo-${state.mode}-${dateStamp}.pdf`;
  doc.save(fileName);
  return fileName;
}

/**
 * Relatório PDF específico do módulo Discovery Tech (Item 9).
 */
export async function exportDiscoveryPdfReport(state: AppState): Promise<string> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const logoDataUrl = await loadTrimmedLogoDataUrl();
  const now = new Date();
  const emissionDateTime = formatDateTimeBR(now.toISOString());
  const dateStamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;

  drawInstitutionalHeader(
    doc,
    logoDataUrl,
    state,
    'Relatório de Discovery Tech e Levantamento de Requisitos',
    emissionDateTime
  );

  let y = 50;
  const total = state.discoveryItems.length;
  const answered = state.discoveryItems.filter((d) => d.answer.trim().length > 0).length;
  const validated = state.discoveryItems.filter((d) => d.validationStatus === 'Validado').length;
  const totalLinks = state.discoveryItems.reduce((sum, d) => sum + d.links.length, 0);

  // Bloco de contexto
  doc.setFillColor(240, 253, 250);
  doc.setDrawColor(...CYAN);
  doc.setLineWidth(0.35);
  doc.roundedRect(14, y, 182, 16, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...NAVY_DARK);
  doc.text(`Contexto: ${state.meetingContext}`, 18, y + 5.2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...SLATE_TEXT);
  doc.text(
    `Etapa atual: ${state.projectStage}  |  Status PoC: ${state.pocApprovalStatus}`,
    18,
    y + 9.6
  );
  doc.text(
    `Resumo Discovery: ${total} registro(s) · ${answered} respondido(s) · ${validated} validado(s) · ${totalLinks} vínculo(s) RF/RNF/RN/Riscos/CT`,
    18,
    y + 13.6
  );

  y += 22;

  // 1. Levantamento Discovery Tech
  y = drawSectionHeading(doc, y, '1', 'Registros do Levantamento Discovery Tech');

  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    head: [['ID', 'Domínio', 'Pergunta / Resposta', 'Fonte & Responsável', 'Prior.', 'Data', 'Status']],
    body: state.discoveryItems.map((item) => [
      item.id,
      item.domain,
      `P: ${item.question}\nR: ${item.answer.trim() ? item.answer : '[Pendente de definição]'}`,
      `${item.source}\nResp.: ${item.owner}`,
      item.priority,
      item.date ? formatDateBR(item.date) : '—',
      item.validationStatus,
    ]),
    styles: {
      fontSize: 7.2,
      cellPadding: 2.2,
      textColor: SLATE_TEXT,
      lineColor: BORDER_LIGHT,
      lineWidth: 0.2,
      overflow: 'linebreak',
    },
    headStyles: { fillColor: NAVY_SURFACE, textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 16, fontStyle: 'bold' },
      1: { cellWidth: 23 },
      2: { cellWidth: 68 },
      3: { cellWidth: 32 },
      4: { cellWidth: 13, halign: 'center' },
      5: { cellWidth: 15, halign: 'center' },
      6: { cellWidth: 15, halign: 'center' },
    },
  });

  y = getLastAutoTableY(doc, y + 40) + 10;

  // 2. Matriz de Rastreabilidade (RF / RNF / RN / Riscos / Casos de Teste)
  y = drawSectionHeading(
    doc,
    y,
    '2',
    'Rastreabilidade de Vínculos (RF, RNF, RN, Riscos e Casos de Teste)'
  );

  const linkRows = state.discoveryItems.flatMap((item) =>
    item.links.map((lnk) => [
      item.id,
      item.domain,
      lnk.type,
      lnk.code,
      lnk.summary,
      item.validationStatus,
    ])
  );

  if (linkRows.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.2);
    doc.setTextColor(...MUTED_TEXT);
    doc.text('Nenhum vínculo estruturado registrado até o momento.', 14, y + 2);
  } else {
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [['Discovery', 'Domínio', 'Tipo', 'Código', 'Descrição do Vínculo', 'Status']],
      body: linkRows,
      styles: { fontSize: 7.3, cellPadding: 2.1, textColor: SLATE_TEXT, lineColor: BORDER_LIGHT, lineWidth: 0.2 },
      headStyles: { fillColor: NAVY_SURFACE, textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { cellWidth: 18, fontStyle: 'bold' },
        1: { cellWidth: 26 },
        2: { cellWidth: 22, fontStyle: 'bold' },
        3: { cellWidth: 22, fontStyle: 'bold' },
        5: { cellWidth: 18, halign: 'center' },
      },
    });
  }

  applyPaginationFooter(doc, state);

  const fileName = `NetDefesa-Discovery-Tech-${state.mode}-${dateStamp}.pdf`;
  doc.save(fileName);
  return fileName;
}
