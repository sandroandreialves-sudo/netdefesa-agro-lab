import * as React from 'react';
import {
  ArrowUpRight,
  FileDown,
  FileJson,
  FileSpreadsheet,
  Link2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppState,
  DiscoveryDomain,
  DiscoveryItem,
  DiscoveryLink,
  DiscoveryLinkType,
  DiscoveryPriority,
  DiscoveryValidationStatus,
} from '../../types/domain';
import { formatDateBR } from '../../lib/utils';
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

interface DiscoveryTechModuleProps {
  state: AppState;
  onSaveDiscoveryItem: (item: DiscoveryItem, isEdit: boolean) => void;
  onDeleteDiscoveryItem: (id: string) => void;
  onChangeValidationStatus: (id: string, status: DiscoveryValidationStatus) => void;
  onAddLink: (itemId: string, link: DiscoveryLink) => void;
  onRemoveLink: (itemId: string, linkId: string) => void;
  onPromoteLinkToRequirement: (item: DiscoveryItem, link: DiscoveryLink) => void;
  onPromoteLinkToRisk: (item: DiscoveryItem, link: DiscoveryLink) => void;
  onExportDiscoveryPdf: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
}

const DOMAINS: DiscoveryDomain[] = [
  'Infraestrutura',
  'Protocolos IoT',
  'Comunicação Satelital',
  'Criptografia',
  'Restrições',
  'KPIs',
  'Entregáveis',
  'Responsabilidades',
];

const PRIORITIES: DiscoveryPriority[] = ['Crítica', 'Alta', 'Média', 'Baixa'];
const VALIDATION_STATUSES: DiscoveryValidationStatus[] = [
  'Pendente',
  'Em Análise',
  'Validado',
  'Bloqueado',
];
const LINK_TYPES: DiscoveryLinkType[] = [
  'RF',
  'RNF',
  'RN',
  'Risco',
  'Caso de Teste',
];

const PRIORITY_STYLE: Record<DiscoveryPriority, string> = {
  Crítica: 'text-rose-400 font-semibold',
  Alta: 'text-amber-400 font-semibold',
  Média: 'text-cyan-300 font-medium',
  Baixa: 'text-emerald-400 font-medium',
};

const VALIDATION_STYLE: Record<DiscoveryValidationStatus, string> = {
  Pendente: 'text-amber-300',
  'Em Análise': 'text-cyan-300',
  Validado: 'text-emerald-400',
  Bloqueado: 'text-rose-400',
};

const LINK_TYPE_STYLE: Record<DiscoveryLinkType, string> = {
  RF: 'text-emerald-300 border-emerald-500/35 bg-emerald-500/10',
  RNF: 'text-cyan-300 border-cyan-500/35 bg-cyan-500/10',
  RN: 'text-sky-300 border-sky-500/35 bg-sky-500/10',
  Risco: 'text-rose-300 border-rose-500/35 bg-rose-500/10',
  'Caso de Teste': 'text-amber-300 border-amber-500/35 bg-amber-500/10',
};

export function DiscoveryTechModule({
  state,
  onSaveDiscoveryItem,
  onDeleteDiscoveryItem,
  onChangeValidationStatus,
  onAddLink,
  onRemoveLink,
  onPromoteLinkToRequirement,
  onPromoteLinkToRisk,
  onExportDiscoveryPdf,
  onExportCsv,
  onExportJson,
}: DiscoveryTechModuleProps) {
  const [search, setSearch] = React.useState('');
  const [domainFilter, setDomainFilter] = React.useState<string>('Todos');
  const [statusFilter, setStatusFilter] = React.useState<string>('Todos');
  const [priorityFilter, setPriorityFilter] = React.useState<string>('Todas');
  const [feedback, setFeedback] = React.useState<string | null>(null);

  // Modal de criar/editar registro Discovery
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingItem, setEditingItem] = React.useState<DiscoveryItem | null>(null);
  const [form, setForm] = React.useState<Omit<DiscoveryItem, 'id' | 'links'>>({
    domain: 'Infraestrutura',
    question: '',
    answer: '',
    source:
      state.mode === 'cedra_newon'
        ? 'Deep Dive CEDRA/Newon (02/12/2026)'
        : 'Cenário Demonstrativo Fictício',
    owner: state.mode === 'cedra_newon' ? 'Pendente de definição' : '',
    priority: 'Alta',
    date: '2026-12-02',
    validationStatus: 'Pendente',
  });

  // Modal de adicionar vínculo RF/RNF/RN/Risco/Caso de Teste
  const [linkTargetItem, setLinkTargetItem] = React.useState<DiscoveryItem | null>(null);
  const [linkForm, setLinkForm] = React.useState<{
    type: DiscoveryLinkType;
    code: string;
    summary: string;
  }>({
    type: 'RF',
    code: '',
    summary: '',
  });

  const isDemo = state.mode === 'demo';

  const totalItems = state.discoveryItems.length;
  const answeredCount = state.discoveryItems.filter((d) => d.answer.trim().length > 0).length;
  const validatedCount = state.discoveryItems.filter(
    (d) => d.validationStatus === 'Validado'
  ).length;
  const totalLinks = state.discoveryItems.reduce((sum, d) => sum + d.links.length, 0);

  const filteredItems = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.discoveryItems.filter((item) => {
      if (domainFilter !== 'Todos' && item.domain !== domainFilter) return false;
      if (statusFilter !== 'Todos' && item.validationStatus !== statusFilter) return false;
      if (priorityFilter !== 'Todas' && item.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q) ||
        item.owner.toLowerCase().includes(q) ||
        item.links.some(
          (l) =>
            l.code.toLowerCase().includes(q) ||
            l.summary.toLowerCase().includes(q) ||
            l.type.toLowerCase().includes(q)
        )
      );
    });
  }, [state.discoveryItems, search, domainFilter, statusFilter, priorityFilter]);

  const showNotice = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 3500);
  };

  const openNewDialog = () => {
    setEditingItem(null);
    setForm({
      domain: domainFilter !== 'Todos' ? (domainFilter as DiscoveryDomain) : 'Infraestrutura',
      question: '',
      answer: '',
      source:
        state.mode === 'cedra_newon'
          ? 'Deep Dive CEDRA/Newon (02/12/2026)'
          : 'Cenário Demonstrativo Fictício',
      owner: state.mode === 'cedra_newon' ? 'Pendente de definição' : '',
      priority: 'Alta',
      date: '2026-12-02',
      validationStatus: 'Pendente',
    });
    setDialogOpen(true);
  };

  const openEditDialog = (item: DiscoveryItem) => {
    setEditingItem(item);
    setForm({
      domain: item.domain,
      question: item.question,
      answer: item.answer,
      source: item.source,
      owner: item.owner,
      priority: item.priority,
      date: item.date,
      validationStatus: item.validationStatus,
    });
    setDialogOpen(true);
  };

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.question.trim()) return;
    const prefix = isDemo ? 'DSC-DEMO-' : 'DSC-';
    const nextNum = state.discoveryItems.length + 1;
    const id = editingItem
      ? editingItem.id
      : `${prefix}${String(nextNum).padStart(3, '0')}`;
    onSaveDiscoveryItem(
      {
        id,
        ...form,
        question: form.question.trim(),
        answer: form.answer.trim(),
        source: form.source.trim() || 'Pendente de definição',
        owner: form.owner.trim() || 'Pendente de definição',
        links: editingItem ? editingItem.links : [],
      },
      Boolean(editingItem)
    );
    setDialogOpen(false);
    showNotice(
      editingItem
        ? `Registro ${id} atualizado e salvo localmente.`
        : `Registro ${id} adicionado ao Discovery Tech.`
    );
  };

  const handleAddLinkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkTargetItem || !linkForm.summary.trim()) return;
    const codePrefix =
      linkForm.type === 'Caso de Teste'
        ? 'CT'
        : linkForm.type === 'Risco'
          ? 'RSK'
          : linkForm.type;
    const autoCode =
      linkForm.code.trim() ||
      `${codePrefix}-${String(totalLinks + 1).padStart(2, '0')}`;
    onAddLink(linkTargetItem.id, {
      id: `LNK-${Date.now().toString().slice(-5)}`,
      type: linkForm.type,
      code: autoCode.toUpperCase(),
      summary: linkForm.summary.trim(),
    });
    setLinkTargetItem(null);
    setLinkForm({ type: 'RF', code: '', summary: '' });
    showNotice(`Vínculo ${autoCode.toUpperCase()} (${linkForm.type}) associado a ${linkTargetItem.id}.`);
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between border-b border-[#1b3458] pb-5">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-cyan-400">
            {state.meetingContext} · Etapa Atual: {state.projectStage}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Discovery Tech e Levantamento de Requisitos
          </h1>
          <p className="text-sm text-slate-400 max-w-3xl">
            Registre perguntas, respostas, fontes, responsáveis, prioridades e validações por
            domínio técnico, vinculando cada definição a RF, RNF, RN, Riscos e Casos de Teste.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={onExportCsv}>
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Requisitos CSV
          </Button>
          <Button variant="outline" size="sm" onClick={onExportJson}>
            <FileJson className="h-3.5 w-3.5" />
            Requisitos JSON
          </Button>
          <Button variant="secondary" size="sm" onClick={onExportDiscoveryPdf}>
            <FileDown className="h-3.5 w-3.5" />
            Exportar Discovery PDF
          </Button>
          <Button onClick={openNewDialog} size="sm">
            <Plus className="h-4 w-4" />
            Novo Registro
          </Button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200"
        >
          {feedback}
        </div>
      )}

      {/* Aviso explícito de rigor técnico e modo */}
      <div
        className={`rounded-xl border px-4 py-3 text-xs leading-relaxed ${
          isDemo
            ? 'border-amber-500/40 bg-amber-500/10 text-amber-100'
            : 'border-cyan-500/35 bg-[#0f223d]/80 text-slate-200'
        }`}
      >
        {isDemo ? (
          <span>
            <strong className="text-amber-300">Modo Demonstração ativo:</strong> os registros abaixo
            são exemplos fictícios da Fazenda Experimental Cerrado Digital. Para o Deep Dive real
            com a Newon em 02/12/2026, alterne para o modo{' '}
            <strong>Projeto Real — Newon/CEDRA</strong> na barra lateral.
          </span>
        ) : (
          <span>
            <strong className="text-emerald-400">Modo Projeto Real — Newon/CEDRA ativo:</strong>{' '}
            base limpa sem dados fictícios. As respostas, responsáveis e critérios técnicos iniciam
            como pendentes para preenchimento durante o Deep Dive (02/12/2026, 15h–16h). Aprovação e
            execução da PoC permanecem pendentes.
          </span>
        )}
      </div>

      {/* KPIs do Discovery Tech */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Registros Mapeados</CardDescription>
            <CardTitle className="text-3xl font-bold tabular-nums text-white">
              {totalItems}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-xs text-slate-400">8 domínios técnicos cobertos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Respostas Preenchidas</CardDescription>
            <CardTitle className="text-3xl font-bold tabular-nums text-cyan-300">
              {answeredCount}
              <span className="text-base font-medium text-slate-400"> / {totalItems}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-xs text-slate-400">
              {totalItems - answeredCount} pendente(s) de resposta
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Itens Validados</CardDescription>
            <CardTitle className="text-3xl font-bold tabular-nums text-emerald-400">
              {validatedCount}
              <span className="text-base font-medium text-slate-400"> / {totalItems}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-xs text-slate-400">Status de validação conjunta</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Vínculos de Rastreabilidade</CardDescription>
            <CardTitle className="text-3xl font-bold tabular-nums text-white">
              {totalLinks}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-xs text-slate-400">RF · RNF · RN · Riscos · Casos de Teste</p>
          </CardContent>
        </Card>
      </div>

      {/* Filtros por domínio, status, prioridade e busca */}
      <Card>
        <CardContent className="pt-5 space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {['Todos', ...DOMAINS].map((dom) => (
              <button
                key={dom}
                type="button"
                onClick={() => setDomainFilter(dom)}
                className={`px-3 py-1.5 text-xs rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  domainFilter === dom
                    ? 'border-cyan-400 bg-[#0f223d] text-cyan-200 font-medium'
                    : 'border-[#1b3458] bg-[#061121] text-slate-400 hover:text-slate-200'
                }`}
              >
                {dom}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por ID, pergunta, resposta, fonte, responsável ou vínculo (RF/RNF/RN)..."
                className="pl-9"
                aria-label="Buscar registros de Discovery Tech"
              />
            </div>
            <div className="md:col-span-3">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filtrar por status de validação"
              >
                <option value="Todos">Todos os status</option>
                {VALIDATION_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </Select>
            </div>
            <div className="md:col-span-3">
              <Select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                aria-label="Filtrar por prioridade"
              >
                <option value="Todas">Todas as prioridades</option>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    Prioridade {p}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Lista de Registros Discovery Tech */}
      <div className="space-y-4">
        {filteredItems.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-slate-400">
              Nenhum registro de Discovery Tech corresponde aos filtros aplicados.
            </CardContent>
          </Card>
        ) : (
          filteredItems.map((item) => (
            <Card key={item.id}>
              <CardContent className="pt-5 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="font-mono font-semibold text-cyan-300">{item.id}</span>
                      <span>·</span>
                      <span className="text-slate-200 font-medium">{item.domain}</span>
                      <span>·</span>
                      <span className={PRIORITY_STYLE[item.priority]}>
                        Prioridade {item.priority}
                      </span>
                      <span>·</span>
                      <span className="font-mono tabular-nums">
                        {item.date ? formatDateBR(item.date) : 'Data pendente'}
                      </span>
                    </div>

                    <h3 className="text-base font-semibold text-white leading-snug">
                      {item.question}
                    </h3>

                    <div className="rounded-lg border border-[#152d4f] bg-[#061121] px-3.5 py-2.5 text-sm">
                      {item.answer.trim() ? (
                        <p className="text-slate-200 leading-relaxed">{item.answer}</p>
                      ) : (
                        <p className="text-amber-300/90 italic text-xs">
                          Resposta pendente de definição — clique em editar para registrar durante o
                          Deep Dive.
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 pt-0.5">
                      <span>
                        <strong className="text-slate-300 font-medium">Fonte:</strong> {item.source}
                      </span>
                      <span>·</span>
                      <span>
                        <strong className="text-slate-300 font-medium">Responsável:</strong>{' '}
                        {item.owner}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Select
                      value={item.validationStatus}
                      onChange={(e) =>
                        onChangeValidationStatus(
                          item.id,
                          e.target.value as DiscoveryValidationStatus
                        )
                      }
                      aria-label={`Status de validação de ${item.id}`}
                      className={`h-8 w-32 text-xs font-medium ${VALIDATION_STYLE[item.validationStatus]}`}
                    >
                      {VALIDATION_STATUSES.map((st) => (
                        <option key={st} value={st} className="text-slate-100">
                          {st}
                        </option>
                      ))}
                    </Select>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setLinkTargetItem(item);
                        setLinkForm({ type: 'RF', code: '', summary: '' });
                      }}
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      Vincular
                    </Button>

                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEditDialog(item)}
                      aria-label={`Editar registro ${item.id}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onDeleteDiscoveryItem(item.id)}
                      aria-label={`Excluir registro ${item.id}`}
                      className="text-slate-400 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Vínculos RF / RNF / RN / Riscos / Casos de Teste */}
                <div className="border-t border-[#152d4f] pt-3 space-y-2">
                  <p className="text-xs font-medium text-slate-400">
                    Vínculos de Rastreabilidade ({item.links.length})
                  </p>
                  {item.links.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Nenhum RF, RNF, RN, Risco ou Caso de Teste vinculado ainda.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {item.links.map((lnk) => (
                        <div
                          key={lnk.id}
                          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-lg border border-[#1b3458] bg-[#061121] px-3 py-2 text-xs"
                        >
                          <div className="flex flex-wrap items-center gap-2 min-w-0">
                            <span
                              className={`font-mono font-semibold px-2 py-0.5 rounded border text-[11px] shrink-0 ${LINK_TYPE_STYLE[lnk.type]}`}
                            >
                              {lnk.type} · {lnk.code}
                            </span>
                            <span className="text-slate-200">{lnk.summary}</span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {(lnk.type === 'RF' || lnk.type === 'RNF' || lnk.type === 'RN') && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  onPromoteLinkToRequirement(item, lnk);
                                  showNotice(
                                    `${lnk.code} enviado para o módulo Requisitos e Evidências como Pendente.`
                                  );
                                }}
                                className="h-7 px-2 text-[11px] text-cyan-300"
                              >
                                Criar em Requisitos
                                <ArrowUpRight className="h-3 w-3" />
                              </Button>
                            )}
                            {lnk.type === 'Risco' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  onPromoteLinkToRisk(item, lnk);
                                  showNotice(
                                    `${lnk.code} enviado para a Matriz de Riscos 5×5 como Aberto.`
                                  );
                                }}
                                className="h-7 px-2 text-[11px] text-rose-300"
                              >
                                Criar em Riscos
                                <ArrowUpRight className="h-3 w-3" />
                              </Button>
                            )}
                            <button
                              type="button"
                              onClick={() => onRemoveLink(item.id, lnk.id)}
                              aria-label={`Remover vínculo ${lnk.code}`}
                              className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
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

      {/* Modal Criar / Editar Registro Discovery Tech */}
      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title={
          editingItem
            ? `Editar Registro ${editingItem.id}`
            : 'Novo Registro de Discovery Tech'
        }
        description="Preencha pergunta, resposta (ou deixe em branco se ainda pendente), fonte, responsável, prioridade, data e status de validação."
      >
        <form onSubmit={handleSaveSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="dsc-domain">Domínio Técnico</Label>
              <Select
                id="dsc-domain"
                value={form.domain}
                onChange={(e) =>
                  setForm((p) => ({ ...p, domain: e.target.value as DiscoveryDomain }))
                }
              >
                {DOMAINS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dsc-priority">Prioridade</Label>
              <Select
                id="dsc-priority"
                value={form.priority}
                onChange={(e) =>
                  setForm((p) => ({ ...p, priority: e.target.value as DiscoveryPriority }))
                }
              >
                {PRIORITIES.map((pr) => (
                  <option key={pr} value={pr}>
                    {pr}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="dsc-question">Pergunta de Levantamento</Label>
            <Textarea
              id="dsc-question"
              required
              rows={3}
              value={form.question}
              onChange={(e) => setForm((p) => ({ ...p, question: e.target.value }))}
              placeholder="Ex.: Qual a latência máxima aceitável e a franquia mensal do enlace satelital previsto?"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="dsc-answer">Resposta Obtida (deixe vazio se pendente)</Label>
            <Textarea
              id="dsc-answer"
              rows={4}
              value={form.answer}
              onChange={(e) => setForm((p) => ({ ...p, answer: e.target.value }))}
              placeholder="Registre a resposta oficial coletada na reunião Deep Dive ou documentação técnica..."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="dsc-source">Fonte</Label>
              <Input
                id="dsc-source"
                required
                value={form.source}
                onChange={(e) => setForm((p) => ({ ...p, source: e.target.value }))}
                placeholder="Ex.: Deep Dive CEDRA/Newon (02/12/2026)"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dsc-owner">Responsável</Label>
              <Input
                id="dsc-owner"
                required
                value={form.owner}
                onChange={(e) => setForm((p) => ({ ...p, owner: e.target.value }))}
                placeholder="Ex.: Engenharia Newon / NetDefesa"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="dsc-date">Data</Label>
              <Input
                id="dsc-date"
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dsc-status">Status de Validação</Label>
              <Select
                id="dsc-status"
                value={form.validationStatus}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    validationStatus: e.target.value as DiscoveryValidationStatus,
                  }))
                }
              >
                {VALIDATION_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDialogOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit">
              {editingItem ? 'Salvar Alterações' : 'Adicionar Registro'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Modal Vincular RF / RNF / RN / Risco / Caso de Teste */}
      <Dialog
        open={Boolean(linkTargetItem)}
        onClose={() => setLinkTargetItem(null)}
        title={`Vincular Artefato — ${linkTargetItem?.id ?? ''}`}
        description="Relacione esta pergunta/resposta a Requisitos Funcionais (RF), Não Funcionais (RNF), Regras de Negócio (RN), Riscos ou Casos de Teste."
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleAddLinkSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="lnk-type">Tipo de Vínculo</Label>
              <Select
                id="lnk-type"
                value={linkForm.type}
                onChange={(e) =>
                  setLinkForm((p) => ({
                    ...p,
                    type: e.target.value as DiscoveryLinkType,
                  }))
                }
              >
                {LINK_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lnk-code">Código (opcional)</Label>
              <Input
                id="lnk-code"
                value={linkForm.code}
                onChange={(e) => setLinkForm((p) => ({ ...p, code: e.target.value }))}
                placeholder="Ex.: RF-04, RNF-02, RN-03, CT-05"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="lnk-summary">Descrição do Requisito, Risco ou Caso de Teste</Label>
            <Textarea
              id="lnk-summary"
              required
              rows={3}
              value={linkForm.summary}
              onChange={(e) => setLinkForm((p) => ({ ...p, summary: e.target.value }))}
              placeholder="Ex.: Validar que HMAC-SHA256 rejeita pacotes alterados em trânsito mantendo confidencialidade via AES-GCM."
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLinkTargetItem(null)}
            >
              Cancelar
            </Button>
            <Button type="submit">Salvar Vínculo</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
