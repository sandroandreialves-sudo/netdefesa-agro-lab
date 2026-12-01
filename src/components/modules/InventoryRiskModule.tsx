import * as React from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type {
  AppState,
  Asset,
  AssetLayer,
  AssetStatus,
  CriticalityLevel,
  RiskItem,
  RiskStatus,
} from '../../types/domain';
import { formatDateBR, getRiskLevel, getRiskLevelColors } from '../../lib/utils';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  Input,
  Label,
  Select,
  Textarea,
} from '../ui/primitives';

interface InventoryRiskModuleProps {
  state: AppState;
  onSaveAsset: (asset: Asset, isEdit: boolean) => void;
  onDeleteAsset: (id: string) => void;
  onSaveRisk: (risk: RiskItem, isEdit: boolean) => void;
  onDeleteRisk: (id: string) => void;
  onChangeRiskStatus: (id: string, status: RiskStatus) => void;
}

const LAYERS: AssetLayer[] = [
  'Campo / Sensor',
  'Borda / Gateway',
  'Conectividade / Satélite',
  'Nuvem / SOC',
];

const CRITICALITIES: CriticalityLevel[] = ['Crítica', 'Alta', 'Média', 'Baixa'];
const ASSET_STATUSES: AssetStatus[] = [
  'Operacional',
  'Em Validação',
  'Atenção',
  'Offline Simulado',
];
const RISK_STATUSES: RiskStatus[] = ['Aberto', 'Em Mitigação', 'Mitigado'];

const CRITICALITY_TEXT: Record<CriticalityLevel, string> = {
  Crítica: 'text-rose-400 font-semibold',
  Alta: 'text-amber-400 font-semibold',
  Média: 'text-cyan-300 font-medium',
  Baixa: 'text-emerald-400 font-medium',
};

const RISK_STATUS_TEXT: Record<RiskStatus, string> = {
  Aberto: 'text-rose-400',
  'Em Mitigação': 'text-amber-300',
  Mitigado: 'text-emerald-400',
};

export function InventoryRiskModule({
  state,
  onSaveAsset,
  onDeleteAsset,
  onSaveRisk,
  onDeleteRisk,
  onChangeRiskStatus,
}: InventoryRiskModuleProps) {
  const [activeTab, setActiveTab] = React.useState<'assets' | 'risks'>('assets');

  // Filtros de ativos
  const [assetSearch, setAssetSearch] = React.useState('');
  const [layerFilter, setLayerFilter] = React.useState<string>('Todas');
  const [critFilter, setCritFilter] = React.useState<string>('Todas');

  // Modal de ativo
  const [assetDialogOpen, setAssetDialogOpen] = React.useState(false);
  const [editingAsset, setEditingAsset] = React.useState<Asset | null>(null);
  const [assetForm, setAssetForm] = React.useState<Omit<Asset, 'id'>>({
    name: '',
    layer: 'Campo / Sensor',
    protocol: '',
    location: '',
    firmware: '',
    criticality: 'Alta',
    status: 'Operacional',
    owner: '',
    notes: '',
  });

  // Filtros de riscos e célula selecionada da matriz 5x5
  const [selectedCell, setSelectedCell] = React.useState<{
    prob: number;
    impact: number;
  } | null>(null);
  const [riskStatusFilter, setRiskStatusFilter] = React.useState<string>('Todos');

  // Modal de risco
  const [riskDialogOpen, setRiskDialogOpen] = React.useState(false);
  const [editingRisk, setEditingRisk] = React.useState<RiskItem | null>(null);
  const [riskForm, setRiskForm] = React.useState<Omit<RiskItem, 'id'>>({
    title: '',
    assetName: state.assets[0]?.name ?? '',
    layer: 'Campo / Sensor',
    threatVector: '',
    probability: 3,
    impact: 4,
    mitigationPlan: '',
    owner: '',
    dueDate: '2026-12-20',
    status: 'Aberto',
  });

  const filteredAssets = React.useMemo(() => {
    const q = assetSearch.trim().toLowerCase();
    return state.assets.filter((a) => {
      if (layerFilter !== 'Todas' && a.layer !== layerFilter) return false;
      if (critFilter !== 'Todas' && a.criticality !== critFilter) return false;
      if (!q) return true;
      return (
        a.id.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.protocol.toLowerCase().includes(q) ||
        a.location.toLowerCase().includes(q) ||
        a.owner.toLowerCase().includes(q)
      );
    });
  }, [state.assets, assetSearch, layerFilter, critFilter]);

  const filteredRisks = React.useMemo(() => {
    return state.risks
      .filter((r) => {
        if (
          selectedCell &&
          (r.probability !== selectedCell.prob || r.impact !== selectedCell.impact)
        ) {
          return false;
        }
        if (riskStatusFilter !== 'Todos' && r.status !== riskStatusFilter) return false;
        return true;
      })
      .sort((a, b) => b.probability * b.impact - a.probability * a.impact);
  }, [state.risks, selectedCell, riskStatusFilter]);

  const openNewAssetDialog = () => {
    setEditingAsset(null);
    const isReal = state.mode === 'cedra_newon';
    setAssetForm({
      name: '',
      layer: 'Campo / Sensor',
      protocol: isReal ? '' : 'LoRaWAN 1.0.4 (Confid.: AES-128 | Integ.: HMAC-SHA256)',
      location: isReal ? '' : 'Talhão B — Cerrado Digital (Fictício)',
      firmware: isReal ? '' : 'v2.5.0-nd',
      criticality: 'Alta',
      status: isReal ? 'Em Validação' : 'Operacional',
      owner: isReal ? 'Pendente de definição' : 'Eng. Lucas Mendes (Fictício)',
      notes: '',
    });
    setAssetDialogOpen(true);
  };

  const openEditAssetDialog = (asset: Asset) => {
    setEditingAsset(asset);
    const { id: _id, ...rest } = asset;
    setAssetForm(rest);
    setAssetDialogOpen(true);
  };

  const handleAssetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetForm.name.trim()) return;
    const nextNum = state.assets.length + 1;
    const id = editingAsset
      ? editingAsset.id
      : `ATV-${String(nextNum).padStart(3, '0')}`;
    onSaveAsset({ id, ...assetForm }, Boolean(editingAsset));
    setAssetDialogOpen(false);
  };

  const openNewRiskDialog = () => {
    setEditingRisk(null);
    const isReal = state.mode === 'cedra_newon';
    setRiskForm({
      title: '',
      assetName: state.assets[0]?.name ?? (isReal ? '' : 'Gateway de Borda NetDefesa Edge-01 (Demo)'),
      layer: 'Campo / Sensor',
      threatVector: '',
      probability: 3,
      impact: 4,
      mitigationPlan: '',
      owner: isReal ? 'Pendente de definição' : 'Arq. Camila Ferreira (Fictício)',
      dueDate: isReal ? '' : '2026-12-22',
      status: 'Aberto',
    });
    setRiskDialogOpen(true);
  };

  const openEditRiskDialog = (risk: RiskItem) => {
    setEditingRisk(risk);
    const { id: _id, ...rest } = risk;
    setRiskForm(rest);
    setRiskDialogOpen(true);
  };

  const handleRiskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!riskForm.title.trim() || !riskForm.threatVector.trim()) return;
    const nextNum = state.risks.length + 1;
    const id = editingRisk
      ? editingRisk.id
      : `RSK-${String(nextNum).padStart(3, '0')}`;
    onSaveRisk({ id, ...riskForm }, Boolean(editingRisk));
    setRiskDialogOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-[#1b3458] pb-5">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-cyan-400">
            Governança cibernética · Dados persistidos localmente e refletidos no relatório PDF
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Inventário de Ativos e Matriz de Riscos 5×5
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Cadastre, filtre e edite ativos IoT por camada e criticidade, e gerencie riscos
            cibernéticos na matriz interativa Probabilidade × Impacto.
          </p>
        </div>

        {/* Sub-abas funcionais */}
        <div className="inline-flex items-center gap-1 rounded-xl border border-[#1b3458] bg-[#0b192e] p-1 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('assets')}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'assets'
                ? 'bg-emerald-500 text-[#03221a] font-semibold'
                : 'text-slate-300 hover:bg-[#0f223d] hover:text-white'
            }`}
          >
            Inventário de Ativos ({state.assets.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('risks')}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'risks'
                ? 'bg-emerald-500 text-[#03221a] font-semibold'
                : 'text-slate-300 hover:bg-[#0f223d] hover:text-white'
            }`}
          >
            Matriz de Riscos 5×5 ({state.risks.length})
          </button>
        </div>
      </div>

      {/* ======================== ABA 1: INVENTÁRIO DE ATIVOS ======================== */}
      {activeTab === 'assets' && (
        <Card>
          <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <CardTitle>Ativos IoT — {state.farmName}</CardTitle>
              <CardDescription>
                {filteredAssets.length} de {state.assets.length} ativos exibidos
              </CardDescription>
            </div>
            <Button onClick={openNewAssetDialog}>
              <Plus className="h-4 w-4" />
              Cadastrar Ativo
            </Button>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Barra de busca e filtros */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-6 relative">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                <Input
                  value={assetSearch}
                  onChange={(e) => setAssetSearch(e.target.value)}
                  placeholder="Buscar por ID, nome, protocolo, local ou responsável..."
                  className="pl-9"
                  aria-label="Buscar ativos IoT"
                />
              </div>
              <div className="md:col-span-3">
                <Select
                  value={layerFilter}
                  onChange={(e) => setLayerFilter(e.target.value)}
                  aria-label="Filtrar por camada"
                >
                  <option value="Todas">Todas as camadas</option>
                  {LAYERS.map((layer) => (
                    <option key={layer} value={layer}>
                      {layer}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="md:col-span-3">
                <Select
                  value={critFilter}
                  onChange={(e) => setCritFilter(e.target.value)}
                  aria-label="Filtrar por criticidade"
                >
                  <option value="Todas">Todas as criticidades</option>
                  {CRITICALITIES.map((c) => (
                    <option key={c} value={c}>
                      Criticidade {c}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            {/* Tabela de ativos */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1b3458] text-xs font-medium text-slate-400">
                    <th className="py-2.5 pr-4">ID</th>
                    <th className="py-2.5 pr-4">Ativo e Localização</th>
                    <th className="py-2.5 pr-4">Camada</th>
                    <th className="py-2.5 pr-4">Protocolo / Firmware</th>
                    <th className="py-2.5 pr-4">Criticidade</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#132947] text-xs">
                  {filteredAssets.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400">
                        Nenhum ativo encontrado com os filtros aplicados.
                      </td>
                    </tr>
                  ) : (
                    filteredAssets.map((asset) => (
                      <tr key={asset.id} className="hover:bg-[#0f223d]/60 transition-colors">
                        <td className="py-3 pr-4 font-mono font-semibold text-cyan-300 whitespace-nowrap">
                          {asset.id}
                        </td>
                        <td className="py-3 pr-4">
                          <p className="font-medium text-slate-100 text-sm">{asset.name}</p>
                          <p className="text-[11px] text-slate-400">
                            {asset.location} · Resp.: {asset.owner}
                          </p>
                        </td>
                        <td className="py-3 pr-4 text-slate-300 whitespace-nowrap">
                          {asset.layer}
                        </td>
                        <td className="py-3 pr-4">
                          <span className="text-slate-200">{asset.protocol}</span>
                          <span className="block font-mono text-[11px] text-slate-400">
                            FW: {asset.firmware}
                          </span>
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap">
                          <span className={CRITICALITY_TEXT[asset.criticality]}>
                            {asset.criticality}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-slate-300 whitespace-nowrap">
                          {asset.status}
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditAssetDialog(asset)}
                              aria-label={`Editar ativo ${asset.name}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => onDeleteAsset(asset.id)}
                              aria-label={`Excluir ativo ${asset.name}`}
                              className="text-slate-400 hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ======================== ABA 2: MATRIZ DE RISCOS 5x5 ======================== */}
      {activeTab === 'risks' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
            {/* Matriz 5x5 interativa */}
            <Card className="xl:col-span-7">
              <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <CardTitle>Matriz Interativa 5×5 (Probabilidade × Impacto)</CardTitle>
                  <CardDescription>
                    Clique em qualquer célula para filtrar os riscos correspondentes abaixo
                  </CardDescription>
                </div>
                {selectedCell && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedCell(null)}
                  >
                    <X className="h-3.5 w-3.5" />
                    Limpar filtro (P{selectedCell.prob}×I{selectedCell.impact})
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <div className="min-w-[440px]">
                    <div className="grid grid-cols-[64px_repeat(5,minmax(0,1fr))] gap-1.5 items-center">
                      {[5, 4, 3, 2, 1].map((prob) => (
                        <React.Fragment key={prob}>
                          <div className="text-right pr-2 text-xs font-mono text-slate-400">
                            Prob. {prob}
                          </div>
                          {[1, 2, 3, 4, 5].map((impact) => {
                            const score = prob * impact;
                            const level = getRiskLevel(prob, impact);
                            const colors = getRiskLevelColors(level);
                            const count = state.risks.filter(
                              (r) => r.probability === prob && r.impact === impact
                            ).length;
                            const isSelected =
                              selectedCell?.prob === prob &&
                              selectedCell?.impact === impact;

                            return (
                              <button
                                key={`${prob}-${impact}`}
                                type="button"
                                onClick={() =>
                                  setSelectedCell(
                                    isSelected ? null : { prob, impact }
                                  )
                                }
                                aria-label={`Filtrar riscos com probabilidade ${prob} e impacto ${impact}, nível ${level}, ${count} riscos`}
                                className={`h-14 rounded-lg border transition-all flex flex-col items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                                  colors.cellBg
                                } ${
                                  isSelected
                                    ? 'border-white ring-2 ring-cyan-300 scale-[1.02]'
                                    : colors.cellBorder
                                }`}
                              >
                                <span className="text-base font-bold font-mono tabular-nums text-white leading-none">
                                  {count}
                                </span>
                                <span className="text-[10px] font-mono tabular-nums text-slate-300 mt-1">
                                  Score {score}
                                </span>
                              </button>
                            );
                          })}
                        </React.Fragment>
                      ))}

                      <div />
                      {[1, 2, 3, 4, 5].map((impact) => (
                        <div
                          key={impact}
                          className="text-center pt-1.5 text-xs font-mono text-slate-400"
                        >
                          Imp. {impact}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Semáforo e Resumo de Criticidade */}
            <Card className="xl:col-span-5 flex flex-col justify-between">
              <CardHeader>
                <CardTitle>Semáforo de Criticidade</CardTitle>
                <CardDescription>
                  Classificação alinhada à matriz vetorial exportada no relatório PDF
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {(
                  [
                    {
                      level: 'Crítico',
                      colorLabel: 'Vermelho',
                      range: 'Score 15–25',
                      desc: 'Ação imediata obrigatória; potencial impacto físico ou operacional severo.',
                    },
                    {
                      level: 'Alto',
                      colorLabel: 'Âmbar',
                      range: 'Score 10–14',
                      desc: 'Mitigação prioritária nesta fase da PoC com acompanhamento semanal.',
                    },
                    {
                      level: 'Médio',
                      colorLabel: 'Ciano',
                      range: 'Score 5–9',
                      desc: 'Controles compensatórios planejados no ciclo padrão de engenharia.',
                    },
                    {
                      level: 'Baixo',
                      colorLabel: 'Verde',
                      range: 'Score 1–4',
                      desc: 'Monitoramento contínuo e verificação periódica no SOC.',
                    },
                  ] as const
                ).map((row) => {
                  const count = state.risks.filter(
                    (r) => getRiskLevel(r.probability, r.impact) === row.level
                  ).length;
                  const colors = getRiskLevelColors(row.level);
                  return (
                    <div
                      key={row.level}
                      className="flex items-start justify-between gap-3 border-b border-[#152d4f] pb-3 last:border-none last:pb-0"
                    >
                      <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-white">
                          <span className={colors.text}>{row.level}</span>
                          <span className="text-slate-500"> · </span>
                          <span className="text-xs font-normal text-slate-400">
                            {row.colorLabel} ({row.range})
                          </span>
                        </p>
                        <p className="text-xs text-slate-400">{row.desc}</p>
                      </div>
                      <span className="font-mono text-lg font-bold tabular-nums text-white shrink-0">
                        {count}
                      </span>
                    </div>
                  );
                })}

                <Button onClick={openNewRiskDialog} className="w-full mt-2">
                  <Plus className="h-4 w-4" />
                  Cadastrar Novo Risco
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Lista de Riscos + Alternância de Status */}
          <Card>
            <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div>
                <CardTitle>
                  Registro de Riscos e Planos de Mitigação ({filteredRisks.length})
                </CardTitle>
                <CardDescription>
                  {selectedCell
                    ? `Filtrado pela célula Probabilidade ${selectedCell.prob} × Impacto ${selectedCell.impact}`
                    : 'Ordenado do maior para o menor score de risco'}
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#1b3458] bg-[#061121] p-1">
                {['Todos', ...RISK_STATUSES].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setRiskStatusFilter(st)}
                    className={`px-3 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      riskStatusFilter === st
                        ? 'bg-[#0f223d] text-cyan-200 font-medium'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </CardHeader>
            <CardContent>
              {filteredRisks.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">
                  Nenhum risco encontrado para esta célula ou filtro de status.
                </p>
              ) : (
                <div className="divide-y divide-[#152d4f]">
                  {filteredRisks.map((risk) => {
                    const score = risk.probability * risk.impact;
                    const level = getRiskLevel(risk.probability, risk.impact);
                    const colors = getRiskLevelColors(level);

                    return (
                      <div
                        key={risk.id}
                        className="py-4 first:pt-1 last:pb-1 flex flex-col gap-3"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-mono font-semibold text-cyan-300">
                                {risk.id}
                              </span>
                              <span className="text-slate-600">·</span>
                              <span className={`font-semibold ${colors.text}`}>
                                {level} ({risk.probability}×{risk.impact} = {score})
                              </span>
                              <span className="text-slate-600">·</span>
                              <span className="text-slate-400">
                                {risk.assetName} ({risk.layer})
                              </span>
                            </div>
                            <h4 className="text-base font-semibold text-white">
                              {risk.title}
                            </h4>
                            <p className="text-xs text-slate-300">
                              <span className="text-slate-400">Vetor de ameaça:</span>{' '}
                              {risk.threatVector}
                            </p>
                            <p className="text-xs text-slate-300 leading-relaxed">
                              <span className="text-emerald-400 font-medium">
                                Plano de mitigação:
                              </span>{' '}
                              {risk.mitigationPlan}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <Select
                              value={risk.status}
                              onChange={(e) =>
                                onChangeRiskStatus(
                                  risk.id,
                                  e.target.value as RiskStatus
                                )
                              }
                              aria-label={`Alterar status do risco ${risk.id}`}
                              className={`h-8 w-36 text-xs font-medium ${RISK_STATUS_TEXT[risk.status]}`}
                            >
                              {RISK_STATUSES.map((st) => (
                                <option key={st} value={st} className="text-slate-100">
                                  {st}
                                </option>
                              ))}
                            </Select>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditRiskDialog(risk)}
                              aria-label={`Editar risco ${risk.id}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => onDeleteRisk(risk.id)}
                              aria-label={`Excluir risco ${risk.id}`}
                              className="text-slate-400 hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 tabular-nums">
                          <span>Responsável: {risk.owner}</span>
                          <span>·</span>
                          <span>
                            Prazo: {risk.dueDate ? formatDateBR(risk.dueDate) : 'Pendente'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ======================== MODAL CADASTRAR/EDITAR ATIVO ======================== */}
      <Dialog
        open={assetDialogOpen}
        onClose={() => setAssetDialogOpen(false)}
        title={editingAsset ? `Editar Ativo ${editingAsset.id}` : 'Cadastrar Novo Ativo IoT'}
        description="As alterações são salvas automaticamente no localStorage e incluídas no relatório PDF."
      >
        <form onSubmit={handleAssetSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="asset-name">Nome do Ativo</Label>
            <Input
              id="asset-name"
              required
              value={assetForm.name}
              onChange={(e) => setAssetForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Ex.: Sensor de Umidade — Pivô 04"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="asset-layer">Camada Arquitetural</Label>
              <Select
                id="asset-layer"
                value={assetForm.layer}
                onChange={(e) =>
                  setAssetForm((p) => ({ ...p, layer: e.target.value as AssetLayer }))
                }
              >
                {LAYERS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="asset-crit">Criticidade</Label>
              <Select
                id="asset-crit"
                value={assetForm.criticality}
                onChange={(e) =>
                  setAssetForm((p) => ({
                    ...p,
                    criticality: e.target.value as CriticalityLevel,
                  }))
                }
              >
                {CRITICALITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="asset-proto">Protocolo / Criptografia</Label>
              <Input
                id="asset-proto"
                required
                value={assetForm.protocol}
                onChange={(e) => setAssetForm((p) => ({ ...p, protocol: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="asset-fw">Versão de Firmware</Label>
              <Input
                id="asset-fw"
                required
                value={assetForm.firmware}
                onChange={(e) => setAssetForm((p) => ({ ...p, firmware: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="asset-loc">Localização</Label>
              <Input
                id="asset-loc"
                required
                value={assetForm.location}
                onChange={(e) => setAssetForm((p) => ({ ...p, location: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="asset-owner">Responsável</Label>
              <Input
                id="asset-owner"
                required
                value={assetForm.owner}
                onChange={(e) => setAssetForm((p) => ({ ...p, owner: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="asset-status">Status</Label>
              <Select
                id="asset-status"
                value={assetForm.status}
                onChange={(e) =>
                  setAssetForm((p) => ({ ...p, status: e.target.value as AssetStatus }))
                }
              >
                {ASSET_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="asset-notes">Observações Técnicas</Label>
            <Textarea
              id="asset-notes"
              value={assetForm.notes}
              onChange={(e) => setAssetForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Detalhes de alimentação, frequência de transmissão ou controles locais..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setAssetDialogOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit">
              {editingAsset ? 'Salvar Alterações' : 'Cadastrar Ativo'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* ======================== MODAL CADASTRAR/EDITAR RISCO ======================== */}
      <Dialog
        open={riskDialogOpen}
        onClose={() => setRiskDialogOpen(false)}
        title={editingRisk ? `Editar Risco ${editingRisk.id}` : 'Cadastrar Novo Risco'}
        description="Defina probabilidade, impacto, vetor de ameaça, plano de mitigação, responsável e prazo."
      >
        <form onSubmit={handleRiskSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="risk-title">Título do Risco</Label>
            <Input
              id="risk-title"
              required
              value={riskForm.title}
              onChange={(e) => setRiskForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Ex.: Spoofing de leitura de nível de reservatório"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="risk-asset">Ativo Relacionado</Label>
              <Input
                id="risk-asset"
                required
                value={riskForm.assetName}
                onChange={(e) => setRiskForm((p) => ({ ...p, assetName: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="risk-layer">Camada</Label>
              <Select
                id="risk-layer"
                value={riskForm.layer}
                onChange={(e) =>
                  setRiskForm((p) => ({ ...p, layer: e.target.value as AssetLayer }))
                }
              >
                {LAYERS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="risk-vector">Vetor de Ameaça</Label>
            <Input
              id="risk-vector"
              required
              value={riskForm.threatVector}
              onChange={(e) =>
                setRiskForm((p) => ({ ...p, threatVector: e.target.value }))
              }
              placeholder="Ex.: Interceptação MitM em enlace sem TLS ou replay de comando"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="risk-prob">Probabilidade (1 a 5)</Label>
              <Select
                id="risk-prob"
                value={String(riskForm.probability)}
                onChange={(e) =>
                  setRiskForm((p) => ({ ...p, probability: Number(e.target.value) }))
                }
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="risk-imp">Impacto (1 a 5)</Label>
              <Select
                id="risk-imp"
                value={String(riskForm.impact)}
                onChange={(e) =>
                  setRiskForm((p) => ({ ...p, impact: Number(e.target.value) }))
                }
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Classificação Resultante</Label>
              <div className="h-10 rounded-lg border border-[#1b3458] bg-[#061121] px-3 flex items-center justify-between text-xs font-mono">
                <span
                  className={
                    getRiskLevelColors(
                      getRiskLevel(riskForm.probability, riskForm.impact)
                    ).text
                  }
                >
                  {getRiskLevel(riskForm.probability, riskForm.impact)}
                </span>
                <span className="text-slate-300">
                  Score {riskForm.probability * riskForm.impact}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="risk-mitigation">Plano de Mitigação</Label>
            <Textarea
              id="risk-mitigation"
              required
              value={riskForm.mitigationPlan}
              onChange={(e) =>
                setRiskForm((p) => ({ ...p, mitigationPlan: e.target.value }))
              }
              placeholder="Descreva os controles técnicos e operacionais de mitigação..."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="risk-owner">Responsável</Label>
              <Input
                id="risk-owner"
                required
                value={riskForm.owner}
                onChange={(e) => setRiskForm((p) => ({ ...p, owner: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="risk-due">Prazo (opcional se pendente)</Label>
              <Input
                id="risk-due"
                type="date"
                value={riskForm.dueDate}
                onChange={(e) => setRiskForm((p) => ({ ...p, dueDate: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="risk-status">Status</Label>
              <Select
                id="risk-status"
                value={riskForm.status}
                onChange={(e) =>
                  setRiskForm((p) => ({ ...p, status: e.target.value as RiskStatus }))
                }
              >
                {RISK_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRiskDialogOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit">
              {editingRisk ? 'Salvar Alterações' : 'Cadastrar Risco'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
