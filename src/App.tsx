import * as React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  DatabaseBackup,
  Download,
  FlaskConical,
  GitBranch,
  Layers,
  LayoutDashboard,
  Menu,
  Milestone,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import type {
  AppState,
  Asset,
  DiscoveryDomain,
  DiscoveryItem,
  DiscoveryLink,
  DiscoveryValidationStatus,
  EngineeringRequirement,
  EvidenceItem,
  LabRun,
  ModuleId,
  OperationMode,
  PocPhase,
  RequirementCategory,
  RequirementStatus,
  RiskItem,
  RiskStatus,
} from './types/domain';
import {
  exportModeBackupJson,
  loadActiveMode,
  loadAppStateForMode,
  MODE_LABELS,
  parseAndValidateBackupJson,
  resetModeState,
  saveActiveMode,
  saveAppStateForMode,
} from './lib/storage';
import { exportDiscoveryPdfReport, exportExecutivePdfReport } from './lib/pdfExport';
import { exportRequirementsCsv, exportRequirementsJson } from './lib/exportUtils';
import { BrandLogo } from './components/ui/BrandLogo';
import { Button, Dialog } from './components/ui/primitives';
import { DashboardModule } from './components/modules/DashboardModule';
import { DiscoveryTechModule } from './components/modules/DiscoveryTechModule';
import { ArchitectureModule } from './components/modules/ArchitectureModule';
import { IotLabModule } from './components/modules/IotLabModule';
import { InventoryRiskModule } from './components/modules/InventoryRiskModule';
import { RequirementsModule } from './components/modules/RequirementsModule';
import { PocReportsModule } from './components/modules/PocReportsModule';

const NAV_ITEMS: Array<{
  id: ModuleId;
  label: string;
  shortTitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'dashboard',
    label: 'Dashboard Executivo',
    shortTitle: 'Dashboard',
    icon: LayoutDashboard,
  },
  {
    id: 'discovery',
    label: 'Discovery Tech',
    shortTitle: 'Discovery Tech',
    icon: Compass,
  },
  {
    id: 'architecture',
    label: 'Arquitetura Interativa',
    shortTitle: 'Arquitetura',
    icon: GitBranch,
  },
  {
    id: 'lab',
    label: 'Laboratório IoT',
    shortTitle: 'Laboratório IoT',
    icon: FlaskConical,
  },
  {
    id: 'inventory',
    label: 'Ativos e Matriz 5×5',
    shortTitle: 'Ativos e Riscos',
    icon: Layers,
  },
  {
    id: 'requirements',
    label: 'Requisitos e Evidências',
    shortTitle: 'Requisitos',
    icon: ClipboardCheck,
  },
  {
    id: 'poc',
    label: 'Etapas, PoC e Relatórios',
    shortTitle: 'PoC e Relatórios',
    icon: Milestone,
  },
];

function mapDomainToRequirementCategory(domain: DiscoveryDomain): RequirementCategory {
  switch (domain) {
    case 'Criptografia':
      return 'Criptografia';
    case 'Comunicação Satelital':
      return 'Resiliência Satelital';
    case 'Responsabilidades':
      return 'Identidade e Acesso';
    case 'KPIs':
    case 'Entregáveis':
      return 'Integridade e Auditoria';
    default:
      return 'Monitoramento SOC';
  }
}

export default function App() {
  const [activeMode, setActiveMode] = React.useState<OperationMode>(() => loadActiveMode());
  const [state, setState] = React.useState<AppState>(() =>
    loadAppStateForMode(loadActiveMode())
  );
  const [activeModule, setActiveModule] = React.useState<ModuleId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const [restoreDialogOpen, setRestoreDialogOpen] = React.useState(false);
  const [backupDialogOpen, setBackupDialogOpen] = React.useState(false);
  const [backupStatus, setBackupStatus] = React.useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const [globalToast, setGlobalToast] = React.useState<string | null>(null);

  const notify = React.useCallback((msg: string) => {
    setGlobalToast(msg);
    window.setTimeout(() => setGlobalToast(null), 5000);
  }, []);

  React.useEffect(() => {
    saveActiveMode(activeMode);
  }, [activeMode]);

  React.useEffect(() => {
    if (state.mode === activeMode) {
      saveAppStateForMode(activeMode, state);
    }
  }, [activeMode, state]);

  const handleSwitchMode = (nextMode: OperationMode) => {
    if (nextMode === activeMode) return;
    // Garante persistência imediata do modo atual antes de carregar o outro modo isolado
    if (state.mode === activeMode) {
      saveAppStateForMode(activeMode, state);
    }
    const nextState = loadAppStateForMode(nextMode);
    setActiveMode(nextMode);
    setState(nextState);
    setBackupStatus(null);
    setMobileMenuOpen(false);
    notify(`Modo alternado para: ${MODE_LABELS[nextMode]}. Dados mantidos isolados.`);
  };

  const updateState = React.useCallback((updater: (prev: AppState) => AppState) => {
    setState((prev) => ({
      ...updater(prev),
      lastUpdated: new Date().toISOString(),
    }));
  }, []);

  const handleNavigate = (moduleId: ModuleId) => {
    setActiveModule(moduleId);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmResetMode = () => {
    const fresh = resetModeState(activeMode);
    setState(fresh);
    setRestoreDialogOpen(false);
    notify(
      activeMode === 'demo'
        ? 'Base demonstrativa da Fazenda Experimental Cerrado Digital restaurada.'
        : 'Base do Projeto Real — Newon/CEDRA reiniciada no estado pendente (sem dados fictícios).'
    );
  };

  const handleExportPdf = async () => {
    try {
      const fileName = await exportExecutivePdfReport(state);
      notify(`Relatório executivo PDF gerado localmente: ${fileName}`);
    } catch {
      notify('Não foi possível gerar o PDF neste navegador. Tente novamente.');
    }
  };

  const handleExportDiscoveryPdf = async () => {
    try {
      const fileName = await exportDiscoveryPdfReport(state);
      notify(`Relatório de Discovery Tech em PDF gerado: ${fileName}`);
    } catch {
      notify('Não foi possível gerar o PDF de Discovery Tech. Tente novamente.');
    }
  };

  const handleExportRequirementsCsv = () => {
    const fileName = exportRequirementsCsv(state);
    notify(`Requisitos exportados em CSV: ${fileName}`);
  };

  const handleExportRequirementsJson = () => {
    const fileName = exportRequirementsJson(state);
    notify(`Requisitos exportados em JSON: ${fileName}`);
  };

  const handleExportBackup = () => {
    const fileName = exportModeBackupJson(state);
    setBackupStatus({
      type: 'success',
      message: `Backup exportado com sucesso (${MODE_LABELS[activeMode]}): ${fileName}`,
    });
  };

  const handleImportBackupFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result ?? '');
      const result = parseAndValidateBackupJson(raw, activeMode);
      if (!result.ok) {
        setBackupStatus({ type: 'error', message: result.error });
      } else {
        setState(result.state);
        saveAppStateForMode(activeMode, result.state);
        setBackupStatus({
          type: 'success',
          message: `Backup restaurado com sucesso para o modo "${MODE_LABELS[activeMode]}".`,
        });
        notify(`Backup importado com sucesso no modo ${MODE_LABELS[activeMode]}.`);
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };
    reader.onerror = () => {
      setBackupStatus({
        type: 'error',
        message: 'Erro ao ler o arquivo selecionado.',
      });
    };
    reader.readAsText(file, 'utf-8');
  };

  // ======================== HANDLERS DE DOMÍNIO ========================

  const handleAddLabRun = (run: LabRun) => {
    updateState((prev) => {
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

      const newEvent = {
        id: `EVT-${Date.now().toString().slice(-4)}`,
        timestamp: timeStr,
        asset: `Laboratório IoT (${run.origin})`,
        eventType:
          run.origin === 'Simulado'
            ? `Ensaio ${run.id}: Ref. ${run.baselineMetrics.avgBytesPerPacket}B/${run.baselineMetrics.avgLatencyMs}ms vs. Prot. ${run.netdefesaMetrics.avgBytesPerPacket}B/${run.netdefesaMetrics.avgLatencyMs}ms`
            : `Registro ${run.id} (${run.origin}): Integridade ${run.netdefesaMetrics.integrityPct.toFixed(1)}%, Entrega ${run.netdefesaMetrics.messagesDelivered}/${run.netdefesaMetrics.messagesSent}`,
        severity: (run.origin === 'Simulado' ? 'Informativa' : 'Média') as
          | 'Crítica'
          | 'Alta'
          | 'Média'
          | 'Informativa',
        actionTaken: run.notes || `Origem registrada: ${run.origin}`,
        simulated: run.origin === 'Simulado',
      };

      return {
        ...prev,
        labRuns: [run, ...prev.labRuns].slice(0, 20),
        socEvents: [newEvent, ...prev.socEvents].slice(0, 12),
      };
    });
  };

  const handleClearLabHistory = () => {
    updateState((prev) => ({ ...prev, labRuns: [] }));
  };

  const handleSaveAsset = (asset: Asset, isEdit: boolean) => {
    updateState((prev) => ({
      ...prev,
      assets: isEdit
        ? prev.assets.map((a) => (a.id === asset.id ? asset : a))
        : [asset, ...prev.assets],
    }));
  };

  const handleDeleteAsset = (id: string) => {
    updateState((prev) => ({
      ...prev,
      assets: prev.assets.filter((a) => a.id !== id),
    }));
  };

  const handleSaveRisk = (risk: RiskItem, isEdit: boolean) => {
    updateState((prev) => ({
      ...prev,
      risks: isEdit
        ? prev.risks.map((r) => (r.id === risk.id ? risk : r))
        : [risk, ...prev.risks],
    }));
  };

  const handleDeleteRisk = (id: string) => {
    updateState((prev) => ({
      ...prev,
      risks: prev.risks.filter((r) => r.id !== id),
    }));
  };

  const handleChangeRiskStatus = (id: string, status: RiskStatus) => {
    updateState((prev) => ({
      ...prev,
      risks: prev.risks.map((r) => (r.id === id ? { ...r, status } : r)),
    }));
  };

  const handleAddRequirement = (req: EngineeringRequirement) => {
    updateState((prev) => ({
      ...prev,
      requirements: [req, ...prev.requirements],
    }));
  };

  const handleChangeRequirementStatus = (id: string, status: RequirementStatus) => {
    updateState((prev) => ({
      ...prev,
      requirements: prev.requirements.map((r) =>
        r.id === id ? { ...r, status } : r
      ),
    }));
  };

  const handleAddEvidence = (reqId: string, evidence: EvidenceItem) => {
    updateState((prev) => ({
      ...prev,
      requirements: prev.requirements.map((r) =>
        r.id === reqId ? { ...r, evidences: [evidence, ...r.evidences] } : r
      ),
    }));
  };

  const handleDeleteEvidence = (reqId: string, evidenceId: string) => {
    updateState((prev) => ({
      ...prev,
      requirements: prev.requirements.map((r) => {
        if (r.id !== reqId) return r;
        const remaining = r.evidences.filter((e) => e.id !== evidenceId);
        // Se removeu a última evidência de um requisito Conforme, rebaixa para Em Verificação (rigor ISA/IEC 62443)
        const nextStatus: RequirementStatus =
          remaining.length === 0 && r.status === 'Conforme'
            ? 'Em Verificação'
            : r.status;
        return { ...r, evidences: remaining, status: nextStatus };
      }),
    }));
  };

  const handleUpdatePhase = (updated: PocPhase) => {
    updateState((prev) => ({
      ...prev,
      pocPhases: prev.pocPhases.map((p) => (p.id === updated.id ? updated : p)),
    }));
  };

  // Handlers de Discovery Tech
  const handleSaveDiscoveryItem = (item: DiscoveryItem, isEdit: boolean) => {
    updateState((prev) => ({
      ...prev,
      discoveryItems: isEdit
        ? prev.discoveryItems.map((d) => (d.id === item.id ? item : d))
        : [item, ...prev.discoveryItems],
    }));
  };

  const handleDeleteDiscoveryItem = (id: string) => {
    updateState((prev) => ({
      ...prev,
      discoveryItems: prev.discoveryItems.filter((d) => d.id !== id),
    }));
  };

  const handleChangeDiscoveryValidation = (
    id: string,
    status: DiscoveryValidationStatus
  ) => {
    updateState((prev) => ({
      ...prev,
      discoveryItems: prev.discoveryItems.map((d) =>
        d.id === id ? { ...d, validationStatus: status } : d
      ),
    }));
  };

  const handleAddDiscoveryLink = (itemId: string, link: DiscoveryLink) => {
    updateState((prev) => ({
      ...prev,
      discoveryItems: prev.discoveryItems.map((d) =>
        d.id === itemId ? { ...d, links: [...d.links, link] } : d
      ),
    }));
  };

  const handleRemoveDiscoveryLink = (itemId: string, linkId: string) => {
    updateState((prev) => ({
      ...prev,
      discoveryItems: prev.discoveryItems.map((d) =>
        d.id === itemId
          ? { ...d, links: d.links.filter((l) => l.id !== linkId) }
          : d
      ),
    }));
  };

  const handlePromoteLinkToRequirement = (
    item: DiscoveryItem,
    link: DiscoveryLink
  ) => {
    updateState((prev) => {
      const exists = prev.requirements.some((r) => r.code === link.code);
      if (exists) return prev;
      const newReq: EngineeringRequirement = {
        id: `REQ-${Date.now().toString().slice(-4)}`,
        code: link.code,
        title: `[${link.type}] ${link.summary}`,
        category: mapDomainToRequirementCategory(item.domain),
        standardRef: `Origem Discovery ${item.id} (${item.domain})`,
        acceptanceCriteria: item.answer.trim()
          ? `Baseado na resposta Discovery (${item.id}): ${item.answer.trim()}`
          : 'Pendente de definição de critério objetivo e evidência técnica.',
        owner: item.owner || 'Pendente de definição',
        status: 'Pendente',
        evidences: [],
      };
      return {
        ...prev,
        requirements: [newReq, ...prev.requirements],
      };
    });
  };

  const handlePromoteLinkToRisk = (item: DiscoveryItem, link: DiscoveryLink) => {
    updateState((prev) => {
      const newRisk: RiskItem = {
        id: link.code.startsWith('RSK')
          ? link.code
          : `RSK-${String(prev.risks.length + 1).padStart(3, '0')}`,
        title: link.summary,
        assetName: `Origem Discovery ${item.id} (${item.domain})`,
        layer:
          item.domain === 'Comunicação Satelital'
            ? 'Conectividade / Satélite'
            : item.domain === 'Infraestrutura'
              ? 'Borda / Gateway'
              : 'Campo / Sensor',
        threatVector: item.question,
        probability: item.priority === 'Crítica' ? 4 : 3,
        impact: item.priority === 'Crítica' ? 5 : 4,
        mitigationPlan: item.answer.trim()
          ? item.answer.trim()
          : 'Pendente de definição no plano de mitigação.',
        owner: item.owner || 'Pendente de definição',
        dueDate: '',
        status: 'Aberto',
      };
      return {
        ...prev,
        risks: [newRisk, ...prev.risks],
      };
    });
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === activeModule) ?? NAV_ITEMS[0];

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-[#081529] border-r border-[#1b3458] overflow-y-auto">
      <div>
        {/* Identidade da Marca com Logo Oficial */}
        <div className="flex items-center justify-between px-4 h-16 border-b border-[#1b3458]">
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="flex items-center gap-2.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-md min-w-0"
          >
            <BrandLogo className="h-11 w-11 rounded-full" />
            <span className="text-[15px] font-bold tracking-tight text-white whitespace-nowrap truncate">
              NetDefesa Agro Lab
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Fechar menu"
            className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-[#0f223d] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Seletor de Modo Independente (Demonstração vs. Projeto Real Newon/CEDRA) */}
        <div className="p-3 border-b border-[#1b3458] space-y-2">
          <p className="text-[11px] font-semibold text-slate-400 px-1">
            Modo de Operação (Isolado)
          </p>
          <div className="grid grid-cols-1 gap-1.5" role="radiogroup" aria-label="Modo de operação">
            <button
              type="button"
              role="radio"
              aria-checked={activeMode === 'cedra_newon'}
              onClick={() => handleSwitchMode('cedra_newon')}
              className={`w-full text-left rounded-lg border px-2.5 py-2 transition-colors cursor-pointer ${
                activeMode === 'cedra_newon'
                  ? 'border-emerald-400 bg-emerald-500/15 text-white'
                  : 'border-[#1b3458] bg-[#061121] text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="block text-xs font-semibold leading-tight">
                Projeto Real — Newon/CEDRA
              </span>
              <span className="block text-[10px] text-emerald-300/90 mt-0.5">
                Deep Dive 02/12/2026 · Sem dados fictícios
              </span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={activeMode === 'demo'}
              onClick={() => handleSwitchMode('demo')}
              className={`w-full text-left rounded-lg border px-2.5 py-2 transition-colors cursor-pointer ${
                activeMode === 'demo'
                  ? 'border-amber-400 bg-amber-500/15 text-white'
                  : 'border-[#1b3458] bg-[#061121] text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="block text-xs font-semibold leading-tight">
                Demonstração — Cerrado Digital
              </span>
              <span className="block text-[10px] text-amber-300/90 mt-0.5">
                Base ilustrativa · Dados simulados
              </span>
            </button>
          </div>
        </div>

        {/* Navegação dos 7 Módulos */}
        <nav aria-label="Módulos principais" className="p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#0f223d] text-white border border-cyan-400/35'
                    : 'text-slate-300 border border-transparent hover:bg-[#0f223d]/60 hover:text-white'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-emerald-400' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Rodapé da barra lateral */}
      <div className="border-t border-[#1b3458] p-4 space-y-1.5 text-xs text-slate-400">
        <p className="font-medium text-slate-200 leading-snug">
          Deep Dive CEDRA / Newon
        </p>
        <p className="font-mono text-[11px] text-cyan-300">02/12/2026 · 15h às 16h</p>
        <p className="leading-relaxed text-[11px]">
          Etapa atual: Discovery Tech. Aprovação e execução da PoC pendentes.
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#061121] text-slate-100 flex">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:block w-68 shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Sidebar Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Área Principal */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar limpa */}
        <header className="sticky top-0 z-30 h-16 border-b border-[#1b3458] bg-[#061121]/95 backdrop-blur-xs px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir navegação"
              className="lg:hidden rounded-lg border border-[#1b3458] bg-[#0b192e] p-2 text-slate-200 hover:bg-[#0f223d] cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span
                className={`text-xs font-semibold hidden md:inline whitespace-nowrap ${
                  activeMode === 'demo' ? 'text-amber-300' : 'text-emerald-400'
                }`}
              >
                {activeMode === 'demo' ? 'Modo Demonstração' : 'Newon/CEDRA'}
              </span>
              <span className="text-slate-600 hidden md:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-white truncate">{currentNav.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setBackupStatus(null);
                setBackupDialogOpen(true);
              }}
            >
              <DatabaseBackup className="h-3.5 w-3.5" />
              Backup
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRestoreDialogOpen(true)}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {activeMode === 'demo' ? 'Restaurar Demo' : 'Reiniciar Base'}
            </Button>
          </div>
        </header>

        {/* Conteúdo do Módulo Ativo */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {globalToast && activeModule !== 'dashboard' && (
            <div
              role="status"
              className="mb-5 flex items-center gap-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>{globalToast}</span>
            </div>
          )}

          {activeModule === 'dashboard' && (
            <DashboardModule
              state={state}
              onNavigate={handleNavigate}
              onExportPdf={handleExportPdf}
              pdfExportFeedback={globalToast}
            />
          )}

          {activeModule === 'discovery' && (
            <DiscoveryTechModule
              state={state}
              onSaveDiscoveryItem={handleSaveDiscoveryItem}
              onDeleteDiscoveryItem={handleDeleteDiscoveryItem}
              onChangeValidationStatus={handleChangeDiscoveryValidation}
              onAddLink={handleAddDiscoveryLink}
              onRemoveLink={handleRemoveDiscoveryLink}
              onPromoteLinkToRequirement={handlePromoteLinkToRequirement}
              onPromoteLinkToRisk={handlePromoteLinkToRisk}
              onExportDiscoveryPdf={handleExportDiscoveryPdf}
              onExportCsv={handleExportRequirementsCsv}
              onExportJson={handleExportRequirementsJson}
            />
          )}

          {activeModule === 'architecture' && <ArchitectureModule state={state} />}

          {activeModule === 'lab' && (
            <IotLabModule
              state={state}
              onAddLabRun={handleAddLabRun}
              onClearLabHistory={handleClearLabHistory}
            />
          )}

          {activeModule === 'inventory' && (
            <InventoryRiskModule
              state={state}
              onSaveAsset={handleSaveAsset}
              onDeleteAsset={handleDeleteAsset}
              onSaveRisk={handleSaveRisk}
              onDeleteRisk={handleDeleteRisk}
              onChangeRiskStatus={handleChangeRiskStatus}
            />
          )}

          {activeModule === 'requirements' && (
            <RequirementsModule
              state={state}
              onAddRequirement={handleAddRequirement}
              onChangeRequirementStatus={handleChangeRequirementStatus}
              onAddEvidence={handleAddEvidence}
              onDeleteEvidence={handleDeleteEvidence}
              onExportCsv={handleExportRequirementsCsv}
              onExportJson={handleExportRequirementsJson}
            />
          )}

          {activeModule === 'poc' && (
            <PocReportsModule
              state={state}
              onUpdatePhase={handleUpdatePhase}
              onExportPdf={handleExportPdf}
            />
          )}
        </main>
      </div>

      {/* Modal de Backup e Importação com Isolamento Estrito */}
      <Dialog
        open={backupDialogOpen}
        onClose={() => setBackupDialogOpen(false)}
        title="Backup Local e Importação (Isolado por Modo)"
        description={`Modo ativo: ${MODE_LABELS[activeMode]}. Backups do modo Demonstração não podem ser importados no modo Projeto Real (e vice-versa).`}
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-[#1b3458] bg-[#061121] p-4 space-y-2.5">
            <p className="text-sm font-semibold text-white">Exportar Backup do Modo Atual</p>
            <p className="text-xs text-slate-400 leading-relaxed">
              Gera um arquivo JSON contendo todos os registros de Discovery Tech, ativos, riscos,
              requisitos, evidências SHA-256, etapas e ensaios do modo{' '}
              <strong className="text-slate-200">{MODE_LABELS[activeMode]}</strong>.
            </p>
            <Button onClick={handleExportBackup} size="sm">
              <Download className="h-3.5 w-3.5" />
              Exportar Backup (.json)
            </Button>
          </div>

          <div className="rounded-lg border border-[#1b3458] bg-[#061121] p-4 space-y-2.5">
            <p className="text-sm font-semibold text-white">Importar Backup (.json)</p>
            <p className="text-xs text-slate-400 leading-relaxed">
              Restaura registros previamente salvos. A importação valida automaticamente se o
              arquivo pertence ao modo ativo atual para impedir mistura entre dados reais e
              demonstrativos.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportBackupFile}
              className="hidden"
              aria-label="Selecionar arquivo JSON de backup"
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5" />
              Selecionar Arquivo de Backup (.json)
            </Button>
          </div>

          {backupStatus && (
            <div
              role="status"
              className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
                backupStatus.type === 'success'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                  : 'border-rose-500/45 bg-rose-500/10 text-rose-200'
              }`}
            >
              {backupStatus.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <span>{backupStatus.message}</span>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <Button variant="outline" onClick={() => setBackupDialogOpen(false)}>
              Fechar
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Modal de Confirmação para Restaurar / Reiniciar o Modo Ativo */}
      <Dialog
        open={restoreDialogOpen}
        onClose={() => setRestoreDialogOpen(false)}
        title={
          activeMode === 'demo'
            ? 'Restaurar Dados Demonstrativos?'
            : 'Reiniciar Base do Projeto Real (Newon/CEDRA)?'
        }
        description={
          activeMode === 'demo'
            ? 'Restaura exclusivamente o modo Demonstração (Fazenda Experimental Cerrado Digital) sem alterar os dados reais Newon/CEDRA.'
            : 'Reinicia exclusivamente o modo Projeto Real — Newon/CEDRA para o estado inicial pendente (sem dados fictícios). Recomenda-se exportar um backup antes.'
        }
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-300 leading-relaxed">
            {activeMode === 'demo'
              ? 'Ativos, riscos, requisitos, evidências e execuções simuladas voltarão ao estado padrão demonstrativo.'
              : 'Ativos, riscos, requisitos e respostas cadastradas no modo Newon/CEDRA serão reiniciados para o roteiro pendente de Discovery Tech.'}
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setRestoreDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleConfirmResetMode}>
              <RotateCcw className="h-4 w-4" />
              Confirmar
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
