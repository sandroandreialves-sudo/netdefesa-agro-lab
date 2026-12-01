import type {
  LabConfig,
  LabRun,
  PacketIntegrityState,
  ProfileMetrics,
  ResultOrigin,
  SecurityProfileId,
  SimulatedPacket,
} from '../types/domain';
import { computeDeterministicHex64 } from './utils';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SENSOR_CATALOG = [
  { prefix: 'UMD', type: 'Umidade do Solo', unit: '%', min: 28, max: 68, zone: 'Talhão A — Pivô 01' },
  { prefix: 'PRS', type: 'Pressão Hidráulica', unit: 'bar', min: 3.1, max: 5.4, zone: 'Casa de Bombas Sul' },
  { prefix: 'MET', type: 'Estação Meteorológica', unit: '°C', min: 21.4, max: 35.8, zone: 'Torre Norte Cerrado' },
  { prefix: 'SIL', type: 'Termometria de Silo', unit: '°C', min: 17.5, max: 26.9, zone: 'Bateria de Silos 02' },
  { prefix: 'VLV', type: 'Atuador Fertirrigação', unit: 'L/min', min: 42, max: 118, zone: 'Talhão C — Pivô 03' },
  { prefix: 'NDV', type: 'Câmera Espectral NDVI', unit: 'idx', min: 0.58, max: 0.89, zone: 'Talhão B — Soja' },
];

export const SECURITY_PROFILES: Record<
  SecurityProfileId,
  {
    name: string;
    shortName: string;
    description: string;
    controlsSummary: string;
    avgPacketBytes: number;
  }
> = {
  baseline: {
    name: 'Comunicação de Referência (Sem Proteção / Texto Plano)',
    shortName: 'Referência (Baseline)',
    description:
      'Telemetria MQTT em JSON texto plano sem criptografia de confidencialidade, sem validação HMAC-SHA256 e sem fila resiliente.',
    controlsSummary: 'Sem confidencialidade · Sem HMAC-SHA256 · Sem autenticação mútua',
    avgPacketBytes: 112,
  },
  standard: {
    name: 'Padrão Industrial (TLS 1.2 no Enlace)',
    shortName: 'Padrão Industrial',
    description:
      'Criptografia de confidencialidade TLS 1.2 entre gateway e nuvem, porém sem assinatura HMAC-SHA256 ponta a ponta no sensor nem buffer satelital completo.',
    controlsSummary: 'Confidencialidade TLS 1.2 · Sem HMAC na origem · Retransmissão limitada',
    avgPacketBytes: 146,
  },
  netdefesa: {
    name: 'Comunicação Protegida NetDefesa (AES-GCM/mTLS + HMAC-SHA256 + Store-and-Forward)',
    shortName: 'Protegida (NetDefesa)',
    description:
      'Separação explícita de controles: confidencialidade via AES-128/256-GCM e mTLS 1.3; integridade e autenticidade via HMAC-SHA256 (32 B) + nonce anti-replay; resiliência via CBOR + fila store-and-forward.',
    controlsSummary:
      'Confidencialidade: AES-GCM/mTLS 1.3 · Integridade: HMAC-SHA256 · Resiliência: CBOR + Fila',
    avgPacketBytes: 138, // Payload CBOR compacto (~66B) + Nonce/Metadados (12B) + HMAC-SHA256 (32B) + Overhead TLS/AEAD (28B)
  },
};

function calculateProfileMetrics(
  profile: SecurityProfileId,
  sensorCount: number,
  satelliteLossPct: number,
  tamperingPct: number
): ProfileMetrics {
  const messagesSent = sensorCount * 4;
  const loadFactor = sensorCount * 0.42;

  if (profile === 'baseline') {
    const avgLatencyMs = Math.round(410 + loadFactor + satelliteLossPct * 4.8);
    const deliveryRatePct = Math.max(52, Number((99.2 - satelliteLossPct * 0.96).toFixed(1)));
    const messagesDelivered = Math.round((messagesSent * deliveryRatePct) / 100);
    const tamperedTotal = Math.round((messagesSent * tamperingPct) / 100);
    const blockedTamperingCount = 0;
    const acceptedTamperingCount = tamperedTotal;
    const integrityPct = Math.max(
      40,
      Number((100 - tamperingPct * 0.95 - satelliteLossPct * 0.08).toFixed(1))
    );
    const avgBytesPerPacket = SECURITY_PROFILES.baseline.avgPacketBytes;
    const totalBytesTransmitted = messagesSent * avgBytesPerPacket;
    return {
      avgLatencyMs,
      avgBytesPerPacket,
      totalBytesTransmitted,
      messagesSent,
      messagesDelivered,
      integrityPct,
      deliveryRatePct,
      blockedTamperingCount,
      acceptedTamperingCount,
      retransmittedCount: 0,
    };
  }

  if (profile === 'standard') {
    const avgLatencyMs = Math.round(468 + loadFactor * 1.1 + satelliteLossPct * 5.6);
    const deliveryRatePct = Math.max(66, Number((99.4 - satelliteLossPct * 0.58).toFixed(1)));
    const messagesDelivered = Math.round((messagesSent * deliveryRatePct) / 100);
    const tamperedTotal = Math.round((messagesSent * tamperingPct) / 100);
    const blockedTamperingCount = Math.round(tamperedTotal * 0.62);
    const acceptedTamperingCount = Math.max(0, tamperedTotal - blockedTamperingCount);
    const integrityPct = Math.max(70, Number((99.4 - tamperingPct * 0.36).toFixed(1)));
    const retransmittedCount = Math.round((messagesSent * satelliteLossPct * 0.35) / 100);
    const avgBytesPerPacket = SECURITY_PROFILES.standard.avgPacketBytes;
    const totalBytesTransmitted = (messagesSent + retransmittedCount) * avgBytesPerPacket;
    return {
      avgLatencyMs,
      avgBytesPerPacket,
      totalBytesTransmitted,
      messagesSent,
      messagesDelivered,
      integrityPct,
      deliveryRatePct,
      blockedTamperingCount,
      acceptedTamperingCount,
      retransmittedCount,
    };
  }

  // NetDefesa Agro: CBOR reduz payload base, enquanto HMAC-SHA256 (32 B) + AEAD/mTLS adicionam overhead controlado
  const avgLatencyMs = Math.round(442 + loadFactor * 1.05 + satelliteLossPct * 2.4);
  const deliveryRatePct = Math.max(
    91.5,
    Number((99.9 - satelliteLossPct * 0.14).toFixed(1))
  );
  const messagesDelivered = Math.round((messagesSent * deliveryRatePct) / 100);
  const tamperedTotal = Math.round((messagesSent * tamperingPct) / 100);
  const blockedTamperingCount = tamperedTotal;
  const acceptedTamperingCount = 0;
  const integrityPct = Number((100 - (tamperingPct > 0 ? 0.1 : 0)).toFixed(1));
  const retransmittedCount = Math.round((messagesSent * satelliteLossPct * 0.86) / 100);
  const avgBytesPerPacket = SECURITY_PROFILES.netdefesa.avgPacketBytes;
  const totalBytesTransmitted = (messagesSent + retransmittedCount) * avgBytesPerPacket;

  return {
    avgLatencyMs,
    avgBytesPerPacket,
    totalBytesTransmitted,
    messagesSent,
    messagesDelivered,
    integrityPct,
    deliveryRatePct,
    blockedTamperingCount,
    acceptedTamperingCount,
    retransmittedCount,
  };
}

export function runDeterministicSimulation(
  config: LabConfig,
  runTimestampIso?: string
): LabRun {
  const { profile, sensorCount, satelliteLossPct, tamperingPct } = config;
  const seed =
    sensorCount * 7919 +
    satelliteLossPct * 104729 +
    tamperingPct * 3571 +
    (profile === 'baseline' ? 11 : profile === 'standard' ? 29 : 53);

  const rand = mulberry32(seed);
  const baselineMetrics = calculateProfileMetrics(
    'baseline',
    sensorCount,
    satelliteLossPct,
    tamperingPct
  );
  const netdefesaMetrics = calculateProfileMetrics(
    'netdefesa',
    sensorCount,
    satelliteLossPct,
    tamperingPct
  );
  const activeProfileMetrics = calculateProfileMetrics(
    profile,
    sensorCount,
    satelliteLossPct,
    tamperingPct
  );

  const now = runTimestampIso ? new Date(runTimestampIso) : new Date();
  const packets: SimulatedPacket[] = [];
  const packetSampleCount = 16;

  for (let i = 0; i < packetSampleCount; i++) {
    const spec = SENSOR_CATALOG[Math.floor(rand() * SENSOR_CATALOG.length)];
    const sensorNum = Math.floor(rand() * sensorCount) + 1;
    const sensorId = `${spec.prefix}-${String(sensorNum).padStart(3, '0')}`;
    const rawVal = spec.min + rand() * (spec.max - spec.min);
    const reading =
      spec.unit === 'idx'
        ? `${rawVal.toFixed(2)} ${spec.unit}`
        : `${rawVal.toFixed(1).replace('.', ',')} ${spec.unit}`;

    const rollTamper = rand() * 100;
    const rollLoss = rand() * 100;

    let state: PacketIntegrityState = 'Íntegro (HMAC Válido)';
    let latencyJitter = Math.round((rand() - 0.5) * 60);

    if (rollTamper < tamperingPct) {
      if (profile === 'netdefesa') {
        state = 'Adulterado e Bloqueado';
      } else if (profile === 'standard') {
        state = rand() < 0.62 ? 'Adulterado e Bloqueado' : 'Adulterado Aceito (Risco)';
      } else {
        state = 'Adulterado Aceito (Risco)';
      }
    } else if (rollLoss < satelliteLossPct) {
      if (profile === 'netdefesa') {
        state = rand() < 0.88 ? 'Retransmitido com Sucesso' : 'Perdido no Enlace';
        latencyJitter += 140;
      } else if (profile === 'standard') {
        state = rand() < 0.4 ? 'Retransmitido com Sucesso' : 'Perdido no Enlace';
        latencyJitter += 210;
      } else {
        state = 'Perdido no Enlace';
      }
    }

    const packetTime = new Date(now.getTime() - (packetSampleCount - i) * 3200);
    const hh = String(packetTime.getHours()).padStart(2, '0');
    const mm = String(packetTime.getMinutes()).padStart(2, '0');
    const ss = String(packetTime.getSeconds()).padStart(2, '0');

    const digest = computeDeterministicHex64(`${seed}-${i}-${sensorId}-${reading}-${profile}`);
    const hmacSnippet =
      profile === 'baseline'
        ? 'SEM HMAC'
        : state === 'Adulterado e Bloqueado'
          ? `ERR:${digest.slice(0, 10)}`
          : `0x${digest.slice(0, 12)}`;

    const bytesSize =
      activeProfileMetrics.avgBytesPerPacket + Math.round((rand() - 0.5) * 10);

    packets.push({
      id: `PKT-${String(1000 + i * 7 + (seed % 97)).slice(-4)}`,
      timestamp: `${hh}:${mm}:${ss}`,
      sensorId,
      sensorType: spec.type,
      zone: spec.zone,
      reading,
      bytesSize,
      latencyMs:
        state === 'Perdido no Enlace'
          ? 0
          : Math.max(180, activeProfileMetrics.avgLatencyMs + latencyJitter),
      hmacSnippet,
      state,
      profile,
    });
  }

  return {
    id: `SIM-${computeDeterministicHex64(`${seed}-${now.toISOString()}`).slice(0, 6).toUpperCase()}`,
    executedAt: now.toISOString(),
    origin: 'Simulado',
    notes: 'Execução determinística simulada localmente no navegador.',
    config: { ...config },
    activeProfileMetrics,
    baselineMetrics,
    netdefesaMetrics,
    packets: packets.reverse(),
  };
}

export interface ManualComparisonInput {
  origin: Exclude<ResultOrigin, 'Simulado'>;
  sensorCount: number;
  messagesSent: number;
  refLatencyMs: number;
  refBytesPerPacket: number;
  refMessagesDelivered: number;
  refIntegrityPct: number;
  protLatencyMs: number;
  protBytesPerPacket: number;
  protMessagesDelivered: number;
  protIntegrityPct: number;
  notes: string;
}

export function createManualMeasurementRun(input: ManualComparisonInput): LabRun {
  const now = new Date();
  const sent = Math.max(1, input.messagesSent);
  const refDelivered = Math.min(sent, Math.max(0, input.refMessagesDelivered));
  const protDelivered = Math.min(sent, Math.max(0, input.protMessagesDelivered));

  const baselineMetrics: ProfileMetrics = {
    avgLatencyMs: Math.max(0, Math.round(input.refLatencyMs)),
    avgBytesPerPacket: Math.max(1, Math.round(input.refBytesPerPacket)),
    totalBytesTransmitted: sent * Math.max(1, Math.round(input.refBytesPerPacket)),
    messagesSent: sent,
    messagesDelivered: refDelivered,
    deliveryRatePct: Number(((refDelivered / sent) * 100).toFixed(1)),
    integrityPct: Math.min(100, Math.max(0, Number(input.refIntegrityPct.toFixed(1)))),
    blockedTamperingCount: 0,
    acceptedTamperingCount: 0,
    retransmittedCount: 0,
  };

  const netdefesaMetrics: ProfileMetrics = {
    avgLatencyMs: Math.max(0, Math.round(input.protLatencyMs)),
    avgBytesPerPacket: Math.max(1, Math.round(input.protBytesPerPacket)),
    totalBytesTransmitted: sent * Math.max(1, Math.round(input.protBytesPerPacket)),
    messagesSent: sent,
    messagesDelivered: protDelivered,
    deliveryRatePct: Number(((protDelivered / sent) * 100).toFixed(1)),
    integrityPct: Math.min(100, Math.max(0, Number(input.protIntegrityPct.toFixed(1)))),
    blockedTamperingCount: 0,
    acceptedTamperingCount: 0,
    retransmittedCount: 0,
  };

  const prefix = input.origin === 'Validado em Ambiente Real' ? 'VAL' : 'MED';
  const id = `${prefix}-${computeDeterministicHex64(`${now.toISOString()}-${input.notes}`).slice(0, 6).toUpperCase()}`;

  return {
    id,
    executedAt: now.toISOString(),
    origin: input.origin,
    notes: input.notes.trim() || `Registro técnico (${input.origin}).`,
    config: {
      profile: 'netdefesa',
      sensorCount: Math.max(1, input.sensorCount),
      satelliteLossPct: Math.max(
        0,
        Math.round(((sent - refDelivered) / sent) * 100)
      ),
      tamperingPct: 0,
    },
    activeProfileMetrics: netdefesaMetrics,
    baselineMetrics,
    netdefesaMetrics,
    packets: [],
  };
}
