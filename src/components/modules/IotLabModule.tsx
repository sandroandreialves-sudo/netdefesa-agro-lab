import * as React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ClipboardPlus, Play, Trash2 } from 'lucide-react';
import type {
  AppState,
  LabConfig,
  LabRun,
  PacketIntegrityState,
  ResultOrigin,
  SecurityProfileId,
} from '../../types/domain';
import {
  createManualMeasurementRun,
  runDeterministicSimulation,
  SECURITY_PROFILES,
} from '../../lib/simulator';
import { formatDateTimeBR, formatPercent } from '../../lib/utils';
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
  Slider,
  Textarea,
} from '../ui/primitives';

interface IotLabModuleProps {
  state: AppState;
  onAddLabRun: (run: LabRun) => void;
  onClearLabHistory: () => void;
}

const PACKET_STATE_STYLE: Record<PacketIntegrityState, string> = {
  'Íntegro (HMAC Válido)': 'text-emerald-400 font-medium',
  'Adulterado e Bloqueado': 'text-cyan-300 font-semibold',
  'Adulterado Aceito (Risco)': 'text-rose-400 font-semibold',
  'Retransmitido com Sucesso': 'text-emerald-300 font-medium',
  'Perdido no Enlace': 'text-amber-400 font-medium',
};

const ORIGIN_STYLE: Record<ResultOrigin, string> = {
  Simulado: 'text-amber-300 border-amber-500/40 bg-amber-500/10',
  'Medido Localmente': 'text-cyan-300 border-cyan-500/40 bg-cyan-500/10',
  'Validado em Ambiente Real': 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10',
};

export function IotLabModule({
  state,
  onAddLabRun,
  onClearLabHistory,
}: IotLabModuleProps) {
  const initialConfig: LabConfig = state.labRuns[0]?.config ?? {
    profile: 'netdefesa',
    sensorCount: 48,
    satelliteLossPct: 12,
    tamperingPct: 10,
  };

  const [config, setConfig] = React.useState<LabConfig>(initialConfig);
  const [selectedRunId, setSelectedRunId] = React.useState<string | null>(
    state.labRuns[0]?.id ?? null
  );
  const [packetFilter, setPacketFilter] = React.useState<string>('Todos');

  // Modal de registro de medição local (bancada) ou validação em ambiente real
  const [manualDialogOpen, setManualDialogOpen] = React.useState(false);
  const [manualForm, setManualForm] = React.useState({
    origin: 'Medido Localmente' as Exclude<ResultOrigin, 'Simulado'>,
    sensorCount: 10,
    messagesSent: 100,
    refLatencyMs: 420,
    refBytesPerPacket: 112,
    refMessagesDelivered: 94,
    refIntegrityPct: 90.0,
    protLatencyMs: 455,
    protBytesPerPacket: 138,
    protMessagesDelivered: 99,
    protIntegrityPct: 100.0,
    notes: '',
  });

  // Mantém seleção coerente ao trocar de modo
  React.useEffect(() => {
    setSelectedRunId(state.labRuns[0]?.id ?? null);
  }, [state.mode]);

  const livePreviewRun = React.useMemo(
    () => runDeterministicSimulation(config),
    [config]
  );

  const inspectedRun = React.useMemo(() => {
    if (!selectedRunId) return livePreviewRun;
    return state.labRuns.find((r) => r.id === selectedRunId) ?? livePreviewRun;
  }, [selectedRunId, state.labRuns, livePreviewRun]);

  const handleRunSimulation = () => {
    const newRun = runDeterministicSimulation(config, new Date().toISOString());
    onAddLabRun(newRun);
    setSelectedRunId(newRun.id);
  };

  const handleSaveManualMeasurement = (e: React.FormEvent) => {
    e.preventDefault();
    const run = createManualMeasurementRun(manualForm);
    onAddLabRun(run);
    setSelectedRunId(run.id);
    setManualDialogOpen(false);
  };

  const handleConfigChange = (patch: Partial<LabConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
    setSelectedRunId(null);
  };

  const comparativePercentData = [
    {
      metric: 'Integridade (%)',
      Referencia: inspectedRun.baselineMetrics.integrityPct,
      Protegida: inspectedRun.netdefesaMetrics.integrityPct,
    },
    {
      metric: 'Entrega (%)',
      Referencia: inspectedRun.baselineMetrics.deliveryRatePct,
      Protegida: inspectedRun.netdefesaMetrics.deliveryRatePct,
    },
  ];

  const comparativeOverheadData = [
    {
      metric: 'Latência (ms)',
      Referencia: inspectedRun.baselineMetrics.avgLatencyMs,
      Protegida: inspectedRun.netdefesaMetrics.avgLatencyMs,
    },
    {
      metric: 'Bytes / Pacote',
      Referencia: inspectedRun.baselineMetrics.avgBytesPerPacket,
      Protegida: inspectedRun.netdefesaMetrics.avgBytesPerPacket,
    },
  ];

  const filteredPackets = inspectedRun.packets.filter((pkt) => {
    if (packetFilter === 'Todos') return true;
    return pkt.state === packetFilter;
  });

  const activeProfileMeta = SECURITY_PROFILES[inspectedRun.config.profile];
  const bytesDelta =
    inspectedRun.netdefesaMetrics.avgBytesPerPacket -
    inspectedRun.baselineMetrics.avgBytesPerPacket;
  const latencyDelta =
    inspectedRun.netdefesaMetrics.avgLatencyMs -
    inspectedRun.baselineMetrics.avgLatencyMs;

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between border-b border-[#1b3458] pb-5">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-cyan-400">
            Comparativo Referência vs. Protegida · Classificação explícita de origem (Simulado,
            Medido Localmente ou Validado em Ambiente Real)
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Laboratório Demonstrativo IoT
          </h1>
          <p className="text-sm text-slate-400 max-w-3xl">
            Compare comunicação de referência e comunicação protegida considerando latência, bytes
            transmitidos, mensagens entregues e integridade.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="secondary" onClick={() => setManualDialogOpen(true)}>
            <ClipboardPlus className="h-4 w-4 text-cyan-300" />
            Registrar Medição Local / Real
          </Button>
          <Button onClick={handleRunSimulation}>
            <Play className="h-4 w-4" />
            Executar Simulação (Simulado)
          </Button>
        </div>
      </div>

      {/* Aviso técnico de rigor criptográfico e origem */}
      <div className="rounded-xl border border-[#1b3458] bg-[#0b192e] px-4 py-3 text-xs text-slate-300 leading-relaxed flex flex-col md:flex-row md:items-center md:justify-between gap-2">
        <span>
          <strong className="text-emerald-400">Separação criptográfica:</strong> o overhead de{' '}
          <span className="font-mono text-cyan-300">HMAC-SHA256</span> (+32 B) assegura{' '}
          <strong>integridade e autenticidade</strong>, mas não confidencialidade; a{' '}
          <strong>confidencialidade</strong> é provida separadamente por AES-GCM / TLS 1.3 (mTLS).
        </span>
        <span
          className={`inline-flex items-center px-2.5 py-1 rounded border font-mono text-[11px] font-semibold whitespace-nowrap shrink-0 ${ORIGIN_STYLE[inspectedRun.origin]}`}
        >
          Origem exibida: {inspectedRun.origin}
        </span>
      </div>

      {/* Aviso no modo Real quando não há medições salvas */}
      {state.mode === 'cedra_newon' && state.labRuns.length === 0 && (
        <div className="rounded-xl border border-cyan-500/35 bg-[#0f223d]/70 px-4 py-3 text-xs text-slate-200 leading-relaxed">
          <strong className="text-cyan-300">Modo Projeto Real — Newon/CEDRA:</strong> ainda não há
          medições salvas nesta base. A visualização abaixo é uma prévia{' '}
          <strong>Simulada</strong> para apoio ao Deep Dive. Para registrar evidências técnicas de
          bancada ou campo, utilize <strong>Registrar Medição Local / Real</strong>.
        </div>
      )}

      {/* Parâmetros + Comparativo 4 Dimensões */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Card className="xl:col-span-5">
          <CardHeader>
            <CardTitle>Simulador Determinístico (Origem: Simulado)</CardTitle>
            <CardDescription>
              Ajuste sensores fictícios, perda satelital e tampering para simular o impacto no
              enlace
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label>Perfil de Comunicação no Feed</Label>
              <div className="grid grid-cols-1 gap-2">
                {(Object.keys(SECURITY_PROFILES) as SecurityProfileId[]).map((pid) => {
                  const prof = SECURITY_PROFILES[pid];
                  const active = config.profile === pid;
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => handleConfigChange({ profile: pid })}
                      className={`text-left rounded-lg border p-3 transition-colors cursor-pointer ${
                        active
                          ? 'border-cyan-400 bg-[#0f223d]'
                          : 'border-[#1b3458] bg-[#061121] hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white">{prof.shortName}</span>
                        <span className="text-[11px] font-mono text-cyan-300">
                          ~{prof.avgPacketBytes} B/pct
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">{prof.controlsSummary}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4 pt-2 border-t border-[#152d4f]">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <Label>Sensores Fictícios Ativos</Label>
                  <span className="font-mono tabular-nums text-cyan-300 font-semibold">
                    {config.sensorCount} sensores
                  </span>
                </div>
                <Slider
                  value={config.sensorCount}
                  min={5}
                  max={120}
                  step={1}
                  ariaLabel="Quantidade de sensores fictícios"
                  onChange={(v) => handleConfigChange({ sensorCount: v })}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <Label>Perda Simulada no Enlace Satelital</Label>
                  <span className="font-mono tabular-nums text-amber-300 font-semibold">
                    {config.satelliteLossPct}%
                  </span>
                </div>
                <Slider
                  value={config.satelliteLossPct}
                  min={0}
                  max={35}
                  step={1}
                  ariaLabel="Perda satelital simulada em porcentagem"
                  onChange={(v) => handleConfigChange({ satelliteLossPct: v })}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <Label>Injeção de Adulteração / Tampering</Label>
                  <span className="font-mono tabular-nums text-rose-400 font-semibold">
                    {config.tamperingPct}%
                  </span>
                </div>
                <Slider
                  value={config.tamperingPct}
                  min={0}
                  max={30}
                  step={1}
                  ariaLabel="Injeção de tampering em porcentagem"
                  onChange={(v) => handleConfigChange({ tamperingPct: v })}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Painel Comparativo: Referência vs. Protegida (Latência, Bytes, Mensagens, Integridade) */}
        <Card className="xl:col-span-7 flex flex-col">
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <CardTitle>Comparativo: Comunicação de Referência vs. Protegida</CardTitle>
                <CardDescription>
                  {selectedRunId
                    ? `Registro ${inspectedRun.id} · Origem: ${inspectedRun.origin}`
                    : 'Prévia determinística ao vivo (Origem: Simulado)'}
                  {inspectedRun.notes ? ` · ${inspectedRun.notes}` : ''}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex-1 space-y-5">
            {/* 4 Métricas Obrigatórias */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 border-b border-[#152d4f] pb-4">
              <div>
                <p className="text-xs text-slate-400">Latência Média</p>
                <p className="mt-1 text-lg font-bold font-mono tabular-nums text-white">
                  {inspectedRun.netdefesaMetrics.avgLatencyMs} ms
                </p>
                <p className="text-[11px] text-slate-400 tabular-nums">
                  Ref.: {inspectedRun.baselineMetrics.avgLatencyMs} ms ({latencyDelta >= 0 ? '+' : ''}
                  {latencyDelta} ms)
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">Bytes Transmitidos</p>
                <p className="mt-1 text-lg font-bold font-mono tabular-nums text-cyan-300">
                  {inspectedRun.netdefesaMetrics.avgBytesPerPacket} B/pct
                </p>
                <p className="text-[11px] text-slate-400 tabular-nums">
                  Ref.: {inspectedRun.baselineMetrics.avgBytesPerPacket} B ({bytesDelta >= 0 ? '+' : ''}
                  {bytesDelta} B) · Total{' '}
                  {(inspectedRun.netdefesaMetrics.totalBytesTransmitted / 1024).toFixed(1)} KB
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">Mensagens Entregues</p>
                <p className="mt-1 text-lg font-bold font-mono tabular-nums text-emerald-300">
                  {inspectedRun.netdefesaMetrics.messagesDelivered}/
                  {inspectedRun.netdefesaMetrics.messagesSent}
                </p>
                <p className="text-[11px] text-amber-300 tabular-nums">
                  Ref.: {inspectedRun.baselineMetrics.messagesDelivered}/
                  {inspectedRun.baselineMetrics.messagesSent} (
                  {formatPercent(inspectedRun.baselineMetrics.deliveryRatePct)})
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">Integridade (HMAC)</p>
                <p className="mt-1 text-lg font-bold font-mono tabular-nums text-emerald-400">
                  {formatPercent(inspectedRun.netdefesaMetrics.integrityPct)}
                </p>
                <p className="text-[11px] text-rose-400 tabular-nums">
                  Ref.: {formatPercent(inspectedRun.baselineMetrics.integrityPct)}
                </p>
              </div>
            </div>

            {/* 2 Gráficos Recharts lado a lado */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-6 h-[220px]">
                <p className="text-xs font-medium text-slate-300 mb-2">
                  Integridade e Taxa de Entrega (%)
                </p>
                <ResponsiveContainer width="100%" height={190}>
                  <BarChart
                    data={comparativePercentData}
                    margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid stroke="#173052" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="metric"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={{ stroke: '#1b3458' }}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={false}
                      tickFormatter={(v) => `${v}%`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#061121',
                        borderColor: '#1f3b64',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                      formatter={(v) => `${Number(v ?? 0).toFixed(1)}%`}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar
                      dataKey="Referencia"
                      name="Referência"
                      fill="#F59E0B"
                      radius={[4, 4, 0, 0]}
                      barSize={24}
                    />
                    <Bar
                      dataKey="Protegida"
                      name="Protegida"
                      fill="#10B981"
                      radius={[4, 4, 0, 0]}
                      barSize={24}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="md:col-span-6 h-[220px]">
                <p className="text-xs font-medium text-slate-300 mb-2">
                  Latência (ms) e Bytes por Pacote
                </p>
                <ResponsiveContainer width="100%" height={190}>
                  <BarChart
                    data={comparativeOverheadData}
                    margin={{ top: 8, right: 8, left: -8, bottom: 0 }}
                  >
                    <CartesianGrid stroke="#173052" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="metric"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={{ stroke: '#1b3458' }}
                    />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#061121',
                        borderColor: '#1f3b64',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar
                      dataKey="Referencia"
                      name="Referência"
                      fill="#64748B"
                      radius={[4, 4, 0, 0]}
                      barSize={24}
                    />
                    <Bar
                      dataKey="Protegida"
                      name="Protegida"
                      fill="#22D3EE"
                      radius={[4, 4, 0, 0]}
                      barSize={24}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="text-xs text-slate-400 border-t border-[#152d4f] pt-3 flex flex-wrap justify-between gap-2 tabular-nums">
              <span>
                Volume total (Referência):{' '}
                <strong className="text-slate-200">
                  {inspectedRun.baselineMetrics.totalBytesTransmitted.toLocaleString('pt-BR')} B
                </strong>
              </span>
              <span>
                Volume total (Protegida):{' '}
                <strong className="text-cyan-300">
                  {inspectedRun.netdefesaMetrics.totalBytesTransmitted.toLocaleString('pt-BR')} B
                </strong>
              </span>
              <span>
                Tampering bloqueado:{' '}
                <strong className="text-emerald-400">
                  {inspectedRun.netdefesaMetrics.blockedTamperingCount}
                </strong>
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Feed de Pacotes (somente para execuções com pacotes simulados) */}
      <Card>
        <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <CardTitle>
              Feed de Pacotes — {activeProfileMeta.shortName} ({inspectedRun.origin})
            </CardTitle>
            <CardDescription>
              Amostra de telemetria para inspeção de bytes, latência e assinatura HMAC-SHA256
            </CardDescription>
          </div>
          {inspectedRun.packets.length > 0 && (
            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#1b3458] bg-[#061121] p-1">
              {[
                'Todos',
                'Íntegro (HMAC Válido)',
                'Adulterado e Bloqueado',
                'Adulterado Aceito (Risco)',
                'Retransmitido com Sucesso',
                'Perdido no Enlace',
              ].map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setPacketFilter(status)}
                  className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    packetFilter === status
                      ? 'bg-[#0f223d] text-cyan-200 font-medium'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {status === 'Todos' ? 'Todos' : status.split(' ')[0]}
                </button>
              ))}
            </div>
          )}
        </CardHeader>
        <CardContent>
          {inspectedRun.packets.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              Este registro ({inspectedRun.id} — {inspectedRun.origin}) é uma medição agregada de
              bancada/ambiente real e não possui feed de pacotes fictícios.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1b3458] text-xs font-medium text-slate-400">
                    <th className="py-2.5 pr-4">Pacote</th>
                    <th className="py-2.5 pr-4">Hora</th>
                    <th className="py-2.5 pr-4">Sensor / Zona</th>
                    <th className="py-2.5 pr-4">Leitura</th>
                    <th className="py-2.5 pr-4 text-right">Bytes</th>
                    <th className="py-2.5 pr-4 text-right">Latência</th>
                    <th className="py-2.5 pr-4">HMAC-SHA256</th>
                    <th className="py-2.5">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#132947] text-xs">
                  {filteredPackets.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400">
                        Nenhum pacote corresponde ao filtro selecionado.
                      </td>
                    </tr>
                  ) : (
                    filteredPackets.map((pkt) => (
                      <tr key={pkt.id} className="hover:bg-[#0f223d]/60 transition-colors">
                        <td className="py-2.5 pr-4 font-mono text-slate-300 whitespace-nowrap">
                          {pkt.id}
                        </td>
                        <td className="py-2.5 pr-4 font-mono tabular-nums text-slate-400 whitespace-nowrap">
                          {pkt.timestamp}
                        </td>
                        <td className="py-2.5 pr-4">
                          <span className="font-mono text-cyan-300">{pkt.sensorId}</span>
                          <span className="text-slate-500"> · </span>
                          <span className="text-slate-200">{pkt.sensorType}</span>
                        </td>
                        <td className="py-2.5 pr-4 font-mono tabular-nums text-slate-100 whitespace-nowrap">
                          {pkt.reading}
                        </td>
                        <td className="py-2.5 pr-4 font-mono tabular-nums text-right text-slate-300 whitespace-nowrap">
                          {pkt.bytesSize} B
                        </td>
                        <td className="py-2.5 pr-4 font-mono tabular-nums text-right text-slate-300 whitespace-nowrap">
                          {pkt.latencyMs > 0 ? `${pkt.latencyMs} ms` : '—'}
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-slate-400 whitespace-nowrap">
                          {pkt.hmacSnippet}
                        </td>
                        <td className="py-2.5 whitespace-nowrap">
                          <span className={PACKET_STATE_STYLE[pkt.state]}>{pkt.state}</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Histórico Local de Execuções e Medições */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div>
            <CardTitle>Histórico Local de Ensaios e Medições ({state.labRuns.length})</CardTitle>
            <CardDescription>
              Cada rodada identifica claramente sua origem: Simulado, Medido Localmente ou Validado
              em Ambiente Real
            </CardDescription>
          </div>
          {state.labRuns.length > 0 && (
            <Button variant="ghost" size="sm" onClick={onClearLabHistory}>
              <Trash2 className="h-3.5 w-3.5" />
              Limpar histórico
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {state.labRuns.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              Nenhum registro salvo neste modo. Execute uma simulação ou registre uma medição local
              / validação em ambiente real.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1b3458] text-xs font-medium text-slate-400">
                    <th className="py-2.5 pr-4">ID</th>
                    <th className="py-2.5 pr-4">Origem</th>
                    <th className="py-2.5 pr-4">Data / Hora</th>
                    <th className="py-2.5 pr-4 text-right">Latência (Ref → Prot)</th>
                    <th className="py-2.5 pr-4 text-right">Bytes/Pct (Ref → Prot)</th>
                    <th className="py-2.5 pr-4 text-right">Entregues (Prot)</th>
                    <th className="py-2.5 text-right">Integridade (Prot)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#132947] text-xs">
                  {state.labRuns.map((run) => {
                    const isSelected = selectedRunId === run.id;
                    return (
                      <tr
                        key={run.id}
                        onClick={() => {
                          setSelectedRunId(run.id);
                          setConfig(run.config);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#0f223d]' : 'hover:bg-[#0f223d]/50'
                        }`}
                      >
                        <td className="py-2.5 pr-4 font-mono text-cyan-300 font-semibold">
                          {run.id}
                        </td>
                        <td className="py-2.5 pr-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded border font-mono text-[11px] ${ORIGIN_STYLE[run.origin]}`}
                          >
                            {run.origin}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4 font-mono tabular-nums text-slate-300 whitespace-nowrap">
                          {formatDateTimeBR(run.executedAt)}
                        </td>
                        <td className="py-2.5 pr-4 font-mono tabular-nums text-right text-slate-200 whitespace-nowrap">
                          {run.baselineMetrics.avgLatencyMs} → {run.netdefesaMetrics.avgLatencyMs}{' '}
                          ms
                        </td>
                        <td className="py-2.5 pr-4 font-mono tabular-nums text-right text-slate-200 whitespace-nowrap">
                          {run.baselineMetrics.avgBytesPerPacket} →{' '}
                          {run.netdefesaMetrics.avgBytesPerPacket} B
                        </td>
                        <td className="py-2.5 pr-4 font-mono tabular-nums text-right text-cyan-300">
                          {run.netdefesaMetrics.messagesDelivered}/{run.netdefesaMetrics.messagesSent}
                        </td>
                        <td className="py-2.5 font-mono tabular-nums text-right text-emerald-400 font-semibold">
                          {formatPercent(run.netdefesaMetrics.integrityPct)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal Registrar Medição Local (Bancada) ou Validação em Ambiente Real */}
      <Dialog
        open={manualDialogOpen}
        onClose={() => setManualDialogOpen(false)}
        title="Registrar Medição Local ou Validação em Ambiente Real"
        description="Informe os valores observados na comunicação de referência e na comunicação protegida."
      >
        <form onSubmit={handleSaveManualMeasurement} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="man-origin">Origem do Resultado</Label>
              <Select
                id="man-origin"
                value={manualForm.origin}
                onChange={(e) =>
                  setManualForm((p) => ({
                    ...p,
                    origin: e.target.value as Exclude<ResultOrigin, 'Simulado'>,
                  }))
                }
              >
                <option value="Medido Localmente">Medido Localmente</option>
                <option value="Validado em Ambiente Real">Validado em Ambiente Real</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="man-sensors">Qtd. Sensores</Label>
              <Input
                id="man-sensors"
                type="number"
                min={1}
                required
                value={manualForm.sensorCount}
                onChange={(e) =>
                  setManualForm((p) => ({ ...p, sensorCount: Number(e.target.value) }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="man-sent">Mensagens Enviadas</Label>
              <Input
                id="man-sent"
                type="number"
                min={1}
                required
                value={manualForm.messagesSent}
                onChange={(e) =>
                  setManualForm((p) => ({ ...p, messagesSent: Number(e.target.value) }))
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#152d4f]">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-amber-300">Comunicação de Referência</p>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <Label htmlFor="ref-lat">Latência (ms)</Label>
                  <Input
                    id="ref-lat"
                    type="number"
                    min={0}
                    required
                    value={manualForm.refLatencyMs}
                    onChange={(e) =>
                      setManualForm((p) => ({ ...p, refLatencyMs: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="ref-bytes">Bytes/Pacote</Label>
                  <Input
                    id="ref-bytes"
                    type="number"
                    min={1}
                    required
                    value={manualForm.refBytesPerPacket}
                    onChange={(e) =>
                      setManualForm((p) => ({
                        ...p,
                        refBytesPerPacket: Number(e.target.value),
                      }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="ref-del">Msgs Entregues</Label>
                  <Input
                    id="ref-del"
                    type="number"
                    min={0}
                    required
                    value={manualForm.refMessagesDelivered}
                    onChange={(e) =>
                      setManualForm((p) => ({
                        ...p,
                        refMessagesDelivered: Number(e.target.value),
                      }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="ref-int">Integridade (%)</Label>
                  <Input
                    id="ref-int"
                    type="number"
                    min={0}
                    max={100}
                    step="0.1"
                    required
                    value={manualForm.refIntegrityPct}
                    onChange={(e) =>
                      setManualForm((p) => ({
                        ...p,
                        refIntegrityPct: Number(e.target.value),
                      }))
                    }
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold text-emerald-400">Comunicação Protegida</p>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <Label htmlFor="prot-lat">Latência (ms)</Label>
                  <Input
                    id="prot-lat"
                    type="number"
                    min={0}
                    required
                    value={manualForm.protLatencyMs}
                    onChange={(e) =>
                      setManualForm((p) => ({ ...p, protLatencyMs: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="prot-bytes">Bytes/Pacote</Label>
                  <Input
                    id="prot-bytes"
                    type="number"
                    min={1}
                    required
                    value={manualForm.protBytesPerPacket}
                    onChange={(e) =>
                      setManualForm((p) => ({
                        ...p,
                        protBytesPerPacket: Number(e.target.value),
                      }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="prot-del">Msgs Entregues</Label>
                  <Input
                    id="prot-del"
                    type="number"
                    min={0}
                    required
                    value={manualForm.protMessagesDelivered}
                    onChange={(e) =>
                      setManualForm((p) => ({
                        ...p,
                        protMessagesDelivered: Number(e.target.value),
                      }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="prot-int">Integridade (%)</Label>
                  <Input
                    id="prot-int"
                    type="number"
                    min={0}
                    max={100}
                    step="0.1"
                    required
                    value={manualForm.protIntegrityPct}
                    onChange={(e) =>
                      setManualForm((p) => ({
                        ...p,
                        protIntegrityPct: Number(e.target.value),
                      }))
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="man-notes">Ambiente, Hardware e Observações da Medição</Label>
            <Textarea
              id="man-notes"
              required
              value={manualForm.notes}
              onChange={(e) => setManualForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Ex.: Bancada local ESP32 + Gateway Linux, MQTT sobre TLS 1.3 + HMAC-SHA256..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setManualDialogOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit">Salvar Registro de Medição</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
