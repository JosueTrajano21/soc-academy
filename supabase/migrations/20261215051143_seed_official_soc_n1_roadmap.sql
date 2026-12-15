do $$
declare
  v_user_id uuid;
  v_r1 uuid;
begin
  select id into v_user_id
  from public.profiles
  where email = 'josuedev.trajano@gmail.com'
  limit 1;

  if v_user_id is null then
    return;
  end if;

  -- Roadmap 1: Principal (MVP)
  insert into public.roadmaps (user_id, slug, title, description, status, is_primary, sort_order)
  values (
    v_user_id,
    'formacao-soc-n1-blue-team-junior',
    'Formação Analista de SOC N1 e Blue Team Júnior',
    'Trilha principal estruturada em 9 módulos e 39 tópicos com pré-requisitos verificáveis, levando de fundamentos de sistemas operacionais e redes até monitoramento, SIEM, análise de ameaças, resposta a incidentes e simulações de SOC N1.',
    'active',
    true,
    1
  )
  on conflict (user_id, slug) do nothing;

  select id into v_r1
  from public.roadmaps
  where user_id = v_user_id and slug = 'formacao-soc-n1-blue-team-junior';

  -- Roadmaps 2 e 3: Planejados (sem inventar módulos/tópicos na Fase 5)
  insert into public.roadmaps (user_id, slug, title, description, status, is_primary, sort_order)
  values
    (
      v_user_id,
      'transicao-soc-n2-blue-team-intermediario',
      'Transição para SOC N2 e Blue Team Intermediário',
      'Evolução pós-N1 planejada cobrindo Detection Engineering avançado (Sigma, YARA, tuning), Threat Hunting proativo, DFIR intermediário (NTFS/Volatility), monitoramento Cloud/Entra ID/M365/AWS e análise intermediária de malware.',
      'planned',
      false,
      2
    ),
    (
      v_user_id,
      'certificacoes-e-empregabilidade-soc',
      'Certificações e Empregabilidade SOC',
      'Trilha transversal planejada para mapeamento de lacunas em certificações reconhecidas (CompTIA Security+ SY0-701, BTL1, SAL1, CompTIA CySA+ CS0-003 e Microsoft SC-200) e consolidação de portfólio técnico de investigações.',
      'planned',
      false,
      3
    )
  on conflict (user_id, slug) do nothing;

  -- 9 Módulos oficiais (Seção 5.1 de docs/CURRICULUM_RESEARCH.md)
  insert into public.modules (user_id, roadmap_id, code, title, description, practical_focus, sort_order)
  values
    (v_user_id, v_r1, 'M01', 'Sistemas Operacionais e Ambiente Corporativo',
     'Base essencial de arquitetura de sistemas operacionais, administração defensiva em Linux e Windows Internals e fundamentos de Active Directory.',
     'Inspeção de processos/serviços em Linux e Windows; mapeamento de estrutura AD.', 1),
    (v_user_id, v_r1, 'M02', 'Redes de Computadores, Protocolos e Tráfego',
     'Fundamentos de redes, modelos OSI/TCP-IP, protocolos críticos no cotidiano do SOC, controles de perímetro e inspeção de capturas PCAP.',
     'Filtragem e reconstrução de sessões suspeitas (DNS, HTTP, SMB) em arquivos PCAP no Wireshark.', 2),
    (v_user_id, v_r1, 'M03', 'Fundamentos de Segurança e Operação de SOC',
     'Princípios de segurança da informação, risco, compliance, rotina operacional de um SOC (N1/N2/N3), ecossistema de defesa e frameworks de ameaças.',
     'Mapeamento de um cenário de ataque real para Cyber Kill Chain e matriz MITRE ATT&CK + redação de ficha de escalonamento.', 3),
    (v_user_id, v_r1, 'M04', 'Telemetria, Logs e Monitoramento de Endpoints',
     'Anatomia de logs e coleta centralizada, leitura de Windows Event Logs, auditoria de Active Directory/Kerberos, Sysmon e logs Linux.',
     'Investigação de logs Windows/Sysmon e Linux identificando criação de conta backdoor, execução ofuscada em PowerShell e acesso anômalo ao LSASS.', 4),
    (v_user_id, v_r1, 'M05', 'SIEM, Correlação e Triagem de Alertas',
     'Arquitetura de SIEM, consultas investigativas em Splunk (SPL), Wazuh SIEM/XDR e noções de KQL/Sentinel, além da metodologia disciplinada de triagem N1.',
     'Subir/operar laboratório Wazuh + consultas SPL/KQL em datasets de ataque; triar 5 alertas misturando TP e FP com justificativa documentada.', 5),
    (v_user_id, v_r1, 'M06', 'Vetores de Ataque no Cotidiano do SOC',
     'Detecção e triagem dos vetores de maior volume na fila N1: phishing/e-mail, força bruta e abuso de credenciais, ataques web (OWASP Top 10) e IDS/NSM.',
     'Triagem de e-mail malicioso real/simulado; identificação de SQLi/XSS/LFI em logs de servidor web; correlação de alerta IDS com PCAP.', 6),
    (v_user_id, v_r1, 'M07', 'Threat Intelligence e Análise Introdutória de Malware',
     'Fundamentos de CTI, enriquecimento prático de IoCs, conceitos de malware e Living-off-the-Land (LotL), triagem estática básica e uso seguro de sandboxes.',
     'Enriquecimento completo de um conjunto de IPs/domínios/hashes e análise de relatório de sandbox/documento com extração de IoCs e mapeamento ATT&CK.', 7),
    (v_user_id, v_r1, 'M08', 'Investigação e Resposta a Incidentes (IR)',
     'Condução estruturada de incidentes conforme NIST SP 800-61 Rev. 3 e CISA Playbooks: linha do tempo multi-fonte, contenção, evidências e comunicação técnica.',
     'Investigação guiada de incidente completo (phishing -> execução -> persistência -> C2) produzindo linha do tempo e relatório formal de incidente.', 8),
    (v_user_id, v_r1, 'M09', 'Automação Defensiva e Simulações Integradoras (Capstone)',
     'Automação prática de SOC em Python, regras portáveis Sigma, arquitetura de Home Lab Wazuh + Sysmon e simulações completas de incidentes N1.',
     'Desenvolver script Python funcional de enriquecimento de IoCs + escrever 2 regras Sigma/Wazuh + concluir 3 investigações de ponta a ponta documentadas.', 9)
  on conflict (roadmap_id, code) do nothing;

  -- 39 Tópicos oficiais preservando integralmente redação e detalhes de docs/CURRICULUM_RESEARCH.md
  with topic_seed(mod_code, code, slug, title, description, objective, difficulty, est_min, sort_order) as (
    values
      -- M01
      ('M01', '1.1', 'm01-arquitetura-so-processos-memoria-permissoes',
       'Arquitetura de SO, Processos, Memória e Permissões',
       'Fundamentos de kernel/espaço de usuário, processos, threads, memória, sistema de arquivos e modelos de permissão.',
       'Compreender como sistemas operacionais gerenciam processos, memória e privilégios para interpretar comportamentos anômalos.',
       'beginner', 60, 1),
      ('M01', '1.2', 'm01-linux-essencial-para-defesa',
       'Linux Essencial para Defesa (CLI, usuários, permissões, processos, serviços)',
       'Linha de comando defensiva, usuários e grupos, permissões POSIX, inspeção de processos, serviços systemd e arquivos críticos.',
       'Operar o ambiente Linux via CLI para inspecionar usuários, permissões, processos ativos e serviços sob perspectiva defensiva.',
       'beginner', 90, 2),
      ('M01', '1.3', 'm01-windows-internals-essencial',
       'Windows Internals Essencial (processos pai-filho, serviços, Registro, PowerShell defensivo)',
       'Hierarquia de processos pai-filho, serviços do Windows, chaves críticas do Registro, tarefas agendadas e comandos defensivos em PowerShell.',
       'Identificar processos legítimos vs. suspeitos, mecanismos comuns de persistência no Registro/serviços e inspecionar hosts com PowerShell.',
       'beginner', 90, 3),
      ('M01', '1.4', 'm01-fundamentos-active-directory',
       'Fundamentos de Active Directory (domínio, OUs, GPO, NTLM e Kerberos)',
       'Estrutura de domínio corporativo, Unidades Organizacionais (OUs), grupos privilegiados, GPOs e fluxo de autenticação NTLM e Kerberos.',
       'Entender a arquitetura do Active Directory e seus protocolos de autenticação como base para detectar abuso de identidade.',
       'beginner', 90, 4),

      -- M02
      ('M02', '2.1', 'm02-modelo-osi-tcp-ip-enderecamento-subredes',
       'Modelo OSI, TCP/IP, Endereçamento IP e Sub-redes',
       'Camadas OSI e TCP/IP, encapsulamento, endereçamento IPv4/CIDR, sub-redes, ARP, DHCP e roteamento básico.',
       'Correlacionar camadas de rede, endereços IP e fluxos de pacotes ao analisar alertas e evidências de tráfego.',
       'beginner', 75, 1),
      ('M02', '2.2', 'm02-protocolos-criticos-para-soc',
       'Protocolos Críticos para SOC (DNS, HTTP/HTTPS, SMB, SSH, RDP, SMTP)',
       'Funcionamento normal e sinais de abuso em DNS, HTTP/HTTPS, SMB, SSH, RDP e SMTP, portas padrão e códigos de status.',
       'Reconhecer o comportamento esperado dos principais protocolos corporativos e identificar anomalias em tráfego e logs.',
       'beginner', 90, 2),
      ('M02', '2.3', 'm02-arquitetura-controles-de-rede',
       'Arquitetura e Controles de Rede (Firewall, Proxy, NAT, VPN, DMZ, Segmentação)',
       'Zonas de segurança, DMZ, segmentação, NAT, proxies web, VPNs e controles de perímetro (firewall e IDS/IPS).',
       'Interpretar a topologia corporativa e localizar onde cada controle de rede gera telemetria relevante para investigação.',
       'beginner', 75, 3),
      ('M02', '2.4', 'm02-analise-trafego-pcaps-wireshark',
       'Análise de Tráfego e Capturas PCAP com Wireshark',
       'Filtros de exibição, reconstrução de fluxos TCP/HTTP, análise de consultas DNS, detecção de beaconing e extração de objetos em PCAPs.',
       'Investigar arquivos PCAP no Wireshark para validar alertas de rede, reconstruir sessões suspeitas e coletar IoCs.',
       'intermediate', 90, 4),

      -- M03
      ('M03', '3.1', 'm03-fundamentos-seguranca-risco-cvss-compliance',
       'Fundamentos de Segurança, Risco, CVSS e Compliance (CIA, Zero Trust, LGPD, ISO 27001)',
       'Tríade CIA, Zero Trust, controles preventivos/detectivos/corretivos, interpretação de CVSS e noções de LGPD e ISO 27001.',
       'Aplicar princípios de segurança, priorização de risco/vulnerabilidades e requisitos de compliance nas decisões do SOC.',
       'beginner', 60, 1),
      ('M03', '3.2', 'm03-estrutura-papeis-rotina-soc',
       'Estrutura, Papéis e Rotina de um SOC (N1/N2/N3, filas, SLA, escalonamento, passagem de turno)',
       'Responsabilidades de analistas N1/N2/N3, gestão de filas e SLAs, critérios de escalonamento, documentação de chamados e passagem de turno.',
       'Executar o fluxo operacional de um analista SOC N1 com disciplina de SLA, escalonamento correto e comunicação clara.',
       'beginner', 60, 2),
      ('M03', '3.3', 'm03-ecossistema-ferramentas-defensivas',
       'Ecossistema de Ferramentas Defensivas (SIEM, EDR/XDR, SOAR, WAF, NDR, DLP)',
       'Papel complementar de SIEM, EDR/XDR, SOAR, WAF, NDR e DLP na arquitetura de visibilidade e resposta corporativa.',
       'Distinguir a função e os limites de cada camada da stack defensiva para escolher a fonte de evidência certa durante uma triagem.',
       'beginner', 60, 3),
      ('M03', '3.4', 'm03-frameworks-de-defesa',
       'Frameworks de Defesa (Cyber Kill Chain, Pirâmide da Dor e MITRE ATT&CK)',
       'Fases da Cyber Kill Chain, Pirâmide da Dor e navegação prática na matriz Enterprise do MITRE ATT&CK para mapear táticas e técnicas.',
       'Classificar comportamentos adversários com MITRE ATT&CK e traduzir TTPs em contexto operacional para triagem e relatórios.',
       'beginner', 75, 4),

      -- M04
      ('M04', '4.1', 'm04-anatomia-logs-syslog-ntp-coleta',
       'Anatomia de Logs, Syslog, NTP/UTC e Pipeline de Coleta',
       'Estrutura de eventos, severidades Syslog, sincronização NTP/UTC, agentes coletores, forwarders e integridade da linha do tempo.',
       'Entender como logs são gerados, coletados e sincronizados em UTC para construir investigações confiáveis.',
       'beginner', 60, 1),
      ('M04', '4.2', 'm04-windows-event-logs-essenciais',
       'Windows Event Logs Essenciais (Security/System/PowerShell; IDs 4624/4625/4672/4688/4720/4728/4740/1102)',
       'Canais Security, System e PowerShell; Logon Types; Event IDs críticos 4624, 4625, 4672, 4688, 4720, 4728, 4740, 7045 e 1102.',
       'Analisar Windows Event Logs para detectar logins suspeitos, criação de contas backdoor, escalação de privilégios e limpeza de auditoria.',
       'intermediate', 105, 2),
      ('M04', '4.3', 'm04-monitoramento-active-directory-kerberos',
       'Monitoramento de Active Directory e Kerberos (IDs 4768/4769/4771, Kerberoasting, Password Spraying)',
       'Telemetria de Domain Controllers, tickets TGT/TGS (IDs 4768, 4769, 4771), criptografia RC4 (0x17), Kerberoasting, AS-REP Roasting e Password Spraying.',
       'Detectar ataques de identidade e abuso de Kerberos em ambientes Active Directory a partir de logs de segurança.',
       'intermediate', 105, 3),
      ('M04', '4.4', 'm04-telemetria-profunda-sysmon',
       'Telemetria Profunda com Sysmon (IDs 1/3/8/10/11/17/18/22/23 e processos suspeitos)',
       'Análise de criação de processos (ID 1), conexões de rede (ID 3), injeção de código (ID 8), acesso ao LSASS (ID 10), arquivos (11/23), pipes (17/18) e DNS (22).',
       'Utilizar telemetria Sysmon para reconstruir árvores de processos, detectar acesso a credenciais no LSASS e rastrear comunicação C2.',
       'intermediate', 105, 4),
      ('M04', '4.5', 'm04-logs-auditoria-linux',
       'Logs e Auditoria em Linux (/var/log/auth.log, syslog, journalctl, auditd, persistência básica)',
       'Inspeção de /var/log/auth.log, secure, syslog, journalctl, eventos auditd, cronjobs, chaves SSH e sinais básicos de persistência.',
       'Investigar eventos de autenticação, escalação via sudo e mecanismos de persistência em servidores Linux.',
       'intermediate', 90, 5),

      -- M05
      ('M05', '5.1', 'm05-arquitetura-siem-ingestao-parsing-correlacao',
       'Arquitetura de SIEM: Ingestão, Parsing, Normalização e Correlação',
       'Ciclo de ingestão, indexação, parsing/regex, normalização de campos, regras de correlação, retenção e gestão de falsos positivos.',
       'Compreender o funcionamento interno de um SIEM para formular buscas eficientes e diagnosticar falhas de visibilidade.',
       'intermediate', 75, 1),
      ('M05', '5.2', 'm05-buscas-investigacao-splunk-spl',
       'Buscas e Investigação com Splunk (SPL: search, where, stats, eval, lookup, table)',
       'Pipeline SPL do Splunk com comandos search, where, fields, table, stats, eval, lookup e correlação de eventos de autenticação e endpoint.',
       'Escrever consultas SPL eficazes para investigar alertas, agregar anomalias e construir linhas do tempo no Splunk.',
       'intermediate', 120, 2),
      ('M05', '5.3', 'm05-operacao-pratica-wazuh-siem-xdr',
       'Operação Prática com Wazuh SIEM/XDR (agentes, decoders, regras XML, FIM, wazuh-logtest, MITRE)',
       'Arquitetura Wazuh (Agent, Manager, Indexer, Dashboard), decoders e regras XML, FIM, SCA, validação com wazuh-logtest e mapeamento MITRE ATT&CK.',
       'Operar o Wazuh SIEM/XDR como ambiente principal de monitoramento, validando decoders e regras customizadas com wazuh-logtest.',
       'intermediate', 120, 3),
      ('M05', '5.4', 'm05-nocoes-kql-ecossistema-microsoft',
       'Noções de KQL e Ecossistema Microsoft (Sentinel e Defender XDR)',
       'Consultas básicas em Kusto Query Language (where, project, summarize, join) e correlação entre Microsoft Sentinel e Defender XDR.',
       'Ler e adaptar consultas KQL essenciais para investigação de alertas em ambientes corporativos Microsoft.',
       'intermediate', 90, 4),
      ('M05', '5.5', 'm05-metodologia-triagem-n1-playbooks-tickets',
       'Metodologia de Triagem N1: True Positive vs. False Positive, Playbooks e Documentação de Tickets',
       'Fluxo disciplinado de triagem, validação de contexto de ativo/usuário, classificação TP/FP/Benign True Positive e redação técnica de tickets e escalonamentos.',
       'Triar alertas de forma reprodutível, justificar vereditos com evidências e redigir tickets claros para N2/N3 e passagem de turno.',
       'intermediate', 90, 5),

      -- M06
      ('M06', '6.1', 'm06-analise-phishing-seguranca-email',
       'Análise de Phishing e Segurança de E-mail (cabeçalhos, Received, SPF/DKIM/DMARC, URLs/anexos)',
       'Inspeção de cabeçalhos SMTP, cadeia Received, validação de SPF/DKIM/DMARC, spoofing/BEC, defanging de URLs e triagem segura de anexos.',
       'Investigar e-mails suspeitos de ponta a ponta para classificar phishing legítimo vs. falso positivo e extrair indicadores bloqueáveis.',
       'intermediate', 90, 1),
      ('M06', '6.2', 'm06-ataques-credenciais-forca-bruta',
       'Ataques de Credenciais e Força Bruta (Brute Force, Password Spraying, Credential Stuffing em RDP/SSH/Web)',
       'Padrões de detecção de força bruta, password spraying e credential stuffing em RDP, SSH, SMB e portais web, diferenciando falha seguida de sucesso.',
       'Identificar e conter ataques contra autenticação correlacionando falhas massivas, bloqueios de conta e logins bem-sucedidos anômalos.',
       'intermediate', 90, 2),
      ('M06', '6.3', 'm06-deteccao-ataques-web-logs-waf-owasp',
       'Detecção de Ataques Web em Logs e WAF (OWASP Top 10 defensivo: SQLi, XSS, LFI/RFI, Command Injection, IDOR)',
       'Leitura de logs HTTP/access logs e eventos WAF para detectar padrões de SQLi, XSS, LFI/RFI, Command Injection, Directory Traversal e Broken Access Control/IDOR.',
       'Reconhecer tentativas e indícios de exploração web em logs de servidor e WAF, diferenciando scanners automatizados de exploração bem-sucedida.',
       'intermediate', 105, 3),
      ('M06', '6.4', 'm06-monitoramento-rede-ids-nsm-snort-zeek',
       'Monitoramento de Rede com IDS/NSM (alertas Snort/Suricata e logs Zeek)',
       'Interpretação de alertas de assinaturas Snort/Suricata, estrutura básica de regras IDS e correlação com logs de conexão/DNS/HTTP do Zeek.',
       'Correlacionar alertas de IDS/IPS e telemetria NSM com capturas de rede para confirmar tráfego malicioso e C2.',
       'intermediate', 90, 4),

      -- M07
      ('M07', '7.1', 'm07-fundamentos-cti-iocs-ttps-feeds',
       'Fundamentos de CTI (níveis estratégico/operacional/tático, IoCs, TTPs, feeds)',
       'Ciclo de Cyber Threat Intelligence, níveis estratégico/operacional/tático, confiabilidade de feeds, expiração de IoCs e foco em TTPs.',
       'Aplicar inteligência de ameaças de forma crítica para contextualizar alertas sem depender cegamente de reputações isoladas.',
       'intermediate', 60, 1),
      ('M07', '7.2', 'm07-enriquecimento-indicadores-pratica',
       'Enriquecimento de Indicadores na Prática (VirusTotal, AbuseIPDB, OTX, WHOIS, Passive DNS)',
       'Fluxo seguro de enriquecimento de hashes, IPs, domínios e URLs em VirusTotal, AbuseIPDB, AlienVault OTX, WHOIS e Passive DNS.',
       'Enriquecer indicadores de comprometimento com agilidade, preservando sigilo operacional (OPSEC) e evitando vazamento de arquivos internos.',
       'intermediate', 75, 2),
      ('M07', '7.3', 'm07-conceitos-malware-lotl-persistencia',
       'Conceitos de Malware, Living-off-the-Land (LotL) e Persistência Comum',
       'Famílias e comportamentos de malware (ransomware, stealer, RAT, loader), abuso de LOLBins (PowerShell, certutil, mshta) e persistência comum.',
       'Reconhecer técnicas comportamentais de malware e abuso de binários legítimos do sistema durante investigações de endpoint.',
       'intermediate', 90, 3),
      ('M07', '7.4', 'm07-triagem-estatica-documentos-sandboxes',
       'Triagem Estática Básica, Documentos Maliciosos (Office/PDF) e Uso Seguro de Sandboxes',
       'Extração de hashes, strings, metadados, análise introdutória de macros Office/PDF e leitura crítica de relatórios de sandboxes como ANY.RUN.',
       'Executar triagem inicial segura de arquivos e documentos suspeitos extraindo IoCs de rede, processos e persistência.',
       'intermediate', 90, 4),

      -- M08
      ('M08', '8.1', 'm08-ciclo-vida-ir-nist-800-61-r3-cisa',
       'Ciclo de Vida de IR (NIST SP 800-61 Rev. 3 + CISA Incident Response Playbooks)',
       'Alinhamento do NIST SP 800-61 Rev. 3 ao NIST CSF 2.0 (Govern, Identify, Protect, Detect, Respond, Recover) e aplicação dos playbooks da CISA.',
       'Conduzir o tratamento de incidentes seguindo o ciclo moderno do NIST SP 800-61 Rev. 3 e playbooks operacionais padronizados.',
       'intermediate', 75, 1),
      ('M08', '8.2', 'm08-escopo-pivotagem-linha-do-tempo-multifonte',
       'Escopo, Pivotagem e Construção de Linha do Tempo Multi-Fonte (Endpoint + Rede + Identidade)',
       'Técnicas de pivotagem entre alertas de e-mail, EDR/Sysmon, Active Directory e firewall/proxy para determinar alcance e linha do tempo do ataque.',
       'Mapear o escopo completo de um incidente correlacionando múltiplas fontes de telemetria em uma linha do tempo única em UTC.',
       'advanced', 105, 2),
      ('M08', '8.3', 'm08-contencao-erradicacao-recuperacao-evidencias',
       'Contenção, Erradicação, Recuperação e Noções de Preservação de Evidências',
       'Estratégias de contenção de curto/longo prazo (isolamento de host, bloqueio de conta/IoC), ordem de volatilidade, cadeia de custódia e recuperação validada.',
       'Definir ações seguras de contenção e preservação básica de evidências sem destruir artefatos críticos para análise N2/DFIR.',
       'advanced', 90, 3),
      ('M08', '8.4', 'm08-escalonamento-n1-n2-comunicacao-pos-incidente',
       'Escalonamento N1 -> N2, Comunicação de Crise e Relatório Pós-Incidente (Lições Aprendidas)',
       'Estrutura de dossiê de escalonamento N1 -> N2, comunicação técnica vs. executiva e condução de lições aprendidas para fechar lacunas de detecção.',
       'Produzir relatórios claros de escalonamento e pós-incidente que permitam ação imediata do N2 e melhoria contínua do SOC.',
       'advanced', 75, 4),

      -- M09
      ('M09', '9.1', 'm09-python-para-analistas-soc',
       'Python para Analistas de SOC (leitura de logs JSON/CSV, regex, funções, tratamento de erros)',
       'Estruturas essenciais de Python aplicadas à defesa: leitura de arquivos JSON/CSV/logs, expressões regulares, funções modulares e try/except.',
       'Desenvolver scripts Python confiáveis para automatizar parsing e filtragem de logs reais do cotidiano de SOC.',
       'intermediate', 105, 1),
      ('M09', '9.2', 'm09-automacao-triagem-enriquecimento-apis',
       'Automação de Triagem e Enriquecimento via APIs (VirusTotal/AbuseIPDB + geração de relatório/webhook)',
       'Consumo de APIs REST com controle de rate-limit e variáveis de ambiente seguras para enriquecer listas de IoCs e gerar relatórios estruturados.',
       'Construir um utilitário Python de enriquecimento automatizado que reduz o tempo médio de triagem (MTTT).',
       'advanced', 105, 2),
      ('M09', '9.3', 'm09-introducao-regras-portaveis-sigma',
       'Introdução a Regras Portáveis de Detecção (leitura e escrita básica de Sigma Rules)',
       'Anatomia de regras Sigma em YAML (metadata, logsource, detection, falsepositives, tags ATT&CK) e tradução conceitual para SIEMs.',
       'Ler, revisar e escrever regras Sigma básicas mapeadas ao MITRE ATT&CK com atenção à redução de falsos positivos.',
       'advanced', 90, 3),
      ('M09', '9.4', 'm09-arquitetura-home-lab-soc-wazuh-sysmon',
       'Arquitetura de Home Lab SOC (Wazuh + Windows/Sysmon + Linux) e Geração Controlada de Telemetria',
       'Planejamento e documentação de arquitetura de Home Lab com coleta de endpoints Windows/Sysmon e Linux integrados ao Wazuh.',
       'Estruturar e documentar um Home Lab reproduzível capaz de gerar e coletar telemetria realista de ataques controlados.',
       'advanced', 120, 4),
      ('M09', '9.5', 'm09-capstone-simulacoes-completas-soc-n1',
       'Capstone: 3 Simulações Completas de Incidentes N1 com Relatórios de Portfólio',
       'Execução integradora de 3 cenários completos de investigação N1 (triagem, linha do tempo, enriquecimento, MITRE ATT&CK e relatório final).',
       'Demonstrar prontidão operacional de Analista SOC N1 concluindo 3 investigações completas com evidências documentadas de portfólio.',
       'advanced', 180, 5)
  )
  insert into public.topics (
    user_id, roadmap_id, module_id, code, slug, title, description, objective,
    difficulty, estimated_minutes, require_theory, require_activity, require_assessment, sort_order
  )
  select
    v_user_id,
    v_r1,
    m.id,
    ts.code,
    ts.slug,
    ts.title,
    ts.description,
    ts.objective,
    ts.difficulty,
    ts.est_min,
    true,
    false,
    false,
    ts.sort_order
  from topic_seed ts
  join public.modules m on m.roadmap_id = v_r1 and m.code = ts.mod_code
  on conflict (roadmap_id, code) do nothing;

  -- Dependências coerentes (DAG) traduzindo a matriz curricular de M01..M09 sem bloqueio arbitrário
  with dep_seed(topic_code, prereq_code) as (
    values
      -- M01 interno
      ('1.2', '1.1'),
      ('1.3', '1.1'),
      ('1.4', '1.3'),
      -- M02 interno
      ('2.2', '2.1'),
      ('2.3', '2.2'),
      ('2.4', '2.2'),
      -- M03 depende de M01 e M02
      ('3.1', '1.1'),
      ('3.1', '2.1'),
      ('3.2', '3.1'),
      ('3.3', '2.3'),
      ('3.3', '3.2'),
      ('3.4', '3.2'),
      -- M04 depende de M01 e M03
      ('4.1', '1.2'),
      ('4.1', '1.3'),
      ('4.1', '3.3'),
      ('4.2', '1.3'),
      ('4.2', '4.1'),
      ('4.3', '1.4'),
      ('4.3', '4.2'),
      ('4.4', '4.2'),
      ('4.5', '1.2'),
      ('4.5', '4.1'),
      -- M05 depende de M02 e M04
      ('5.1', '2.3'),
      ('5.1', '3.3'),
      ('5.1', '4.1'),
      ('5.2', '4.2'),
      ('5.2', '4.5'),
      ('5.2', '5.1'),
      ('5.3', '4.4'),
      ('5.3', '4.5'),
      ('5.3', '5.1'),
      ('5.4', '4.3'),
      ('5.4', '5.1'),
      ('5.5', '3.4'),
      ('5.5', '5.2'),
      ('5.5', '5.3'),
      -- M06 depende de M02 e M05
      ('6.1', '2.2'),
      ('6.1', '5.5'),
      ('6.2', '4.3'),
      ('6.2', '5.5'),
      ('6.3', '2.2'),
      ('6.3', '5.5'),
      ('6.4', '2.4'),
      ('6.4', '5.1'),
      -- M07 depende de M05
      ('7.1', '3.4'),
      ('7.1', '5.5'),
      ('7.2', '7.1'),
      ('7.3', '4.4'),
      ('7.3', '5.5'),
      ('7.4', '7.2'),
      ('7.4', '7.3'),
      -- M08 depende de M06 e M07
      ('8.1', '5.5'),
      ('8.1', '6.1'),
      ('8.1', '7.1'),
      ('8.2', '6.2'),
      ('8.2', '6.3'),
      ('8.2', '6.4'),
      ('8.2', '7.4'),
      ('8.2', '8.1'),
      ('8.3', '8.2'),
      ('8.4', '8.3'),
      -- M09 depende de M08
      ('9.1', '8.1'),
      ('9.2', '7.2'),
      ('9.2', '9.1'),
      ('9.3', '5.3'),
      ('9.3', '8.2'),
      ('9.3', '9.1'),
      ('9.4', '5.3'),
      ('9.4', '8.3'),
      ('9.5', '8.4'),
      ('9.5', '9.2'),
      ('9.5', '9.3'),
      ('9.5', '9.4')
  )
  insert into public.topic_dependencies (user_id, roadmap_id, topic_id, prerequisite_topic_id)
  select
    v_user_id,
    v_r1,
    t.id,
    p.id
  from dep_seed ds
  join public.topics t on t.roadmap_id = v_r1 and t.code = ds.topic_code
  join public.topics p on p.roadmap_id = v_r1 and p.code = ds.prereq_code
  on conflict (topic_id, prerequisite_topic_id) do nothing;

  -- Progresso inicial real: somente tópicos sem pré-requisitos começam como 'available'; demais 'locked' (0 concluídos)
  insert into public.topic_progress (user_id, topic_id, status)
  select
    v_user_id,
    t.id,
    case
      when exists (
        select 1
        from public.topic_dependencies d
        where d.topic_id = t.id
      ) then 'locked'
      else 'available'
    end
  from public.topics t
  where t.roadmap_id = v_r1
    and t.archived_at is null
  on conflict (user_id, topic_id) do nothing;
end $$;
