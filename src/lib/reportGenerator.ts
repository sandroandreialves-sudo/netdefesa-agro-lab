import type { AppState } from '../types/domain';
import { computeExecutiveMetrics, MODE_LABELS } from './storage';
import { formatDateBR, formatDateTimeBR, formatPercent, getRiskLevel } from './utils';

export function generateConsolidatedMarkdown(state: AppState): string {
  const m = computeExecutiveMetrics(state);
  const nowStr = formatDateTimeBR(new Date().toISOString());
  const latestRun = state.labRuns[0];
  const isDemo = state.mode === 'demo';

  const riskCounts = { Crítico: 0, Alto: 0, Médio: 0, Baixo: 0 };
  for (const r of state.risks) {
    riskCounts[getRiskLevel(r.probability, r.impact)] += 1;
  }

  const lines: string[] = [
    `# Relatório Consolidado — NetDefesa Agro Lab`,
    ``,
    `- **Modo de Operação:** ${MODE_LABELS[state.mode]}`,
    `- **Projeto / Código:** \`${state.projectCode}\``,
    `- **Contexto:** ${state.meetingContext}`,
    `- **Etapa Atual:** ${state.projectStage}`,
    `- **Status da PoC:** ${state.pocApprovalStatus}`,
    `- **Emitido em:** ${nowStr}`,
    `- **Rigor Criptográfico e Normativo:** HMAC-SHA256 provê integridade e autenticidade (não confidencialidade, provida separadamente por AES-GCM/TLS 1.3/IPSec). Conformidade ISA/IEC 62443 não é declarada sem evidências técnicas vinculadas.`,
    isDemo
      ? `- **Aviso de Simulação:** *Modo Demonstração ativo — indicadores, responsáveis, riscos, prazos e resultados abaixo são fictícios/simulados.*`
      : `- **Isolamento de Dados:** *Modo Projeto Real (Newon/CEDRA) ativo — zero dados fictícios ou misturados com a base demonstrativa.*`,
    ``,
    `---`,
    ``,
    `## 1. Resumo Executivo`,
    ``,
    `| Indicador | Valor Atual | Contexto / Origem |`,
    `| :--- | :---: | :--- |`,
    `| Postura Cibernética | **${m.cyberPostureScore !== null ? `${m.cyberPostureScore}/100` : 'Pendente de definição'}** | ${isDemo ? 'Calculado sobre base fictícia' : 'Derivado de requisitos e riscos reais'} |`,
    `| Entrega / Enlace Satelital | **${m.satAvailabilityPct !== null ? formatPercent(m.satAvailabilityPct) : 'Pendente de medição'}** | ${m.latestLabOrigin ?? 'Sem rodada registrada'} |`,
    `| Integridade HMAC-SHA256 | **${m.hmacIntegrityPct !== null ? formatPercent(m.hmacIntegrityPct) : 'Pendente de medição'}** | Integridade/autenticidade (distinta de confidencialidade) |`,
    `| Riscos Críticos Abertos | **${m.totalRisks > 0 ? m.criticalRisksOpen : 'Pendente'}** | ${m.totalRisks} cadastrados · ${m.mitigatedRisks} mitigados |`,
    `| Discovery Tech | **${m.discoveryAnswered}/${m.discoveryTotal} respondidas** | ${m.discoveryValidated} validadas · ${m.discoveryTotalLinks} vínculos RF/RNF/RN/Riscos/CT |`,
    `| Progresso Consolidado das Etapas | **${m.pocOverallProgress}%** | ${state.pocApprovalStatus} |`,
    ``,
    `## 2. Discovery Tech (${state.discoveryItems.length} registros)`,
    ``,
    `| ID | Domínio | Pergunta | Resposta | Responsável | Prioridade | Status |`,
    `| :--- | :--- | :--- | :--- | :--- | :---: | :---: |`,
    ...state.discoveryItems.map(
      (d) =>
        `| ${d.id} | ${d.domain} | ${d.question.replace(/\|/g, '/')} | ${(d.answer.trim() || 'Pendente de definição').replace(/\|/g, '/')} | ${d.owner} | ${d.priority} | ${d.validationStatus} |`
    ),
    ``,
    `## 3. Inventário de Ativos IoT (${state.assets.length})`,
    ``,
    ...(state.assets.length === 0
      ? [`*Pendente de levantamento — nenhum ativo cadastrado até o momento.*`, ``]
      : [
          `| ID | Ativo | Camada | Protocolo | Localização | Criticidade | Status |`,
          `| :--- | :--- | :--- | :--- | :--- | :---: | :---: |`,
          ...state.assets.map(
            (a) =>
              `| ${a.id} | ${a.name} | ${a.layer} | ${a.protocol} | ${a.location} | ${a.criticality} | ${a.status} |`
          ),
          ``,
        ]),
    `## 4. Matriz de Riscos 5×5 (${state.risks.length})`,
    ``,
    ...(state.risks.length === 0
      ? [`*Pendente de levantamento — nenhum risco cadastrado até o momento.*`, ``]
      : [
          `Distribuição: **Crítico: ${riskCounts.Crítico}** · **Alto: ${riskCounts.Alto}** · **Médio: ${riskCounts.Médio}** · **Baixo: ${riskCounts.Baixo}**.`,
          ``,
          `| ID | Risco | Vetor de Ameaça | P×I | Nível | Responsável | Prazo | Status |`,
          `| :--- | :--- | :--- | :---: | :---: | :--- | :---: | :---: |`,
          ...state.risks.map((r) => {
            const score = r.probability * r.impact;
            const level = getRiskLevel(r.probability, r.impact);
            return `| ${r.id} | ${r.title} | ${r.threatVector} | ${r.probability}×${r.impact} (${score}) | ${level} | ${r.owner} | ${r.dueDate ? formatDateBR(r.dueDate) : 'Pendente'} | ${r.status} |`;
          }),
          ``,
        ]),
    `## 5. Requisitos de Engenharia e Evidências (${state.requirements.length})`,
    ``,
    ...(state.requirements.length === 0
      ? [`*Pendente de definição — nenhum requisito técnico cadastrado ainda.*`, ``]
      : [
          `| Código | Requisito | Categoria | Referência | Status | Evidências |`,
          `| :--- | :--- | :--- | :--- | :---: | :---: |`,
          ...state.requirements.map(
            (req) =>
              `| ${req.code} | ${req.title} | ${req.category} | ${req.standardRef} | ${req.status} | ${req.evidences.length} |`
          ),
          ``,
        ]),
    `## 6. Etapas do Projeto e PoC`,
    ``,
    `| Etapa | Responsável | Prazo | Progresso | Status | Notas Técnicas |`,
    `| :--- | :--- | :---: | :---: | :---: | :--- |`,
    ...state.pocPhases.map(
      (p) =>
        `| ${p.name} | ${p.owner} | ${p.dueDate ? formatDateBR(p.dueDate) : 'Pendente'} | ${p.progress}% | ${p.status} | ${p.technicalNotes.replace(/\|/g, '/')} |`
    ),
    ``,
  ];

  if (latestRun) {
    lines.push(`## 7. Último Comparativo do Laboratório IoT (Origem: ${latestRun.origin})`);
    lines.push(``);
    lines.push(
      `- **Registro:** \`${latestRun.id}\` em ${formatDateTimeBR(latestRun.executedAt)}`
    );
    lines.push(
      `- **Referência vs. Protegida:** Latência ${latestRun.baselineMetrics.avgLatencyMs} ms vs. ${latestRun.netdefesaMetrics.avgLatencyMs} ms | Bytes/pacote ${latestRun.baselineMetrics.avgBytesPerPacket} B vs. ${latestRun.netdefesaMetrics.avgBytesPerPacket} B | Mensagens entregues ${latestRun.baselineMetrics.messagesDelivered}/${latestRun.baselineMetrics.messagesSent} vs. ${latestRun.netdefesaMetrics.messagesDelivered}/${latestRun.netdefesaMetrics.messagesSent} | Integridade ${formatPercent(latestRun.baselineMetrics.integrityPct)} vs. ${formatPercent(latestRun.netdefesaMetrics.integrityPct)}`
    );
    lines.push(``);
  }

  return lines.join('\n');
}
