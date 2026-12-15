-- SOC Academy Roadmap v2: Reorganização curricular incremental e não destrutiva
-- Consolida 9 módulos / 39 tópicos -> 7 Grandes Etapas (E01-E07) / 43 tópicos ativos
-- Preserva integralmente UUIDs, slugs, tópico piloto publicado (1.1 -> SO2.1),
-- progresso de estudo, 25 recursos da biblioteca e todos os vínculos topic_resources.

do $$
declare
  v_user_id uuid;
  v_r1 uuid;
  v_e01 uuid;
  v_e02 uuid;
  v_e03 uuid;
  v_e04 uuid;
  v_e05 uuid;
  v_e06 uuid;
  v_e07 uuid;
  v_topic_71 uuid;
  v_topic_72 uuid;
begin
  select id into v_user_id
  from public.profiles
  where email = 'josuedev.trajano@gmail.com'
  limit 1;

  if v_user_id is null then
    return;
  end if;

  select id into v_r1
  from public.roadmaps
  where user_id = v_user_id
    and slug = 'formacao-soc-n1-blue-team-junior'
  limit 1;

  if v_r1 is null then
    return;
  end if;

  -- Idempotência: se E01 já existe ativa e possui 43 tópicos ativos, não reaplica
  if exists (
    select 1 from public.modules
    where roadmap_id = v_r1 and code = 'E01' and archived_at is null
  ) then
    return;
  end if;

  -- 1. Atualiza metadados do Roadmap Principal preservando id e slug
  update public.roadmaps
  set
    title = 'Formação em Computação, Infraestrutura e Analista de SOC N1',
    description = 'Jornada progressiva estruturada em 7 grandes etapas e 43 tópicos verificáveis, construindo fundamentos sólidos de computação, sistemas operacionais e redes até operação de SOC, telemetria, SIEM, detecção de ameaças, resposta a incidentes e automação defensiva.'
  where id = v_r1;

  -- 2. Cria Etapa 1 (E01 — novos fundamentos de computação)
  insert into public.modules (user_id, roadmap_id, code, title, description, practical_focus, sort_order)
  values (
    v_user_id,
    v_r1,
    'E01',
    'Fundamentos de Computação e Arquitetura de Sistemas',
    'Base sólida de tecnologia da informação: funcionamento de hardware, representação binária de dados, arquitetura de software/aplicações e virtualização de ambientes seguros.',
    'Inspecionar recursos de hardware/boot, converter dados binário/hex/Base64 e configurar máquinas virtuais isoladas com snapshots.',
    1
  )
  on conflict (roadmap_id, code) do nothing;

  -- 3. Atualiza in-place 6 módulos existentes para E02..E07 preservando UUIDs
  update public.modules
  set
    code = 'E02',
    title = 'Sistemas Operacionais e Ambiente Corporativo',
    description = 'Internals de Windows e Linux, arquitetura de processos, memória virtual, linha de comando defensiva e fundamentos de Active Directory.',
    practical_focus = 'Inspeção de processos, serviços e permissões em Linux e Windows; mapeamento de estrutura Active Directory.',
    sort_order = 2,
    archived_at = null
  where roadmap_id = v_r1 and code = 'M01';

  update public.modules
  set
    code = 'E03',
    title = 'Redes de Computadores e Infraestrutura',
    description = 'Modelos OSI e TCP/IP, protocolos críticos para monitoramento, controles de perímetro corporativo e análise prática de capturas PCAP.',
    practical_focus = 'Filtragem e reconstrução de sessões suspeitas (DNS, HTTP, SMB) em capturas PCAP com Wireshark.',
    sort_order = 3,
    archived_at = null
  where roadmap_id = v_r1 and code = 'M02';

  update public.modules
  set
    code = 'E04',
    title = 'Fundamentos de Segurança da Informação',
    description = 'Princípios de segurança e gestão de risco, criptografia aplicada e PKI, ecossistema de controles defensivos e frameworks adversariais (MITRE ATT&CK).',
    practical_focus = 'Validar hashes/certificados TLS e mapear um cenário real para Cyber Kill Chain, Pirâmide da Dor e MITRE ATT&CK.',
    sort_order = 4,
    archived_at = null
  where roadmap_id = v_r1 and code = 'M03';

  update public.modules
  set
    code = 'E05',
    title = 'Operação de SOC, Telemetria e SIEM',
    description = 'Rotina operacional N1, telemetria de endpoints Windows, Active Directory, Sysmon e Linux e investigação prática em Splunk, Wazuh e KQL.',
    practical_focus = 'Investigar logs Windows/Sysmon/Linux e executar buscas SPL/Wazuh/KQL aplicando triagem disciplinada TP vs. FP.',
    sort_order = 5,
    archived_at = null
  where roadmap_id = v_r1 and code = 'M04';

  update public.modules
  set
    code = 'E06',
    title = 'Detecção de Ameaças, CTI e Resposta a Incidentes',
    description = 'Vetores reais da fila N1 (phishing, credenciais, web e IDS/NSM), Threat Intelligence, triagem introdutória de malware e ciclo completo de IR (NIST/CISA).',
    practical_focus = 'Triar phishing, ataques web e IoCs, construir linha do tempo multi-fonte e elaborar relatório estruturado de incidente.',
    sort_order = 6,
    archived_at = null
  where roadmap_id = v_r1 and code = 'M06';

  update public.modules
  set
    code = 'E07',
    title = 'Automação Defensiva, Home Lab e Capstone Profissional',
    description = 'Python defensivo, enriquecimento via APIs, regras portáveis Sigma, arquitetura de Home Lab SOC virtualizado e simulações completas para portfólio.',
    practical_focus = 'Automatizar triagem em Python, escrever regras Sigma, operar Home Lab Wazuh + Sysmon e concluir 3 investigações Capstone.',
    sort_order = 7,
    archived_at = null
  where roadmap_id = v_r1 and code = 'M09';

  -- Resolve IDs das 7 etapas ativas
  select id into v_e01 from public.modules where roadmap_id = v_r1 and code = 'E01';
  select id into v_e02 from public.modules where roadmap_id = v_r1 and code = 'E02';
  select id into v_e03 from public.modules where roadmap_id = v_r1 and code = 'E03';
  select id into v_e04 from public.modules where roadmap_id = v_r1 and code = 'E04';
  select id into v_e05 from public.modules where roadmap_id = v_r1 and code = 'E05';
  select id into v_e06 from public.modules where roadmap_id = v_r1 and code = 'E06';
  select id into v_e07 from public.modules where roadmap_id = v_r1 and code = 'E07';

  -- 4. Insere os 5 novos tópicos fundamentais (4 em E01 + SG4.2 em E04)
  insert into public.topics (
    user_id, roadmap_id, module_id, code, slug, title, description, objective,
    difficulty, estimated_minutes, require_theory, require_activity, require_assessment, sort_order
  )
  values
    (
      v_user_id, v_r1, v_e01, 'F1.1',
      'e01-hardware-arquitetura-computadores-inicializacao',
      'Hardware, Arquitetura de Computadores e Fluxo de Inicialização',
      'Ciclo busca-decodifica-executa, núcleos, cache L1/L2/L3, memória volátil vs. persistente (SSD/NVMe/HDD), partições MBR/GPT, UEFI/Secure Boot e bootloader.',
      'Compreender como CPU, memória RAM, armazenamento, barramentos e firmware BIOS/UEFI trabalham juntos do ligar do computador até a carga do sistema operacional.',
      'beginner', 75, true, false, false, 1
    ),
    (
      v_user_id, v_r1, v_e01, 'F1.2',
      'e01-sistemas-numericos-binario-representacao-dados',
      'Sistemas Numéricos, Binário e Representação de Dados',
      'Bits vs. bytes, conversão binário/decimal/hexadecimal, codificação de texto (ASCII/UTF-8), Base64 (decodificação segura), endianness básico e unidades (KiB/Mbps).',
      'Converter e interpretar representações binárias, hexadecimais, ASCII/UTF-8 e Base64 presentes no cotidiano de redes, logs e investigação defensiva.',
      'beginner', 60, true, false, false, 2
    ),
    (
      v_user_id, v_r1, v_e01, 'F1.3',
      'e01-software-arquitetura-aplicacoes-gerenciamento-pacotes',
      'Software, Arquitetura de Aplicações e Gerenciamento de Pacotes',
      'Software de sistema vs. aplicação, código compilado (PE/ELF) vs. interpretado, bibliotecas compartilhadas (DLL/.so), gerenciadores de pacotes (apt/winget), patch management e arquitetura cliente-servidor/Web.',
      'Distinguir tipos de software, ciclos de instalação/atualização e como aplicações cliente-servidor, APIs e bancos de dados operam em produção.',
      'beginner', 75, true, false, false, 3
    ),
    (
      v_user_id, v_r1, v_e01, 'F1.4',
      'e01-virtualizacao-maquinas-virtuais-nocoes-containers',
      'Virtualização, Máquinas Virtuais e Noções de Containers',
      'Hypervisors Tipo 1 e Tipo 2 (KVM/Hyper-V/VirtualBox), vCPU/RAM/disco virtual, snapshots de segurança, redes NAT/Bridged/Host-Only e conceitos iniciais de containers (Docker).',
      'Criar, isolar e administrar máquinas virtuais com snapshots e redes virtuais, compreendendo a diferença prática entre VMs e containers.',
      'beginner', 75, true, false, false, 4
    ),
    (
      v_user_id, v_r1, v_e04, 'SG4.2',
      'e04-criptografia-aplicada-hashing-certificados-pki',
      'Criptografia Aplicada, Hashing, Certificados e PKI',
      'MD5/SHA-256 para IoCs e integridade, AES vs. RSA/ECC, cadeia de certificados/PKI, handshake TLS, assinatura Authenticode e conceitos de autenticação multifator (MFA).',
      'Diferenciar hashing, criptografia simétrica e assimétrica, TLS/HTTPS e assinatura digital de binários para validar integridade e autenticidade em investigações.',
      'beginner', 75, true, false, false, 2
    )
  on conflict (roadmap_id, slug) do nothing;

  -- 5. Atualiza in-place os 38 tópicos preservados (mantendo id, slug, conteúdo e progresso)
  -- Etapa 2 (E02 — ex-M01)
  update public.topics set
    module_id = v_e02, code = 'SO2.1', sort_order = 1,
    title = 'Arquitetura de SO, Processos, Memória e Permissões'
  where roadmap_id = v_r1 and code = '1.1';

  update public.topics set
    module_id = v_e02, code = 'SO2.2', sort_order = 2,
    title = 'Linux Essencial: Linha de Comando, Administração e Defesa'
  where roadmap_id = v_r1 and code = '1.2';

  update public.topics set
    module_id = v_e02, code = 'SO2.3', sort_order = 3,
    title = 'Windows Internals e Administração Defensiva'
  where roadmap_id = v_r1 and code = '1.3';

  update public.topics set
    module_id = v_e02, code = 'SO2.4', sort_order = 4,
    title = 'Fundamentos de Active Directory e Identidade Corporativa'
  where roadmap_id = v_r1 and code = '1.4';

  -- Etapa 3 (E03 — ex-M02)
  update public.topics set
    module_id = v_e03, code = 'RD3.1', sort_order = 1,
    title = 'Modelo OSI, TCP/IP, Endereçamento IP e Sub-redes'
  where roadmap_id = v_r1 and code = '2.1';

  update public.topics set
    module_id = v_e03, code = 'RD3.2', sort_order = 2,
    title = 'Protocolos Críticos de Infraestrutura e SOC (DNS, HTTP/HTTPS, SMB, SSH, RDP, SMTP)'
  where roadmap_id = v_r1 and code = '2.2';

  update public.topics set
    module_id = v_e03, code = 'RD3.3', sort_order = 3,
    title = 'Arquitetura e Controles de Rede Corporativa (Firewall, Proxy, NAT, VPN, DMZ, Segmentação)'
  where roadmap_id = v_r1 and code = '2.3';

  update public.topics set
    module_id = v_e03, code = 'RD3.4', sort_order = 4,
    title = 'Análise de Tráfego e Capturas PCAP com Wireshark'
  where roadmap_id = v_r1 and code = '2.4';

  -- Etapa 4 (E04 — ex-M03, exceto 3.2 que vai para E05)
  update public.topics set
    module_id = v_e04, code = 'SG4.1', sort_order = 1,
    title = 'Princípios de Segurança, Gestão de Riscos, CVSS e Compliance (CIA, Zero Trust, LGPD, ISO 27001)'
  where roadmap_id = v_r1 and code = '3.1';

  update public.topics set
    module_id = v_e04, code = 'SG4.3', sort_order = 3,
    title = 'Ecossistema de Ferramentas Defensivas (SIEM, EDR/XDR, SOAR, WAF, NDR, DLP)'
  where roadmap_id = v_r1 and code = '3.3';

  update public.topics set
    module_id = v_e04, code = 'SG4.4', sort_order = 4,
    title = 'Frameworks de Defesa (Cyber Kill Chain, Pirâmide da Dor e MITRE ATT&CK)'
  where roadmap_id = v_r1 and code = '3.4';

  -- Etapa 5 (E05 — 3.2 reorganizado + ex-M04 + ex-M05)
  update public.topics set
    module_id = v_e05, code = 'OC5.1', sort_order = 1,
    title = 'Estrutura, Papéis e Rotina de um SOC (N1/N2/N3, Filas, SLA, Escalonamento e Passagem de Turno)'
  where roadmap_id = v_r1 and code = '3.2';

  update public.topics set
    module_id = v_e05, code = 'OC5.2', sort_order = 2
  where roadmap_id = v_r1 and code = '4.1';

  update public.topics set
    module_id = v_e05, code = 'OC5.3', sort_order = 3
  where roadmap_id = v_r1 and code = '4.2';

  update public.topics set
    module_id = v_e05, code = 'OC5.4', sort_order = 4
  where roadmap_id = v_r1 and code = '4.3';

  update public.topics set
    module_id = v_e05, code = 'OC5.5', sort_order = 5
  where roadmap_id = v_r1 and code = '4.4';

  update public.topics set
    module_id = v_e05, code = 'OC5.6', sort_order = 6
  where roadmap_id = v_r1 and code = '4.5';

  update public.topics set
    module_id = v_e05, code = 'OC5.7', sort_order = 7
  where roadmap_id = v_r1 and code = '5.1';

  update public.topics set
    module_id = v_e05, code = 'OC5.8', sort_order = 8
  where roadmap_id = v_r1 and code = '5.2';

  update public.topics set
    module_id = v_e05, code = 'OC5.9', sort_order = 9
  where roadmap_id = v_r1 and code = '5.3';

  update public.topics set
    module_id = v_e05, code = 'OC5.10', sort_order = 10
  where roadmap_id = v_r1 and code = '5.4';

  update public.topics set
    module_id = v_e05, code = 'OC5.11', sort_order = 11
  where roadmap_id = v_r1 and code = '5.5';

  -- Etapa 6 (E06 — ex-M06 + ex-M07 agrupando 7.1+7.2 + ex-M08)
  update public.topics set
    module_id = v_e06, code = 'IR6.1', sort_order = 1
  where roadmap_id = v_r1 and code = '6.1';

  update public.topics set
    module_id = v_e06, code = 'IR6.2', sort_order = 2
  where roadmap_id = v_r1 and code = '6.2';

  update public.topics set
    module_id = v_e06, code = 'IR6.3', sort_order = 3
  where roadmap_id = v_r1 and code = '6.3';

  update public.topics set
    module_id = v_e06, code = 'IR6.4', sort_order = 4
  where roadmap_id = v_r1 and code = '6.4';

  -- Agrupamento 7.1 + 7.2 -> IR6.5 preservando vínculos e arquivando 7.2 sem exclusão
  select id into v_topic_71 from public.topics where roadmap_id = v_r1 and code = '7.1';
  select id into v_topic_72 from public.topics where roadmap_id = v_r1 and code = '7.2';

  if v_topic_71 is not null and v_topic_72 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, sort_order)
    select tr.user_id, v_topic_71, tr.resource_id, tr.sort_order + 50
    from public.topic_resources tr
    where tr.topic_id = v_topic_72
    on conflict (topic_id, resource_id) do nothing;
  end if;

  update public.topics set
    module_id = v_e06,
    code = 'IR6.5',
    sort_order = 5,
    title = 'Threat Intelligence (CTI) e Enriquecimento Prático de IoCs',
    description = 'Níveis estratégico/operacional/tático de CTI, IoCs vs. TTPs, feeds confiáveis e enriquecimento prático de IPs, domínios, URLs e hashes com VirusTotal, AbuseIPDB, OTX, WHOIS e Passive DNS sem vazar dados internos.',
    objective = 'Aplicar fundamentos de Threat Intelligence e enriquecer indicadores suspeitos em fontes confiáveis com segurança operacional durante a triagem de alertas.',
    estimated_minutes = 105
  where roadmap_id = v_r1 and code = '7.1';

  update public.topics set
    module_id = v_e06,
    archived_at = now(),
    sort_order = 99
  where roadmap_id = v_r1 and code = '7.2' and archived_at is null;

  update public.topics set
    module_id = v_e06, code = 'IR6.6', sort_order = 6
  where roadmap_id = v_r1 and code = '7.3';

  update public.topics set
    module_id = v_e06, code = 'IR6.7', sort_order = 7
  where roadmap_id = v_r1 and code = '7.4';

  update public.topics set
    module_id = v_e06, code = 'IR6.8', sort_order = 8
  where roadmap_id = v_r1 and code = '8.1';

  update public.topics set
    module_id = v_e06, code = 'IR6.9', sort_order = 9
  where roadmap_id = v_r1 and code = '8.2';

  update public.topics set
    module_id = v_e06, code = 'IR6.10', sort_order = 10
  where roadmap_id = v_r1 and code = '8.3';

  update public.topics set
    module_id = v_e06, code = 'IR6.11', sort_order = 11
  where roadmap_id = v_r1 and code = '8.4';

  -- Etapa 7 (E07 — ex-M09)
  update public.topics set
    module_id = v_e07, code = 'AP7.1', sort_order = 1
  where roadmap_id = v_r1 and code = '9.1';

  update public.topics set
    module_id = v_e07, code = 'AP7.2', sort_order = 2
  where roadmap_id = v_r1 and code = '9.2';

  update public.topics set
    module_id = v_e07, code = 'AP7.3', sort_order = 3
  where roadmap_id = v_r1 and code = '9.3';

  update public.topics set
    module_id = v_e07, code = 'AP7.4', sort_order = 4
  where roadmap_id = v_r1 and code = '9.4';

  update public.topics set
    module_id = v_e07, code = 'AP7.5', sort_order = 5
  where roadmap_id = v_r1 and code = '9.5';

  -- 6. Arquiva logicamente os 3 módulos consolidados (M05, M07, M08 — já sem tópicos ativos)
  update public.modules
  set archived_at = now(), sort_order = 95
  where roadmap_id = v_r1 and code = 'M05' and archived_at is null;

  update public.modules
  set archived_at = now(), sort_order = 97
  where roadmap_id = v_r1 and code = 'M07' and archived_at is null;

  update public.modules
  set archived_at = now(), sort_order = 98
  where roadmap_id = v_r1 and code = 'M08' and archived_at is null;

  -- 7. Atualiza o grafo acíclico de dependências (DAG v2 — 43 tópicos ativos)
  delete from public.topic_dependencies
  where roadmap_id = v_r1;

  insert into public.topic_dependencies (user_id, roadmap_id, topic_id, prerequisite_topic_id)
  select v_user_id, v_r1, t.id, p.id
  from (
    values
      -- E01
      ('F1.2', 'F1.1'),
      ('F1.3', 'F1.1'),
      ('F1.4', 'F1.1'), ('F1.4', 'F1.3'),
      -- E02
      ('SO2.1', 'F1.1'), ('SO2.1', 'F1.3'),
      ('SO2.2', 'SO2.1'), ('SO2.2', 'F1.4'),
      ('SO2.3', 'SO2.1'), ('SO2.3', 'F1.4'),
      ('SO2.4', 'SO2.3'),
      -- E03
      ('RD3.1', 'F1.2'), ('RD3.1', 'F1.3'),
      ('RD3.2', 'RD3.1'),
      ('RD3.3', 'RD3.1'), ('RD3.3', 'RD3.2'),
      ('RD3.4', 'RD3.2'), ('RD3.4', 'RD3.3'),
      -- E04
      ('SG4.1', 'SO2.1'), ('SG4.1', 'RD3.1'),
      ('SG4.2', 'F1.2'), ('SG4.2', 'RD3.2'), ('SG4.2', 'SG4.1'),
      ('SG4.3', 'RD3.3'), ('SG4.3', 'SG4.1'),
      ('SG4.4', 'SG4.1'), ('SG4.4', 'SG4.3'),
      -- E05
      ('OC5.1', 'SG4.3'), ('OC5.1', 'SG4.4'),
      ('OC5.2', 'OC5.1'), ('OC5.2', 'SO2.2'),
      ('OC5.3', 'OC5.2'), ('OC5.3', 'SO2.3'),
      ('OC5.4', 'OC5.3'), ('OC5.4', 'SO2.4'),
      ('OC5.5', 'OC5.3'),
      ('OC5.6', 'OC5.2'), ('OC5.6', 'SO2.2'),
      ('OC5.7', 'OC5.3'), ('OC5.7', 'OC5.5'), ('OC5.7', 'OC5.6'),
      ('OC5.8', 'OC5.7'),
      ('OC5.9', 'OC5.7'),
      ('OC5.10', 'OC5.7'),
      ('OC5.11', 'OC5.8'), ('OC5.11', 'OC5.9'), ('OC5.11', 'OC5.10'),
      -- E06
      ('IR6.1', 'OC5.11'), ('IR6.1', 'RD3.2'), ('IR6.1', 'SG4.2'),
      ('IR6.2', 'OC5.11'), ('IR6.2', 'OC5.4'),
      ('IR6.3', 'OC5.11'), ('IR6.3', 'RD3.2'), ('IR6.3', 'F1.3'),
      ('IR6.4', 'OC5.11'), ('IR6.4', 'RD3.4'),
      ('IR6.5', 'OC5.11'), ('IR6.5', 'SG4.4'),
      ('IR6.6', 'IR6.5'), ('IR6.6', 'OC5.5'),
      ('IR6.7', 'IR6.6'), ('IR6.7', 'IR6.1'),
      ('IR6.8', 'IR6.1'), ('IR6.8', 'IR6.2'), ('IR6.8', 'IR6.3'), ('IR6.8', 'IR6.7'),
      ('IR6.9', 'IR6.8'), ('IR6.9', 'IR6.4'),
      ('IR6.10', 'IR6.9'),
      ('IR6.11', 'IR6.10'),
      -- E07
      ('AP7.1', 'IR6.11'),
      ('AP7.2', 'AP7.1'), ('AP7.2', 'IR6.5'),
      ('AP7.3', 'IR6.11'), ('AP7.3', 'OC5.5'),
      ('AP7.4', 'F1.4'), ('AP7.4', 'OC5.9'), ('AP7.4', 'AP7.3'),
      ('AP7.5', 'AP7.2'), ('AP7.5', 'AP7.4')
  ) as edges(topic_code, prereq_code)
  join public.topics t on t.roadmap_id = v_r1 and t.code = edges.topic_code and t.archived_at is null
  join public.topics p on p.roadmap_id = v_r1 and p.code = edges.prereq_code and p.archived_at is null
  on conflict (topic_id, prerequisite_topic_id) do nothing;

  -- 8. Garante linhas de progresso para os 5 novos tópicos e reconcilia status inicial
  --    sem sobrescrever nenhum progresso já iniciado/concluído ou desbloqueio manual
  insert into public.topic_progress (user_id, topic_id, status)
  select
    v_user_id,
    t.id,
    case
      when not exists (
        select 1 from public.topic_dependencies td where td.topic_id = t.id
      ) then 'available'
      else 'locked'
    end
  from public.topics t
  where t.roadmap_id = v_r1 and t.archived_at is null
  on conflict (user_id, topic_id) do nothing;

  update public.topic_progress tp
  set status = case
    when not exists (
      select 1
      from public.topic_dependencies td
      left join public.topic_progress ptp
        on ptp.topic_id = td.prerequisite_topic_id and ptp.user_id = tp.user_id
      where td.topic_id = tp.topic_id
        and coalesce(ptp.status, 'locked') <> 'completed'
    ) then 'available'
    else 'locked'
  end
  from public.topics t
  where tp.topic_id = t.id
    and t.roadmap_id = v_r1
    and t.archived_at is null
    and tp.user_id = v_user_id
    and not tp.theory_completed
    and not tp.activity_completed
    and not tp.assessment_passed
    and not tp.manual_unlock
    and tp.started_at is null
    and tp.completed_at is null;
end;
$$;
