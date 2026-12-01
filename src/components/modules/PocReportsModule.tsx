import * as React from 'react';
import { Check, Copy, Download, FileDown, Save } from 'lucide-react';
import type { AppState, PocPhase, PocPhaseStatus } from '../../types/domain';
import { generateConsolidatedMarkdown } from '../../lib/reportGenerator';
import { formatDateBR } from '../../lib/utils';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Progress,
  Select,
  Slider,
  Textarea,
} from '../ui/primitives';

interface PocReportsModuleProps {
  state: AppState;
  onUpdatePhase: (phase: PocPhase) => void;
  onExportPdf: () => void;
}

const PHASE_STATUSES: PocPhaseStatus[] = [
  'Concluída',
  'Em Andamento',
  'Planejada',
  'Atenção',
  'Pendente de Aprovação',
  'Pendente de Execução',
];

const PHASE_STATUS_STYLE: Record<PocPhaseStatus, string> = {
  Concluída: 'text-emerald-400',
  'Em Andamento': 'text-cyan-300',
  Planejada: 'text-slate-300',
  Atenção: 'text-amber-400',
  'Pendente de Aprovação': 'text-amber-300',
  'Pendente de Execução': 'text-slate-400',
};

/**
 * Renderização segura de prévia Markdown sem uso de dangerouslySetInnerHTML.
 */
function SafeMarkdownPreview({ markdown }: { markdown: string }) {
  const lines = markdown.split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith('# ')) {
      elements.push(
        <h2 key={i} className="text-xl font-bold text-white mt-2 mb-3">
          {line.slice(2)}
        </h2>
      );
      i++;
      continue;
    }

    if (line.startsWith('## ')) {
      elements.push(
        <h3
          key={i}
          className="text-base font-semibold text-emerald-400 mt-5 mb-2 border-b border-[#1b3458] pb-1"
        >
          {line.slice(3)}
        </h3>
      );
      i++;
      continue;
    }

    if (line.startsWith('### ')) {
      elements.push(
        <h4 key={i} className="text-sm font-semibold text-cyan-300 mt-4 mb-1.5">
          {line.slice(4)}
        </h4>
      );
      i++;
      continue;
    }

    if (line.trim() === '---') {
      elements.push(<hr key={i} className="border-[#1b3458] my-4" />);
      i++;
      continue;
    }

    // Tabela Markdown
    if (line.trim().startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|')) {
      const headerCells = line
        .split('|')
        .slice(1, -1)
        .map((c) => c.trim());
      i += 2; // pula separador | :--- |
      const bodyRows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        bodyRows.push(
          lines[i]
            .split('|')
            .slice(1, -1)
            .map((c) => c.trim().replace(/\*\*/g, ''))
        );
        i++;
      }
      elements.push(
        <div key={`tbl-${i}`} className="overflow-x-auto my-3">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#1b3458] text-slate-400">
                {headerCells.map((h, idx) => (
                  <th key={idx} className="py-2 pr-3 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#132947] text-slate-200">
              {bodyRows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="py-2 pr-3 align-top">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    if (line.startsWith('- ')) {
      elements.push(
        <p key={i} className="text-xs text-slate-300 pl-3 my-1 leading-relaxed">
          • {line.slice(2).replace(/\*\*/g, '')}
        </p>
      );
      i++;
      continue;
    }

    if (line.trim().startsWith('Hash SHA-256:')) {
      elements.push(
        <p key={i} className="text-[11px] font-mono text-cyan-300 pl-5 mb-2 break-all">
          {line.trim().replace(/`/g, '')}
        </p>
      );
      i++;
      continue;
    }

    if (line.trim().length > 0) {
      elements.push(
        <p key={i} className="text-xs text-slate-300 my-1.5 leading-relaxed">
          {line.replace(/\*\*/g, '').replace(/\*/g, '')}
        </p>
      );
    }
    i++;
  }

  return <div>{elements}</div>;
}

export function PocReportsModule({
  state,
  onUpdatePhase,
  onExportPdf,
}: PocReportsModuleProps) {
  const [selectedPhaseId, setSelectedPhaseId] = React.useState<string>(
    state.pocPhases[0]?.id ?? ''
  );
  const [notesDraft, setNotesDraft] = React.useState<string>('');
  const [ownerDraft, setOwnerDraft] = React.useState<string>('');
  const [dueDateDraft, setDueDateDraft] = React.useState<string>('');
  const [savedNotice, setSavedNotice] = React.useState<boolean>(false);

  const [reportView, setReportView] = React.useState<'preview' | 'raw'>('preview');
  const [copiedMd, setCopiedMd] = React.useState(false);

  const selectedPhase =
    state.pocPhases.find((p) => p.id === selectedPhaseId) ?? state.pocPhases[0];

  React.useEffect(() => {
    setSelectedPhaseId(state.pocPhases[0]?.id ?? '');
  }, [state.mode]);

  React.useEffect(() => {
    if (selectedPhase) {
      setNotesDraft(selectedPhase.technicalNotes);
      setOwnerDraft(selectedPhase.owner);
      setDueDateDraft(selectedPhase.dueDate);
    }
  }, [selectedPhase?.id, state.mode]);

  const overallProgress = React.useMemo(() => {
    if (state.pocPhases.length === 0) return 0;
    return Math.round(
      state.pocPhases.reduce((acc, p) => acc + p.progress, 0) / state.pocPhases.length
    );
  }, [state.pocPhases]);

  const consolidatedMarkdown = React.useMemo(
    () => generateConsolidatedMarkdown(state),
    [state]
  );

  const handleSavePhaseDetails = () => {
    if (!selectedPhase) return;
    onUpdatePhase({
      ...selectedPhase,
      owner: ownerDraft.trim() || selectedPhase.owner,
      dueDate: dueDateDraft,
      technicalNotes: notesDraft,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleProgressSlider = (phase: PocPhase, nextProgress: number) => {
    const inferredStatus: PocPhaseStatus =
      nextProgress === 100
        ? 'Concluída'
        : nextProgress === 0
          ? phase.status === 'Pendente de Aprovação' || phase.status === 'Pendente de Execução'
            ? phase.status
            : 'Planejada'
          : phase.status === 'Concluída' ||
              phase.status === 'Planejada' ||
              phase.status === 'Pendente de Aprovação' ||
              phase.status === 'Pendente de Execução'
            ? 'Em Andamento'
            : phase.status;
    onUpdatePhase({
      ...phase,
      progress: nextProgress,
      status: inferredStatus,
    });
  };

  const handleCopyMarkdown = () => {
    navigator.clipboard?.writeText(consolidatedMarkdown).catch(() => {});
    setCopiedMd(true);
    window.setTimeout(() => setCopiedMd(false), 2000);
  };

  const handleDownloadMarkdown = () => {
    const blob = new Blob([consolidatedMarkdown], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NetDefesa-Agro-Lab-Relatorio-Consolidado.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-[#1b3458] pb-5">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-cyan-400">
            Etapa atual: {state.projectStage} · {state.pocApprovalStatus}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Etapas do Projeto, PoC e Relatórios
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Acompanhe o estágio atual ({state.meetingContext}), ajuste progresso e notas técnicas e
            gere relatórios consolidados em Markdown e PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="secondary" onClick={handleDownloadMarkdown}>
            <Download className="h-4 w-4" />
            Baixar .md
          </Button>
          <Button onClick={onExportPdf}>
            <FileDown className="h-4 w-4" />
            Exportar relatório PDF
          </Button>
        </div>
      </div>

      {/* Progresso Geral da PoC */}
      <Card>
        <CardContent className="pt-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2.5">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Progresso Consolidado da PoC — {state.farmName}
              </h2>
              <p className="text-xs text-slate-400">
                Média das {state.pocPhases.length} fases · Atualização imediata no Dashboard e no
                PDF
              </p>
            </div>
            <span className="text-2xl font-bold font-mono tabular-nums text-emerald-400">
              {overallProgress}%
            </span>
          </div>
          <Progress value={overallProgress} className="h-2.5" />
        </CardContent>
      </Card>

      {/* Cronograma Interativo de 5 Fases + Editor de Notas Técnicas */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <Card className="xl:col-span-7">
          <CardHeader>
            <CardTitle>Cronograma Interativo das 5 Fases</CardTitle>
            <CardDescription>
              Ajuste o controle deslizante de progresso ou selecione uma fase para editar notas
              técnicas e prazo
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-[#152d4f]">
            {state.pocPhases.map((phase) => {
              const isSelected = selectedPhase?.id === phase.id;
              return (
                <div
                  key={phase.id}
                  onClick={() => setSelectedPhaseId(phase.id)}
                  className={`py-4 first:pt-1 last:pb-1 transition-colors cursor-pointer rounded-lg px-3 -mx-3 ${
                    isSelected ? 'bg-[#0f223d]' : 'hover:bg-[#0f223d]/45'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-white">{phase.name}</p>
                      <p className="text-xs text-slate-400">
                        {phase.owner} ·{' '}
                        {phase.dueDate ? `Prazo: ${formatDateBR(phase.dueDate)}` : 'Prazo: Pendente'}
                      </p>
                    </div>
                    <div
                      className="flex items-center gap-2 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Select
                        value={phase.status}
                        onChange={(e) =>
                          onUpdatePhase({
                            ...phase,
                            status: e.target.value as PocPhaseStatus,
                          })
                        }
                        aria-label={`Status da ${phase.name}`}
                        className={`h-8 w-36 text-xs font-medium ${PHASE_STATUS_STYLE[phase.status]}`}
                      >
                        {PHASE_STATUSES.map((st) => (
                          <option key={st} value={st} className="text-slate-100">
                            {st}
                          </option>
                        ))}
                      </Select>
                      <span className="w-11 text-right font-mono text-xs font-semibold tabular-nums text-cyan-300">
                        {phase.progress}%
                      </span>
                    </div>
                  </div>

                  <div className="mt-3" onClick={(e) => e.stopPropagation()}>
                    <Slider
                      value={phase.progress}
                      min={0}
                      max={100}
                      step={5}
                      ariaLabel={`Progresso da ${phase.name}`}
                      onChange={(val) => handleProgressSlider(phase, val)}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Detalhes e Notas Técnicas da Fase Selecionada */}
        {selectedPhase && (
          <Card className="xl:col-span-5">
            <CardHeader>
              <CardDescription>Fase {selectedPhase.order} de 5 · Editor Técnico</CardDescription>
              <CardTitle>{selectedPhase.name}</CardTitle>
              <p className="text-xs text-slate-300 pt-1 leading-relaxed">
                {selectedPhase.objective}
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-xs font-medium text-cyan-300 mb-1.5">Entregáveis Previstos</p>
                <ul className="space-y-1 text-xs text-slate-300">
                  {selectedPhase.deliverables.map((d, idx) => (
                    <li key={idx}>• {d}</li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#152d4f]">
                <div className="space-y-1.5">
                  <Label htmlFor="poc-owner">Responsável</Label>
                  <Input
                    id="poc-owner"
                    value={ownerDraft}
                    onChange={(e) => setOwnerDraft(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="poc-due">Prazo</Label>
                  <Input
                    id="poc-due"
                    type="date"
                    value={dueDateDraft}
                    onChange={(e) => setDueDateDraft(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="poc-notes">Notas Técnicas da Fase</Label>
                <Textarea
                  id="poc-notes"
                  rows={5}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Registre observações de campo, resultados de bancada ou pendências..."
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-emerald-400">
                  {savedNotice ? 'Notas salvas no localStorage.' : ''}
                </span>
                <Button onClick={handleSavePhaseDetails} size="sm">
                  <Save className="h-3.5 w-3.5" />
                  Salvar Notas da Fase
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Gerador Local de Relatório Consolidado em Markdown */}
      <Card>
        <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <CardTitle>Gerador Local de Relatório Consolidado em Markdown</CardTitle>
            <CardDescription>
              Compilado automaticamente a partir dos dados cadastrados em todos os módulos (com
              identificação dos dados simulados)
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-lg border border-[#1b3458] bg-[#061121] p-1">
              <button
                type="button"
                onClick={() => setReportView('preview')}
                className={`px-3 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                  reportView === 'preview'
                    ? 'bg-[#0f223d] text-cyan-200 font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Prévia Formatada
              </button>
              <button
                type="button"
                onClick={() => setReportView('raw')}
                className={`px-3 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                  reportView === 'raw'
                    ? 'bg-[#0f223d] text-cyan-200 font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Markdown Bruto
              </button>
            </div>

            <Button variant="secondary" size="sm" onClick={handleCopyMarkdown}>
              {copiedMd ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Markdown Copiado
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copiar Markdown
                </>
              )}
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {reportView === 'preview' ? (
            <div className="rounded-xl border border-[#1b3458] bg-[#061121] p-5 max-h-[540px] overflow-y-auto">
              <SafeMarkdownPreview markdown={consolidatedMarkdown} />
            </div>
          ) : (
            <pre className="rounded-xl border border-[#1b3458] bg-[#061121] p-5 max-h-[540px] overflow-auto text-xs font-mono text-slate-200 leading-relaxed whitespace-pre-wrap">
              <code>{consolidatedMarkdown}</code>
            </pre>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
