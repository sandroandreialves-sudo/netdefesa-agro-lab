# NetDefesa Agro Lab (`netdefesa-agro-lab`)

Plataforma web demonstrativa para engenharia e governança de segurança cibernética em comunicações IoT agrícolas, pré-populada com dados demonstrativos da **Fazenda Experimental Cerrado Digital**.

> **Aviso de Simulação:** Todas as métricas de telemetria, disponibilidade satelital, pacotes IoT, eventos do SOC e hashes de evidências gerados nesta plataforma são **simulados localmente no navegador** com persistência em `localStorage`, sem chamadas a APIs pagas, IA em tempo de execução ou serviços externos.

## Módulos Implementados

1. **Dashboard Executivo**: KPIs consolidados, gráfico de tendência de 14 dias, progresso da PoC, eventos simulados do SOC, atalhos rápidos e exportação de relatório executivo em PDF (`jsPDF` + `jspdf-autotable`).
2. **Arquitetura Visual Interativa**: Diagrama ponta a ponta (`Sensor Agrícola → Gateway de Borda → Enlace Satelital → Central SOC`) com cenários alternáveis (*Protegido NetDefesa*, *Texto Plano Vulnerável* e *Ataque Simulado MitM/Spoofing*) e inspetor técnico por nó com frame simulado.
3. **Laboratório Demonstrativo IoT**: Simulador determinístico local com perfis de segurança, sliders (sensores fictícios, perda satelital e injeção de tampering), gráficos comparativos (*Baseline vs. NetDefesa*), feed de pacotes agrícolas e histórico local.
4. **Inventário de Ativos e Matriz de Riscos**: Gestão completa (CRUD + busca + filtros por camada e criticidade) de ativos IoT e matriz interativa 5×5 (*Probabilidade × Impacto*) com filtro por célula, plano de mitigação e alternância de status.
5. **Requisitos de Engenharia e Evidências**: Controle de conformidade por categoria, cadastro de requisitos, mudança de status e vínculo de evidências com geração local de hash SHA-256.
6. **Prova de Conceito (PoC) e Relatórios**: Cronograma interativo de 5 fases com controle de progresso e notas técnicas + gerador local de relatório consolidado em Markdown (prévia, cópia e download) e PDF.

## Execução Local

```bash
npm install
npm run dev
```

## Build e Implantação na Vercel

O projeto está configurado com Vite + SPA rewrite (`vercel.json`) para implantação direta na Vercel:

```bash
npm run build
```
