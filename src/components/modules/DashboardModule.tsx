import * as React from 'react';
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Cpu,
  FileDown,
  FlaskConical,
  GitBranch,
  Layers,
  Milestone,
} from 'lucide-react';
import type { AppState, ModuleId } from '../../types/domain';
import { computeExecutiveMetrics, MODE_LABELS } from '../../lib/storage';
import { formatDateBR, formatPercent } from '../../lib/utils';
import { BrandLogo } from '../ui/BrandLogo';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Progress } from '../ui/primitives';

interface DashboardModuleProps {
  state: AppState;
  onNavigate: (module: ModuleId) => void;
  onExportPdf: () => void;
  pdfExportFeedback: string | null;
}

const SEVERITY_STYLES: Record<string, string> = {
  Crítica: 'text-rose-400 font-semibold',
  Alta: 'text-amber-400 font-semibold',
  Média: 'text-cyan-300 font-medium',
  Informativa: 'text-emerald-400 font-medium',
};

export function DashboardModule({
  state,
  onNavigate,
  onExportPdf,
  pdfExportFeedback,
}: DashboardModuleProps) {
  const metrics = React.useMemo(() => computeExecutiveMetrics(state), [state]);
  const isDemo = state.mode === 'demo';

  const shortcuts: Array<{
    id: ModuleId;
    title: string;
    subtitle: string;
    metric: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'discovery',
      title: 'Discovery Tech',
      subtitle: 'Levantamento Deep Dive CEDRA/Newon com vínculos RF/RNF/RN/Riscos/CT',
      metric: `${metrics.discoveryAnswered}/${metrics.discoveryTotal} respondidas · ${metrics.discoveryTotalLinks} vínculos`,
      icon: Compass,
    },
    {
      id: 'architecture',
      title: 'Arquitetura Interativa',
      subtitle: 'Fluxo ponta a ponta separando HMAC-SHA256 de confidencialidade',
      metric: '4 nós · 3 cenários',
      icon: GitBranch,
    },
    {
      id: 'lab',
      title: 'Laboratório IoT',
      subtitle: 'Referência vs. Protegida (latência, bytes, mensagens e integridade)',
      metric: `${state.labRuns.length} registro(s) salvo(s)`,
      icon: FlaskConical,
    },
    {
      id: 'inventory',
      title: 'Ativos e Matriz 5×5',
      subtitle: 'Inventário por camada/criticidade e matriz de riscos interativa',
      metric: `${metrics.totalAssets} ativos · ${metrics.totalRisks} riscos`,
      icon: Layers,
    },
    {
      id: 'requirements',
      title: 'Requisitos e Evidências',
      subtitle: 'Conformidade condicionada a evidências SHA-256 + exportação CSV/JSON',
      metric: `${metrics.compliantRequirements}/${metrics.totalRequirements} conformes`,
      icon: ClipboardCheck,
    },
    {
      id: 'poc',
      title: 'Etapas, PoC e Relatórios',
      subtitle: 'Etapa atual Discovery Tech · aprovação/execução PoC e Markdown',
      metric: `${metrics.pocOverallProgress}% consolidado`,
      icon: Milestone,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Cabeçalho executivo */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-[#1b3458] pb-5">
        <div className="flex items-start gap-4">
          <BrandLogo className="h-16 w-16 sm:h-[72px] sm:w-[72px] rounded-full mt-0.5" />
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-cyan-400">
              {MODE_LABELS[state.mode]} · {state.meetingContext}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Dashboard Executivo de Segurança IoT
            </h1>
            <p className="text-sm text-slate-400 max-w-2xl">
              Etapa atual: <strong className="text-slate-200">{state.projectStage}</strong> ·{' '}
              {state.pocApprovalStatus}.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button variant="secondary" onClick={() => onNavigate('discovery')}>
            <Compass className="h-4 w-4 text-cyan-300" />
            Abrir Discovery Tech
          </Button>
          <Button onClick={onExportPdf} size="lg" className="shadow-sm">
            <FileDown className="h-4 w-4" />
            Exportar relatório PDF
          </Button>
        </div>
      </div>

      {/* Faixa de transparência de modo */}
      <div
        className={`rounded-xl border px-4 py-3 text-xs leading-relaxed ${
          isDemo
            ? 'border-amber-500/40 bg-amber-500/10 text-amber-100'
            : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-100'
        }`}
      >
        {isDemo ? (
          <span>
            <strong className="text-amber-300">Modo Demonstração (Dados Fictícios e Simulados):</strong>{' '}
            todos os indicadores, responsáveis, riscos, prazos e resultados exibidos neste modo
            pertencem ao cenário ilustrativo da Fazenda Experimental Cerrado Digital e estão
            isolados do modo real Newon/CEDRA.
          </span>
        ) : (
          <span>
            <strong className="text-emerald-300">Modo Projeto Real — Newon/CEDRA:</strong> base
            exclusiva para o Deep Dive de 02/12/2026 (15h–16h), sem dados fictícios. KPIs,
            requisitos e resultados permanecem pendentes até levantamento e validação conjunta;
            aprovação e execução da PoC estão pendentes.
          </span>
        )}
      </div>

      {pdfExportFeedback && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{pdfExportFeedback}</span>
        </div>
      )}

      {/* 4 KPIs Executivos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>
              {isDemo ? 'Postura Cibernética (Simulada)' : 'Postura Cibernética'}
            </CardDescription>
            <CardTitle
              className={`text-3xl font-bold tabular-nums ${
                metrics.cyberPostureScore !== null ? 'text-emerald-400' : 'text-amber-300 text-2xl pt-1'
              }`}
            >
              {metrics.cyberPostureScore !== null ? (
                <>
                  {metrics.cyberPostureScore}
                  <span className="text-base font-medium text-slate-400">/100</span>
                </>
              ) : (
                'Pendente'
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <Progress value={metrics.cyberPostureScore ?? 0} className="mb-2.5" />
            <p className="text-xs text-slate-400 tabular-nums">
              {metrics.compliancePct !== null
                ? `Conformidade com evidência: ${formatPercent(metrics.compliancePct)} · ${metrics.totalEvidences} evidências`
                : 'Pendente de definição de requisitos e riscos reais'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>
              {isDemo ? 'Disponibilidade / Entrega Satelital (Simulada)' : 'Entrega / Enlace Satelital'}
            </CardDescription>
            <CardTitle
              className={`text-3xl font-bold tabular-nums ${
                metrics.satAvailabilityPct !== null ? 'text-cyan-300' : 'text-amber-300 text-2xl pt-1'
              }`}
            >
              {metrics.satAvailabilityPct !== null
                ? formatPercent(metrics.satAvailabilityPct)
                : 'Pendente'}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <Progress
              value={metrics.satAvailabilityPct ?? 0}
              barClassName="bg-cyan-400"
              className="mb-2.5"
            />
            <p className="text-xs text-slate-400">
              {metrics.latestLabOrigin
                ? `Origem do resultado: ${metrics.latestLabOrigin}`
                : 'Aguardando medição local ou validação em ambiente real'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>
              {isDemo ? 'Integridade HMAC-SHA256 (Simulada)' : 'Integridade HMAC-SHA256'}
            </CardDescription>
            <CardTitle
              className={`text-3xl font-bold tabular-nums ${
                metrics.hmacIntegrityPct !== null ? 'text-emerald-300' : 'text-amber-300 text-2xl pt-1'
              }`}
            >
              {metrics.hmacIntegrityPct !== null
                ? formatPercent(metrics.hmacIntegrityPct)
                : 'Pendente'}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <Progress
              value={metrics.hmacIntegrityPct ?? 0}
              barClassName="bg-emerald-400"
              className="mb-2.5"
            />
            <p className="text-xs text-slate-400">
              Autenticidade/integridade (distinta de cifragem de confidencialidade)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>
              {isDemo ? 'Riscos Críticos Abertos (Fictícios)' : 'Riscos Críticos Abertos'}
            </CardDescription>
            <CardTitle
              className={`text-3xl font-bold tabular-nums ${
                metrics.totalRisks === 0
                  ? 'text-amber-300 text-2xl pt-1'
                  : metrics.criticalRisksOpen > 0
                    ? 'text-rose-400'
                    : 'text-emerald-400'
              }`}
            >
              {metrics.totalRisks === 0 ? (
                'Pendente'
              ) : (
                <>
                  {metrics.criticalRisksOpen}
                  <span className="text-base font-medium text-slate-400">
                    {' '}
                    / {metrics.totalRisks} totais
                  </span>
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <Progress
              value={
                metrics.totalRisks > 0
                  ? Math.round((metrics.mitigatedRisks / metrics.totalRisks) * 100)
                  : 0
              }
              barClassName={metrics.criticalRisksOpen > 0 ? 'bg-amber-500' : 'bg-emerald-500'}
              className="mb-2.5"
            />
            <p className="text-xs text-slate-400 tabular-nums">
              {metrics.totalRisks > 0
                ? `${metrics.mitigatedRisks} mitigados · ${metrics.criticalAssets} ativos críticos`
                : '0 riscos cadastrados — iniciar levantamento no Discovery Tech'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico de Tendência (ou Estado Pendente no Modo Real) + Avanço das Etapas */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <Card className="xl:col-span-7 flex flex-col">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <CardTitle>
                {isDemo
                  ? 'Tendência de Integridade, Satélite e Bloqueios (14 dias simulados)'
                  : 'Série Histórica de Telemetria e Segurança (Projeto Real)'}
              </CardTitle>
              <CardDescription>
                {isDemo
                  ? 'Série demonstrativa fictícia comparando integridade HMAC (%), disponibilidade satelital (%) e bloqueios SOC'
                  : 'Sem dados fictícios: a série histórica será populada após aprovação da PoC e coleta em bancada ou ambiente real'}
              </CardDescription>
            </div>
            {state.trendSeries.length > 0 && (
              <div className="flex items-center gap-4 text-xs text-slate-400 shrink-0">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-xs bg-emerald-400" />
                  HMAC (%)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-xs bg-cyan-400" />
                  Satélite (%)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-xs bg-slate-500" />
                  Bloqueios
                </span>
              </div>
            )}
          </CardHeader>
          <CardContent className="flex-1 min-h-[280px] flex flex-col justify-center">
            {state.trendSeries.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#1f3b64] bg-[#061121] p-6 text-center space-y-3">
                <p className="text-sm font-semibold text-white">
                  Métricas de série temporal pendentes de validação
                </p>
                <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                  No modo Projeto Real (Newon/CEDRA), nenhum gráfico de telemetria é fabricado.
                  Conduza o levantamento no Discovery Tech e registre medições locais ou em ambiente
                  real no Laboratório IoT.
                </p>
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  <Button size="sm" onClick={() => onNavigate('discovery')}>
                    Ir para Discovery Tech
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => onNavigate('lab')}>
                    Registrar Medição no Lab IoT
                  </Button>
                </div>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <ComposedChart
                  data={state.trendSeries}
                  margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="hmacGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="satGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#22D3EE" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#173052" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="day"
                    stroke="#64748b"
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={{ stroke: '#1b3458' }}
                  />
                  <YAxis
                    yAxisId="pct"
                    domain={[94, 100]}
                    stroke="#64748b"
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={false}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <YAxis
                    yAxisId="count"
                    orientation="right"
                    domain={[0, 35]}
                    stroke="#64748b"
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#061121',
                      borderColor: '#1f3b64',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#f1f5f9',
                    }}
                    formatter={(value, name) => {
                      const num = typeof value === 'number' ? value : Number(value ?? 0);
                      if (name === 'hmacIntegrity') return [`${num.toFixed(1)}%`, 'Integridade HMAC (Sim.)'];
                      if (name === 'satAvailability') return [`${num.toFixed(1)}%`, 'Disp. Satelital (Sim.)'];
                      return [num, 'Eventos Bloqueados (Sim.)'];
                    }}
                  />
                  <Bar
                    yAxisId="count"
                    dataKey="blockedEvents"
                    fill="#1e3b66"
                    radius={[3, 3, 0, 0]}
                    barSize={14}
                  />
                  <Area
                    yAxisId="pct"
                    type="monotone"
                    dataKey="satAvailability"
                    stroke="#22D3EE"
                    strokeWidth={2}
                    fill="url(#satGrad)"
                  />
                  <Area
                    yAxisId="pct"
                    type="monotone"
                    dataKey="hmacIntegrity"
                    stroke="#10B981"
                    strokeWidth={2.2}
                    fill="url(#hmacGrad)"
                  />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-5 flex flex-col">
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>Etapas do Projeto e PoC</CardTitle>
              <CardDescription>
                {state.pocApprovalStatus} · Progresso consolidado: {metrics.pocOverallProgress}%
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => onNavigate('poc')}>
              Gerenciar Etapas
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              {state.pocPhases.map((phase) => (
                <div key={phase.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-200 truncate">{phase.name}</span>
                    <span className="font-mono tabular-nums text-cyan-300 shrink-0">
                      {phase.progress}%
                    </span>
                  </div>
                  <Progress
                    value={phase.progress}
                    barClassName={
                      phase.progress === 100
                        ? 'bg-emerald-500'
                        : phase.progress > 0
                          ? 'bg-cyan-400'
                          : 'bg-slate-600'
                    }
                  />
                  <div className="flex items-center justify-between text-[11px] text-slate-400 gap-2">
                    <span className="truncate">
                      {phase.status} · {phase.owner}
                    </span>
                    <span className="tabular-nums shrink-0">
                      {phase.dueDate ? `Prazo: ${formatDateBR(phase.dueDate)}` : 'Prazo: Pendente'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Eventos do SOC */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <CardTitle>
              {isDemo ? 'Eventos Simulados do SOC Agrícola' : 'Eventos de Segurança e Laboratório'}
            </CardTitle>
            <CardDescription>
              {isDemo
                ? 'Correlação demonstrativa fictícia de alertas HMAC, política mTLS e resiliência satelital'
                : 'Nenhum evento simulado pré-carregado — apenas registros gerados ou validados neste modo aparecerão aqui'}
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={() => onNavigate('lab')}>
            Abrir Laboratório IoT
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Button>
        </CardHeader>
        <CardContent>
          {state.socEvents.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              Nenhum evento registrado ainda no modo Projeto Real — Newon/CEDRA.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1b3458] text-xs font-medium text-slate-400">
                    <th className="py-2.5 pr-4">Hora</th>
                    <th className="py-2.5 pr-4">Ativo / Origem</th>
                    <th className="py-2.5 pr-4">Evento Detectado</th>
                    <th className="py-2.5 pr-4">Severidade</th>
                    <th className="py-2.5">Ação / Observação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#132947] text-sm">
                  {state.socEvents.map((ev) => (
                    <tr key={ev.id} className="hover:bg-[#0f223d]/60 transition-colors">
                      <td className="py-3 pr-4 font-mono text-xs tabular-nums text-slate-300 whitespace-nowrap">
                        {ev.timestamp}
                      </td>
                      <td className="py-3 pr-4 font-medium text-slate-100 whitespace-nowrap">
                        {ev.asset}
                      </td>
                      <td className="py-3 pr-4 text-slate-300">{ev.eventType}</td>
                      <td className="py-3 pr-4 whitespace-nowrap text-xs">
                        <span className={SEVERITY_STYLES[ev.severity] ?? 'text-slate-300'}>
                          {ev.severity}
                        </span>
                      </td>
                      <td className="py-3 text-xs text-slate-400">{ev.actionTaken}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Atalhos Rápidos */}
      <section aria-label="Atalhos rápidos dos módulos" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">Atalhos Rápidos dos Módulos</h2>
          <span className="text-xs text-slate-400">
            Persistência isolada por modo no localStorage
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {shortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="group text-left rounded-xl border border-[#1b3458] bg-[#0b192e] p-4 hover:border-cyan-400/50 hover:bg-[#0f223d] transition-colors cursor-pointer flex flex-col justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-cyan-400">
                    <Icon className="h-4 w-4" />
                    <ArrowUpRight className="h-4 w-4 text-slate-500 group-hover:text-cyan-300 transition-colors" />
                  </div>
                  <p className="text-sm font-semibold text-white">{item.title}</p>
                  <p className="text-xs text-slate-400 leading-relaxed">{item.subtitle}</p>
                </div>
                <p className="text-xs font-mono tabular-nums text-emerald-400 pt-2 border-t border-[#152d4f]">
                  {item.metric}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <Cpu className="h-3.5 w-3.5 text-slate-500" />
          Base ativa: {MODE_LABELS[state.mode]} ({state.projectCode})
        </span>
        <span>
          {isDemo
            ? 'Todos os valores acima são fictícios/simulados para demonstração.'
            : 'Projeto real isolado · Sem dados fictícios.'}
        </span>
      </div>
    </div>
  );
}
