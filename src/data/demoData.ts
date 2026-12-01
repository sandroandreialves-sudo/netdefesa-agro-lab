import type { AppState, DiscoveryItem } from '../types/domain';
import { runDeterministicSimulation } from '../lib/simulator';
import { computeDeterministicHex64 } from '../lib/utils';

function createCedraDiscoveryTemplate(): DiscoveryItem[] {
  return [
    {
      id: 'DSC-001',
      domain: 'Infraestrutura',
      question:
        'Qual é a topologia física atual da Newon (modelos de gateways de borda, microcontroladores/sensores de campo, capacidade de memória/CPU e alimentação elétrica)?',
      answer: '',
      source: 'Pendente — Deep Dive CEDRA/Newon (02/12/2026)',
      owner: 'Pendente de definição',
      priority: 'Crítica',
      date: '2026-12-02',
      validationStatus: 'Pendente',
      links: [
        {
          id: 'LNK-001',
          type: 'RNF',
          code: 'RNF-INF-01',
          summary: 'Limites de CPU/RAM/flash do dispositivo embarcado para criptografia e HMAC',
        },
      ],
    },
    {
      id: 'DSC-002',
      domain: 'Protocolos IoT',
      question:
        'Quais protocolos de telemetria e comando são utilizados hoje entre sensores, gateway e nuvem (ex.: LoRaWAN, Modbus, MQTT, CoAP, HTTP) e qual o tamanho médio do payload?',
      answer: '',
      source: 'Pendente — Deep Dive CEDRA/Newon (02/12/2026)',
      owner: 'Pendente de definição',
      priority: 'Crítica',
      date: '2026-12-02',
      validationStatus: 'Pendente',
      links: [
        {
          id: 'LNK-002',
          type: 'RF',
          code: 'RF-IOT-01',
          summary: 'Compatibilidade do wrapper de proteção com protocolos produtivos da Newon',
        },
      ],
    },
    {
      id: 'DSC-003',
      domain: 'Comunicação Satelital',
      question:
        'Qual enlace satelital ou híbrido está previsto (LEO, GEO/VSAT, celular contingência), qual a franquia mensal de dados, latência típica e janela de indisponibilidade tolerada?',
      answer: '',
      source: 'Pendente — Deep Dive CEDRA/Newon (02/12/2026)',
      owner: 'Pendente de definição',
      priority: 'Alta',
      date: '2026-12-02',
      validationStatus: 'Pendente',
      links: [
        {
          id: 'LNK-003',
          type: 'RNF',
          code: 'RNF-SAT-01',
          summary: 'Orçamento máximo de overhead em bytes por mensagem no enlace satelital',
        },
        {
          id: 'LNK-004',
          type: 'Caso de Teste',
          code: 'CT-SAT-01',
          summary: 'Medição de entrega e bytes transmitidos sob perda controlada de enlace',
        },
      ],
    },
    {
      id: 'DSC-004',
      domain: 'Criptografia',
      question:
        'Quais requisitos distinguem integridade/autenticidade (ex.: HMAC-SHA256) de confidencialidade (ex.: AES-GCM / TLS 1.3 / mTLS), e como será o provisionamento e rotação de chaves em campo?',
      answer: '',
      source: 'Pendente — Deep Dive CEDRA/Newon (02/12/2026)',
      owner: 'Pendente de definição',
      priority: 'Crítica',
      date: '2026-12-02',
      validationStatus: 'Pendente',
      links: [
        {
          id: 'LNK-005',
          type: 'RF',
          code: 'RF-CRP-01',
          summary: 'Autenticação e integridade de pacotes (HMAC-SHA256) separada de cifragem de confidencialidade',
        },
        {
          id: 'LNK-006',
          type: 'Risco',
          code: 'RSK-CRP-01',
          summary: 'Exposição de payload caso apenas HMAC seja aplicado sem camada de confidencialidade',
        },
      ],
    },
    {
      id: 'DSC-005',
      domain: 'Restrições',
      question:
        'Quais restrições operacionais, regulatórias, de autonomia de bateria, de acesso físico em fazendas ou de janela de manutenção restringem a arquitetura proposta?',
      answer: '',
      source: 'Pendente — Deep Dive CEDRA/Newon (02/12/2026)',
      owner: 'Pendente de definição',
      priority: 'Alta',
      date: '2026-12-02',
      validationStatus: 'Pendente',
      links: [
        {
          id: 'LNK-007',
          type: 'RN',
          code: 'RN-OPS-01',
          summary: 'Proibição de interrupção da operação produtiva durante validação técnica',
        },
      ],
    },
    {
      id: 'DSC-006',
      domain: 'KPIs',
      question:
        'Quais critérios objetivos de sucesso e KPIs (latência máxima, overhead máximo em bytes, taxa mínima de entrega, taxa de detecção de tampering) definirão aprovação da futura PoC?',
      answer: '',
      source: 'Pendente — Deep Dive CEDRA/Newon (02/12/2026)',
      owner: 'Pendente de definição',
      priority: 'Alta',
      date: '2026-12-02',
      validationStatus: 'Pendente',
      links: [
        {
          id: 'LNK-008',
          type: 'RN',
          code: 'RN-KPI-01',
          summary: 'Critérios formais de aceite da PoC sujeitos à aprovação conjunta Newon/CEDRA',
        },
      ],
    },
    {
      id: 'DSC-007',
      domain: 'Entregáveis',
      question:
        'Quais artefatos e evidências técnicas são esperados ao término do Discovery Tech e para eventual autorização da PoC (relatório arquitetural, matriz de riscos, plano de testes, evidências)?',
      answer: '',
      source: 'Pendente — Deep Dive CEDRA/Newon (02/12/2026)',
      owner: 'Pendente de definição',
      priority: 'Média',
      date: '2026-12-02',
      validationStatus: 'Pendente',
      links: [
        {
          id: 'LNK-009',
          type: 'Caso de Teste',
          code: 'CT-AUD-01',
          summary: 'Validação de evidências técnicas antes de qualquer declaração normativa (ex.: ISA/IEC 62443)',
        },
      ],
    },
    {
      id: 'DSC-008',
      domain: 'Responsabilidades',
      question:
        'Quem serão os pontos focais técnicos e executivos na Newon, na NetDefesa e na governança do programa CEDRA para decisões, fornecimento de ambiente de bancada e validações?',
      answer: '',
      source: 'Pendente — Deep Dive CEDRA/Newon (02/12/2026)',
      owner: 'Pendente de definição',
      priority: 'Alta',
      date: '2026-12-02',
      validationStatus: 'Pendente',
      links: [
        {
          id: 'LNK-010',
          type: 'RN',
          code: 'RN-GOV-01',
          summary: 'Matriz RACI oficial entre Newon, NetDefesa e programa CEDRA',
        },
      ],
    },
  ];
}

function createDemoDiscoveryItems(): DiscoveryItem[] {
  return [
    {
      id: 'DSC-DEMO-01',
      domain: 'Infraestrutura',
      question:
        '[Demo Fictício] Qual a arquitetura de borda adotada na Fazenda Experimental Cerrado Digital?',
      answer:
        '[Resposta Simulada] 48 sensores LoRaWAN concentrados em dois gateways de borda solares (Edge-01 e Secundário Leste) com TPM 2.0 e buffer local de 72h.',
      source: 'Cenário Demonstrativo Fictício',
      owner: 'Arq. Camila Ferreira (Fictício)',
      priority: 'Alta',
      date: '2026-11-10',
      validationStatus: 'Validado',
      links: [
        {
          id: 'LNK-D1',
          type: 'RF',
          code: 'RF-DEMO-01',
          summary: 'Concentração de telemetria LoRaWAN em gateway de borda resiliente',
        },
      ],
    },
    {
      id: 'DSC-DEMO-02',
      domain: 'Criptografia',
      question:
        '[Demo Fictício] Como confidencialidade e integridade são separadas na comunicação demonstrativa?',
      answer:
        '[Resposta Simulada] Confidencialidade via TLS 1.3 (mTLS) + IPSec/AES-GCM; integridade e autenticidade de payload por HMAC-SHA256 com contador anti-replay.',
      source: 'Cenário Demonstrativo Fictício',
      owner: 'Eng. Lucas Mendes (Fictício)',
      priority: 'Crítica',
      date: '2026-11-12',
      validationStatus: 'Validado',
      links: [
        {
          id: 'LNK-D2',
          type: 'RNF',
          code: 'RNF-DEMO-02',
          summary: 'Separação formal entre cifragem de confidencialidade e assinatura HMAC-SHA256',
        },
        {
          id: 'LNK-D3',
          type: 'Caso de Teste',
          code: 'CT-DEMO-01',
          summary: 'Injeção simulada de 10% de tampering com 100% de descarte pelo validador HMAC',
        },
      ],
    },
  ];
}

/**
 * Estado Real — Projeto Newon/CEDRA
 * ZERO dados fictícios: requisitos, KPIs, resultados, ativos, riscos e PoC
 * inicializam como pendentes de definição, aprovação ou validação.
 */
export function createCedraNewonState(): AppState {
  return {
    mode: 'cedra_newon',
    farmName: 'Projeto Real — Newon / Programa CEDRA',
    projectCode: 'netdefesa-agro-lab-cedra-newon',
    projectStage: 'Discovery Tech e Levantamento de Requisitos',
    pocApprovalStatus: 'Aprovação e execução da PoC pendentes',
    meetingContext: 'Deep Dive Programa CEDRA com a Newon · 02/12/2026 · 15h às 16h',
    lastUpdated: '2026-11-30T16:45:00.000Z',
    assets: [],
    risks: [],
    requirements: [],
    discoveryItems: createCedraDiscoveryTemplate(),
    pocPhases: [
      {
        id: 'CEDRA-F0',
        order: 1,
        name: 'Etapa 1 (Atual) — Discovery Tech e Levantamento de Requisitos',
        objective:
          'Conduzir o Deep Dive técnico com a Newon no programa CEDRA (02/12/2026, 15h–16h) para mapear infraestrutura real, protocolos IoT, enlace satelital, criptografia, restrições, KPIs e responsabilidades.',
        owner: 'Pendente de definição (Newon / NetDefesa)',
        dueDate: '2026-12-02',
        progress: 15,
        status: 'Em Andamento',
        deliverables: [
          'Relatório de Discovery Tech (PDF) validado com a Newon',
          'Base inicial de RF, RNF, RN, Riscos e Casos de Teste (CSV/JSON)',
        ],
        technicalNotes:
          'Preparação concluída para o Deep Dive de 02/12/2026 (15h–16h). Respostas, KPIs e escopo técnico aguardam levantamento conjunto.',
      },
      {
        id: 'CEDRA-F1',
        order: 2,
        name: 'Etapa 2 — Definição de Escopo, Arquitetura Alvo e Aprovação da PoC',
        objective:
          'Consolidar requisitos validados, critérios objetivos de sucesso e obter aprovação formal da PoC junto à Newon e governança CEDRA.',
        owner: 'Pendente de definição',
        dueDate: '',
        progress: 0,
        status: 'Pendente de Aprovação',
        deliverables: [
          'Proposta técnica e matriz de rastreabilidade aprovadas',
          'Autorização formal para início da PoC',
        ],
        technicalNotes: 'Aguardando conclusão do Discovery Tech e definição de KPIs.',
      },
      {
        id: 'CEDRA-F2',
        order: 3,
        name: 'Etapa 3 — Preparação de Bancada e Medição Local Controlada',
        objective:
          'Executar medições locais comparativas (comunicação de referência vs. protegida) avaliando latência, bytes transmitidos, mensagens entregues e integridade.',
        owner: 'Pendente de definição',
        dueDate: '',
        progress: 0,
        status: 'Pendente de Execução',
        deliverables: [
          'Registros de medição local (bancada) com evidências técnicas',
          'Validação de overhead em bytes e latência',
        ],
        technicalNotes: 'Execução pendente de aprovação da PoC.',
      },
      {
        id: 'CEDRA-F3',
        order: 4,
        name: 'Etapa 4 — Validação em Ambiente Piloto / Enlace Real',
        objective:
          'Validar controles de confidencialidade (ex.: AES-GCM/TLS) e integridade/autenticidade (HMAC-SHA256) em ambiente real definido pela Newon.',
        owner: 'Pendente de definição',
        dueDate: '',
        progress: 0,
        status: 'Pendente de Execução',
        deliverables: [
          'Evidências de teste em ambiente real com hash SHA-256',
          'Relatório de aderência a controles normativos (somente com evidências)',
        ],
        technicalNotes: 'Execução pendente de aprovação da PoC.',
      },
      {
        id: 'CEDRA-F4',
        order: 5,
        name: 'Etapa 5 — Consolidação Executiva e Decisão de Próximos Passos',
        objective:
          'Apresentar resultados validados, matriz de riscos atualizada e plano de evolução técnica para a Newon e programa CEDRA.',
        owner: 'Pendente de definição',
        dueDate: '',
        progress: 0,
        status: 'Pendente de Execução',
        deliverables: [
          'Relatório executivo consolidado com rastreabilidade completa',
          'Parecer técnico de encerramento da PoC',
        ],
        technicalNotes: 'Execução pendente das etapas anteriores.',
      },
    ],
    labRuns: [],
    socEvents: [],
    trendSeries: [],
  };
}

/**
 * Estado Demonstração — Fazenda Experimental Cerrado Digital
 * Todos os dados são preservados e explicitamente identificados como fictícios/simulados.
 */
export function createDemoState(): AppState {
  const initialRun1 = runDeterministicSimulation(
    {
      profile: 'netdefesa',
      sensorCount: 48,
      satelliteLossPct: 12,
      tamperingPct: 10,
    },
    '2026-11-30T14:20:00.000Z'
  );

  const initialRun2 = runDeterministicSimulation(
    {
      profile: 'baseline',
      sensorCount: 48,
      satelliteLossPct: 12,
      tamperingPct: 10,
    },
    '2026-11-30T11:05:00.000Z'
  );

  return {
    mode: 'demo',
    farmName: 'Fazenda Experimental Cerrado Digital (Demonstração)',
    projectCode: 'netdefesa-agro-lab',
    projectStage: 'Demonstração Simulada · Etapa Atual do Projeto Real: Discovery Tech (PoC pendente)',
    pocApprovalStatus: 'Dados demonstrativos fictícios · PoC real pendente de aprovação',
    meetingContext: 'Cenário ilustrativo para demonstração no Deep Dive CEDRA / Newon (02/12/2026)',
    lastUpdated: '2026-11-30T15:40:00.000Z',
    discoveryItems: createDemoDiscoveryItems(),
    assets: [
      {
        id: 'ATV-001',
        name: 'Sensor de Umidade Solo — Pivô 01 (Demo)',
        layer: 'Campo / Sensor',
        protocol: 'LoRaWAN 1.0.4 (Confid.: AES-128 | Integ.: HMAC-SHA256)',
        location: 'Talhão A — Setor Norte (Fictício)',
        firmware: 'v2.4.1-nd',
        criticality: 'Alta',
        status: 'Operacional',
        owner: 'Eng. Lucas Mendes (Fictício)',
        notes: 'Ativo demonstrativo fictício alimentado por painel solar 5W.',
      },
      {
        id: 'ATV-002',
        name: 'Controlador de Válvula Fertirrigação 03 (Demo)',
        layer: 'Campo / Sensor',
        protocol: 'Modbus RS-485 → LoRaWAN (HMAC-SHA256)',
        location: 'Talhão C — Pivô 03 (Fictício)',
        firmware: 'v1.9.4',
        criticality: 'Crítica',
        status: 'Em Validação',
        owner: 'Eng. Lucas Mendes (Fictício)',
        notes: 'Atuador fictício de dosagem química para demonstração de proteção contra spoofing.',
      },
      {
        id: 'ATV-003',
        name: 'Estação Meteorológica Cerrado Norte (Demo)',
        layer: 'Campo / Sensor',
        protocol: 'LoRaWAN 1.0.4 / CBOR',
        location: 'Torre Meteo KM 04 (Fictício)',
        firmware: 'v3.1.0-nd',
        criticality: 'Média',
        status: 'Operacional',
        owner: 'Téc. Rafael Costa (Fictício)',
        notes: 'Ativo demonstrativo de leitura ambiental simulada.',
      },
      {
        id: 'ATV-004',
        name: 'Sonda Termométrica — Bateria de Silos 02 (Demo)',
        layer: 'Campo / Sensor',
        protocol: 'LoRaWAN / MQTT-SN',
        location: 'Unidade de Armazenagem Sul (Fictício)',
        firmware: 'v2.0.8',
        criticality: 'Alta',
        status: 'Atenção',
        owner: 'Téc. Rafael Costa (Fictício)',
        notes: 'Cenário demonstrativo aguardando rotação simulada de certificado mTLS.',
      },
      {
        id: 'ATV-005',
        name: 'Gateway de Borda NetDefesa Edge-01 (Demo)',
        layer: 'Borda / Gateway',
        protocol: 'Confid.: mTLS 1.3 | Integ.: HMAC-SHA256 | TPM 2.0',
        location: 'Abrigo Técnico Central — Sede (Fictício)',
        firmware: 'ND-EdgeOS 4.2.0',
        criticality: 'Crítica',
        status: 'Operacional',
        owner: 'Arq. Camila Ferreira (Fictício)',
        notes: 'Concentra 48 sensores simulados com fila store-and-forward de 72h.',
      },
      {
        id: 'ATV-006',
        name: 'Gateway Solar Secundário — Setor Leste (Demo)',
        layer: 'Borda / Gateway',
        protocol: 'mTLS 1.3 + WireGuard (Confidencialidade)',
        location: 'Posto Avançado Talhão D (Fictício)',
        firmware: 'ND-EdgeOS 4.1.8',
        criticality: 'Alta',
        status: 'Operacional',
        owner: 'Arq. Camila Ferreira (Fictício)',
        notes: 'Redundância simulada de borda com failover.',
      },
      {
        id: 'ATV-007',
        name: 'Terminal Satelital LEO — Backhaul Principal (Demo)',
        layer: 'Conectividade / Satélite',
        protocol: 'IPSec IKEv2 / AES-256-GCM (Confidencialidade)',
        location: 'Mastro Principal — Sede (Fictício)',
        firmware: 'SAT-GW 8.3.2',
        criticality: 'Crítica',
        status: 'Operacional',
        owner: 'Esp. Bruno Nogueira (Fictício)',
        notes: 'Enlace primário simulado com latência nominal de 380–520 ms.',
      },
      {
        id: 'ATV-008',
        name: 'Modem VSAT Banda Ku — Contingência (Demo)',
        layer: 'Conectividade / Satélite',
        protocol: 'IPSec / QoS Telemetria',
        location: 'Abrigo Técnico Central (Fictício)',
        firmware: 'VSAT-5.4.1',
        criticality: 'Média',
        status: 'Operacional',
        owner: 'Esp. Bruno Nogueira (Fictício)',
        notes: 'Canal simulado de contingência satelital.',
      },
      {
        id: 'ATV-009',
        name: 'Broker MQTT Seguro e Validador HMAC (Demo)',
        layer: 'Nuvem / SOC',
        protocol: 'MQTTS TLS 1.3 (Confid.) + HMAC-SHA256 (Integ.)',
        location: 'Núcleo SOC NetDefesa — Simulado',
        firmware: 'Broker-ND 3.6.2',
        criticality: 'Crítica',
        status: 'Operacional',
        owner: 'Ana Paula Ribeiro (Fictício)',
        notes: 'Valida integridade/autenticidade HMAC-SHA256 e janela anti-replay.',
      },
      {
        id: 'ATV-010',
        name: 'Coletor SIEM / Correlação Agro SOC (Demo)',
        layer: 'Nuvem / SOC',
        protocol: 'Syslog-TLS / OTLP',
        location: 'Central SOC NetDefesa — Simulado',
        firmware: 'SIEM-Core 6.1.0',
        criticality: 'Alta',
        status: 'Operacional',
        owner: 'Ana Paula Ribeiro (Fictício)',
        notes: 'Correlaciona eventos simulados de adulteração e indisponibilidade.',
      },
    ],
    risks: [
      {
        id: 'RSK-001',
        title: '[Fictício] Injeção de comando falso em válvula de fertirrigação (Spoofing)',
        assetName: 'Controlador de Válvula Fertirrigação 03 (Demo)',
        layer: 'Campo / Sensor',
        threatVector: 'Spoofing de pacote LoRaWAN / Replay sem validação de nonce',
        probability: 4,
        impact: 5,
        mitigationPlan:
          'Aplicar HMAC-SHA256 (integridade/autenticidade) com contador monotônico anti-replay e cifragem AES-GCM (confidencialidade).',
        owner: 'Eng. Lucas Mendes (Fictício)',
        dueDate: '2026-12-12',
        status: 'Em Mitigação',
      },
      {
        id: 'RSK-002',
        title: '[Fictício] Interceptação MitM no enlace satelital em perfil legado sem cifragem',
        assetName: 'Terminal Satelital LEO — Backhaul Principal (Demo)',
        layer: 'Conectividade / Satélite',
        threatVector: 'Man-in-the-Middle em tráfego MQTT em texto plano',
        probability: 3,
        impact: 5,
        mitigationPlan:
          'Obrigar túnel IPSec IKEv2 (AES-256-GCM) + mTLS 1.3 para confidencialidade em trânsito e rotação periódica de certificados X.509.',
        owner: 'Esp. Bruno Nogueira (Fictício)',
        dueDate: '2026-12-08',
        status: 'Mitigado',
      },
      {
        id: 'RSK-003',
        title: '[Fictício] Adulteração física de firmware em gateway de borda remoto',
        assetName: 'Gateway Solar Secundário — Setor Leste (Demo)',
        layer: 'Borda / Gateway',
        threatVector: 'Acesso físico não autorizado à interface serial/JTAG em campo',
        probability: 4,
        impact: 4,
        mitigationPlan:
          'Habilitar Secure Boot com verificação em TPM 2.0, desabilitar console UART e instalar sensor de abertura de gabinete.',
        owner: 'Arq. Camila Ferreira (Fictício)',
        dueDate: '2026-12-18',
        status: 'Aberto',
      },
      {
        id: 'RSK-004',
        title: '[Fictício] Perda de telemetria crítica durante tempestade severa (Rain Fade)',
        assetName: 'Modem VSAT Banda Ku — Contingência (Demo)',
        layer: 'Conectividade / Satélite',
        threatVector: 'Indisponibilidade ambiental / degradação de enlace satelital',
        probability: 5,
        impact: 3,
        mitigationPlan:
          'Ativar fila local store-and-forward cifrada no gateway de borda com retransmissão priorizada por criticidade.',
        owner: 'Esp. Bruno Nogueira (Fictício)',
        dueDate: '2026-12-15',
        status: 'Em Mitigação',
      },
      {
        id: 'RSK-005',
        title: '[Fictício] Uso de certificado legado expirado na sonda de silos',
        assetName: 'Sonda Termométrica — Bateria de Silos 02 (Demo)',
        layer: 'Campo / Sensor',
        threatVector: 'Falha de autenticação mútua / fallback inseguro',
        probability: 3,
        impact: 4,
        mitigationPlan:
          'Atualizar firmware da sonda e automatizar renovação via PKI interna bloqueando fallback em texto plano.',
        owner: 'Téc. Rafael Costa (Fictício)',
        dueDate: '2026-12-10',
        status: 'Aberto',
      },
      {
        id: 'RSK-006',
        title: '[Fictício] Exaustão de fila do Broker MQTT por rajada de pacotes forjados (DoS)',
        assetName: 'Broker MQTT Seguro e Validador HMAC (Demo)',
        layer: 'Nuvem / SOC',
        threatVector: 'Inundação de conexões e payloads inválidos no ponto de ingestão',
        probability: 3,
        impact: 3,
        mitigationPlan:
          'Aplicar rate limiting por identidade de gateway, descarte precoce de HMAC inválido e alerta automático no SIEM.',
        owner: 'Ana Paula Ribeiro (Fictício)',
        dueDate: '2026-12-20',
        status: 'Em Mitigação',
      },
      {
        id: 'RSK-007',
        title: '[Fictício] Manipulação de leituras meteorológicas causando pulverização indevida',
        assetName: 'Estação Meteorológica Cerrado Norte (Demo)',
        layer: 'Campo / Sensor',
        threatVector: 'Tampering de payload de velocidade do vento em trânsito',
        probability: 2,
        impact: 4,
        mitigationPlan:
          'Validar HMAC-SHA256 no recebimento e cruzar leituras com regra de plausibilidade física no Gateway Edge-01.',
        owner: 'Eng. Lucas Mendes (Fictício)',
        dueDate: '2026-12-22',
        status: 'Mitigado',
      },
      {
        id: 'RSK-008',
        title: '[Fictício] Deriva de relógio nos nós de campo invalidando janela anti-replay',
        assetName: 'Sensor de Umidade Solo — Pivô 01 (Demo)',
        layer: 'Campo / Sensor',
        threatVector: 'Dessincronização NTP/GNSS em operação desconectada',
        probability: 2,
        impact: 2,
        mitigationPlan:
          'Sincronizar beacon temporal via gateway com referência GNSS local e tolerância controlada de janela deslizante.',
        owner: 'Arq. Camila Ferreira (Fictício)',
        dueDate: '2026-12-28',
        status: 'Mitigado',
      },
      {
        id: 'RSK-009',
        title: '[Fictício] Retenção insuficiente de logs forenses de incidentes simulados',
        assetName: 'Coletor SIEM / Correlação Agro SOC (Demo)',
        layer: 'Nuvem / SOC',
        threatVector: 'Lacuna de rastreabilidade pós-incidente para auditoria',
        probability: 2,
        impact: 3,
        mitigationPlan:
          'Configurar política de retenção imutável de 180 dias com cadeia de integridade SHA-256 por lote de eventos.',
        owner: 'Ana Paula Ribeiro (Fictício)',
        dueDate: '2027-01-05',
        status: 'Aberto',
      },
    ],
    requirements: [
      {
        id: 'REQ-001',
        code: 'NDA-CR-01',
        title:
          'Criptografia de confidencialidade TLS 1.3 com autenticação mútua (mTLS) entre Gateway e SOC',
        category: 'Criptografia',
        standardRef: 'Referência ISA/IEC 62443-4-2 CR 4.1 (Aderência demonstrativa — não certificada)',
        acceptanceCriteria:
          '100% das sessões MQTT entre Gateway Edge e Broker devem negociar TLS 1.3 (AES-256-GCM) com certificado cliente X.509 válido.',
        owner: 'Arq. Camila Ferreira (Fictício)',
        status: 'Em Verificação',
        evidences: [
          {
            id: 'EVD-101',
            title: 'Captura_Handshake_mTLS13_Edge01.pcapng (Simulado)',
            artifactType: 'Captura de Rede Simulada',
            author: 'Arq. Camila Ferreira (Fictício)',
            createdAt: '2026-11-24T13:15:00.000Z',
            notes:
              'Evidência simulada de negociação TLS 1.3; conformidade normativa formal ISA/IEC 62443 depende de auditoria em ambiente real.',
            sha256: computeDeterministicHex64('EVD-101-mTLS13-Edge01-CerradoDigital'),
            isSimulated: true,
          },
        ],
      },
      {
        id: 'REQ-002',
        code: 'NDA-IA-02',
        title:
          'Integridade e autenticidade de telemetria agrícola por HMAC-SHA256 (complementar à cifragem de confidencialidade)',
        category: 'Integridade e Auditoria',
        standardRef: 'NIST SP 800-82 / ISO 27001 A.8.24',
        acceptanceCriteria:
          'Qualquer alteração de 1 bit no payload de sensores deve resultar em descarte imediato (HMAC-SHA256 valida integridade/autenticidade; confidencialidade é tratada separadamente por AES-GCM/TLS).',
        owner: 'Eng. Lucas Mendes (Fictício)',
        status: 'Conforme',
        evidences: [
          {
            id: 'EVD-102',
            title: 'Relatorio_Teste_Tampering_Lab_48Sensores.json (Simulado)',
            artifactType: 'Log de Bancada Simulado',
            author: 'Eng. Lucas Mendes (Fictício)',
            createdAt: '2026-11-26T16:40:00.000Z',
            notes:
              'Injeção simulada de 10% de adulteração com 100% de detecção e bloqueio pelo validador HMAC.',
            sha256: computeDeterministicHex64('EVD-102-Tampering-Lab-48Sensores'),
            isSimulated: true,
          },
        ],
      },
      {
        id: 'REQ-003',
        code: 'NDA-ID-03',
        title: 'Provisionamento seguro de identidade única por sensor e rotação periódica de chaves',
        category: 'Identidade e Acesso',
        standardRef: 'Referência ISA/IEC 62443-4-2 CR 1.2 (Sem evidência real — pendente)',
        acceptanceCriteria:
          'Nenhum sensor pode compartilhar AppKey estática; chaves de sessão devem rotacionar sem interrupção da coleta.',
        owner: 'Téc. Rafael Costa (Fictício)',
        status: 'Em Verificação',
        evidences: [
          {
            id: 'EVD-103',
            title: 'Inventario_Chaves_OTAA_Talhoes_A_D.csv (Simulado)',
            artifactType: 'Planilha de Auditoria Simulada',
            author: 'Téc. Rafael Costa (Fictício)',
            createdAt: '2026-11-27T10:05:00.000Z',
            notes: '44 de 48 nós simulados em OTAA individual; restam 4 sondas fictícias.',
            sha256: computeDeterministicHex64('EVD-103-OTAA-Talhoes'),
            isSimulated: true,
          },
        ],
      },
      {
        id: 'REQ-004',
        code: 'NDA-RS-04',
        title: 'Fila local cifrada Store-and-Forward no Gateway para interrupções satelitais',
        category: 'Resiliência Satelital',
        standardRef: 'RFC 7228 / NetDefesa Perfil Agro',
        acceptanceCriteria:
          'Manter taxa de entrega efetiva >= 95% mesmo sob perda simulada de 20% no enlace satelital LEO.',
        owner: 'Esp. Bruno Nogueira (Fictício)',
        status: 'Conforme',
        evidences: [
          {
            id: 'EVD-104',
            title: 'Ensaio_Perda_Satelital_20pct_Edge01.log (Simulado)',
            artifactType: 'Log de Teste Resiliência Simulado',
            author: 'Esp. Bruno Nogueira (Fictício)',
            createdAt: '2026-11-28T09:30:00.000Z',
            notes: 'Entrega simulada atingiu 97,1% com drenagem ordenada da fila.',
            sha256: computeDeterministicHex64('EVD-104-PerdaSatelital-20pct'),
            isSimulated: true,
          },
        ],
      },
      {
        id: 'REQ-005',
        code: 'NDA-CR-05',
        title: 'Proteção anti-replay baseada em nonce monotônico e janela temporal GNSS',
        category: 'Criptografia',
        standardRef: 'Referência ISA/IEC 62443-4-2 CR 3.1 (Aderência demonstrativa — requer evidência real)',
        acceptanceCriteria:
          'Pacotes reenviados fora da janela de 30s ou com contador repetido devem ser descartados e auditados.',
        owner: 'Arq. Camila Ferreira (Fictício)',
        status: 'Em Verificação',
        evidences: [
          {
            id: 'EVD-105',
            title: 'Teste_Replay_Fertirrigacao_Pivo03.txt (Simulado)',
            artifactType: 'Relatório de Bancada Simulado',
            author: 'Arq. Camila Ferreira (Fictício)',
            createdAt: '2026-11-28T17:10:00.000Z',
            notes: '25 tentativas simuladas de replay bloqueadas com latência de decisão < 4 ms.',
            sha256: computeDeterministicHex64('EVD-105-Replay-Pivo03'),
            isSimulated: true,
          },
        ],
      },
      {
        id: 'REQ-006',
        code: 'NDA-SOC-06',
        title: 'Correlação automática de eventos MitM e falhas HMAC na Central SOC',
        category: 'Monitoramento SOC',
        standardRef: 'ISO 27001 A.8.16 / NIST CSF DE.CM',
        acceptanceCriteria:
          'Eventos críticos de assinatura inválida devem aparecer no painel SOC em até 10 segundos simulados com playbook associado.',
        owner: 'Ana Paula Ribeiro (Fictício)',
        status: 'Conforme',
        evidences: [
          {
            id: 'EVD-106',
            title: 'Playbook_SOC_Alerta_HMAC_Invalido_v2.pdf (Simulado)',
            artifactType: 'Procedimento Operacional Simulado',
            author: 'Ana Paula Ribeiro (Fictício)',
            createdAt: '2026-11-29T11:20:00.000Z',
            notes: 'Regra SIEM demonstrativa validada em exercício de mesa.',
            sha256: computeDeterministicHex64('EVD-106-Playbook-SOC-HMAC'),
            isSimulated: true,
          },
        ],
      },
      {
        id: 'REQ-007',
        code: 'NDA-ID-07',
        title: 'Secure Boot e desabilitação de portas de depuração físicas em Gateways de campo',
        category: 'Identidade e Acesso',
        standardRef: 'ISA/IEC 62443-4-2 CR 3.4 (Sem evidência — conformidade não declarada)',
        acceptanceCriteria:
          'Firmware só inicializa com assinatura válida verificada em TPM 2.0; UART e JTAG bloqueados em produção.',
        owner: 'Arq. Camila Ferreira (Fictício)',
        status: 'Não Conforme',
        evidences: [],
      },
      {
        id: 'REQ-008',
        code: 'NDA-RS-08',
        title: 'Failover automático LEO → VSAT Banda Ku em menos de 45 segundos simulados',
        category: 'Resiliência Satelital',
        standardRef: 'SLA Conectividade Rural NetDefesa (Demo)',
        acceptanceCriteria:
          'Comutação transparente do túnel IPSec preservando sessões críticas de atuação hidráulica.',
        owner: 'Esp. Bruno Nogueira (Fictício)',
        status: 'Pendente',
        evidences: [],
      },
    ],
    pocPhases: [
      {
        id: 'POC-1',
        order: 1,
        name: 'Fase 1 (Demo) — Discovery Tech, Ativos e Modelagem de Ameaças',
        objective:
          'Exemplo demonstrativo: catalogar sensores, atuadores, gateways e enlaces da Fazenda Experimental Cerrado Digital e priorizar riscos na matriz 5×5.',
        owner: 'Arq. Camila Ferreira (Fictício)',
        dueDate: '2026-11-12',
        progress: 100,
        status: 'Concluída',
        deliverables: [
          'Inventário fictício de 10 ativos em 4 camadas',
          'Matriz inicial de ameaças STRIDE / MITRE ICS (Demo)',
        ],
        technicalNotes:
          '[Nota Simulada] Mapeamento ilustrativo concluído para demonstração. No projeto real Newon/CEDRA, esta etapa ocorre no Deep Dive de 02/12/2026.',
      },
      {
        id: 'POC-2',
        order: 2,
        name: 'Fase 2 (Demo) — Endurecimento de Sensores e Gateway de Borda',
        objective:
          'Exemplo demonstrativo: ativar confidencialidade (mTLS 1.3 / AES-GCM) e integridade/autenticidade (HMAC-SHA256) com anti-replay.',
        owner: 'Eng. Lucas Mendes (Fictício)',
        dueDate: '2026-11-25',
        progress: 100,
        status: 'Concluída',
        deliverables: [
          'Gateway Edge-01 demonstrativo com mTLS + TPM 2.0',
          'Biblioteca HMAC-SHA256 simulada nos sensores piloto',
        ],
        technicalNotes:
          '[Nota Simulada] Overhead médio simulado de ~32 ms e +26 bytes/pacote frente ao baseline.',
      },
      {
        id: 'POC-3',
        order: 3,
        name: 'Fase 3 (Demo) — Ensaios de Resiliência em Enlace Satelital',
        objective:
          'Exemplo demonstrativo: avaliar fila store-and-forward sob perda satelital de 10% a 30%.',
        owner: 'Esp. Bruno Nogueira (Fictício)',
        dueDate: '2026-12-06',
        progress: 78,
        status: 'Em Andamento',
        deliverables: [
          'Curvas comparativas Referência vs. Protegida (Simuladas)',
          'Validação ilustrativa de comutação VSAT',
        ],
        technicalNotes:
          '[Nota Simulada] Dados fictícios para ilustrar capacidade do laboratório.',
      },
      {
        id: 'POC-4',
        order: 4,
        name: 'Fase 4 (Demo) — Simulação de Ataques MitM/Spoofing e Detecção SOC',
        objective:
          'Exemplo demonstrativo: executar cenários controlados de adulteração e spoofing medindo bloqueio HMAC.',
        owner: 'Ana Paula Ribeiro (Fictício)',
        dueDate: '2026-12-16',
        progress: 55,
        status: 'Em Andamento',
        deliverables: [
          'Relatório simulado de exercícios MitM e Replay',
          'Playbook demonstrativo SOC',
        ],
        technicalNotes:
          '[Nota Simulada] Cenário fictício de tampering validado no simulador.',
      },
      {
        id: 'POC-5',
        order: 5,
        name: 'Fase 5 (Demo) — Consolidação de Evidências e Aprovação Executiva',
        objective:
          'Exemplo demonstrativo: consolidar requisitos, evidências com hash SHA-256 e emitir relatório PDF.',
        owner: 'Arq. Camila Ferreira (Fictício)',
        dueDate: '2026-12-23',
        progress: 20,
        status: 'Pendente de Aprovação',
        deliverables: [
          'Dossiê demonstrativo de conformidade',
          'Relatório executivo PDF de referência',
        ],
        technicalNotes:
          '[Nota Simulada] Aprovação e execução da PoC real (Newon/CEDRA) permanecem pendentes.',
      },
    ],
    labRuns: [initialRun1, initialRun2],
    socEvents: [
      {
        id: 'EVT-9041',
        timestamp: '15:34:12',
        asset: 'Controlador Fertirrigação 03 (Demo)',
        eventType: 'Falha HMAC-SHA256 — Pacote adulterado descartado (Simulado)',
        severity: 'Crítica',
        actionTaken: 'Pacote rejeitado no Gateway Edge-01 e alerta correlacionado',
        simulated: true,
      },
      {
        id: 'EVT-9040',
        timestamp: '15:28:47',
        asset: 'Terminal Satelital LEO (Demo)',
        eventType: 'Oscilação de enlace — perda transitória simulada 14%',
        severity: 'Média',
        actionTaken: 'Fila Store-and-Forward ativada; 18 pacotes retransmitidos',
        simulated: true,
      },
      {
        id: 'EVT-9039',
        timestamp: '15:11:03',
        asset: 'Gateway Solar Secundário (Demo)',
        eventType: 'Tentativa de handshake TLS sem certificado cliente (Simulado)',
        severity: 'Alta',
        actionTaken: 'Conexão encerrada por política mTLS estrita',
        simulated: true,
      },
      {
        id: 'EVT-9038',
        timestamp: '14:52:19',
        asset: 'Broker MQTT Seguro (Demo)',
        eventType: 'Pacote fora da janela anti-replay — nonce duplicado (Simulado)',
        severity: 'Alta',
        actionTaken: 'Frame descartado e origem marcada para inspeção',
        simulated: true,
      },
      {
        id: 'EVT-9037',
        timestamp: '14:30:00',
        asset: 'Gateway de Borda Edge-01 (Demo)',
        eventType: 'Rotação programada de chave de sessão concluída (Simulado)',
        severity: 'Informativa',
        actionTaken: 'Sincronização confirmada com 48 sensores simulados',
        simulated: true,
      },
    ],
    trendSeries: [
      { day: '17/11', hmacIntegrity: 96.2, satAvailability: 95.8, blockedEvents: 14 },
      { day: '18/11', hmacIntegrity: 96.8, satAvailability: 96.4, blockedEvents: 11 },
      { day: '19/11', hmacIntegrity: 97.4, satAvailability: 97.1, blockedEvents: 19 },
      { day: '20/11', hmacIntegrity: 97.9, satAvailability: 96.9, blockedEvents: 9 },
      { day: '21/11', hmacIntegrity: 98.1, satAvailability: 97.5, blockedEvents: 16 },
      { day: '22/11', hmacIntegrity: 98.5, satAvailability: 97.8, blockedEvents: 12 },
      { day: '23/11', hmacIntegrity: 98.8, satAvailability: 98.0, blockedEvents: 8 },
      { day: '24/11', hmacIntegrity: 99.1, satAvailability: 97.6, blockedEvents: 22 },
      { day: '25/11', hmacIntegrity: 99.3, satAvailability: 98.2, blockedEvents: 15 },
      { day: '26/11', hmacIntegrity: 99.5, satAvailability: 98.4, blockedEvents: 10 },
      { day: '27/11', hmacIntegrity: 99.6, satAvailability: 98.1, blockedEvents: 18 },
      { day: '28/11', hmacIntegrity: 99.7, satAvailability: 98.5, blockedEvents: 13 },
      { day: '29/11', hmacIntegrity: 99.8, satAvailability: 98.7, blockedEvents: 9 },
      { day: '30/11', hmacIntegrity: 99.9, satAvailability: 98.6, blockedEvents: 12 },
    ],
  };
}
