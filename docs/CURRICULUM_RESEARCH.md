# Documentação de Pesquisa Pedagógica e Arquitetura de Roadmaps — SOC Academy

> **Status:** Aprovado pelo responsável e versionado na Fase 1 (`0.1.0-alpha.1`).  
> **Propósito:** Fundamentar com fontes confiáveis os roadmaps, a ordem dos módulos, a estrutura de 12 blocos por tópico, os critérios de conclusão e a curadoria da Biblioteca da SOC Academy.

### Convenção de transparência epistemológica
Para evitar mistura entre dados verificados, recomendações didáticas e escolhas de produto, este documento utiliza três marcadores explícitos:
- **[Confirmado por fonte]:** informação verificada diretamente nas referências consultadas.
- **[Recomendação pedagógica]:** síntese instrucional baseada na convergência entre plataformas, frameworks e exigências de mercado.
- **[Decisão proposta / aprovada]:** escolha estrutural adotada para a SOC Academy.

---

## 1. Fontes Consultadas e Links

Todas as URLs abaixo correspondem a portais oficiais das instituições, plataformas e ferramentas pesquisadas. Nenhum conteúdo pago ou protegido foi copiado; as plataformas foram analisadas como referência de currículo público, taxonomia, progressão pedagógica e metodologia.

| Categoria | Fonte / Instituição | Escopo Pesquisado | Link Oficial | Nível de Confiança |
| :--- | :--- | :--- | :--- | :--- |
| **Framework Governamental / Normativo** | NIST — NICE Workforce Framework (SP 800-181) | Papéis *Cyber Defense Analyst* e *Incident Response* (tarefas, conhecimentos e habilidades). | https://www.nist.gov/itl/applied-cybersecurity/nice/nice-framework-resource-center | Nível 1 (Primária oficial) |
| **Framework Governamental / Normativo** | NIST SP 800-61 Rev. 3 | Recomendações atuais de resposta a incidentes alinhadas ao NIST CSF 2.0. | https://csrc.nist.gov/pubs/sp/800/61/r3/final | Nível 1 (Primária oficial) |
| **Framework Governamental / Normativo** | CISA — Cybersecurity Incident & Vulnerability Response Playbooks | Fluxo operacional padronizado de preparação, detecção, análise, contenção, erradicação, recuperação e pós-incidente. | https://www.cisa.gov/resources-tools/resources/federal-government-cybersecurity-incident-and-vulnerability-response-playbooks | Nível 1 (Primária oficial) |
| **Taxonomia de Ameaças** | MITRE ATT&CK (Enterprise Matrix) | Táticas, técnicas e procedimentos (TTPs) aplicados a triagem, mapeamento de alertas, playbooks e análise de lacunas. | https://attack.mitre.org/ | Nível 1 (Primária oficial) |
| **Padrão de Segurança Web** | OWASP Top 10 | Categorias críticas de vulnerabilidades web analisadas sob perspectiva de detecção em logs e WAF. | https://owasp.org/www-project-top-ten/ | Nível 1 (Primária oficial) |
| **Padrão de Detecção** | SigmaHQ | Formato YAML portável de regras de detecção independentes de fornecedor de SIEM. | https://sigmahq.io/ | Nível 1 (Primária comunitária padrão de mercado) |
| **Documentação de Tecnologia** | Wazuh Documentation | Arquitetura SIEM/XDR (Agent, Manager, Indexer, Dashboard), decoders, regras XML, FIM, SCA, `wazuh-logtest` e MITRE. | https://documentation.wazuh.com/ | Nível 1 (Documentação oficial) |
| **Documentação de Tecnologia** | Splunk Documentation & Training | Pipeline SPL (`search`, `where`, `stats`, `eval`, `lookup`, `transaction`), GDI, alertas e dashboards SOC. | https://docs.splunk.com/ | Nível 1 (Documentação oficial) |
| **Documentação de Tecnologia** | Microsoft Learn — SC-200 & Sysinternals Sysmon | Trilha Security Operations Analyst (Defender XDR, Sentinel, KQL) e referência oficial do Sysmon. | https://learn.microsoft.com/credentials/certifications/security-operations-analyst/ e https://learn.microsoft.com/en-us/sysinternals/downloads/sysmon | Nível 1 (Documentação oficial) |
| **Documentação de Tecnologia** | Wireshark | Análise de tráfego de rede e inspeção de capturas PCAP. | https://www.wireshark.org/ | Nível 1 (Documentação oficial) |
| **Plataforma de Formação** | TryHackMe (Pre Security, SOC Level 1, SOC Level 2) | Progressão modular, 14 módulos do SOC L1 atualizado, alinhamento à certificação prática SAL1 e fronteira N1 -> N2. | https://tryhackme.com/paths | Nível 2 (Referência educacional consolidada) |
| **Plataforma de Formação** | LetsDefend (SOC Analyst Learning Path) | Modelo de simulador de SOC (fila de alertas, SIEM, EDR, playbooks, casos True/False Positive). | https://letsdefend.io/ | Nível 2 (Referência educacional consolidada) |
| **Plataforma de Formação** | Blue Team Labs Online (BTLO) / Security Blue Team (BTL1) | 6 domínios da BTL1 e metodologia investigativa baseada em artefatos reais (PCAPs, logs, memória, phishing). | https://blueteamlabs.online/ | Nível 2 (Referência educacional consolidada) |
| **Plataforma de Formação** | CyberDefenders (Labs & CCD) | Escopo intermediário/avançado (SecOps, perímetro, DFIR, threat hunting, Elastic/Sentinel, análise de malware). | https://cyberdefenders.org/ | Nível 2 (Referência educacional consolidada) |
| **Plataforma / Academia** | Cisco Networking Academy — Junior Cybersecurity Analyst | Trilha gratuita de base (~120h) cobrindo redes, dispositivos, endpoint, defesa de rede e gestão de ameaças (CCST). | https://www.netacad.com/careers/junior-cybersecurity-analyst | Nível 2 (Referência educacional consolidada) |
| **Certificação de Mercado** | CompTIA Security+ (SY0-701) & CySA+ (CS0-003) | Domínios oficiais de conhecimento e pesos de operações de segurança, vulnerabilidades, resposta a incidentes e comunicação. | https://www.comptia.org/certifications/cysa | Nível 1/2 (Padrão de mercado) |
| **Mercado de Trabalho (Brasil & Global)** | Agregação pública de requisitos de vagas SOC N1 / Blue Team Júnior | Ferramentas recorrentes (Wazuh, Splunk, Sentinel, QRadar, EDR), escala operacional, LGPD/ISO 27001, escrita de chamados e portfólio prático. | Consulta agregada de vagas públicas e guias de carreira (2025–2026) | Nível 3 (Contextual — usada como sinal de demanda, nunca como fonte normativa técnica) |

---

## 2. Critérios Utilizados para Avaliar a Confiabilidade das Fontes

**[Recomendação pedagógica]** A curadoria da SOC Academy adota uma hierarquia de **5 critérios objetivos** para aprovar fontes que embasam conteúdos teóricos e a Biblioteca:

1. **Autoridade técnica e origem primária:** preferência absoluta por normas oficiais (NIST, CISA, MITRE, OWASP), mantenedores da tecnologia (Microsoft, Wazuh, Splunk, Wireshark, SigmaHQ) e instituições reconhecidas pelo mercado de defesa.
2. **Atualidade verificável:** priorização de versões vigentes (ex.: **NIST SP 800-61 Rev. 3** alinhada ao CSF 2.0; **CompTIA SY0-701 / CS0-003**; versão atualizada da trilha **TryHackMe SOC Level 1** focada em triagem operacional; **Microsoft SC-200** com Defender XDR/Sentinel).
3. **Alinhamento operacional real de SOC:** valorização de fontes que ensinam investigação a partir de telemetria real (Event IDs, Sysmon, PCAPs, cabeçalhos de e-mail, consultas SIEM, playbooks), evitando abordagens meramente teóricas ou puramente ofensivas sem tradução defensiva.
4. **Reprodutibilidade prática:** conteúdos técnicos devem permitir verificação em laboratório (comandos reais, logs concretos, regras testáveis como `wazuh-logtest` ou queries SPL/KQL).
5. **Independência de marketing e proteção autoral:** conteúdos de fornecedores são usados para ensinar conceitos e uso legítimo da ferramenta, nunca como propaganda; plataformas pagas servem para calibrar a progressão curricular, enquanto os textos da SOC Academy são redigidos de forma 100% original.

---

## 3. Comparação Entre as Plataformas Pesquisadas

**[Confirmado por fonte]** A comparação abaixo sintetiza o foco pedagógico, os pontos fortes e as limitações de cada referência pesquisada:

| Plataforma / Referência | Nível Principal | Metodologia Predominante | Pontos Fortes | Limitações / Pontos de Atenção | Papel na SOC Academy |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Cisco NetAcad (Junior Analyst)** | Iniciante / Base | Cursos guiados gratuitos (~120h) + Packet Tracer + exame de trilha. | Excelente base estruturada de redes, dispositivos, defesa de perímetro e endpoint sem custo. | Menos foco em triagem realista de SIEM, Sysmon e filas de alertas de SOC. | Referência para Módulos 01–03 e recurso externo gratuito na Biblioteca. |
| **TryHackMe (Pre Security -> SOC L1 -> SOC L2)** | Iniciante -> N1 -> N2 | Salas guiadas hands-on no navegador + desafios Capstone + simulador (SAL1). | Progressão didática muito bem encadeada; SOC L1 atualizado (14 módulos, ~65 salas) foca em triagem operacional real, Windows/Linux monitoring, Wireshark, Snort/Zeek e Splunk. | Detalhes de salas pagas exigem assinatura; partes teóricas são fragmentadas por sala. | Principal referência de sequência pedagógica de entrada (Pre Security -> SOC L1) e delimitação do que fica para N2. |
| **LetsDefend (SOC Analyst Path)** | SOC N1 / Júnior | Simulador de fila de SOC real (Monitoring, SIEM, EDR, Playbooks, fechamento de caso). | Melhor aderência à rotina diária de triagem N1: assumir alerta, coletar evidências, classificar True/False Positive, escalar e documentar; forte em phishing, web attacks e malware básico. | Menor aprofundamento em fundamentos puros de redes/SO; plano gratuito limita alertas mensais (~15/mês). | Referência central para metodologia de triagem, playbooks, classificação de alertas e casos práticos. |
| **BTLO / Security Blue Team (BTL1)** | N1 Avançado / Júnior | Investigações baseadas em artefatos reais (PCAP, logs, discos, memória) + exame prático de 24h. | 6 domínios muito bem equilibrados (Fundamentos, Phishing, CTI, DFIR, SIEM, IR); forte em evidência forense concreta e saúde operacional do analista (fadiga de alertas). | BTL1 é pago; algumas investigações de DFIR/memória avançam além do mínimo de entrada N1. | Referência para laboratórios orientados a evidências, estrutura de DFIR básico e critérios objetivos de investigação. |
| **CyberDefenders (Labs & CCD)** | N1 Avançado / N2 | Desafios técnicos densos de Blue Team, DFIR, Threat Hunting, Elastic/Sentinel + exame 48h. | Profundidade técnica elevada em forense de disco/memória/rede, hunting e SIEM enterprise. | Exigente demais como primeiro contato para quem ainda consolida fundamentos. | Referência para laboratórios de consolidação no final do N1 e base do **Roadmap 2 (N2)**. |
| **Microsoft Learn (SC-200)** | N1/N2 Ecossistema Microsoft | Trilhas oficiais gratuitas com KQL, Defender XDR, Sentinel, Entra ID e Purview. | Gratuito, oficial, altíssima demanda em médias e grandes empresas; ensina KQL e correlação de identidade + endpoint + e-mail. | Centrado no ecossistema Microsoft (não substitui base agnóstica de redes/Linux/Wazuh). | Fonte oficial gratuita para telemetria Windows/AD, KQL e visão corporativa moderna de XDR/SIEM. |
| **Splunk Training / Docs** | N1/N2 SIEM | Documentação oficial e trilhas modulares focadas em SPL e casos de uso SOC. | Referência de mercado para consultas SIEM com pipeline (`stats`, `eval`, `lookup`, `transaction`) e correlação de força bruta/movimentação lateral. | Licenciamento comercial em produção (embora haja versão free/trial para estudo). | Referência para linguagem de consulta SIEM (SPL) e lógica de correlação. |
| **Wazuh Documentation** | N1/N2 SIEM/XDR Open Source | Documentação técnica completa e prática, 100% open source. | Extremamente presente em vagas no Brasil e ideal para Home Lab próprio (agentes Windows/Linux, Sysmon, decoders, regras XML, FIM, SCA e painel MITRE ATT&CK). | Exige disciplina de laboratório para montar e calibrar regras sem ruído. | **SIEM principal de prática local** nos laboratórios da SOC Academy. |
| **MITRE ATT&CK, NIST (NICE & 800-61r3), CISA, OWASP, SigmaHQ** | Transversal (N1 -> N3) | Normas, taxonomias, playbooks e regras abertas. | Linguagem universal do setor; garante que o aprendizado não fique preso a um único fornecedor. | Não são cursos passo a passo — precisam de mediação didática. | **Espinha dorsal conceitual** de todos os conteúdos produzidos internamente. |

---

## 4. Competências Identificadas para SOC N1 / Júnior

### 4.1. O que o mercado e os frameworks exigem de um Analista SOC N1

**[Confirmado por fonte]** Cruzando o **NIST NICE Framework** (*Cyber Defense Analyst* `PR-CDA-001` e *Incident Responder* `PD-CIR-001`), **CompTIA Security+ (SY0-701)**, **CompTIA CySA+ (CS0-003)** e requisitos recorrentes de vagas SOC N1 (Brasil e global):

1. **Fundamentos obrigatórios antes de avançar:**
   - Redes (modelo OSI/TCP-IP, IP/sub-redes, portas, DNS, HTTP/S, SMB, SSH, RDP, SMTP) e leitura básica de tráfego/PCAP.
   - Sistemas operacionais Linux (CLI, permissões, processos, serviços, logs) e Windows (arquitetura básica, processos pai-filho, serviços, Registro, PowerShell básico).
   - Noções sólidas de ambiente corporativo e **Active Directory** (usuários, grupos privilegiados, GPOs, autenticação NTLM/Kerberos).
   - Fundamentos de segurança da informação (CIA, Zero Trust, controles preventivos/detectivos/corretivos, gestão básica de vulnerabilidades/CVSS e noções de LGPD/ISO 27001).

2. **Tecnologias e ferramentas mais frequentes nas vagas e no cotidiano:**
   - **SIEM:** Wazuh (muito forte no Brasil e ideal para laboratório), Splunk (SPL), Microsoft Sentinel (KQL), Elastic SIEM, IBM QRadar.
   - **Endpoint / EDR / XDR:** Microsoft Defender for Endpoint, CrowdStrike Falcon, SentinelOne e telemetria **Sysmon** + **Windows Event Logs**.
   - **Rede e Perímetro:** Wireshark, firewalls/proxies, IDS/IPS (Snort/Suricata) e NSM (Zeek).
   - **Threat Intelligence & Enriquecimento:** VirusTotal, AbuseIPDB, AlienVault OTX, WHOIS/Passive DNS, sandboxes (ANY.RUN).
   - **Detecção & Frameworks:** MITRE ATT&CK, Cyber Kill Chain, Pirâmide da Dor, Sigma Rules, NIST SP 800-61 Rev. 3, CISA Playbooks.
   - **Operação e Automação:** sistemas de chamados (Jira/ServiceNow/TheHive), playbooks SOAR conceituais e scripts utilitários em **Python** (parsing de logs + enriquecimento via APIs).

3. **Certificações com reconhecimento de mercado (para referência de longo prazo):**
   - *Entrada / Filtro de RH:* CompTIA Security+ (SY0-701), ISC2 CC, Cisco CCST Cybersecurity.
   - *Prática / Diferencial SOC Júnior:* Security Blue Team BTL1, TryHackMe SAL1, CompTIA CySA+ (CS0-003), Microsoft SC-200.
   - *Evolução N2:* CyberDefenders CCD, Splunk Core Certified Power User / Elastic / certificações específicas de fornecedor.

### 4.2. O que diferencia um iniciante de um profissional pronto para vaga Júnior

**[Confirmado por fonte + Recomendação pedagógica]**

| Dimensão | Perfil Iniciante | Perfil Pronto para Vaga SOC N1 / Júnior |
| :--- | :--- | :--- |
| **Leitura de logs** | Conhece conceitos teóricos de logs e já abriu um SIEM seguindo tutorial. | Filtra com autonomia Windows Event IDs críticos (`4624/4625/4672/4688/4720/4728/4740/4769/1102`), Sysmon (`1/3/8/10/11`), logs Linux e logs web/proxy, conectando eventos em linha do tempo. |
| **Triagem de alertas** | Define o que é phishing, SQLi ou brute force de forma conceitual. | Executa playbook sistemático: valida contexto do ativo/usuário, enriquece IoCs, descarta falso positivo com evidência ou confirma verdadeiro positivo e escalona corretamente. |
| **Comunicação e documentação** | Responde "suspeito" ou entrega prints soltos sem conclusão. | Redige tickets claros e objetivos (o quê, quem, quando, onde, evidências, mapeamento MITRE ATT&CK, veredito TP/FP e recomendação de ação) — habilidade altamente cobrada em SOCs 24x7 no Brasil. |
| **Automação** | Scripts isolados que quebram com dados reais. | Scripts Python com tratamento de erros (`try/except`, rate-limit) que extraem IoCs de logs, consultam APIs de reputação e geram resumo estruturado para acelerar o MTTT (*Mean Time to Triage*). |
| **Comprovação prática** | Apenas certificados de conclusão de cursos teóricos. | Home lab documentado (ex.: Wazuh + Windows/Sysmon + simulações) com relatórios de investigação (*case studies*) reproduzíveis. |

---

## 5. Estrutura Aprovada dos Roadmaps

**[Decisão aprovada]** 1 Roadmap Principal de execução no MVP e 2 Roadmaps de evolução/apoio planejados (`planned`).

### 5.1. Roadmap 1 (Principal / MVP): Formação Analista de SOC N1 & Blue Team Júnior

Total: **9 módulos | 39 tópicos objetivos**, sem sobreposição e com critérios verificáveis de progressão.

| Módulo | Tópicos | Pré-requisitos Diretos | Foco Prático / Laboratório |
| :--- | :--- | :--- | :--- |
| **M01 — Sistemas Operacionais e Ambiente Corporativo** | 1.1 Arquitetura de SO, Processos, Memória e Permissões<br>1.2 Linux Essencial para Defesa (CLI, usuários, permissões, processos, serviços)<br>1.3 Windows Internals Essencial (processos pai-filho, serviços, Registro, PowerShell defensivo)<br>1.4 Fundamentos de Active Directory (domínio, OUs, GPO, NTLM e Kerberos) | Nenhum (porta de entrada) | Inspeção de processos/serviços em Linux e Windows; mapeamento de estrutura AD. |
| **M02 — Redes de Computadores, Protocolos e Tráfego** | 2.1 Modelo OSI, TCP/IP, Endereçamento IP e Sub-redes<br>2.2 Protocolos Críticos para SOC (DNS, HTTP/HTTPS, SMB, SSH, RDP, SMTP)<br>2.3 Arquitetura e Controles de Rede (Firewall, Proxy, NAT, VPN, DMZ, Segmentação)<br>2.4 Análise de Tráfego e Capturas PCAP com Wireshark | Nenhum (pode correr em paralelo ou logo após M01) | Filtragem e reconstrução de sessões suspeitas (DNS, HTTP, SMB) em arquivos PCAP no Wireshark. |
| **M03 — Fundamentos de Segurança e Operação de SOC** | 3.1 Fundamentos de Segurança, Risco, CVSS e Compliance (CIA, Zero Trust, LGPD, ISO 27001)<br>3.2 Estrutura, Papéis e Rotina de um SOC (N1/N2/N3, filas, SLA, escalonamento, passagem de turno)<br>3.3 Ecossistema de Ferramentas Defensivas (SIEM, EDR/XDR, SOAR, WAF, NDR, DLP)<br>3.4 Frameworks de Defesa (Cyber Kill Chain, Pirâmide da Dor e MITRE ATT&CK) | M01, M02 | Mapeamento de um cenário de ataque real para Cyber Kill Chain e matriz MITRE ATT&CK + redação de ficha de escalonamento. |
| **M04 — Telemetria, Logs e Monitoramento de Endpoints** | 4.1 Anatomia de Logs, Syslog, NTP/UTC e Pipeline de Coleta<br>4.2 Windows Event Logs Essenciais (Security/System/PowerShell; IDs `4624/4625/4672/4688/4720/4728/4740/1102`)<br>4.3 Monitoramento de Active Directory e Kerberos (IDs `4768/4769/4771`, Kerberoasting, Password Spraying)<br>4.4 Telemetria Profunda com Sysmon (IDs `1/3/8/10/11/17/18/22/23` e processos suspeitos)<br>4.5 Logs e Auditoria em Linux (`/var/log/auth.log`, `syslog`, `journalctl`, `auditd`, persistência básica) | M01, M03 | Investigação de logs Windows/Sysmon e Linux identificando criação de conta backdoor, execução ofuscada em PowerShell e acesso anômalo ao LSASS. |
| **M05 — SIEM, Correlação e Triagem de Alertas** | 5.1 Arquitetura de SIEM: Ingestão, Parsing, Normalização e Correlação<br>5.2 Buscas e Investigação com Splunk (SPL: `search`, `where`, `stats`, `eval`, `lookup`, `table`)<br>5.3 Operação Prática com Wazuh SIEM/XDR (agentes, decoders, regras XML, FIM, `wazuh-logtest`, MITRE)<br>5.4 Noções de KQL e Ecossistema Microsoft (Sentinel e Defender XDR)<br>5.5 Metodologia de Triagem N1: True Positive vs. False Positive, Playbooks e Documentação de Tickets | M02, M04 | Subir/operar laboratório Wazuh + consultas SPL/KQL em datasets de ataque; triar 5 alertas misturando TP e FP com justificativa documentada. |
| **M06 — Vetores de Ataque no Cotidiano do SOC** | 6.1 Análise de Phishing e Segurança de E-mail (cabeçalhos, `Received`, SPF/DKIM/DMARC, URLs/anexos)<br>6.2 Ataques de Credenciais e Força Bruta (Brute Force, Password Spraying, Credential Stuffing em RDP/SSH/Web)<br>6.3 Detecção de Ataques Web em Logs e WAF (OWASP Top 10 defensivo: SQLi, XSS, LFI/RFI, Command Injection, IDOR)<br>6.4 Monitoramento de Rede com IDS/NSM (alertas Snort/Suricata e logs Zeek) | M02, M05 | Triagem de e-mail malicioso real/simulado; identificação de SQLi/XSS/LFI em logs de servidor web; correlação de alerta IDS com PCAP. |
| **M07 — Threat Intelligence e Análise Introdutória de Malware** | 7.1 Fundamentos de CTI (níveis estratégico/operacional/tático, IoCs, TTPs, feeds)<br>7.2 Enriquecimento de Indicadores na Prática (VirusTotal, AbuseIPDB, OTX, WHOIS, Passive DNS)<br>7.3 Conceitos de Malware, Living-off-the-Land (LotL) e Persistência Comum<br>7.4 Triagem Estática Básica, Documentos Maliciosos (Office/PDF) e Uso Seguro de Sandboxes | M05 | Enriquecimento completo de um conjunto de IPs/domínios/hashes e análise de relatório de sandbox/documento com extração de IoCs e mapeamento ATT&CK. |
| **M08 — Investigação e Resposta a Incidentes (IR)** | 8.1 Ciclo de Vida de IR (NIST SP 800-61 Rev. 3 + CISA Incident Response Playbooks)<br>8.2 Escopo, Pivotagem e Construção de Linha do Tempo Multi-Fonte (Endpoint + Rede + Identidade)<br>8.3 Contenção, Erradicação, Recuperação e Noções de Preservação de Evidências<br>8.4 Escalonamento N1 -> N2, Comunicação de Crise e Relatório Pós-Incidente (Lições Aprendidas) | M06, M07 | Investigação guiada de incidente completo (phishing -> execução -> persistência -> C2) produzindo linha do tempo e relatório formal de incidente. |
| **M09 — Automação Defensiva e Simulações Integradoras (Capstone)** | 9.1 Python para Analistas de SOC (leitura de logs JSON/CSV, regex, funções, tratamento de erros)<br>9.2 Automação de Triagem e Enriquecimento via APIs (VirusTotal/AbuseIPDB + geração de relatório/webhook)<br>9.3 Introdução a Regras Portáveis de Detecção (leitura e escrita básica de Sigma Rules)<br>9.4 Arquitetura de Home Lab SOC (Wazuh + Windows/Sysmon + Linux) e Geração Controlada de Telemetria<br>9.5 Capstone: 3 Simulações Completas de Incidentes N1 com Relatórios de Portfólio | M08 | Desenvolver script Python funcional de enriquecimento de IoCs + escrever 2 regras Sigma/Wazuh + concluir 3 investigações de ponta a ponta documentadas. |

### 5.2. Roadmaps de Evolução Planejados (Pós-MVP)

- **Roadmap 2 — Transição para SOC N2 & Blue Team Intermediário (`planned`):** Detection Engineering Avançado (Sigma, YARA, tuning), Threat Hunting proativo, DFIR Intermediário (NTFS/Volatility), Cloud/Entra ID/M365/AWS e Análise Intermediária de Malware.
- **Roadmap 3 — Certificações & Empregabilidade SOC (`planned`):** Mapeamento de lacunas para Security+ (SY0-701), BTL1, SAL1, CySA+ (CS0-003) e SC-200 + portfólio de investigações.

---

## 6. Justificativa da Ordem dos Módulos

**[Recomendação pedagógica]** A sequência **M01 -> M09** garante que:
1. Sistemas operacionais/AD (M01) e Redes (M02) forneçam a base real para leitura de telemetria.
2. Fundamentos de SOC e frameworks (M03) traduzam a base de TI para o raciocínio defensivo.
3. Telemetria bruta de endpoints (M04) preceda a centralização em SIEM (M05), evitando dependência cega de dashboards.
4. Vetores de ataque de alto volume em fila N1 (M06) e CTI/Malware básico (M07) exercitem o domínio de logs e SIEM antes da condução integrada de incidentes (M08).
5. Automação Python, Sigma e simulações Capstone (M09) consolidem o ciclo completo com evidências de portfólio.

---

## 7. Conteúdos Internos vs. 8. Recursos Externos

- **Produção interna (autoral):** teoria em português técnico claro, tabelas de referência operacional (Event IDs, Sysmon, comandos), cenários simulados de SOC com amostras seguras, playbooks de triagem, roteiros de atividades/Home Lab e banco próprio de questões (30% conceito aplicado, 50% leitura de artefatos/logs, 20% decisão operacional TP/FP) com explicações detalhadas.
- **Complementação externa (Biblioteca):** laboratórios interativos em VMs externas (TryHackMe, LetsDefend, BTLO, CyberDefenders), documentações oficiais (MITRE, Wazuh, Splunk, Microsoft Learn, NIST, CISA, OWASP, SigmaHQ), cursos gratuitos de apoio (Cisco NetAcad, Microsoft Learn) e datasets públicos de PCAPs/logs.

---

## 9. Critérios Objetivos de Conclusão

Modelo em 3 camadas alinhado à Seção 4.3 do DMP:
1. **Teoria (`require_theory`):** estudo dos blocos conceituais, comandos e cenários do tópico.
2. **Prática (`require_activity`):** entrega de evidência verificável da atividade/laboratório em `activity_submissions`.
3. **Avaliação (`require_assessment`):** aprovação >= 70% (configurável por avaliação, sugerido >= 80% em triagem/IR).

---

## 10. Lacunas em Acompanhamento Contínuo

- Incorporação futura de módulos já concluídos ou prints de plataformas atrás de login (LetsDefend/TryHackMe) fornecidos pelo responsável.
- Calibração de entrada nos Módulos 01–02 conforme domínio prévio do responsável.
- Adaptação dos laboratórios de M05/M09 conforme disponibilidade de memória/virtualização da estação de trabalho.
- Validação qualitativa via **1 tópico piloto completo** na Fase 6 antes de produzir os demais 38 tópicos.
