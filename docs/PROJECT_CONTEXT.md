# SOC Academy — Memória Central do Projeto, Visão e Auditoria Técnica

**Versão de referência:** `v0.4.0` (commit `17ed29f` na branch `main`)  
**Data da auditoria:** 2026-12-15  
**Repositório oficial:** https://github.com/JosueTrajano21/soc-academy  
**Documento normativo de origem:** `SOC_Academy_Documento_Mestre_v1.0.pdf` (DMP v1.0) e ADRs `0001`–`0007`

> **Finalidade deste documento:** preservar de forma fiel, estruturada e verificável a visão, os objetivos de aprendizagem, a filosofia pedagógica, o currículo oficial, as preferências visuais e de engenharia, a arquitetura real, o histórico de versões e a auditoria honesta do que já existe e do que ainda falta na SOC Academy — para que qualquer pessoa autorizada compreenda o projeto integralmente sem depender do histórico de conversas.
>
> **Nota de integridade histórica:** este documento consolida exclusivamente fatos verificados no código-fonte, nas migrations aplicadas no Supabase, na API do GitHub, na API da Vercel, nos ADRs `0001`–`0007`, no `CHANGELOG.md` e nas diretrizes registradas pelo responsável nas sessões disponíveis. Quando algum detalhe operacional não é verificável automaticamente (por exemplo, configurações internas do painel de Auth do Supabase que não são expostas via SQL/MCP), essa limitação é declarada explicitamente.

---

## 1. Identidade e Propósito

### 1.1. O que é a SOC Academy
A **SOC Academy** é uma **plataforma web privada, de uso individual**, construída sob medida para organizar, conduzir e comprovar uma jornada completa de formação em **computação, infraestrutura e cibersegurança defensiva**, com foco direto em operações de SOC (*Security Operations Center*).

### 1.2. Problema que resolve
Quem estuda cibersegurança de forma autodidata costuma enfrentar quatro problemas recorrentes:
1. **Fragmentação de conteúdo:** cursos, laboratórios, documentações e anotações ficam espalhados em dezenas de sites sem sequência lógica.
2. **Salto prematuro para ferramentas:** muitas trilhas ensinam a clicar em consoles de SIEM ou rodar comandos sem construir antes a base de hardware, sistemas operacionais, redes e protocolos.
3. **Falsa sensação de progresso:** assistir vídeos ou ler resumos superficiais não comprova domínio prático nem prepara para uma fila real de alertas N1.
4. **Dependência de um único computador:** anotações locais dificultam manter continuidade de estudo entre casa, trabalho, faculdade e celular.

A SOC Academy resolve esses quatro pontos reunindo em um só ambiente autenticado na nuvem: **roadmap com pré-requisitos verificáveis (DAG)**, **conteúdos técnicos aprofundados e originais**, **biblioteca curada de fontes oficiais**, **atividades/laboratórios práticos**, **avaliações objetivas** e **histórico real de evolução**.

### 1.3. Público e modelo de uso
- **Público exclusivo:** o responsável pelo projeto (**conta única privada**).
- **Fora de escopo por definição:** cadastro público, múltiplos alunos, turmas, rankings, recursos sociais ou compartilhamento público de progresso.

### 1.4. Profissional que pretende formar e visão de longo prazo
- **Objetivo profissional imediato (MVP):** preparar de forma sólida e demonstrável um profissional pronto para atuar como **Analista de SOC N1**, **Analista de SOC Júnior**, **Analista de Blue Team**, **Analista de Segurança da Informação** ou **Analista de Monitoramento e Resposta a Incidentes**, inclusive com portfólio técnico real (Home Lab SOC + 3 investigações Capstone).
- **Visão de longo prazo:** evoluir sobre a mesma arquitetura para os roadmaps planejados (**Transição para SOC N2 e Blue Team Intermediário** e **Certificações e Empregabilidade SOC**) e, após o MVP, incorporar um **Tutor IA contextual** apoiado exclusivamente na base estruturada de conteúdos, logs de prática e histórico de aprendizagem.

---

## 2. Objetivo de Aprendizagem

A plataforma não foi concebida para ensinar apenas a operar ferramentas isoladas. O objetivo central é **entender os fundamentos por trás das tecnologias** antes de aplicá-las na rotina defensiva, formando domínio progressivo nos seguintes pilares:

1. **Fundamentos de computação:** como computadores executam instruções e representam informações.
2. **Hardware e arquitetura de computadores:** CPU, memória RAM, armazenamento, barramentos, firmware BIOS/UEFI, Secure Boot e inicialização.
3. **Software e aplicações:** binários compilados vs. interpretados, bibliotecas compartilhadas, pacotes, atualizações (*patch management*) e arquitetura cliente-servidor/Web.
4. **Sistemas operacionais:** User/Kernel Mode, processos, threads, memória virtual, sistemas de arquivos, permissões, linha de comando, virtualização (VMs/containers), Linux e Windows Internals.
5. **Redes de computadores:** modelo OSI, TCP/IP, endereçamento IPv4/CIDR, sub-redes, protocolos críticos (DNS, HTTP/HTTPS, SMB, SSH, RDP, SMTP) e inspeção de pacotes (PCAP/Wireshark).
6. **Infraestrutura corporativa:** Active Directory, NTLM/Kerberos, Firewalls, Proxies, NAT, VPN, DMZ e segmentação de rede.
7. **Segurança da informação:** tríade CIA, gestão de riscos, CVSS, Zero Trust, compliance (LGPD/ISO 27001), criptografia aplicada, hashing, certificados digitais/PKI e frameworks adversariais (MITRE ATT&CK, Cyber Kill Chain, Pirâmide da Dor).
8. **Monitoramento e análise de logs:** Syslog, NTP/UTC, pipelines de coleta, Windows Event Logs, auditoria de Active Directory, Sysmon e logs/auditd em Linux.
9. **Operação de SOC:** papéis N1/N2/N3, gestão de filas, SLAs, passagem de turno, playbooks, diferenciação True Positive vs. False Positive e documentação objetiva de tickets.
10. **SIEM e ferramentas defensivas:** ingestão, parsing, normalização, correlação e buscas práticas em Splunk (SPL), Wazuh SIEM/XDR e noções de KQL (Microsoft Sentinel / Defender XDR), além de compreender EDR/XDR, SOAR, WAF, NDR e DLP.
11. **Detecção de ameaças:** análise de phishing/e-mail, ataques de credenciais, ataques web (OWASP Top 10 defensivo), IDS/NSM (Suricata/Snort e Zeek), Threat Intelligence (CTI), enriquecimento de IoCs, Living-off-the-Land (LotL) e triagem estática segura de malware/sandboxes.
12. **Resposta a incidentes:** ciclo de vida NIST SP 800-61 Rev. 3 e CISA Playbooks, escopo, pivotagem, linha do tempo multi-fonte, contenção, erradicação, recuperação, preservação de evidências e relatórios pós-incidente.
13. **Automação defensiva:** Python para analistas de SOC, enriquecimento automatizado via APIs, introdução a regras Sigma, arquitetura de Home Lab SOC e simulações integradoras.

---

## 3. Filosofia Pedagógica

Todas as entregas educacionais e visuais da SOC Academy seguem dez princípios inegociáveis definidos pelo responsável:

1. **Progressão real do básico ao avançado:** construir a fundação técnica antes de avançar para temas operacionais de SOC.
2. **Explicações claras e aprofundadas:** cada tópico deve conduzir à compreensão real dos mecanismos envolvidos, nunca à memorização superficial de definições.
3. **Não presumir conhecimentos não apresentados:** todo conceito essencial precisa ser introduzido no ponto certo da trilha (por isso foram incluídos os 5 fundamentos de computação e criptografia na `v0.4.0`).
4. **Evitar sobrecarga cognitiva:** não exibir dezenas de blocos e conexões simultaneamente; adotar revelação progressiva (grandes etapas → tópicos da etapa → página de estudo).
5. **Conceitos antes de ferramentas:** explicar *como* e *por que* um mecanismo opera antes de apresentar o comando ou o console que o monitora.
6. **Exemplos reais de ambientes corporativos:** usar cenários plausíveis de empresas (Active Directory, proxies, NAT, árvores de processos, Event IDs reais).
7. **Atividades práticas e laboratórios controlados:** consolidar teoria com exercícios verificáveis e laboratórios seguros sem expor o computador pessoal.
8. **Conexão constante com o cotidiano de um SOC:** deixar explícito onde cada conceito reaparece em alertas, triagem, logs e investigações.
9. **Critérios objetivos de conclusão:** abrir ou ler uma página nunca marca um tópico como concluído automaticamente; a conclusão obedece aos critérios obrigatórios configurados no servidor.
10. **Zero conteúdo genérico ou preenchimento artificial:** nenhum tópico deve ser preenchido com texto raso apenas para parecer completo. A estratégia editorial exige validar qualitativamente o **tópico piloto (`SO2.1`)** antes de escalar os demais 42 tópicos, baseando cada conteúdo em fontes oficiais confiáveis (NIST, CISA, MITRE ATT&CK, Microsoft Learn/Sysinternals, Wazuh, Splunk, SigmaHQ, Wireshark, OWASP, documentação Linux/Windows).

---

## 4. Currículo Oficial (Versão Atual — `v0.4.0`)

A estrutura abaixo reflete **exatamente os dados reais persistidos no Supabase (`unohkjmnlddbharoebnz`)** após a migration não destrutiva `20261215133652_reorganize_roadmap_to_7_stages_43_topics.sql` (documentada no `ADR 0007`).

### 4.1. Resumo estrutural verificado no banco
- **Roadmap Principal (`active`, `is_primary = true`, slug `formacao-soc-n1-blue-team-junior`):** *Formação em Computação, Infraestrutura e Analista de SOC N1*
- **Grandes Etapas ativas:** `7` (`E01`–`E07`) · **Módulos legados arquivados logicamente:** `3` (`M05`, `M07`, `M08`)
- **Tópicos ativos:** `43` (`F1.1`–`AP7.5`) · **Tópicos arquivados logicamente:** `1` (`7.2`, consolidado em `IR6.5`)
- **Dependências DAG ativas:** `81` arestas acíclicas (validadas por trigger PostgreSQL)
- **Fluxo macro entre etapas (redução transitiva):** `E01 → [E02 || E03] → E04 → E05 → E06 → E07` (7 setas diretas sem cruzamento)
- **Estados oficiais de progresso (`public.topic_progress.status`):**
  - `locked` — bloqueado por pré-requisitos pendentes (atualmente: `42` tópicos)
  - `available` — liberado para iniciar estudo (atualmente: `1` tópico — `F1.1`, porta de entrada única)
  - `in_progress` — estudo iniciado pelo usuário (`0`)
  - `awaiting_assessment` — teoria/atividade concluídas, aguardando aprovação em avaliação obrigatória da Fase 7 (`0`)
  - `completed` — todos os critérios obrigatórios atendidos (`0`)
- **Conteúdos publicados:** `1` de `43` — tópico piloto **`SO2.1`** (antigo `1.1`, slug preservado `m01-arquitetura-so-processos-memoria-permissoes`, com 12 recursos vinculados)

### 4.2. Mapa completo das 7 Grandes Etapas e 43 Tópicos

#### `E01` — Fundamentos de Computação e Arquitetura de Sistemas *(Sem pré-requisitos de etapa)*
| Código | Tópico | Nível | Carga | Pré-requisitos | Estado / Conteúdo |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `F1.1` | Hardware, Arquitetura de Computadores e Fluxo de Inicialização | Iniciante | 75 min | Nenhum | `available` · Em preparação |
| `F1.2` | Sistemas Numéricos, Binário e Representação de Dados | Iniciante | 60 min | `F1.1` | `locked` · Em preparação |
| `F1.3` | Software, Arquitetura de Aplicações e Gerenciamento de Pacotes | Iniciante | 75 min | `F1.1` | `locked` · Em preparação |
| `F1.4` | Virtualização, Máquinas Virtuais e Noções de Containers | Iniciante | 75 min | `F1.1`, `F1.3` | `locked` · Em preparação |

#### `E02` — Sistemas Operacionais e Ambiente Corporativo *(Depende de `E01` · Paralela à `E03`)*
| Código | Tópico | Nível | Carga | Pré-requisitos | Estado / Conteúdo |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `SO2.1` | Arquitetura de SO, Processos, Memória e Permissões | Iniciante | 60 min | `F1.1`, `F1.3` | `locked` · **Publicado (Piloto v1)** |
| `SO2.2` | Linux Essencial: Linha de Comando, Administração e Defesa | Iniciante | 90 min | `F1.4`, `SO2.1` | `locked` · Em preparação |
| `SO2.3` | Windows Internals e Administração Defensiva | Iniciante | 90 min | `F1.4`, `SO2.1` | `locked` · Em preparação |
| `SO2.4` | Fundamentos de Active Directory e Identidade Corporativa | Iniciante | 90 min | `SO2.3` | `locked` · Em preparação |

#### `E03` — Redes de Computadores e Infraestrutura *(Depende de `E01` · Paralela à `E02`)*
| Código | Tópico | Nível | Carga | Pré-requisitos | Estado / Conteúdo |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `RD3.1` | Modelo OSI, TCP/IP, Endereçamento IP e Sub-redes | Iniciante | 75 min | `F1.2`, `F1.3` | `locked` · Em preparação |
| `RD3.2` | Protocolos Críticos de Infraestrutura e SOC (DNS, HTTP/HTTPS, SMB, SSH, RDP, SMTP) | Iniciante | 90 min | `RD3.1` | `locked` · Em preparação |
| `RD3.3` | Arquitetura e Controles de Rede Corporativa (Firewall, Proxy, NAT, VPN, DMZ, Segmentação) | Iniciante | 75 min | `RD3.1`, `RD3.2` | `locked` · Em preparação |
| `RD3.4` | Análise de Tráfego e Capturas PCAP com Wireshark | Intermediário | 90 min | `RD3.2`, `RD3.3` | `locked` · Em preparação |

#### `E04` — Fundamentos de Segurança da Informação *(Depende de `E02` + `E03`)*
| Código | Tópico | Nível | Carga | Pré-requisitos | Estado / Conteúdo |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `SG4.1` | Princípios de Segurança, Gestão de Riscos, CVSS e Compliance (CIA, Zero Trust, LGPD, ISO 27001) | Iniciante | 60 min | `SO2.1`, `RD3.1` | `locked` · Em preparação |
| `SG4.2` | Criptografia Aplicada, Hashing, Certificados e PKI | Iniciante | 75 min | `F1.2`, `RD3.2`, `SG4.1` | `locked` · Em preparação |
| `SG4.3` | Ecossistema de Ferramentas Defensivas (SIEM, EDR/XDR, SOAR, WAF, NDR, DLP) | Iniciante | 60 min | `RD3.3`, `SG4.1` | `locked` · Em preparação |
| `SG4.4` | Frameworks de Defesa (Cyber Kill Chain, Pirâmide da Dor e MITRE ATT&CK) | Iniciante | 75 min | `SG4.1`, `SG4.3` | `locked` · Em preparação |

#### `E05` — Operação de SOC, Telemetria e SIEM *(Depende de `E04`)*
| Código | Tópico | Nível | Carga | Pré-requisitos | Estado / Conteúdo |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `OC5.1` | Estrutura, Papéis e Rotina de um SOC (N1/N2/N3, Filas, SLA, Escalonamento e Passagem de Turno) | Iniciante | 60 min | `SG4.3`, `SG4.4` | `locked` · Em preparação |
| `OC5.2` | Anatomia de Logs, Syslog, NTP/UTC e Pipeline de Coleta | Iniciante | 60 min | `SO2.2`, `OC5.1` | `locked` · Em preparação |
| `OC5.3` | Windows Event Logs Essenciais (Security/System/PowerShell; IDs 4624/4625/4672/4688/4720/4728/4740/1102) | Intermediário | 105 min | `SO2.3`, `OC5.2` | `locked` · Em preparação |
| `OC5.4` | Monitoramento de Active Directory e Kerberos (IDs 4768/4769/4771, Kerberoasting, Password Spraying) | Intermediário | 105 min | `SO2.4`, `OC5.3` | `locked` · Em preparação |
| `OC5.5` | Telemetria Profunda com Sysmon (IDs 1/3/8/10/11/17/18/22/23 e processos suspeitos) | Intermediário | 105 min | `OC5.3` | `locked` · Em preparação |
| `OC5.6` | Logs e Auditoria em Linux (`/var/log/auth.log`, syslog, `journalctl`, `auditd`, persistência básica) | Intermediário | 90 min | `SO2.2`, `OC5.2` | `locked` · Em preparação |
| `OC5.7` | Arquitetura de SIEM: Ingestão, Parsing, Normalização e Correlação | Intermediário | 75 min | `OC5.3`, `OC5.5`, `OC5.6` | `locked` · Em preparação |
| `OC5.8` | Buscas e Investigação com Splunk (SPL: `search`, `where`, `stats`, `eval`, `lookup`, `table`) | Intermediário | 120 min | `OC5.7` | `locked` · Em preparação |
| `OC5.9` | Operação Prática com Wazuh SIEM/XDR (agentes, decoders, regras XML, FIM, `wazuh-logtest`, MITRE) | Intermediário | 120 min | `OC5.7` | `locked` · Em preparação |
| `OC5.10` | Noções de KQL e Ecossistema Microsoft (Sentinel e Defender XDR) | Intermediário | 90 min | `OC5.7` | `locked` · Em preparação |
| `OC5.11` | Metodologia de Triagem N1: True Positive vs. False Positive, Playbooks e Documentação de Tickets | Intermediário | 90 min | `OC5.8`, `OC5.9`, `OC5.10` | `locked` · Em preparação |

#### `E06` — Detecção de Ameaças, CTI e Resposta a Incidentes *(Depende de `E05`)*
| Código | Tópico | Nível | Carga | Pré-requisitos | Estado / Conteúdo |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `IR6.1` | Análise de Phishing e Segurança de E-mail (cabeçalhos, `Received`, SPF/DKIM/DMARC, URLs/anexos) | Intermediário | 90 min | `RD3.2`, `SG4.2`, `OC5.11` | `locked` · Em preparação |
| `IR6.2` | Ataques de Credenciais e Força Bruta (Brute Force, Password Spraying, Credential Stuffing em RDP/SSH/Web) | Intermediário | 90 min | `OC5.4`, `OC5.11` | `locked` · Em preparação |
| `IR6.3` | Detecção de Ataques Web em Logs e WAF (OWASP Top 10 defensivo: SQLi, XSS, LFI/RFI, Command Injection, IDOR) | Intermediário | 105 min | `F1.3`, `RD3.2`, `OC5.11` | `locked` · Em preparação |
| `IR6.4` | Monitoramento de Rede com IDS/NSM (alertas Snort/Suricata e logs Zeek) | Intermediário | 90 min | `RD3.4`, `OC5.11` | `locked` · Em preparação |
| `IR6.5` | Threat Intelligence (CTI) e Enriquecimento Prático de IoCs | Intermediário | 105 min | `SG4.4`, `OC5.11` | `locked` · Em preparação |
| `IR6.6` | Conceitos de Malware, Living-off-the-Land (LotL) e Persistência Comum | Intermediário | 90 min | `OC5.5`, `IR6.5` | `locked` · Em preparação |
| `IR6.7` | Triagem Estática Básica, Documentos Maliciosos (Office/PDF) e Uso Seguro de Sandboxes | Intermediário | 90 min | `IR6.1`, `IR6.6` | `locked` · Em preparação |
| `IR6.8` | Ciclo de Vida de IR (NIST SP 800-61 Rev. 3 + CISA Incident Response Playbooks) | Intermediário | 75 min | `IR6.1`, `IR6.2`, `IR6.3`, `IR6.7` | `locked` · Em preparação |
| `IR6.9` | Escopo, Pivotagem e Construção de Linha do Tempo Multi-Fonte (Endpoint + Rede + Identidade) | Avançado | 105 min | `IR6.4`, `IR6.8` | `locked` · Em preparação |
| `IR6.10` | Contenção, Erradicação, Recuperação e Noções de Preservação de Evidências | Avançado | 90 min | `IR6.9` | `locked` · Em preparação |
| `IR6.11` | Escalonamento N1 -> N2, Comunicação de Crise e Relatório Pós-Incidente (Lições Aprendidas) | Avançado | 75 min | `IR6.10` | `locked` · Em preparação |

#### `E07` — Automação Defensiva, Home Lab e Capstone Profissional *(Depende de `E06`)*
| Código | Tópico | Nível | Carga | Pré-requisitos | Estado / Conteúdo |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `AP7.1` | Python para Analistas de SOC (leitura de logs JSON/CSV, regex, funções, tratamento de erros) | Intermediário | 105 min | `IR6.11` | `locked` · Em preparação |
| `AP7.2` | Automação de Triagem e Enriquecimento via APIs (VirusTotal/AbuseIPDB + geração de relatório/webhook) | Avançado | 105 min | `IR6.5`, `AP7.1` | `locked` · Em preparação |
| `AP7.3` | Introdução a Regras Portáveis de Detecção (leitura e escrita básica de Sigma Rules) | Avançado | 90 min | `OC5.5`, `IR6.11` | `locked` · Em preparação |
| `AP7.4` | Arquitetura de Home Lab SOC (Wazuh + Windows/Sysmon + Linux) e Geração Controlada de Telemetria | Avançado | 120 min | `F1.4`, `OC5.9`, `AP7.3` | `locked` · Em preparação |
| `AP7.5` | Capstone: 3 Simulações Completas de Incidentes N1 com Relatórios de Portfólio | Avançado | 180 min | `AP7.2`, `AP7.4` | `locked` · Em preparação |

### 4.3. Roadmaps futuros planejados (cadastrados como `planned`, sem tópicos inventados)
1. **Transição para SOC N2 e Blue Team Intermediário** (`transicao-soc-n2-blue-team-intermediario`): Detection Engineering avançado (Sigma/YARA/tuning), Threat Hunting proativo, DFIR intermediário (NTFS/Volatility), monitoramento Cloud/Entra ID/M365/AWS e análise intermediária de malware.
2. **Certificações e Empregabilidade SOC** (`certificacoes-e-empregabilidade-soc`): mapeamento de lacunas para certificações reconhecidas (CompTIA Security+ SY0-701, BTL1, SAL1, CompTIA CySA+ CS0-003 e Microsoft SC-200) e portfólio técnico de investigações.

---

## 5. Preferências de Interface e Experiência

### 5.1. Identidade visual oficial aprovada
A imagem de referência aprovada na Fase 4 define a identidade oficial permanente da SOC Academy (formalizada no `ADR 0003`):
- **Tema escuro profissional padrão (`html.dark`):** fundo grafite/azul quase preto (`#070c16`), sidebar `#0a101d`, superfícies `#0f1727` e `#141f35`, bordas sutis `#1b2840`.
- **Acentos disciplinados:** azul (`#0ea5e9`) e azul-ciano (`#38bdf8`) para interações e destaques; verde (`#22c55e`) discretamente para estados concluídos; amarelo/âmbar (`#f59e0b`) pontualmente para foco atual, avisos e dicas editoriais.
- **Composição oficial do App Shell e Dashboard:** sidebar esquerda fixa com os 9 destinos (`Início`, `Roadmap`, `Biblioteca`, `Cursos`, `Trilhas`, `Avaliações`, `Diário de Estudos`, `Recursos`, `Configurações`), controle `Modo Escuro` e perfil autenticado com logout; barra superior com busca `Ctrl + K`, área de notificações e acesso rápido; Dashboard com banner `SOC Academy — Estude. Pratique. Evolua.`, 4 indicadores, `Meu Roadmap`, `Atividades Recentes`, `Progresso Geral`, `Conquistas Recentes`, `Recursos Rápidos`, `Dicas do Dia` e `Próximos Passos`.
- **Honestidade absoluta de dados:** nunca exibir percentuais, horas, atividades ou conquistas fictícias; recursos ainda não implementados apresentam estados vazios claros.

### 5.2. Experiência progressiva do Roadmap aprovada (`v0.4.0`)
Inspirada na clareza em espinha dorsal do `roadmap.sh/cyber-security` mantendo integralmente a identidade visual dark da SOC Academy:
- **Visualização Guiada (padrão para estudo):** espinha dorsal vertical conectando as 7 etapas, com revelação progressiva (somente a etapa em foco abre inicialmente), banner único de próximo passo recomendado, cards amplos em grade de 2 colunas e painel contextual lateral fixo.
- **Mapa e Dependências (alternativa em 2 níveis):** Nível 1 com Mapa Macro SVG limpo (apenas 7 setas diretas sem cruzamento via redução transitiva) + Nível 2 com grafo React Flow focado apenas nos tópicos da etapa selecionada (com opção de `Grafo completo`).

### 5.3. O que deve ser estritamente evitado
- Aparência genérica de template ou dashboard gerado por IA.
- Gradientes exagerados, brilho neon, glassmorphism ou sombras excessivas.
- Excesso de cards, emojis na interface ou elementos decorativos sem função pedagógica.
- Poluição visual com dezenas de nós pequenos e linhas cruzadas ao mesmo tempo.
- Funcionalidades simuladas que aparentem estar prontas sem persistência real.

---

## 6. Preferências de Desenvolvimento e Governança

1. **Autonomia operacional:** assumir decisões técnicas rotineiras, executar testes, corrigir erros e concluir fluxos de engenharia sem interromper o responsável por detalhes triviais; pausar apenas diante de ações externas que exijam identidade pessoal, MFA, OAuth ou autorização financeira.
2. **Engenharia real e tipada:** implementação de produção (não apenas protótipos), separação clara entre domínio puro, validação Zod, repositórios/Server Actions e UI.
3. **Segurança desde a arquitetura:** defesa em profundidade (borda `proxy.ts`, servidor `getUser()` e PostgreSQL RLS), validação no servidor, sanitização anti-XSS e cabeçalhos HTTP restritivos.
4. **Qualidade verificável:** nenhuma tarefa é considerada concluída sem execução real de testes, lint, typecheck e build, com evidências concretas.
5. **Fluxo GitHub rigoroso:** branches dedicadas, Conventional Commits, Pull Requests, CI obrigatório (`Quality & Build` e `Dependency Security`) e respeito ao Ruleset `Protect main`.
6. **Migrations versionadas e zero perda de dados:** alterações de banco exclusivamente por migrations idempotentes em `supabase/migrations/`, com `ON DELETE RESTRICT` e arquivamento lógico (`archived_at`) preservando histórico e progresso.
7. **Política estrita de custo zero e isolamento:**
   - Não contratar planos pagos, domínios pagos ou VPS sem autorização expressa.
   - Não alterar a visibilidade pública atual do repositório GitHub sem autorização.
   - Nunca reutilizar, modificar ou excluir outro projeto Supabase existente na conta (operar exclusivamente no projeto dedicado `soc-academy`).
   - Nunca expor credenciais, tokens, chaves secretas ou o tópico `NTFY_TOPIC` em código, commits, logs, notificações ou relatórios.
8. **Comunicação operacional via `ntfy`:** enviar resumos objetivos nos marcos relevantes pelo script `scripts/notify-ntfy.mjs` usando o tópico aleatório seguro armazenado exclusivamente em `.env.local` e GitHub Actions Secrets.

---

## 7. Arquitetura e Infraestrutura Real

### 7.1. Stack verificada (`package.json` `v0.4.0`)
| Camada | Tecnologia | Versão / Detalhe |
| :--- | :--- | :--- |
| Framework Web | Next.js (App Router + Turbopack + `src/proxy.ts`) | `16.5.1` (`^16.0.0`) |
| Biblioteca UI | React / React DOM | `19.x` (`^19.0.0`) |
| Linguagem | TypeScript (`strict` + `noUncheckedIndexedAccess`) | `5.8+` |
| Estilização e Ícones | Tailwind CSS v4 + `lucide-react` + `clsx` + `tailwind-merge` | Tailwind `^4.0.0` |
| Grafo DAG Interativo | `@xyflow/react` | `^13.1.0` |
| Conteúdo Educacional | `react-markdown` + `remark-gfm` (renderização segura anti-XSS) | `^10.1.0` / `^4.0.1` |
| Validação | Zod | `^4.6.7` |
| Banco, Auth e RLS | Supabase (`@supabase/supabase-js` + `@supabase/ssr`) | PostgreSQL 17 · projeto `soc-academy` (`sa-east-1`, plano Free) |
| Testes | Vitest + `@testing-library/react` + `jsdom` | Vitest `^5.1.2` |
| CI/CD e Qualidade | GitHub Actions + ESLint 9 + Prettier + Dependabot | Ruleset `Protect main` (`ID 29546561`) |
| Hospedagem Web | Vercel (plano Hobby — Gratuito) | Projeto `soc-academy` (`gru1`, Node `24.x`, domínio `soc-academy-three.vercel.app`) |

### 7.2. Estrutura real de pastas
```text
soc-academy/
├── .github/                  # CI (ci.yml), Dependabot (dependabot.yml) e templates de Issue/PR
├── docs/                     # Documentação normativa, ADRs 0001-0007, RUNBOOK, PROJECT_CONTEXT e project-guide/
├── scripts/                  # notify-ntfy.mjs e build-project-guide.mjs
├── supabase/migrations/      # 7 migrations SQL versionadas e sincronizadas com o banco remoto
├── tests/
│   ├── unit/                 # Testes unitários e de UI (jsdom) executados no CI
│   ├── integration/          # Testes ao vivo de RLS e trava de cadastro contra o Supabase
│   └── e2e/                  # Reservado para Playwright (Fase 9)
└── src/
    ├── app/                  # Rotas App Router: (auth), (platform), auth/*, api/health, layout e globals.css
    ├── components/           # Design System (ui/), App Shell (layout/) e componentes compartilhados (shared/)
    ├── features/             # Domínio modular: auth, dashboard, roadmaps, settings, study
    ├── lib/                  # Clientes Supabase SSR, sessão (requireAuthenticatedUser), env Zod e erros
    ├── styles/tokens.css     # Tokens semânticos oficiais Dark/Light
    ├── types/database.types.ts # Tipos TypeScript gerados do schema real do Supabase
    └── proxy.ts              # Middleware/Proxy de borda do Next.js 16
```

### 7.3. Estratégia de autenticação, RLS e deploy
- **Defesa em profundidade em 3 camadas:**
  1. **Borda (`src/proxy.ts`):** valida JWT com `supabase.auth.getClaims()`, renova cookies SSR, aplica `Cache-Control: no-store` e redireciona anônimos para `/login` (rotas públicas restritas a `/login`, `/auth/callback`, `/auth/confirm` e `/api/health`).
  2. **Servidor (`requireAuthenticatedUser()` + Server Actions + Zod):** revalida sessão com `supabase.auth.getUser()`, valida perfil em `public.profiles`, bloqueia Open Redirect (`sanitizeNextPath()`) e rejeita chaves `sb_secret_` em variáveis públicas.
  3. **Banco de dados (PostgreSQL):** `private.authorized_accounts` + trigger `private.handle_new_user()` impedem qualquer cadastro fora da conta autorizada (`SQLSTATE 42501`); **todas as 9 tabelas em `public`** (`profiles`, `roadmaps`, `modules`, `topics`, `topic_dependencies`, `topic_progress`, `topic_contents`, `resources`, `topic_resources`) possuem RLS habilitada com privilégio mínimo para `authenticated` e zero acesso à role `anon`.
- **Cabeçalhos HTTP de segurança (`next.config.ts`):** `Strict-Transport-Security`, `Content-Security-Policy` restritiva (sem `unsafe-eval` em produção), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` e remoção de `X-Powered-By`.
- **Deploy (ADR 0005):** Vercel Hobby + Supabase Free + GitHub Actions, com deploy contínuo a partir da `main` assim que o vínculo OAuth GitHub da conta Vercel for concluído pelo responsável.

---

## 8. Histórico de Versões do Projeto

| Versão | Marco / Fase | PR / Commit em `main` | Principais Entregas e Decisões |
| :--- | :--- | :--- | :--- |
| **`v0.1.0`** | Fases 1, 2 e 3 — Fundação, CI/CD e Supabase/Auth | PRs #1, #2, #8, #9 (`21f3faf`) | Fundação Next.js 16 + TS strict + Tailwind v4; pesquisa pedagógica (`CURRICULUM_RESEARCH.md`); `ntfy` com tópico aleatório de 160 bits; GitHub Actions (`Quality & Build` + `Dependency Security`) + Ruleset `Protect main` + Dependabot; projeto Supabase exclusivo `soc-academy` (`sa-east-1`), trava `private.authorized_accounts`, `public.profiles`, RLS e autenticação SSR em 3 camadas. |
| **`v0.1.1`** | Fase 4 — Design System e Dashboard Oficial | PR #10 (`7be079b`) | Tokens oficiais Dark/Light (`src/styles/tokens.css`), primitivos UI (`src/components/ui/`), App Shell completo fiel à imagem aprovada (Sidebar 9 módulos, `Ctrl + K`, tema escuro, logout), Dashboard sem dados fictícios, `/configuracoes` persistido em `public.profiles` e `/recursos`. |
| **`v0.2.0`** | Fase 5 — Motor de Roadmaps (DAG) | PRs #11, #12 (`b9fb493`) | 5 tabelas de roadmaps sob RLS + trigger PostgreSQL CTE anti-ciclo; motor puro `dag.ts`/`progress.ts` (fonte única `RoadmapViewModel`); carga inicial oficial (9 módulos / 39 tópicos); `/roadmap` (Guiada, React Flow e CRUD administrativo), `/trilhas` e integração real ao Dashboard. Hotfix PR #12 preservando atribuição MIT do React Flow em dark mode. |
| **`v0.3.0`** | Fase 6 — Conteúdo Educacional e Biblioteca | PRs #13, #14 (`4bb4ee7`) | Formalização da decisão permanente de hospedagem web gratuita com acesso privado (`ADR 0005`); 3 novas tabelas sob RLS (`topic_contents`, `resources`, `topic_resources`); publicação do **tópico piloto completo `1.1`** (12 seções técnicas com fontes oficiais); `/estudos/[slug]` com Markdown seguro anti-XSS, TOC e integração direta ao progresso; `/cursos`; Biblioteca `/biblioteca` com 25 recursos verificados (HTTP 200) em 7 categorias e 35 vínculos N:N. |
| **`v0.4.0`** | Roadmap v2 Progressivo e Prontidão Web | PR #15 (`17ed29f`) | Consolidação curricular não destrutiva para **7 Grandes Etapas (`E01`–`E07`) e 43 tópicos** (`ADR 0007`) preservando 100% dos dados (piloto `SO2.1`, 25 recursos, 35 vínculos e progresso); nova UX progressiva em `/roadmap` (Espinha Dorsal Guiada + Mapa Macro em 2 níveis com redução transitiva + Foco em React Flow); cabeçalhos `HSTS` e `CSP` em `next.config.ts`; guia operacional `docs/DEPLOYMENT.md`. |

---

## 9. Decisões Arquiteturais e Restrições Oficiais (ADRs)

Nenhum ADR oficial deve ser alterado silenciosamente ou substituído por interpretações informais. Resumo fiel das 7 decisões registradas:

| ADR | Título | Síntese Oficial |
| :--- | :--- | :--- |
| [ADR 0001](./ADR/0001-stack-and-architecture.md) | Stack, Topologia e Diretrizes | Next.js 16, React 19, TS strict, Tailwind v4, `npm`, instalação incremental de libs, Supabase dedicado na nuvem (nunca tocar em outros projetos), Markdown seguro (não WYSIWYG), Dark Mode fiel à referência e `ntfy` com tópico secreto aleatório. |
| [ADR 0002](./ADR/0002-branch-protection-ruleset.md) | Proteção da `main` (`Protect main`) | Ruleset `ID 29546561` ativo sobre `refs/heads/main`: bloqueia deleção e force push, exige PR (`0` aprovações para mantenedor único) e exige status checks `Quality & Build` e `Dependency Security` com política `strict`. |
| [ADR 0003](./ADR/0003-design-system-and-official-ui.md) | Design System e Interface Oficial | Tokens semânticos em `src/styles/tokens.css`, primitivos enxutos sem bloat, fidelidade rigorosa à referência visual aprovada, zero dados fictícios e `/configuracoes` conectado a `public.profiles`. |
| [ADR 0004](./ADR/0004-roadmap-engine-and-dag.md) | Motor de Roadmaps e DAG | Proteção anti-ciclo dupla (TS + trigger CTE PostgreSQL), fonte única `RoadmapViewModel`, autoridade de estado no servidor, liberação manual com justificativa e trilha de auditoria, arquivamento lógico sem exclusão destrutiva. |
| [ADR 0005](./ADR/0005-public-https-private-access-hosting.md) | Hospedagem HTTPS Pública com Acesso Privado | Requisito permanente: acesso multiplataforma via HTTPS gratuito (**Vercel Hobby + Supabase Free + GitHub Actions**), sem VPS e sem custos não autorizados, preservando autenticação individual real, conta única e RLS em 100% das tabelas. |
| [ADR 0006](./ADR/0006-educational-content-pilot-and-library.md) | Conteúdo Versionado, Piloto e Biblioteca | Estratégia editorial de validar 1 tópico piloto completo antes de escalar; publicação explícita e versionada em `topic_contents`; Markdown sem HTML bruto/XSS; reutilização integral do motor de progresso da Fase 5; Biblioteca `/biblioteca` separada de `/recursos`. |
| [ADR 0007](./ADR/0007-roadmap-v2-progressive-curriculum.md) | Roadmap v2 (7 Etapas / 43 Tópicos) e UX Progressiva | Ampliação para fundamentos de computação + criptografia, agrupamento `7.1+7.2 → IR6.5`, preservação in-place de UUIDs/slugs (zero perda), Espinha Dorsal Guiada progressiva e Mapa em 2 níveis com redução transitiva (`deriveStageDependencyGraph`). |

---

## 10. Auditoria Técnica do Estado Atual (2026-12-15)

### 10.1. Classificação rigorosa do estado atual

| Categoria | Itens Verificados |
| :--- | :--- |
| **Concluído e comprovado** | Fundação Next.js 16 + TS strict + Tailwind v4; CI/CD + Ruleset `Protect main` (`ID 29546561`); Supabase dedicado `soc-academy` com 7 migrations sincronizadas e RLS ativo nas 9 tabelas públicas; trava de conta única `private.authorized_accounts`; Design System e App Shell; Motor de Roadmaps v2 (7 etapas / 43 tópicos / 81 arestas DAG / UX progressiva); Piloto publicado `SO2.1` + Biblioteca com 25 recursos verificados e 35 vínculos; `HSTS` + `CSP` validados em `next start`; 83 testes unitários/UI + 18 testes RLS ao vivo + `npm audit` com 0 vulnerabilidades; `ntfy` operacional validado; projeto Vercel Hobby `soc-academy` criado com 4 variáveis de ambiente e domínio verificado `soc-academy-three.vercel.app`. |
| **Implementado, mas não validado em uso real autenticado** | Experiência completa autenticada da `v0.4.0` no navegador (Dashboard real, novo `/roadmap` progressivo em desktop e celular, leitura de `SO2.1`, `/biblioteca`, `/cursos`, `/configuracoes`, fluxo de marcação/reabertura de progresso e recuperação de senha ponta a ponta). Na auditoria local de navegador da `v0.4.0`, apenas `/login` e os redirecionamentos `307 → /login` foram verificados sem contornar autenticação. |
| **Pendente (próximas fases / backlog técnico)** | Escala editorial dos 42 tópicos restantes (começando por `E01`: `F1.1`–`F1.4`); Fase 7 (Laboratórios, entregas com evidências no Storage privado e Avaliações com banco de questões); Fase 8 (Diário de Estudos, tempo real de estudo, atividades recentes e conquistas); Fase 9 (testes E2E Playwright e revisão de segurança completa); Fase 10 (backup/restauração `docs/BACKUP_AND_RECOVERY.md` e monitoramento contínuo); busca global real no `Ctrl + K`; triagem dos 5 PRs abertos do Dependabot (`#3`–`#7`); sincronização de versões em `docs/PRODUCT_SPECIFICATION.md` e `docs/ARCHITECTURE.md`. |
| **Dependente de ação do responsável** | (1) Autorizar **Login Connection com GitHub** na conta Vercel e vincular o repositório `JosueTrajano21/soc-academy` ao projeto `soc-academy`; (2) Configurar **Site URL** e **Redirect URLs** HTTPS de produção (`https://soc-academy-three.vercel.app/auth/callback` e `/auth/confirm`) no painel de Auth do Supabase; (3) Avaliar qualitativamente o tópico piloto `SO2.1` e testar pessoalmente a sessão autenticada; (4) Habilitar **MFA (TOTP)** na conta única do Supabase após o acesso em produção. |
| **Bloqueado por serviço externo** | Primeiro deploy automático de produção na Vercel a partir da `main` (aguardando vínculo OAuth GitHub na conta Vercel — API retorna `You need to add a Login Connection to your GitHub account first` e `git_namespaces = []`). Aviso externo `auth_leaked_password_protection` no Supabase Advisor (recurso dependente de configuração/plano do Auth). Política de pausa após 7 dias de inatividade no plano Supabase Free. |

### 10.2. Auditoria detalhada por pilar

#### GitHub (`JosueTrajano21/soc-academy`)
- **Visibilidade:** pública (`private: false` — preservada conforme diretriz).
- **Branch `main`:** commit `17ed29f` (`2026-12-15T13:47:58Z`), 15 PRs totais (10 integrados; PR #15 mais recente).
- **Tags publicadas:** `v0.1.0`, `v0.1.1`, `v0.2.0`, `v0.3.0`, `v0.4.0`.
- **Governança e CI:** Ruleset `Protect main` (`ID 29546561`, `enforcement: active`), checks obrigatórios `Quality & Build` e `Dependency Security` aprovados no PR #15.
- **Dependabot:** `0` alertas abertos de vulnerabilidade; **5 PRs automáticos abertos** aguardando triagem (`#3` `actions/setup-node 4→7`, `#4` `actions/checkout 4→7`, `#5` `@types/node 22→26`, `#6` `eslint 9→10`, `#7` `typescript 5.9→7.0` — este último com falha esperada no CI por ser major breaking).
- **Integridade da documentação detectada na auditoria:** `docs/PRODUCT_SPECIFICATION.md` (ainda sinaliza `v0.2.0`) e `docs/ARCHITECTURE.md` (ainda sinaliza `v0.3.0` / 81 testes) ficaram atrasados em relação à `v0.4.0`; `docs/BACKUP_AND_RECOVERY.md` ainda não existe (Fase 10).

#### Supabase (`soc-academy` · `unohkjmnlddbharoebnz` · `sa-east-1` · Free)
- **Migrations:** 7 aplicadas, 100% sincronizadas com `supabase/migrations/`.
- **Segurança e RLS:** 9 tabelas em `public`, todas com `rowsecurity = true`; `private.authorized_accounts = 1`; `public.profiles = 1`; 18 testes de integração RLS passando ao vivo.
- **Integridade de dados:** 1 roadmap ativo + 2 planejados; 7 etapas ativas + 3 arquivadas; 43 tópicos ativos + 1 arquivado; 81 dependências acíclicas; 43 linhas de progresso ativas (`1` disponível `F1.1`, `0` em andamento, `0` concluído); 1 conteúdo publicado (`SO2.1`) + 0 rascunhos; 25 recursos ativos; 35 vínculos `topic_resources`.
- **Limitação de verificação:** a tela **Authentication → URL Configuration** (Site URL / Redirect URLs) e o toggle **Allow new users to sign up** do Dashboard do Supabase não são consultáveis via SQL/MCP — requerem conferência visual no painel pelo responsável.

#### Vercel (`soc-academy` · `prj_Rcje5qzOiEh9roZmOpn44V2fCw1U` · equipe `josue-dc6d` · Hobby Free)
- **Plano:** `hobby` (`excessBillingEnabled: false`).
- **Configuração:** framework `nextjs`, Node `24.x`, região `gru1`, `ssoProtection: preview`, domínio `soc-academy-three.vercel.app` (`verified: true`).
- **Variáveis de ambiente:** 4 cadastradas (`NEXT_PUBLIC_APP_NAME`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` criptografada), `securityIssues: []`.
- **Integração GitHub e Deployments:** `git_namespaces: []`, `deployments: 0`, `live: false`, `latestDeployment: null`. Nenhum build de produção foi executado ainda.

#### Aplicação (`v0.4.0`)
- **Rotas funcionais:** `/login`, `/auth/callback`, `/auth/confirm`, `/auth/update-password`, `/auth/signout`, `/api/health`, `/`, `/roadmap`, `/trilhas`, `/estudos/[slug]`, `/cursos`, `/biblioteca`, `/recursos`, `/configuracoes`.
- **Rotas placeholder honestas (aguardando Fases 7 e 8):** `/avaliacoes` e `/diario`.
- **Testes automatizados:** 83 unitários/UI (18 arquivos) + 18 integração RLS (3 arquivos) + build + smoke test `next start` + `npm audit` (0 vulnerabilidades). Sem suíte E2E Playwright ainda (`tests/e2e/`).

---

## 11. O que falta para a SOC Academy ficar pronta?

Esta análise crítica classifica todas as pendências reais da plataforma por prioridade operacional e educacional, sem inflar escopo e sem dar nada como concluído sem evidência.

### P0 — Bloqueia a utilização em produção ou a publicação web

#### P0.1 — Concluir o vínculo GitHub → Vercel e publicar o 1º deployment de produção
- **O que falta:** conectar a conta GitHub na Vercel (`Login Connections`), vincular `JosueTrajano21/soc-academy` ao projeto `soc-academy` e concluir o primeiro build `READY` em `https://soc-academy-three.vercel.app`.
- **Por que é necessário:** hoje existem `0` deployments (`live: false`), impedindo o acesso fora de `localhost` (trabalho, faculdade e celular) exigido pelo `ADR 0005`.
- **O que depende de você:** autorizar o OAuth do GitHub na Vercel e vincular o repositório nas configurações do projeto.
- **O que pode ser executado autonomamente:** após o vínculo, acompanhar/disparar o deploy, verificar build logs, executar auditoria HTTP (`200` em `/api/health`, `307 → /login` nas 8 rotas privadas, cabeçalhos `HSTS`/`CSP`), escanear `get_runtime_errors`, testar responsividade e enviar confirmação no `ntfy`.
- **Como validar que foi concluído:** deployment com status `READY` em `https://soc-academy-three.vercel.app`, zero erros de runtime e checklist da Seção 6 de `docs/DEPLOYMENT.md` comprovado.

#### P0.2 — Configurar Site URL e Redirect URLs HTTPS no Supabase Auth
- **O que falta:** cadastrar `https://soc-academy-three.vercel.app` como Site URL e adicionar `/auth/callback` e `/auth/confirm` nas Redirect URLs do projeto Supabase `soc-academy`.
- **Por que é necessário:** sem essas URLs autorizadas no Supabase Auth, links de recuperação de senha e callbacks PKCE/OTP em produção falham ou redirecionam para `localhost`.
- **O que depende de você:** salvar as URLs no painel do Supabase Auth (e confirmar *Allow new users to sign up* desabilitado).
- **O que pode ser executado autonomamente:** verificar o comportamento de `/login` e `/auth/confirm` após sua configuração.
- **Como validar que foi concluído:** fluxo real de login, recuperação de senha e logout funcionando em `https://soc-academy-three.vercel.app` sem redirecionar para `localhost`.

#### P0.3 — Validação real da sessão autenticada em produção (desktop e celular)
- **O que falta:** login real com a conta autorizada testando Dashboard, Roadmap v2 (Guiada + Mapa), `SO2.1`, Biblioteca, atualização/reversão de progresso, Configurações e sincronização entre dois dispositivos.
- **Por que é necessário:** testes automatizados não substituem a verificação real de cookies SSR `Secure`, UX mobile e ausência de falhas de sessão na internet.
- **O que depende de você:** autenticar-se com sua senha pessoal (e opcionalmente habilitar MFA TOTP) em desktop e celular.
- **O que pode ser executado autonomamente:** corrigir imediatamente qualquer defeito visual, de CSP ou de fluxo encontrado na sua inspeção.
- **Como validar que foi concluído:** acesso bem-sucedido na sua conta, bloqueio de acesso anônimo confirmado e progresso persistido entre dispositivos.

---

### P1 — Importante para a primeira versão pública realmente útil para estudo diário

#### P1.1 — Validação do piloto `SO2.1` e produção imediata da Etapa `E01` (`F1.1`–`F1.4`)
- **O que falta:** revisão qualitativa do piloto `SO2.1` pelo responsável e redação dos 4 tópicos iniciais de `E01` (`F1.1`, `F1.2`, `F1.3`, `F1.4`), hoje em estado *"Conteúdo editorial em preparação"*.
- **Por que é necessário:** **gap crítico de experiência de estudo detectado na auditoria** — `F1.1` é a porta de entrada única do Roadmap v2 (`available`), mas ainda não tem conteúdo publicado, enquanto o único conteúdo pronto (`SO2.1`) fica na Etapa 2 (`locked` atrás de `F1.1` e `F1.3`). Publicar `E01` torna a jornada imediatamente estudável do início sem fricção.
- **O que depende de você:** aprovar o padrão didático e técnico do piloto `SO2.1` (ou indicar ajustes de tom/profundidade).
- **O que pode ser executado autonomamente:** após aprovação do padrão do piloto, pesquisar fontes oficiais, produzir e publicar `F1.1`–`F1.4` com recursos verificados na Biblioteca e testes.
- **Como validar que foi concluído:** todos os 4 tópicos de `E01` publicados no banco, legíveis em `/estudos/[slug]` com TOC, exemplos práticos e referências HTTP 200, e progressão real desbloqueando `SO2.1` e `RD3.1`.

#### P1.2 — Fase 7: Laboratórios Práticos, Entregas e Avaliações Verificáveis
- **O que falta:** modelagem e implementação de `activities`, `activity_submissions` (com bucket privado no Supabase Storage), `assessments`, `questions`, `question_options`, `assessment_attempts` e `attempt_answers`, ativando a rota `/avaliacoes` e os critérios reais de atividade/avaliação no motor do Roadmap.
- **Por que é necessário:** garante o princípio pedagógico central de comprovar domínio teórico e prático (nota mínima configurável e evidências reais) antes de concluir tópicos críticos.
- **O que depende de você:** autorizar o início da Fase 7 quando julgar oportuno.
- **O que pode ser executado autonomamente:** arquitetura, migrations sob RLS, motor de correção server-side, UI de `/avaliacoes` e roteiros de lab, testes unitários e de integração RLS.
- **Como validar que foi concluído:** tentativa real de avaliação corrigida no servidor liberando tópico em `awaiting_assessment → completed`, submissão de atividade persistida e cobertura de testes verdes.

#### P1.3 — Busca Global Real no `Ctrl + K`
- **O que falta:** conectar a barra de pesquisa superior (`CommandSearchDialog`) para pesquisar dinamicamente os 43 tópicos, conteúdos publicados e 25 recursos da Biblioteca (hoje lista apenas atalhos estáticos de navegação).
- **Por que é necessário:** melhora diretamente a usabilidade de estudo diário quando o acervo de tópicos e recursos cresce.
- **O que depende de você:** nenhuma ação externa (apenas priorização).
- **O que pode ser executado autonomamente:** implementação segura respeitando RLS, testes de UI e PR via CI.
- **Como validar que foi concluído:** digitar `Sysmon`, `4688` ou `Wireshark` no `Ctrl + K` retorna tópicos e recursos reais clicáveis.

#### P1.4 — Sincronização de docs defasadas e triagem dos 5 PRs do Dependabot (`#3`–`#7`)
- **O que falta:** atualizar `docs/PRODUCT_SPECIFICATION.md` e `docs/ARCHITECTURE.md` para refletir `v0.4.0` e revisar/fechar ou integrar os 5 PRs abertos do Dependabot (em especial fechar/adiar major breaking como `typescript 7` e `eslint 10` caso quebrem `eslint-config-next`).
- **Por que é necessário:** mantém a documentação íntegra e evita ruído permanente na fila de PRs do repositório.
- **O que depende de você:** nenhuma ação obrigatória (pode ser feito autonomamente).
- **O que pode ser executado autonomamente:** atualizar os 2 docs, avaliar compatibilidade dos 5 PRs com Next.js 16 e atualizar regras do `.github/dependabot.yml` se necessário para agrupar/ignorar majors incompatíveis.
- **Como validar que foi concluído:** documentação alinhada à versão atual e zero PRs quebrados parados no GitHub.

---

### P2 — Evolução necessária para fechar o MVP completo (Fases 8, 9 e 10)

#### P2.1 — Escala progressiva dos conteúdos das Etapas `E02`–`E07` (38 tópicos restantes)
- **O que falta:** produção incremental por etapa (`E02` → `E03` → `E04` → `E05` → `E06` → `E07`) mantendo o rigor técnico do piloto `SO2.1`.
- **Por que é necessário:** transforma a SOC Academy em currículo completo estudável do zero até o Capstone N1.
- **O que depende de você:** feedback contínuo de qualidade e eventuais materiais/anotações pessoais complementares.
- **O que pode ser executado autonomamente:** pesquisa autônoma em documentação oficial, redação em lotes por etapa, vinculação à Biblioteca e migrations versionadas.
- **Como validar que foi concluído:** 43/43 tópicos com conteúdo publicado, zero links quebrados e revisão técnica completa.

#### P2.2 — Fase 8: Diário de Estudos e Métricas Reais no Dashboard
- **O que falta:** tabela `public.study_sessions` sob RLS, interface funcional em `/diario` e integração ao Dashboard (`Tempo de Estudo`, `Atividades Recentes` reais e resumo semanal).
- **Por que é necessário:** elimina os últimos estados vazios do Dashboard oficial com dados reais de constância e esforço.
- **O que depende de você:** autorização de início da Fase 8.
- **O que pode ser executado autonomamente:** migration, CRUD de sessões, agregações reais no Dashboard e testes.
- **Como validar que foi concluído:** registrar sessão de estudo em `/diario` atualiza imediatamente `Tempo de Estudo` e `Atividades Recentes` no Dashboard.

#### P2.3 — Fase 9: Suíte E2E (Playwright) e Hardening Final de Segurança
- **O que falta:** testes E2E automatizados em `tests/e2e/` cobrindo login, navegação, roadmap, leitura, biblioteca, avaliações e diário; revisão OWASP completa; e validação de MFA TOTP na conta única.
- **Por que é necessário:** garante estabilidade de ponta a ponta antes de declarar o MVP encerrado.
- **O que depende de você:** habilitação de MFA TOTP na sua conta e aprovação da fase.
- **O que pode ser executado autonomamente:** instalação do Playwright, escrita dos cenários E2E, auditoria de segurança e correções.
- **Como validar que foi concluído:** suíte Playwright verde contra ambiente de teste/preview e relatório de segurança sem achados críticos/altos.

#### P2.4 — Fase 10: Backup, Recuperação e Plano de Continuidade (`docs/BACKUP_AND_RECOVERY.md`)
- **O que falta:** criar `docs/BACKUP_AND_RECOVERY.md`, rotina segura de backup lógico (`pg_dump` criptografado) e teste documentado de restauração, além de mitigação operacional para a regra de pausa após 7 dias de inatividade no plano Supabase Free.
- **Por que é necessário:** protege anos de histórico de estudo, conteúdos e progresso contra perda acidental ou pausa do plano gratuito.
- **O que depende de você:** escolha do destino seguro de armazenamento dos backups criptografados (local/nuvem pessoal).
- **O que pode ser executado autonomamente:** escrita do documento, scripts de exportação lógica sem exposição de segredos e simulação de restauração.
- **Como validar que foi concluído:** backup gerado e restaurado com integridade comprovada em ambiente isolado.

---

### P3 — Melhorias futuras (Pós-MVP)

#### P3.1 — Sistema real de Conquistas/Marcos e Notificações internas
- **O que falta:** regras objetivas de marcos (ex.: concluir etapa inteira, finalizar primeira simulação Capstone) alimentando `Conquistas Recentes` e o ícone de notificações do cabeçalho (hoje vazios por honestidade).
- **Por que é necessário:** reforço positivo real baseado em conquistas verificáveis.
- **O que depende de você:** validação dos critérios desejados.
- **O que pode ser executado autonomamente:** modelagem derivada de dados reais e testes.
- **Como validar que foi concluído:** conclusão de etapa desbloqueia marco verificável sem dados fictícios.

#### P3.2 — Roadmaps 2 (SOC N2) e 3 (Certificações) + Tutor IA Contextual
- **O que falta:** detalhar módulos/tópicos das trilhas pós-N1 e, futuramente, integrar Tutor IA sobre a base de conteúdos e histórico (conforme previsto no DMP v1.0).
- **Por que é necessário:** sustenta a evolução de carreira após a conquista da vaga SOC N1/Júnior.
- **O que depende de você:** definição de prioridade pós-MVP e eventual escolha de provedor/custo para IA.
- **O que pode ser executado autonomamente:** pesquisa curricular e arquitetura incremental quando autorizado.
- **Como validar que foi concluído:** trilhas estruturadas com fontes oficiais e arquitetura documentada em novo ADR.

---

## 12. Situação Específica da Publicação (Re-auditoria Atualizada)

Na re-auditoria realizada diretamente na API da Vercel e no Supabase em **2026-12-15**, o estado real permanece exatamente o seguinte:

| Item | Estado Real Verificado | Ação Necessária |
| :--- | :--- | :--- |
| Projeto Vercel Hobby `soc-academy` (`prj_Rcje5qzOiEh9roZmOpn44V2fCw1U`) | **Concluído** (`nextjs`, Node `24.x`, região `gru1`, `ssoProtection: preview`, plano `hobby` gratuito) | Nenhuma |
| Domínio gratuito `soc-academy-three.vercel.app` | **Atribuído e verificado** (`verified: true`) | Nenhuma |
| 4 variáveis de ambiente na Vercel | **Cadastradas** (`securityIssues: []`) | Nenhuma |
| Cabeçalhos `HSTS` + `CSP` e `docs/DEPLOYMENT.md` | **Integrados em `main` (`v0.4.0`)** e validados localmente em `next start` | Nenhuma |
| **Login Connection com GitHub na Vercel** | **Ainda pendente** (`git_namespaces = []`) | **Depende de você** (passo 1 abaixo) |
| **Primeiro deployment de produção** | **Ainda não executado** (`deployments = 0`, `live = false`) | Automático logo após o passo 1 |
| **Site URL / Redirect URLs no Supabase Auth** | **Não verificável via API; requer confirmação no painel** | **Depende de você** (passo 2 abaixo) |

### Instruções curtas e exatas para desbloquear a publicação agora
1. **Conectar GitHub na Vercel:** abra https://vercel.com/account/login-connections → clique em **Connect** em **GitHub** → depois abra https://vercel.com/josue-dc6d/soc-academy/settings/git e vincule **`JosueTrajano21/soc-academy`** (branch `main`).
2. **Autorizar domínio HTTPS no Supabase Auth:** abra https://supabase.com/dashboard/project/unohkjmnlddbharoebnz/auth/url-configuration → defina **Site URL** como `https://soc-academy-three.vercel.app` e adicione nas **Redirect URLs** (mantendo `localhost`):
   - `https://soc-academy-three.vercel.app/auth/callback`
   - `https://soc-academy-three.vercel.app/auth/confirm`

Assim que concluir esses dois passos e avisar, toda a validação de produção (build logs, `/api/health`, bloqueio `307 → /login`, cabeçalhos `HSTS`/`CSP`, runtime errors e navegação responsiva) será executada autonomamente.

---

## 13. Mapa da Documentação Técnica Relacionada

- [README.md](../README.md) — Visão rápida, instalação local e scripts.
- [CHANGELOG.md](../CHANGELOG.md) — Histórico completo por versão SemVer.
- [docs/PRODUCT_SPECIFICATION.md](./PRODUCT_SPECIFICATION.md) — Especificação de produto e regras de negócio.
- [docs/CURRICULUM_RESEARCH.md](./CURRICULUM_RESEARCH.md) — Pesquisa pedagógica original e fontes oficiais SOC N1.
- [docs/ARCHITECTURE.md](./ARCHITECTURE.md) — Arquitetura em camadas e rotas ativas.
- [docs/DATABASE.md](./DATABASE.md) — Modelagem PostgreSQL, RLS e histórico das 7 migrations.
- [docs/SECURITY.md](./SECURITY.md) — Autenticação SSR em 3 camadas, cabeçalhos HTTP e gestão de segredos.
- [docs/TESTING.md](./TESTING.md) — Pirâmide de testes e cobertura atual.
- [docs/DEVELOPMENT_GUIDE.md](./DEVELOPMENT_GUIDE.md) — Fluxo Git, PRs, CI e Dependabot.
- [docs/DEPLOYMENT.md](./DEPLOYMENT.md) — Runbook de publicação web gratuita (Vercel Hobby + Supabase Free).
- [docs/RUNBOOK/key-rotation.md](./RUNBOOK/key-rotation.md) — Procedimento de rotação de chaves e revogação de sessões.
- [docs/ADR/0001–0007](./ADR/0007-roadmap-v2-progressive-curriculum.md) — Registro completo de decisões arquiteturais.
- [Portal HTML Navegável (`docs/project-guide/index.html`)](./project-guide/index.html) — Versão navegável offline gerada diretamente deste documento.
