export type OperationMode = 'demo' | 'cedra_newon';

export type ModuleId =
  | 'dashboard'
  | 'discovery'
  | 'architecture'
  | 'lab'
  | 'inventory'
  | 'requirements'
  | 'poc';

export type AssetLayer =
  | 'Campo / Sensor'
  | 'Borda / Gateway'
  | 'Conectividade / Satélite'
  | 'Nuvem / SOC';

export type CriticalityLevel = 'Crítica' | 'Alta' | 'Média' | 'Baixa';

export type AssetStatus = 'Operacional' | 'Em Validação' | 'Atenção' | 'Offline Simulado';

export interface Asset {
  id: string;
  name: string;
  layer: AssetLayer;
  protocol: string;
  location: string;
  firmware: string;
  criticality: CriticalityLevel;
  status: AssetStatus;
  owner: string;
  notes: string;
}

export type RiskLevel = 'Crítico' | 'Alto' | 'Médio' | 'Baixo';
export type RiskStatus = 'Aberto' | 'Em Mitigação' | 'Mitigado';

export interface RiskItem {
  id: string;
  title: string;
  assetName: string;
  layer: AssetLayer;
  threatVector: string;
  probability: number; // 1 a 5
  impact: number; // 1 a 5
  mitigationPlan: string;
  owner: string;
  dueDate: string; // YYYY-MM-DD ou vazio quando pendente
  status: RiskStatus;
}

export type RequirementCategory =
  | 'Criptografia'
  | 'Identidade e Acesso'
  | 'Resiliência Satelital'
  | 'Integridade e Auditoria'
  | 'Monitoramento SOC';

export type RequirementStatus =
  | 'Conforme'
  | 'Em Verificação'
  | 'Pendente'
  | 'Não Conforme';

export interface EvidenceItem {
  id: string;
  title: string;
  artifactType: string;
  author: string;
  createdAt: string;
  notes: string;
  sha256: string;
  isSimulated?: boolean;
}

export interface EngineeringRequirement {
  id: string;
  code: string;
  title: string;
  category: RequirementCategory;
  standardRef: string;
  acceptanceCriteria: string;
  owner: string;
  status: RequirementStatus;
  evidences: EvidenceItem[];
}

export type PocPhaseStatus =
  | 'Concluída'
  | 'Em Andamento'
  | 'Planejada'
  | 'Atenção'
  | 'Pendente de Aprovação'
  | 'Pendente de Execução';

export interface PocPhase {
  id: string;
  order: number;
  name: string;
  objective: string;
  owner: string;
  dueDate: string; // YYYY-MM-DD ou vazio quando pendente
  progress: number; // 0 a 100
  status: PocPhaseStatus;
  deliverables: string[];
  technicalNotes: string;
}

export type SecurityProfileId = 'baseline' | 'standard' | 'netdefesa';

export type ResultOrigin =
  | 'Simulado'
  | 'Medido Localmente'
  | 'Validado em Ambiente Real';

export interface LabConfig {
  profile: SecurityProfileId;
  sensorCount: number; // 5..120
  satelliteLossPct: number; // 0..35
  tamperingPct: number; // 0..30
}

export interface ProfileMetrics {
  avgLatencyMs: number;
  avgBytesPerPacket: number;
  totalBytesTransmitted: number;
  messagesSent: number;
  messagesDelivered: number;
  integrityPct: number;
  deliveryRatePct: number;
  blockedTamperingCount: number;
  acceptedTamperingCount: number;
  retransmittedCount: number;
}

export type PacketIntegrityState =
  | 'Íntegro (HMAC Válido)'
  | 'Adulterado e Bloqueado'
  | 'Adulterado Aceito (Risco)'
  | 'Retransmitido com Sucesso'
  | 'Perdido no Enlace';

export interface SimulatedPacket {
  id: string;
  timestamp: string;
  sensorId: string;
  sensorType: string;
  zone: string;
  reading: string;
  bytesSize: number;
  latencyMs: number;
  hmacSnippet: string;
  state: PacketIntegrityState;
  profile: SecurityProfileId;
}

export interface LabRun {
  id: string;
  executedAt: string;
  origin: ResultOrigin;
  notes?: string;
  config: LabConfig;
  activeProfileMetrics: ProfileMetrics;
  baselineMetrics: ProfileMetrics;
  netdefesaMetrics: ProfileMetrics;
  packets: SimulatedPacket[];
}

export interface SocEvent {
  id: string;
  timestamp: string;
  asset: string;
  eventType: string;
  severity: 'Crítica' | 'Alta' | 'Média' | 'Informativa';
  actionTaken: string;
  simulated: boolean;
}

export interface TrendPoint {
  day: string;
  hmacIntegrity: number;
  satAvailability: number;
  blockedEvents: number;
}

export type DiscoveryDomain =
  | 'Infraestrutura'
  | 'Protocolos IoT'
  | 'Comunicação Satelital'
  | 'Criptografia'
  | 'Restrições'
  | 'KPIs'
  | 'Entregáveis'
  | 'Responsabilidades';

export type DiscoveryPriority = 'Crítica' | 'Alta' | 'Média' | 'Baixa';

export type DiscoveryValidationStatus =
  | 'Pendente'
  | 'Em Análise'
  | 'Validado'
  | 'Bloqueado';

export type DiscoveryLinkType = 'RF' | 'RNF' | 'RN' | 'Risco' | 'Caso de Teste';

export interface DiscoveryLink {
  id: string;
  type: DiscoveryLinkType;
  code: string;
  summary: string;
}

export interface DiscoveryItem {
  id: string;
  domain: DiscoveryDomain;
  question: string;
  answer: string;
  source: string;
  owner: string;
  priority: DiscoveryPriority;
  date: string; // YYYY-MM-DD
  validationStatus: DiscoveryValidationStatus;
  links: DiscoveryLink[];
}

export interface AppState {
  mode: OperationMode;
  farmName: string;
  projectCode: string;
  projectStage: string;
  pocApprovalStatus: string;
  meetingContext: string;
  lastUpdated: string;
  assets: Asset[];
  risks: RiskItem[];
  requirements: EngineeringRequirement[];
  pocPhases: PocPhase[];
  discoveryItems: DiscoveryItem[];
  labRuns: LabRun[];
  socEvents: SocEvent[];
  trendSeries: TrendPoint[];
}

export interface BackupEnvelope {
  schemaVersion: 2;
  app: 'netdefesa-agro-lab';
  mode: OperationMode;
  modeLabel: string;
  exportedAt: string;
  state: AppState;
}
