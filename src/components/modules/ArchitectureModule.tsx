import * as React from 'react';
import {
  AlertTriangle,
  Cpu,
  Radio,
  Satellite,
  Server,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { AppState } from '../../types/domain';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/primitives';

type ScenarioId = 'protected' | 'plaintext' | 'mitm';
type NodeId = 'sensor' | 'gateway' | 'satellite' | 'soc';

interface ArchitectureModuleProps {
  state: AppState;
}

interface NodeScenarioDetail {
  title: string;
  layer: string;
  role: string;
  protocols: string[];
  controls: string[];
  threats: string[];
  frameLabel: string;
  simulatedFrame: string;
  verdict: string;
}

const SCENARIO_META: Record<
  ScenarioId,
  {
    label: string;
    shortDesc: string;
    strokeColor: string;
    bannerTone: string;
    bannerSummary: string;
  }
> = {
  protected: {
    label: 'Protegido NetDefesa',
    shortDesc: 'Cifragem fim-a-fim, mTLS 1.3, assinatura HMAC-SHA256 e fila resiliente',
    strokeColor: '#10B981',
    bannerTone: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200',
    bannerSummary:
      'Cenário Protegido (Simulado): telemetria autenticada desde o sensor com AES-128 + HMAC-SHA256, túnel mTLS/IPSec no enlace satelital e validação integral na Central SOC.',
  },
  plaintext: {
    label: 'Texto Plano Vulnerável',
    shortDesc: 'Comunicação sem TLS nem assinatura; leituras e comandos expostos',
    strokeColor: '#F59E0B',
    bannerTone: 'border-amber-500/40 bg-amber-500/10 text-amber-200',
    bannerSummary:
      'Cenário Vulnerável (Simulado): pacotes trafegam sem cifragem e sem assinatura HMAC, permitindo leitura passiva de telemetria e reutilização de credenciais estáticas.',
  },
  mitm: {
    label: 'Ataque Simulado MitM / Spoofing',
    shortDesc: 'Adversário intercepta enlace e injeta comando falso de fertirrigação',
    strokeColor: '#F43F5E',
    bannerTone: 'border-rose-500/45 bg-rose-500/10 text-rose-200',
    bannerSummary:
      'Ataque Simulado (MitM / Spoofing): agente malicioso tenta alterar vazão de fertirrigação de 64 L/min para 180 L/min no trânsito. Com NetDefesa ativo, a divergência HMAC-SHA256 provoca descarte imediato e alerta no SOC.',
  },
};

function getNodeDetail(node: NodeId, scenario: ScenarioId): NodeScenarioDetail {
  const details: Record<NodeId, Record<ScenarioId, NodeScenarioDetail>> = {
    sensor: {
      protected: {
        title: 'Sensor Agrícola e Atuador de Campo',
        layer: 'Camada 1 — Campo / Sensor',
        role: 'Coleta umidade do solo, pressão hidráulica, meteorologia e executa comandos assinados nos pivôs da Fazenda Cerrado Digital.',
        protocols: ['LoRaWAN 1.0.4 OTAA', 'Payload Binário CBOR', 'AES-128 + HMAC-SHA256'],
        controls: [
          'Chave individual provisionada por dispositivo (OTAA)',
          'Tag HMAC-SHA256 calculada sobre payload + contador anti-replay',
          'Rejeição local de comandos sem assinatura válida do Gateway',
        ],
        threats: [
          'Spoofing de leituras de umidade ou vento (Mitigada por HMAC)',
          'Ataque de replay de abertura de válvula (Mitigada por nonce monotônico)',
        ],
        frameLabel: 'Frame Simulado — Sensor UMD-014 (Protegido)',
        simulatedFrame: `{
  "dev_id": "UMD-014",
  "zone": "Talhao-A-Pivo01",
  "seq_nonce": 48291,
  "ts_gnss": "2026-11-30T15:34:10Z",
  "cipher_payload": "c9a4f18e2b77d0a512ff90ab",
  "hmac_sha256": "8e3b91f4c7a022d1b6f09e14a912...",
  "status_simulado": "ASSINATURA_VALIDA"
}`,
        verdict: 'Pacote íntegro e autenticado na origem.',
      },
      plaintext: {
        title: 'Sensor Agrícola e Atuador de Campo',
        layer: 'Camada 1 — Campo / Sensor',
        role: 'Transmite leituras em formato legível sem autenticação criptográfica ou proteção contra repetição.',
        protocols: ['LoRa Bruto / ABP Estático', 'JSON Texto Plano', 'Sem HMAC'],
        controls: [
          'Apenas CRC-16 de enlace físico (não protege contra fraude intencional)',
          'Ausência de rotação de chaves e sem validação de remetente',
        ],
        threats: [
          'Captura trivial de parâmetros agronômicos sensíveis (Sniffing)',
          'Forjamento de comando de acionamento de bomba ou válvula',
        ],
        frameLabel: 'Frame Simulado — Sensor UMD-014 (Exposto em Texto Plano)',
        simulatedFrame: `{
  "dev_id": "UMD-014",
  "zone": "Talhao-A-Pivo01",
  "umidade_solo": 41.2,
  "comando_valvula": "ABRIR_64_LMIN",
  "api_token": "cerrado-static-key-2026",
  "hmac_sha256": null,
  "risco_simulado": "CREDENCIAIS_E_DADOS_EXPOSTOS"
}`,
        verdict: 'Alto risco: payload e credencial trafegam em claro.',
      },
      mitm: {
        title: 'Sensor Agrícola e Atuador de Campo',
        layer: 'Camada 1 — Campo / Sensor',
        role: 'Origem legítima da leitura; um transmissor clandestino tenta forjar identidade do atuador VLV-003.',
        protocols: ['LoRaWAN 1.0.4', 'HMAC-SHA256', 'Contador Anti-Replay'],
        controls: [
          'Assinatura criptográfica vinculada à chave secreta de hardware',
          'Validação de sequência estritamente crescente no Gateway',
        ],
        threats: [
          'Spoofing de nó de campo com pacote de dosagem adulterado',
          'Repetição de frame capturado anteriormente (Replay)',
        ],
        frameLabel: 'Frame Simulado — Tentativa de Spoofing em VLV-003',
        simulatedFrame: `{
  "dev_id": "VLV-003",
  "seq_nonce": 10244,
  "payload_injetado": "DOSAGEM=180_LMIN (ADULTERADO)",
  "hmac_recebido": "0000deadbeef9911fa20...",
  "hmac_esperado": "7c49a21e880f3c6b9d12...",
  "acao_netdefesa": "DESCARTADO_ANTES_DA_EXECUCAO"
}`,
        verdict: 'Tentativa de spoofing identificada e bloqueada por divergência HMAC.',
      },
    },
    gateway: {
      protected: {
        title: 'Gateway de Borda NetDefesa Edge-01',
        layer: 'Camada 2 — Borda / Gateway',
        role: 'Agrega 48 sensores LoRaWAN, valida HMAC de campo, armazena lotes em fila cifrada e abre sessão mTLS 1.3.',
        protocols: ['mTLS 1.3 (X.509)', 'MQTTS sobre TCP/IP', 'TPM 2.0 + Store-and-Forward'],
        controls: [
          'Verificação de certificado cliente armazenado em TPM 2.0',
          'Fila local persistente cifrada (72h) para quedas satelitais',
          'Descarte precoce de frames inválidos antes de consumir banda satelital',
        ],
        threats: [
          'Comprometimento físico de hardware em campo (Mitigado por Secure Boot + TPM)',
          'Perda de pacotes por oscilação de satélite (Mitigada por Store-and-Forward)',
        ],
        frameLabel: 'Frame Simulado — Envelope mTLS do Gateway Edge-01',
        simulatedFrame: `{
  "gw_id": "EDGE-01-SEDE",
  "tls_cipher": "TLS_AES_256_GCM_SHA384",
  "client_cert_cn": "edge01.cerrado.netdefesa.local",
  "batch_count": 12,
  "store_forward_queue": 0,
  "batch_hmac_sha256": "a19d5f4e0c83b1274e6c0d9a...",
  "status_simulado": "ENVELOPE_AUTENTICADO"
}`,
        verdict: 'Borda protegida com verificação mútua e buffer resiliente.',
      },
      plaintext: {
        title: 'Gateway de Borda (Configuração Legada)',
        layer: 'Camada 2 — Borda / Gateway',
        role: 'Encaminha pacotes MQTT na porta 1883 sem validação criptográfica nem fila resiliente.',
        protocols: ['MQTT 1883 (Sem TLS)', 'Autenticação Usuário/Senha Fixa'],
        controls: [
          'Nenhum controle de integridade de payload',
          'Sem buffer de retransmissão em caso de perda de sinal',
        ],
        threats: [
          'Sequestro de sessão MQTT e publicação de telemetria falsa',
          'Perda silenciosa de eventos críticos durante chuvas intensas',
        ],
        frameLabel: 'Frame Simulado — Publicação MQTT 1883 sem Cifragem',
        simulatedFrame: `PUBLISH topic="fazenda/cerrado/pivo03/cmd" qos=0
user="gw_campo" pass="agro1234"
body={"bomba":"LIGAR","vazao":64}
// Sem TLS · Sem mTLS · Sem assinatura HMAC`,
        verdict: 'Vulnerável: credenciais e comandos expostos na borda.',
      },
      mitm: {
        title: 'Gateway de Borda NetDefesa Edge-01',
        layer: 'Camada 2 — Borda / Gateway',
        role: 'Atua como barreira ativa detectando assinatura inválida e emitindo alerta prioritário ao SOC.',
        protocols: ['mTLS 1.3', 'Validador HMAC-SHA256', 'Syslog-TLS para SOC'],
        controls: [
          'Bloqueio automático de pacote com HMAC divergente',
          'Isolamento temporário do identificador suspeito',
          'Registro forense com timestamp GNSS sincronizado',
        ],
        threats: [
          'Injeção MitM no salto entre sensores e borda',
          'Tentativa de downgrade para MQTT sem TLS (Recusada)',
        ],
        frameLabel: 'Frame Simulado — Log de Contenção no Edge-01',
        simulatedFrame: `{
  "event": "HMAC_MISMATCH_BLOCKED",
  "gw_id": "EDGE-01-SEDE",
  "source_dev": "VLV-003",
  "tamper_field_suspected": "vazao_lmin",
  "action": "DROP_AND_ALERT_SOC",
  "latency_decision_ms": 3.4
}`,
        verdict: 'Contenção bem-sucedida na borda em 3,4 ms simulados.',
      },
    },
    satellite: {
      protected: {
        title: 'Enlace Satelital LEO / Contingência VSAT',
        layer: 'Camada 3 — Conectividade / Satélite',
        role: 'Transporta o tráfego cifrado entre a Fazenda Cerrado Digital e a Central SOC com failover automático.',
        protocols: ['Túnel IPSec IKEv2', 'TLS 1.3 Interno', 'QoS Prioridade Telemetria'],
        controls: [
          'Dupla camada criptográfica (IPSec no backhaul + mTLS fim-a-fim)',
          'Comutação LEO → VSAT Banda Ku quando perda excede 25%',
          'Compactação de lotes para reduzir custo de banda satelital',
        ],
        threats: [
          'Escuta passiva no segmento RF/satelital (Mitigada por IPSec + TLS 1.3)',
          'Rain fade / perda intermitente (Mitigada por QoS + Store-and-Forward)',
        ],
        frameLabel: 'Frame Simulado — Pacote IPSec ESP no Enlace LEO',
        simulatedFrame: `{
  "link": "LEO-BACKHAUL-01",
  "encapsulation": "IPSec_ESP_AES256_GCM",
  "rtt_simulado_ms": 438,
  "packet_loss_simulada": "1.4%",
  "ciphertext_preview": "0x9f2c8b11e4a7630d55c8...",
  "integridade_tunel": "VERIFICADA"
}`,
        verdict: 'Canal satelital blindado e monitorado contra degradação.',
      },
      plaintext: {
        title: 'Enlace Satelital sem Túnel Cifrado',
        layer: 'Camada 3 — Conectividade / Satélite',
        role: 'Encaminha tráfego IP aberto entre o modem rural e o servidor remoto.',
        protocols: ['IPv4 / TCP em Claro', 'Sem IPSec / Sem VPN'],
        controls: ['Apenas NAT no roteador de borda (nenhuma confidencialidade)'],
        threats: [
          'Interceptação em salto intermediário / estação terrena',
          'Alteração de pacotes em trânsito sem detecção pela origem ou destino',
        ],
        frameLabel: 'Frame Simulado — Fluxo TCP em Claro no Backhaul',
        simulatedFrame: `SRC=100.64.12.8:51822 -> DST=198.51.100.40:1883
TCP PAYLOAD (LEGIVEL):
{"pivo":"01","umidade":41.2,"pressao":4.1}
[ALERTA SIMULADO: NENHUMA CIFRAGEM DE TRANSPORTE]`,
        verdict: 'Tráfego suscetível a interceptação e modificação silenciosa.',
      },
      mitm: {
        title: 'Enlace Satelital (Ponto de Interceptação Simulado)',
        layer: 'Camada 3 — Conectividade / Satélite',
        role: 'Ponto onde o adversário simulado tenta interceptar e modificar o payload em trânsito.',
        protocols: ['IPSec IKEv2 + mTLS 1.3', 'Verificação de Integridade AEAD'],
        controls: [
          'Falha de autenticação AEAD/GCM descarta o pacote adulterado no túnel',
          'Mesmo fora do túnel, a tag HMAC-SHA256 da aplicação impede adulteração',
        ],
        threats: [
          'Ataque Man-in-the-Middle (MitM) com modificação de pacote em voo',
          'Injeção de certificado falso (Recusado por Certificate Pinning)',
        ],
        frameLabel: 'Frame Simulado — Interceptação MitM Neutralizada',
        simulatedFrame: `{
  "intercept_point": "BACKHAUL_SAT_HOP",
  "attacker_action": "MODIFY_PAYLOAD_BYTES (+12 bytes)",
  "aead_tag_check": "FAILED",
  "tls_alert": "bad_record_mac (20)",
  "resultado_simulado": "PACOTE_DESCARTADO_SESSAO_PROTEGIDA"
}`,
        verdict: 'Adulteração em trânsito detectada por falha de MAC criptográfico.',
      },
    },
    soc: {
      protected: {
        title: 'Central SOC NetDefesa Agro',
        layer: 'Camada 4 — Nuvem / SOC',
        role: 'Recebe lotes via MQTTS, revalida HMAC-SHA256, correlaciona telemetria no SIEM e mantém trilha auditável.',
        protocols: ['MQTTS (TLS 1.3)', 'Verificador HMAC-SHA256', 'SIEM / Syslog-TLS'],
        controls: [
          'Validação dupla de identidade (mTLS do gateway + HMAC do sensor)',
          'Correlação em tempo real de desvios de latência, perda e integridade',
          'Retenção forense com encadeamento de hashes SHA-256',
        ],
        threats: [
          'Ingestão de dados contaminados no sistema agronômico (Bloqueada)',
          'DoS por inundação de conexões inválidas (Mitigada por Rate Limit)',
        ],
        frameLabel: 'Frame Simulado — Registro de Ingestão Validada no SOC',
        simulatedFrame: `{
  "soc_ingestion_id": "SOC-88412",
  "gateway_verified": true,
  "hmac_verified": true,
  "anti_replay_ok": true,
  "destination": "Painel_Agronomico_Cerrado_Digital",
  "audit_sha256": "4b21d9e0f53c8812a6c7b401..."
}`,
        verdict: 'Telemetria aprovada e registrada com rastreabilidade completa.',
      },
      plaintext: {
        title: 'Servidor de Ingestão Sem SOC Integrado',
        layer: 'Camada 4 — Nuvem / SOC',
        role: 'Aceita pacotes sem checar origem ou integridade, gravando dados possivelmente adulterados.',
        protocols: ['MQTT Broker Aberto', 'Log Local Não Correlacionado'],
        controls: ['Apenas log de aplicação básico sem alertas de segurança'],
        threats: [
          'Envenenamento silencioso da base agronômica de irrigação',
          'Impossibilidade de distinguir falha de sensor de ataque cibernético',
        ],
        frameLabel: 'Frame Simulado — Ingestão Sem Validação (Risco)',
        simulatedFrame: `{
  "ingestion_id": "RAW-1102",
  "signature_check": "DISABLED",
  "accepted_payload": {"vazao": 180, "alerta": false},
  "soc_visibility": "CEGO_PARA_ADULTERACAO"
}`,
        verdict: 'Sem visibilidade SOC: dados corrompidos entram em produção.',
      },
      mitm: {
        title: 'Central SOC NetDefesa Agro (Resposta a Incidente)',
        layer: 'Camada 4 — Nuvem / SOC',
        role: 'Recebe o evento de bloqueio do Gateway Edge-01, dispara playbook de contenção e preserva evidência.',
        protocols: ['SIEM Correlação', 'Playbook Automatizado', 'Trilha Forense SHA-256'],
        controls: [
          'Alerta de severidade Crítica gerado em < 5 segundos simulados',
          'Isolamento lógico do tópico afetado sem parar demais pivôs',
          'Geração automática de artefato de evidência com hash SHA-256',
        ],
        threats: [
          'Escalada lateral a partir de dispositivo comprometido (Contida)',
        ],
        frameLabel: 'Frame Simulado — Alerta Correlacionado no SOC',
        simulatedFrame: `{
  "incident_id": "INC-SIM-2026-041",
  "severity": "CRITICA",
  "type": "MITM_SPOOFING_ATTEMPT_BLOCKED",
  "target_asset": "Controlador Fertirrigacao 03",
  "containment": "PACOTE_REJEITADO_TOPICO_ISOLADO",
  "impacto_lavoura": "NENHUM (COMANDO BLOQUEADO)"
}`,
        verdict: 'Incidente contido sem impacto operacional na lavoura.',
      },
    },
  };

  return details[node][scenario];
}

export function ArchitectureModule({ state }: ArchitectureModuleProps) {
  const [scenario, setScenario] = React.useState<ScenarioId>('protected');
  const [selectedNode, setSelectedNode] = React.useState<NodeId>('gateway');

  const meta = SCENARIO_META[scenario];
  const nodeDetail = getNodeDetail(selectedNode, scenario);

  const nodes: Array<{
    id: NodeId;
    label: string;
    sublabel: string;
    x: number;
    icon: React.ComponentType<{ className?: string }>;
    assetCount: number;
  }> = [
    {
      id: 'sensor',
      label: 'Sensor Agrícola',
      sublabel: 'LoRaWAN / Campo',
      x: 110,
      icon: Cpu,
      assetCount: state.assets.filter((a) => a.layer === 'Campo / Sensor').length,
    },
    {
      id: 'gateway',
      label: 'Gateway de Borda',
      sublabel: 'mTLS + HMAC + Buffer',
      x: 350,
      icon: Radio,
      assetCount: state.assets.filter((a) => a.layer === 'Borda / Gateway').length,
    },
    {
      id: 'satellite',
      label: 'Enlace Satelital',
      sublabel: 'LEO / VSAT IPSec',
      x: 590,
      icon: Satellite,
      assetCount: state.assets.filter((a) => a.layer === 'Conectividade / Satélite').length,
    },
    {
      id: 'soc',
      label: 'Central SOC',
      sublabel: 'SIEM + Validador',
      x: 830,
      icon: Server,
      assetCount: state.assets.filter((a) => a.layer === 'Nuvem / SOC').length,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Cabeçalho + Seletor de Cenários */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between border-b border-[#1b3458] pb-5">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-cyan-400">
            Topologia ponta a ponta · Fluxo e frames simulados para demonstração técnica
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Arquitetura Visual Interativa
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Alterne entre os perfis de proteção e clique em qualquer nó do diagrama para inspecionar
            protocolos, controles, ameaças e o frame simulado em trânsito.
          </p>
        </div>

        {/* Controle segmentado de cenários */}
        <div
          role="tablist"
          aria-label="Cenários da arquitetura"
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#1b3458] bg-[#0b192e] p-1"
        >
          {(Object.keys(SCENARIO_META) as ScenarioId[]).map((key) => {
            const active = scenario === key;
            const activeClass =
              key === 'protected'
                ? 'bg-emerald-500 text-[#03221a] font-semibold'
                : key === 'plaintext'
                  ? 'bg-amber-400 text-[#2b1700] font-semibold'
                  : 'bg-rose-500 text-white font-semibold';
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setScenario(key)}
                className={`px-3.5 py-2 text-xs rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? activeClass : 'text-slate-300 hover:bg-[#0f223d] hover:text-white'
                }`}
              >
                {SCENARIO_META[key].label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Faixa explicativa do cenário */}
      <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${meta.bannerTone}`}>
        {scenario === 'protected' ? (
          <ShieldCheck className="h-5 w-5 shrink-0 mt-0.5 text-emerald-400" />
        ) : scenario === 'plaintext' ? (
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-amber-400" />
        ) : (
          <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5 text-rose-400" />
        )}
        <p className="leading-relaxed">{meta.bannerSummary}</p>
      </div>

      {/* Distinção técnica obrigatória: HMAC-SHA256 vs Criptografia de Confidencialidade */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl border border-[#1b3458] bg-[#0b192e] p-3.5 space-y-1">
          <p className="font-semibold text-emerald-400">
            HMAC-SHA256 — Integridade e Autenticidade (não provê confidencialidade)
          </p>
          <p className="text-slate-300 leading-relaxed">
            Código de autenticação de mensagem (32 bytes) calculado com chave secreta para detectar
            qualquer adulteração de payload e autenticar a origem. Por si só, o HMAC-SHA256 não
            oculta o conteúdo da mensagem.
          </p>
        </div>
        <div className="rounded-xl border border-[#1b3458] bg-[#0b192e] p-3.5 space-y-1">
          <p className="font-semibold text-cyan-300">
            Criptografia de Confidencialidade — AES-GCM / TLS 1.3 (mTLS) / IPSec ESP
          </p>
          <p className="text-slate-300 leading-relaxed">
            Cifra o conteúdo dos pacotes em trânsito para impedir leitura não autorizada (sniffing).
            Na arquitetura de referência, atua de forma complementar ao HMAC-SHA256 e ao controle
            anti-replay.
          </p>
        </div>
      </div>

      {/* Diagrama Interativo SVG */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-2">
          <div>
            <CardTitle>Diagrama Animado Ponta a Ponta — Fazenda Cerrado Digital</CardTitle>
            <CardDescription>
              Clique em qualquer nó abaixo para atualizar o inspetor técnico detalhado
            </CardDescription>
          </div>
          <span className="text-xs font-mono text-slate-400">
            Cenário ativo: {meta.label}
          </span>
        </CardHeader>
        <CardContent>
          <div className="w-full overflow-x-auto pb-2">
            <svg
              viewBox="0 0 940 270"
              className="w-full min-w-[720px] h-auto select-none"
              role="img"
              aria-label="Diagrama interativo de comunicação IoT agrícola ponta a ponta"
            >
              <defs>
                <linearGradient id="bgGrid" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0f223d" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#061121" stopOpacity="0.1" />
                </linearGradient>
              </defs>

              <rect
                x="8"
                y="8"
                width="924"
                height="254"
                rx="12"
                fill="url(#bgGrid)"
                stroke="#1b3458"
                strokeWidth="1"
              />

              {/* Linhas de enlace base */}
              {[
                { x1: 185, x2: 275, label: scenario === 'plaintext' ? 'LoRa Aberto' : 'AES-128 + HMAC' },
                { x1: 425, x2: 515, label: scenario === 'plaintext' ? 'MQTT 1883' : 'mTLS 1.3 + IPSec' },
                { x1: 665, x2: 755, label: scenario === 'plaintext' ? 'TCP Claro' : 'MQTTS + SIEM' },
              ].map((link, idx) => (
                <g key={idx}>
                  <line
                    x1={link.x1}
                    y1={115}
                    x2={link.x2}
                    y2={115}
                    stroke="#1e3b66"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <line
                    x1={link.x1}
                    y1={115}
                    x2={link.x2}
                    y2={115}
                    stroke={
                      scenario === 'mitm' && idx === 1 ? '#F43F5E' : meta.strokeColor
                    }
                    strokeWidth="2.5"
                    strokeDasharray="8 10"
                    className={scenario === 'mitm' ? 'animate-flow-fast' : 'animate-flow'}
                  />
                  <text
                    x={(link.x1 + link.x2) / 2}
                    y={96}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="10.5"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {link.label}
                  </text>
                </g>
              ))}

              {/* Vetor visual de ataque MitM/Spoofing quando cenário = mitm */}
              {scenario === 'mitm' && (
                <g>
                  <line
                    x1={470}
                    y1={194}
                    x2={470}
                    y2={122}
                    stroke="#F43F5E"
                    strokeWidth="2"
                    strokeDasharray="5 5"
                    className="animate-flow-fast"
                  />
                  <rect
                    x={362}
                    y={196}
                    width={216}
                    height={50}
                    rx="9"
                    fill="#2b0d19"
                    stroke="#F43F5E"
                    strokeWidth="1.5"
                  />
                  <text
                    x={470}
                    y={216}
                    textAnchor="middle"
                    fill="#FDA4AF"
                    fontSize="11.5"
                    fontWeight="700"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    Atacante Simulado (MitM / Spoofing)
                  </text>
                  <text
                    x={470}
                    y={234}
                    textAnchor="middle"
                    fill="#FECDD3"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    Injeção bloqueada por HMAC-SHA256
                  </text>
                </g>
              )}

              {/* Legenda inferior no cenário protegido ou texto plano */}
              {scenario !== 'mitm' && (
                <text
                  x={470}
                  y={232}
                  textAnchor="middle"
                  fill={scenario === 'protected' ? '#34D399' : '#FBBF24'}
                  fontSize="11.5"
                  fontFamily="DM Sans, sans-serif"
                >
                  {scenario === 'protected'
                    ? 'Fluxo protegido ponta a ponta · Assinatura verificada em todas as transições (Simulado)'
                    : 'Atenção: ausência de TLS e HMAC expõe leituras e comandos em todo o trajeto (Simulado)'}
                </text>
              )}

              {/* Os 4 nós clicáveis */}
              {nodes.map((node) => {
                const isSelected = selectedNode === node.id;
                const borderColor = isSelected
                  ? '#22D3EE'
                  : scenario === 'protected'
                    ? '#10B981'
                    : scenario === 'plaintext'
                      ? '#F59E0B'
                      : '#F43F5E';

                return (
                  <g
                    key={node.id}
                    onClick={() => setSelectedNode(node.id)}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    aria-label={`Inspecionar nó ${node.label}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedNode(node.id);
                      }
                    }}
                  >
                    <rect
                      x={node.x - 75}
                      y={60}
                      width={150}
                      height={112}
                      rx="12"
                      fill={isSelected ? '#12294a' : '#0b192e'}
                      stroke={borderColor}
                      strokeWidth={isSelected ? '2.4' : '1.4'}
                    />
                    <text
                      x={node.x}
                      y={96}
                      textAnchor="middle"
                      fill="#F8FAFC"
                      fontSize="13.5"
                      fontWeight="700"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {node.label}
                    </text>
                    <text
                      x={node.x}
                      y={116}
                      textAnchor="middle"
                      fill="#94A3B8"
                      fontSize="10.5"
                      fontFamily="DM Sans, sans-serif"
                    >
                      {node.sublabel}
                    </text>
                    <line
                      x1={node.x - 52}
                      y1={132}
                      x2={node.x + 52}
                      y2={132}
                      stroke="#1b3458"
                      strokeWidth="1"
                    />
                    <text
                      x={node.x}
                      y={152}
                      textAnchor="middle"
                      fill={isSelected ? '#22D3EE' : '#34D399'}
                      fontSize="10.5"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {node.assetCount} ativo(s) no inventário
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Botões de seleção rápida acessíveis para mobile/teclado */}
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#152d4f] pt-3">
            <span className="text-xs text-slate-400 mr-1">Selecionar nó:</span>
            {nodes.map((node) => {
              const Icon = node.icon;
              const active = selectedNode === node.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedNode(node.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50'
                      : 'bg-[#061121] text-slate-300 border border-[#1b3458] hover:border-slate-500'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {node.label}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Inspetor Detalhado do Nó */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <Card className="xl:col-span-7">
          <CardHeader>
            <CardDescription>{nodeDetail.layer} · {meta.label}</CardDescription>
            <CardTitle className="text-xl text-white">{nodeDetail.title}</CardTitle>
            <p className="text-sm text-slate-300 pt-1 leading-relaxed">{nodeDetail.role}</p>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <h4 className="text-xs font-semibold text-cyan-300 mb-2">
                Protocolos e Pilha de Comunicação
              </h4>
              <p className="text-sm font-mono text-slate-200">
                {nodeDetail.protocols.join('  ·  ')}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-[#152d4f]">
              <div>
                <h4 className="text-xs font-semibold text-emerald-400 mb-2">
                  Controles Aplicados no Cenário
                </h4>
                <ul className="space-y-2 text-sm text-slate-300">
                  {nodeDetail.controls.map((ctrl, idx) => (
                    <li key={idx} className="leading-relaxed">
                      • {ctrl}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-amber-400 mb-2">
                  Ameaças Mapeadas e Comportamento
                </h4>
                <ul className="space-y-2 text-sm text-slate-300">
                  {nodeDetail.threats.map((threat, idx) => (
                    <li key={idx} className="leading-relaxed">
                      • {threat}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="xl:col-span-5 flex flex-col">
          <CardHeader>
            <CardDescription>Inspeção de Pacote (Simulado Localmente)</CardDescription>
            <CardTitle>{nodeDetail.frameLabel}</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-between gap-4">
            <pre className="rounded-lg border border-[#1b3458] bg-[#061121] p-4 text-xs font-mono text-cyan-200 overflow-x-auto leading-relaxed">
              <code>{nodeDetail.simulatedFrame}</code>
            </pre>
            <div className="border-t border-[#152d4f] pt-3">
              <p className="text-xs text-slate-400">Avaliação do cenário:</p>
              <p
                className={`text-sm font-medium mt-0.5 ${
                  scenario === 'protected'
                    ? 'text-emerald-400'
                    : scenario === 'plaintext'
                      ? 'text-amber-300'
                      : 'text-rose-300'
                }`}
              >
                {nodeDetail.verdict}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
