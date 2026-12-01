import type { AppState, BackupEnvelope, OperationMode } from '../types/domain';
import { createCedraNewonState, createDemoState } from '../data/demoData';
import { getRiskLevel } from './utils';

const ACTIVE_MODE_KEY = 'netdefesa_agro_lab_active_mode_v2';
const STORAGE_KEYS: Record<OperationMode, string> = {
  demo: 'netdefesa_agro_lab_state_demo_v2',
  cedra_newon: 'netdefesa_agro_lab_state_cedra_newon_v2',
};

export const MODE_LABELS: Record<OperationMode, string> = {
  demo: 'Demonstração — Fazenda Experimental Cerrado Digital',
  cedra_newon: 'Projeto Real — Newon/CEDRA',
};

export function loadActiveMode(): OperationMode {
  if (typeof window === 'undefined') return 'cedra_newon';
  try {
    const saved = window.localStorage.getItem(ACTIVE_MODE_KEY);
    if (saved === 'demo' || saved === 'cedra_newon') return saved;
  } catch {
    // ignore
  }
  return 'cedra_newon';
}

export function saveActiveMode(mode: OperationMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACTIVE_MODE_KEY, mode);
  } catch {
    // ignore
  }
}

export function createInitialStateForMode(mode: OperationMode): AppState {
  return mode === 'demo' ? createDemoState() : createCedraNewonState();
}

export function loadAppStateForMode(mode: OperationMode): AppState {
  if (typeof window === 'undefined') {
    return createInitialStateForMode(mode);
  }
  const key = STORAGE_KEYS[mode];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      const initial = createInitialStateForMode(mode);
      window.localStorage.setItem(key, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as AppState;
    if (
      !parsed ||
      parsed.mode !== mode ||
      !Array.isArray(parsed.assets) ||
      !Array.isArray(parsed.risks) ||
      !Array.isArray(parsed.requirements) ||
      !Array.isArray(parsed.pocPhases) ||
      !Array.isArray(parsed.discoveryItems)
    ) {
      const initial = createInitialStateForMode(mode);
      window.localStorage.setItem(key, JSON.stringify(initial));
      return initial;
    }
    return parsed;
  } catch {
    return createInitialStateForMode(mode);
  }
}

export function saveAppStateForMode(mode: OperationMode, state: AppState): void {
  if (typeof window === 'undefined') return;
  if (state.mode !== mode) return; // Garantia adicional contra mistura entre modos
  try {
    window.localStorage.setItem(STORAGE_KEYS[mode], JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function resetModeState(mode: OperationMode): AppState {
  const fresh = createInitialStateForMode(mode);
  saveAppStateForMode(mode, fresh);
  return fresh;
}

export function exportModeBackupJson(state: AppState): string {
  const envelope: BackupEnvelope = {
    schemaVersion: 2,
    app: 'netdefesa-agro-lab',
    mode: state.mode,
    modeLabel: MODE_LABELS[state.mode],
    exportedAt: new Date().toISOString(),
    state,
  };
  const json = JSON.stringify(envelope, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const now = new Date();
  const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const fileName = `netdefesa-agro-lab-backup-${state.mode}-${stamp}.json`;
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return fileName;
}

export function parseAndValidateBackupJson(
  rawJson: string,
  expectedMode: OperationMode
): { ok: true; state: AppState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson) as Partial<BackupEnvelope>;
    if (
      !parsed ||
      parsed.app !== 'netdefesa-agro-lab' ||
      parsed.schemaVersion !== 2 ||
      !parsed.state
    ) {
      return {
        ok: false,
        error:
          'Arquivo inválido. Selecione um arquivo de backup JSON gerado pelo NetDefesa Agro Lab.',
      };
    }

    if (parsed.mode !== expectedMode || parsed.state.mode !== expectedMode) {
      const fileModeLabel =
        parsed.mode === 'demo' || parsed.mode === 'cedra_newon'
          ? MODE_LABELS[parsed.mode]
          : 'Desconhecido';
      return {
        ok: false,
        error: `Importação bloqueada para evitar mistura de dados: este backup pertence ao modo "${fileModeLabel}", mas o modo ativo atual é "${MODE_LABELS[expectedMode]}". Alterne para o modo correspondente antes de importar.`,
      };
    }

    const st = parsed.state;
    if (
      !Array.isArray(st.assets) ||
      !Array.isArray(st.risks) ||
      !Array.isArray(st.requirements) ||
      !Array.isArray(st.pocPhases) ||
      !Array.isArray(st.discoveryItems) ||
      !Array.isArray(st.labRuns)
    ) {
      return {
        ok: false,
        error: 'Estrutura interna do backup está incompleta ou corrompida.',
      };
    }

    return { ok: true, state: st };
  } catch {
    return {
      ok: false,
      error: 'Não foi possível ler o arquivo JSON selecionado.',
    };
  }
}

export interface ExecutiveMetrics {
  cyberPostureScore: number | null; // null quando pendente no modo real sem base validada
  satAvailabilityPct: number | null;
  hmacIntegrityPct: number | null;
  latestLabOrigin: string | null;
  criticalRisksOpen: number;
  totalRisks: number;
  mitigatedRisks: number;
  compliancePct: number | null;
  compliantRequirements: number;
  totalRequirements: number;
  totalEvidences: number;
  pocOverallProgress: number;
  totalAssets: number;
  criticalAssets: number;
  discoveryTotal: number;
  discoveryAnswered: number;
  discoveryValidated: number;
  discoveryTotalLinks: number;
}

export function computeExecutiveMetrics(state: AppState): ExecutiveMetrics {
  const totalReqs = state.requirements.length;
  // Rigor ISA/IEC 62443: apenas requisitos com evidência vinculada contam como conformes
  const compliantReqs = state.requirements.filter(
    (r) => r.status === 'Conforme' && r.evidences.length > 0
  ).length;
  const verifyingReqs = state.requirements.filter(
    (r) => r.status === 'Em Verificação'
  ).length;
  const compliancePct =
    totalReqs > 0 ? Number(((compliantReqs / totalReqs) * 100).toFixed(1)) : null;

  const totalRisks = state.risks.length;
  const mitigatedRisks = state.risks.filter((r) => r.status === 'Mitigado').length;
  const inProgressRisks = state.risks.filter((r) => r.status === 'Em Mitigação').length;
  const criticalRisksOpen = state.risks.filter(
    (r) => getRiskLevel(r.probability, r.impact) === 'Crítico' && r.status !== 'Mitigado'
  ).length;

  const pocOverallProgress =
    state.pocPhases.length > 0
      ? Math.round(
          state.pocPhases.reduce((acc, p) => acc + p.progress, 0) / state.pocPhases.length
        )
      : 0;

  const latestRun =
    state.labRuns.find((run) => run.config.profile === 'netdefesa') ?? state.labRuns[0];

  const hmacIntegrityPct = latestRun ? latestRun.netdefesaMetrics.integrityPct : null;
  const satAvailabilityPct = latestRun ? latestRun.netdefesaMetrics.deliveryRatePct : null;
  const latestLabOrigin = latestRun ? latestRun.origin : null;

  // No modo real Newon/CEDRA, sem requisitos nem riscos avaliados, a postura permanece explicitamente pendente (null)
  let cyberPostureScore: number | null = null;
  if (totalReqs > 0 || totalRisks > 0) {
    const reqScore =
      totalReqs > 0 ? ((compliantReqs + verifyingReqs * 0.5) / totalReqs) * 45 : 0;
    const riskScore =
      totalRisks > 0 ? ((mitigatedRisks + inProgressRisks * 0.55) / totalRisks) * 35 : 0;
    const pocScore = (pocOverallProgress / 100) * 20;
    const criticalPenalty = Math.min(18, criticalRisksOpen * 4);
    cyberPostureScore = Math.max(
      5,
      Math.min(100, Math.round(reqScore + riskScore + pocScore - criticalPenalty + (state.mode === 'demo' ? 14 : 0)))
    );
  }

  const totalEvidences = state.requirements.reduce((sum, r) => sum + r.evidences.length, 0);
  const criticalAssets = state.assets.filter((a) => a.criticality === 'Crítica').length;

  const discoveryTotal = state.discoveryItems.length;
  const discoveryAnswered = state.discoveryItems.filter(
    (d) => d.answer.trim().length > 0
  ).length;
  const discoveryValidated = state.discoveryItems.filter(
    (d) => d.validationStatus === 'Validado'
  ).length;
  const discoveryTotalLinks = state.discoveryItems.reduce(
    (sum, d) => sum + d.links.length,
    0
  );

  return {
    cyberPostureScore,
    satAvailabilityPct,
    hmacIntegrityPct,
    latestLabOrigin,
    criticalRisksOpen,
    totalRisks,
    mitigatedRisks,
    compliancePct,
    compliantRequirements: compliantReqs,
    totalRequirements: totalReqs,
    totalEvidences,
    pocOverallProgress,
    totalAssets: state.assets.length,
    criticalAssets,
    discoveryTotal,
    discoveryAnswered,
    discoveryValidated,
    discoveryTotalLinks,
  };
}
