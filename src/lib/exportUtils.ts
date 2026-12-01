import type { AppState } from '../types/domain';
import { MODE_LABELS } from './storage';

function escapeCsvCell(value: string): string {
  const safe = value.replace(/\r?\n/g, ' ').replace(/"/g, '""');
  return `"${safe}"`;
}

function triggerDownload(content: string, mimeType: string, fileName: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function getDateStamp(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export function exportRequirementsCsv(state: AppState): string {
  const header = [
    'Modo',
    'Origem',
    'Tipo',
    'Codigo',
    'Titulo_ou_Resumo',
    'Categoria_ou_Dominio',
    'Referencia_ou_ID_Discovery',
    'Responsavel',
    'Status',
    'Evidencias_Count',
    'Observacao_Conformidade',
  ];

  const rows: string[][] = [];

  for (const req of state.requirements) {
    const hasEvidence = req.evidences.length > 0;
    const obs =
      req.standardRef.includes('62443') && !hasEvidence
        ? 'Sem evidência técnica — conformidade ISA/IEC 62443 não declarada'
        : hasEvidence
          ? `${req.evidences.length} evidência(s) com SHA-256`
          : 'Pendente de evidência técnica';
    rows.push([
      MODE_LABELS[state.mode],
      'Requisitos de Engenharia',
      'Requisito Técnico',
      req.code,
      req.title,
      req.category,
      req.standardRef,
      req.owner,
      req.status,
      String(req.evidences.length),
      obs,
    ]);
  }

  for (const item of state.discoveryItems) {
    for (const link of item.links) {
      rows.push([
        MODE_LABELS[state.mode],
        'Discovery Tech',
        link.type,
        link.code,
        link.summary,
        item.domain,
        `${item.id} (${item.source})`,
        item.owner,
        item.validationStatus,
        '0',
        item.answer.trim() ? `Resposta vinculada (${item.date})` : 'Resposta pendente de definição',
      ]);
    }
  }

  const csvLines = [
    header.map(escapeCsvCell).join(';'),
    ...rows.map((r) => r.map(escapeCsvCell).join(';')),
  ];

  // BOM UTF-8 para abertura correta de acentos no Excel em pt-BR
  const fileName = `netdefesa-requisitos-${state.mode}-${getDateStamp()}.csv`;
  triggerDownload(`\uFEFF${csvLines.join('\n')}`, 'text/csv;charset=utf-8', fileName);
  return fileName;
}

export function exportRequirementsJson(state: AppState): string {
  const payload = {
    app: 'netdefesa-agro-lab',
    mode: state.mode,
    modeLabel: MODE_LABELS[state.mode],
    projectStage: state.projectStage,
    pocApprovalStatus: state.pocApprovalStatus,
    meetingContext: state.meetingContext,
    exportedAt: new Date().toISOString(),
    engineeringRequirements: state.requirements,
    discoveryTraceabilityLinks: state.discoveryItems.flatMap((item) =>
      item.links.map((link) => ({
        discoveryId: item.id,
        domain: item.domain,
        priority: item.priority,
        validationStatus: item.validationStatus,
        owner: item.owner,
        source: item.source,
        date: item.date,
        linkType: link.type,
        code: link.code,
        summary: link.summary,
        question: item.question,
        answer: item.answer || 'Pendente de definição',
      }))
    ),
  };

  const fileName = `netdefesa-requisitos-${state.mode}-${getDateStamp()}.json`;
  triggerDownload(
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8',
    fileName
  );
  return fileName;
}
