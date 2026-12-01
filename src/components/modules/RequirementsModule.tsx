import * as React from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  FileCheck2,
  FileJson,
  FileSpreadsheet,
  Paperclip,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type {
  AppState,
  EngineeringRequirement,
  EvidenceItem,
  RequirementCategory,
  RequirementStatus,
} from '../../types/domain';
import { computeLocalSha256, formatDateTimeBR, formatPercent } from '../../lib/utils';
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
  Progress,
  Select,
  Textarea,
} from '../ui/primitives';

interface RequirementsModuleProps {
  state: AppState;
  onAddRequirement: (req: EngineeringRequirement) => void;
  onChangeRequirementStatus: (id: string, status: RequirementStatus) => void;
  onAddEvidence: (reqId: string, evidence: EvidenceItem) => void;
  onDeleteEvidence: (reqId: string, evidenceId: string) => void;
  onExportCsv: () => void;
  onExportJson: () => void;
}

const CATEGORIES: RequirementCategory[] = [
  'Criptografia',
  'Identidade e Acesso',
  'Resiliência Satelital',
  'Integridade e Auditoria',
  'Monitoramento SOC',
];

const STATUSES: RequirementStatus[] = [
  'Conforme',
  'Em Verificação',
  'Pendente',
  'Não Conforme',
];

const STATUS_STYLE: Record<RequirementStatus, string> = {
  Conforme: 'text-emerald-400',
  'Em Verificação': 'text-cyan-300',
  Pendente: 'text-amber-300',
  'Não Conforme': 'text-rose-400',
};

export function RequirementsModule({
  state,
  onAddRequirement,
  onChangeRequirementStatus,
  onAddEvidence,
  onDeleteEvidence,
  onExportCsv,
  onExportJson,
}: RequirementsModuleProps) {
  const [search, setSearch] = React.useState('');
  const [categoryFilter, setCategoryFilter] = React.useState<string>('Todas');
  const [statusFilter, setStatusFilter] = React.useState<string>('Todos');
  const [copiedHashId, setCopiedHashId] = React.useState<string | null>(null);
  const [validationWarning, setValidationWarning] = React.useState<string | null>(null);

  const [reqDialogOpen, setReqDialogOpen] = React.useState(false);
  const [reqForm, setReqForm] = React.useState({
    code: '',
    title: '',
    category: 'Criptografia' as RequirementCategory,
    standardRef: 'Referência ISA/IEC 62443-4-2 (requer evidência para conformidade)',
    acceptanceCriteria: '',
    owner: state.mode === 'cedra_newon' ? 'Pendente de definição' : 'Arq. Camila Ferreira (Fictício)',
    status: 'Pendente' as RequirementStatus,
  });

  const [evidenceTargetReq, setEvidenceTargetReq] =
    React.useState<EngineeringRequirement | null>(null);
  const [evidenceForm, setEvidenceForm] = React.useState({
    title: '',
    artifactType: 'Log de Bancada IoT',
    author: state.mode === 'cedra_newon' ? '' : 'Eng. Lucas Mendes (Fictício)',
    notes: '',
    rawPayload: '',
  });
  const [hashing, setHashing] = React.useState(false);

  const openNewRequirementDialog = () => {
    setReqForm({
      code: '',
      title: '',
      category: 'Criptografia',
      standardRef: 'Referência ISA/IEC 62443-4-2 (requer evidência para conformidade)',
      acceptanceCriteria: '',
      owner:
        state.mode === 'cedra_newon'
          ? 'Pendente de definição'
          : 'Arq. Camila Ferreira (Fictício)',
      status: 'Pendente',
    });
    setReqDialogOpen(true);
  };

  const openEvidenceDialog = (req: EngineeringRequirement) => {
    setEvidenceForm({
      title: '',
      artifactType: 'Log de Bancada IoT',
      author: state.mode === 'cedra_newon' ? '' : 'Eng. Lucas Mendes (Fictício)',
      notes: '',
      rawPayload: '',
    });
    setEvidenceTargetReq(req);
  };

  const totalReqs = state.requirements.length;
  const compliantCount = state.requirements.filter(
    (r) => r.status === 'Conforme' && r.evidences.length > 0
  ).length;
  const verifyingCount = state.requirements.filter((r) => r.status === 'Em Verificação').length;
  const nonCompliantCount = state.requirements.filter(
    (r) => r.status === 'Não Conforme' || r.status === 'Pendente'
  ).length;
  const totalEvidences = state.requirements.reduce((sum, r) => sum + r.evidences.length, 0);
  const compliancePct = totalReqs > 0 ? (compliantCount / totalReqs) * 100 : null;

  const filteredReqs = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.requirements.filter((r) => {
      if (categoryFilter !== 'Todas' && r.category !== categoryFilter) return false;
      if (statusFilter !== 'Todos' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.code.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.standardRef.toLowerCase().includes(q) ||
        r.owner.toLowerCase().includes(q)
      );
    });
  }, [state.requirements, search, categoryFilter, statusFilter]);

  const handleStatusChangeGuarded = (
    req: EngineeringRequirement,
    nextStatus: RequirementStatus
  ) => {
    // Regra de rigor normativo (Item 8): nunca declarar conformidade (especialmente ISA/IEC 62443) sem evidências vinculadas
    if (nextStatus === 'Conforme' && req.evidences.length === 0) {
      setValidationWarning(
        `Ação bloqueada para ${req.code}: não é permitido declarar conformidade (incluindo ISA/IEC 62443) sem anexar ao menos uma evidência técnica verificável com hash SHA-256.`
      );
      window.setTimeout(() => setValidationWarning(null), 6000);
      return;
    }
    setValidationWarning(null);
    onChangeRequirementStatus(req.id, nextStatus);
  };

  const handleCreateRequirement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqForm.title.trim()) return;
    const nextIdx = state.requirements.length + 1;
    const code = reqForm.code.trim() || `NDA-ENG-${String(nextIdx).padStart(2, '0')}`;
    // Novo requisito nasce sem evidência, portanto não pode iniciar como Conforme
    const safeInitialStatus: RequirementStatus =
      reqForm.status === 'Conforme' ? 'Pendente' : reqForm.status;

    onAddRequirement({
      id: `REQ-${String(nextIdx).padStart(3, '0')}`,
      code,
      title: reqForm.title.trim(),
      category: reqForm.category,
      standardRef: reqForm.standardRef.trim() || 'Referência Técnica NetDefesa',
      acceptanceCriteria: reqForm.acceptanceCriteria.trim(),
      owner: reqForm.owner.trim() || 'Pendente de definição',
      status: safeInitialStatus,
      evidences: [],
    });
    setReqDialogOpen(false);
    setReqForm({
      code: '',
      title: '',
      category: 'Criptografia',
      standardRef: 'Referência ISA/IEC 62443-4-2 (requer evidência para conformidade)',
      acceptanceCriteria: '',
      owner: state.mode === 'cedra_newon' ? 'Pendente de definição' : 'Arq. Camila Ferreira (Fictício)',
      status: 'Pendente',
    });
  };

  const handleAttachEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evidenceTargetReq || !evidenceForm.title.trim()) return;
    setHashing(true);
    try {
      const nowIso = new Date().toISOString();
      const material = [
        evidenceTargetReq.code,
        evidenceForm.title.trim(),
        evidenceForm.artifactType,
        evidenceForm.author.trim(),
        evidenceForm.notes.trim(),
        evidenceForm.rawPayload.trim(),
        nowIso,
      ].join('|');
      const sha256 = await computeLocalSha256(material);

      const newEvidence: EvidenceItem = {
        id: `EVD-${Date.now().toString().slice(-5)}`,
        title: evidenceForm.title.trim(),
        artifactType: evidenceForm.artifactType,
        author: evidenceForm.author.trim() || 'Equipe Técnica',
        createdAt: nowIso,
        notes: evidenceForm.notes.trim(),
        sha256,
        isSimulated: state.mode === 'demo',
      };
      onAddEvidence(evidenceTargetReq.id, newEvidence);
      setEvidenceTargetReq(null);
      setEvidenceForm({
        title: '',
        artifactType: 'Log de Bancada IoT',
        author: state.mode === 'cedra_newon' ? '' : 'Eng. Lucas Mendes (Fictício)',
        notes: '',
        rawPayload: '',
      });
    } finally {
      setHashing(false);
    }
  };

  const handleCopyHash = (id: string, sha256: string) => {
    navigator.clipboard?.writeText(sha256).catch(() => {});
    setCopiedHashId(id);
    window.setTimeout(() => setCopiedHashId(null), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between border-b border-[#1b3458] pb-5">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-cyan-400">
            Conformidade condicionada a evidências SHA-256 · Exportação CSV e JSON
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Requisitos de Engenharia e Evidências
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Gerencie requisitos técnicos por categoria e vincule artefatos com hash SHA-256 local.
            Nenhuma conformidade normativa (incluindo ISA/IEC 62443) é declarada sem evidência.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={onExportCsv}>
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Exportar CSV
          </Button>
          <Button variant="outline" size="sm" onClick={onExportJson}>
            <FileJson className="h-3.5 w-3.5" />
            Exportar JSON
          </Button>
          <Button onClick={openNewRequirementDialog} size="sm">
            <Plus className="h-4 w-4" />
            Cadastrar Requisito
          </Button>
        </div>
      </div>

      {/* Aviso de regra normativa */}
      {validationWarning && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-500/45 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
        >
          <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{validationWarning}</span>
        </div>
      )}

      {/* Resumo de Conformidade */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Taxa de Conformidade (com Evidência)</CardDescription>
            <CardTitle
              className={`text-3xl font-bold tabular-nums ${
                compliancePct !== null ? 'text-emerald-400' : 'text-amber-300 text-2xl pt-1'
              }`}
            >
              {compliancePct !== null ? formatPercent(compliancePct) : 'Pendente'}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <Progress value={compliancePct ?? 0} className="mb-2" />
            <p className="text-xs text-slate-400 tabular-nums">
              {totalReqs > 0
                ? `${compliantCount} de ${totalReqs} requisitos com evidência`
                : '0 requisitos cadastrados neste modo'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Em Verificação</CardDescription>
            <CardTitle className="text-3xl font-bold tabular-nums text-cyan-300">
              {verifyingCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-xs text-slate-400">
              Requisitos sob validação técnica ou aguardando evidência real
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Pendentes / Não Conformes</CardDescription>
            <CardTitle
              className={`text-3xl font-bold tabular-nums ${
                nonCompliantCount > 0 ? 'text-amber-400' : 'text-slate-200'
              }`}
            >
              {nonCompliantCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-xs text-slate-400">
              Conformidade ISA/IEC 62443 bloqueada sem evidência vinculada
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Evidências SHA-256 Vinculadas</CardDescription>
            <CardTitle className="text-3xl font-bold tabular-nums text-white">
              {totalEvidences}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-xs text-slate-400">
              Hash SHA-256 calculado localmente no navegador
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="pt-5 space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {['Todas', ...CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === cat
                    ? 'border-cyan-400 bg-[#0f223d] text-cyan-200 font-medium'
                    : 'border-[#1b3458] bg-[#061121] text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-8 relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por código, título, norma ou responsável..."
                className="pl-9"
                aria-label="Buscar requisitos"
              />
            </div>
            <div className="md:col-span-4">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filtrar por status"
              >
                <option value="Todos">Todos os status</option>
                {STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Lista de Requisitos */}
      <div className="space-y-4">
        {filteredReqs.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center space-y-3">
              <p className="text-sm text-slate-300 font-medium">
                {totalReqs === 0
                  ? 'Nenhum requisito técnico cadastrado neste modo.'
                  : 'Nenhum requisito corresponde aos filtros aplicados.'}
              </p>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Você pode cadastrar requisitos diretamente aqui ou promovê-los a partir dos
                vínculos RF/RNF/RN do módulo Discovery Tech.
              </p>
              {totalReqs === 0 && (
                <Button size="sm" onClick={openNewRequirementDialog}>
                  <Plus className="h-4 w-4" />
                  Cadastrar Primeiro Requisito
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          filteredReqs.map((req) => (
            <Card key={req.id}>
              <CardContent className="pt-5 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="font-mono font-semibold text-cyan-300">{req.code}</span>
                      <span>·</span>
                      <span>{req.category}</span>
                      <span>·</span>
                      <span>{req.standardRef}</span>
                      <span>·</span>
                      <span>Resp.: {req.owner}</span>
                    </div>
                    <h3 className="text-base font-semibold text-white">{req.title}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      <span className="text-slate-400">Critério de aceitação:</span>{' '}
                      {req.acceptanceCriteria || 'Pendente de detalhamento'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Select
                      value={req.status}
                      onChange={(e) =>
                        handleStatusChangeGuarded(req, e.target.value as RequirementStatus)
                      }
                      aria-label={`Alterar status do requisito ${req.code}`}
                      className={`h-8 w-36 text-xs font-medium ${STATUS_STYLE[req.status]}`}
                    >
                      {STATUSES.map((st) => (
                        <option key={st} value={st} className="text-slate-100">
                          {st}
                        </option>
                      ))}
                    </Select>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openEvidenceDialog(req)}
                    >
                      <Paperclip className="h-3.5 w-3.5" />
                      Anexar Evidência
                    </Button>
                  </div>
                </div>

                <div className="border-t border-[#152d4f] pt-3 space-y-2">
                  <p className="text-xs font-medium text-slate-400">
                    Evidências vinculadas ({req.evidences.length})
                  </p>
                  {req.evidences.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Sem evidência vinculada — conformidade não pode ser declarada até anexar
                      evidência com SHA-256.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#132947] rounded-lg border border-[#1b3458] bg-[#061121] px-3.5">
                      {req.evidences.map((ev) => (
                        <div
                          key={ev.id}
                          className="py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 text-xs">
                              <FileCheck2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                              <span className="font-medium text-slate-100 truncate">
                                {ev.title}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400">
                              {ev.artifactType} · {ev.author} ·{' '}
                              <span className="font-mono tabular-nums">
                                {formatDateTimeBR(ev.createdAt)}
                              </span>
                              {ev.isSimulated ? ' · Origem: Simulado (Demo)' : ''}
                            </p>
                            {ev.notes && <p className="text-xs text-slate-300">{ev.notes}</p>}
                            <p className="text-[11px] font-mono text-cyan-300 break-all">
                              SHA-256 (local): {ev.sha256}
                            </p>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleCopyHash(ev.id, ev.sha256)}
                            >
                              {copiedHashId === ev.id ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                                  Copiado
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  Copiar hash
                                </>
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => onDeleteEvidence(req.id, ev.id)}
                              aria-label={`Remover evidência ${ev.title}`}
                              className="text-slate-400 hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Modal Novo Requisito */}
      <Dialog
        open={reqDialogOpen}
        onClose={() => setReqDialogOpen(false)}
        title="Cadastrar Requisito de Engenharia"
        description="Novos requisitos iniciam sem evidência (Pendente / Em Verificação) até que artefatos com SHA-256 sejam vinculados."
      >
        <form onSubmit={handleCreateRequirement} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="req-code">Código (opcional)</Label>
              <Input
                id="req-code"
                value={reqForm.code}
                onChange={(e) => setReqForm((p) => ({ ...p, code: e.target.value }))}
                placeholder="Ex.: RF-01 ou RNF-CRP-02"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="req-cat">Categoria</Label>
              <Select
                id="req-cat"
                value={reqForm.category}
                onChange={(e) =>
                  setReqForm((p) => ({
                    ...p,
                    category: e.target.value as RequirementCategory,
                  }))
                }
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="req-title">Descrição do Requisito</Label>
            <Input
              id="req-title"
              required
              value={reqForm.title}
              onChange={(e) => setReqForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Ex.: Separação entre integridade HMAC-SHA256 e cifragem de confidencialidade AES-GCM"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="req-ref">Norma / Referência</Label>
              <Input
                id="req-ref"
                value={reqForm.standardRef}
                onChange={(e) => setReqForm((p) => ({ ...p, standardRef: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="req-owner">Responsável</Label>
              <Input
                id="req-owner"
                required
                value={reqForm.owner}
                onChange={(e) => setReqForm((p) => ({ ...p, owner: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="req-status">Status Inicial</Label>
              <Select
                id="req-status"
                value={reqForm.status}
                onChange={(e) =>
                  setReqForm((p) => ({
                    ...p,
                    status: e.target.value as RequirementStatus,
                  }))
                }
              >
                <option value="Pendente">Pendente</option>
                <option value="Em Verificação">Em Verificação</option>
                <option value="Não Conforme">Não Conforme</option>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="req-criteria">Critério de Aceitação</Label>
            <Textarea
              id="req-criteria"
              required
              value={reqForm.acceptanceCriteria}
              onChange={(e) =>
                setReqForm((p) => ({ ...p, acceptanceCriteria: e.target.value }))
              }
              placeholder="Critério objetivo e evidência necessária para validação..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setReqDialogOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit">Cadastrar Requisito</Button>
          </div>
        </form>
      </Dialog>

      {/* Modal Anexar Evidência */}
      <Dialog
        open={Boolean(evidenceTargetReq)}
        onClose={() => setEvidenceTargetReq(null)}
        title={`Anexar Evidência — ${evidenceTargetReq?.code ?? ''}`}
        description="Calcula hash SHA-256 local determinístico e habilita a validação de conformidade."
      >
        <form onSubmit={handleAttachEvidence} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ev-title">Nome do Artefato / Evidência</Label>
            <Input
              id="ev-title"
              required
              value={evidenceForm.title}
              onChange={(e) => setEvidenceForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Ex.: Medicao_Bancada_Newon_HMAC.log"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="ev-type">Tipo de Evidência</Label>
              <Select
                id="ev-type"
                value={evidenceForm.artifactType}
                onChange={(e) =>
                  setEvidenceForm((p) => ({ ...p, artifactType: e.target.value }))
                }
              >
                <option value="Log de Bancada IoT">Log de Bancada IoT</option>
                <option value="Captura de Rede">Captura de Rede</option>
                <option value="Relatório de Teste Resiliência">
                  Relatório de Teste Resiliência
                </option>
                <option value="Ata / Validação Conjunta">Ata / Validação Conjunta</option>
                <option value="Procedimento Operacional">Procedimento Operacional</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ev-author">Autor / Auditor</Label>
              <Input
                id="ev-author"
                required
                value={evidenceForm.author}
                onChange={(e) => setEvidenceForm((p) => ({ ...p, author: e.target.value }))}
                placeholder="Nome do responsável técnico"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ev-notes">Resumo da Verificação</Label>
            <Textarea
              id="ev-notes"
              required
              value={evidenceForm.notes}
              onChange={(e) => setEvidenceForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Descreva o que foi comprovado neste artefato..."
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ev-payload">Trecho de Log ou Conteúdo para Hash SHA-256 (opcional)</Label>
            <Textarea
              id="ev-payload"
              value={evidenceForm.rawPayload}
              onChange={(e) => setEvidenceForm((p) => ({ ...p, rawPayload: e.target.value }))}
              className="font-mono text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEvidenceTargetReq(null)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={hashing}>
              {hashing ? 'Calculando SHA-256...' : 'Gerar SHA-256 e Vincular'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
