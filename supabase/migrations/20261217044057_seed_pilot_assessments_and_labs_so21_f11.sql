-- SOC Academy — Fase 7: Conteúdo Piloto de Avaliações e Laboratórios Práticos (SO2.1 e F1.1)
-- Preserva 100% do progresso existente, das 38 lições publicadas, dos UUIDs/slugs e das 81 dependências DAG.

DO $seed$
DECLARE
  v_user_id uuid;
  v_roadmap_id uuid;
  v_so21_id uuid;
  v_f11_id uuid;
  v_so21_assessment_id uuid;
  v_f11_assessment_id uuid;
  v_q_id uuid;
BEGIN
  SELECT r.id, r.user_id
    INTO v_roadmap_id, v_user_id
  FROM public.roadmaps r
  WHERE r.slug = 'formacao-soc-n1-blue-team-junior'
    AND r.archived_at IS NULL
  LIMIT 1;

  IF v_roadmap_id IS NULL OR v_user_id IS NULL THEN
    RAISE EXCEPTION 'Roadmap principal não encontrado.';
  END IF;

  SELECT id INTO v_so21_id
  FROM public.topics
  WHERE roadmap_id = v_roadmap_id AND code = 'SO2.1' AND archived_at IS NULL;

  SELECT id INTO v_f11_id
  FROM public.topics
  WHERE roadmap_id = v_roadmap_id AND code = 'F1.1' AND archived_at IS NULL;

  IF v_so21_id IS NULL OR v_f11_id IS NULL THEN
    RAISE EXCEPTION 'Tópicos piloto SO2.1 e/ou F1.1 não encontrados.';
  END IF;

  -- Ativar critérios obrigatórios de atividade prática e avaliação nos 2 tópicos piloto
  -- (Não altera nem reseta nenhum registro de topic_progress existente)
  UPDATE public.topics
  SET require_activity = true,
      require_assessment = true,
      updated_at = timezone('utc', now())
  WHERE id IN (v_so21_id, v_f11_id);

  -- ==========================================================================
  -- 1. PILOTO SO2.1 — Atividade Prática (Laboratório SOC N1)
  -- ==========================================================================
  INSERT INTO public.activities (
    user_id, topic_id, slug, title, description, learning_objectives,
    scenario, prerequisites_notes, tools_required, environment_notes,
    procedure_steps, challenge_prompt, evaluation_criteria,
    submission_instructions, required_evidences, estimated_minutes,
    difficulty, is_mandatory, allow_resubmission, sort_order, status, published_at
  ) VALUES (
    v_user_id,
    v_so21_id,
    'lab-so21-triagem-processos-tokens-4688',
    'Laboratório Prático SO2.1 — Inspeção de Processos, Tokens e Triagem de Event ID 4688',
    'Execução de comandos defensivos somente leitura para mapear ancestralidade pai-filho (PID/PPID), contexto de privilégios e redigir um parecer estruturado de triagem SOC N1 sobre um alerta realístico envolvendo Office, PowerShell e acesso ao LSASS.',
    '["Mapear uma cadeia real de processos pai-filho (PID/PPID) e validar caminhos executáveis em seu ambiente.", "Inspecionar o contexto de privilégios da sessão (Access Token/Integrity Level no Windows ou UID/Capabilities no Linux).", "Correlacionar campos críticos de um Windows Security Event ID 4688 (CreatorProcessName, CommandLine, TokenElevationType e MandatoryLabel).", "Produzir um parecer técnico objetivo de escalonamento N1 para N2 com linha do tempo em UTC e evidências verificáveis."]'::jsonb,
    'Durante o turno da tarde, o SIEM gerou dois alertas sequenciais na estação corporativa WKSTN-FIN-014 (usuário m.silva, setor financeiro): às 14:22:09 UTC, um evento Windows Security Event ID 4688 registrou WINWORD.EXE (PID 0x0f20) iniciando powershell.exe (PID 0x1a4c) com flags -NoP -W Hidden -Enc sob TokenElevationType %%1938 (Tipo 3) e MandatoryLabel S-1-16-8192 (Medium). Dois minutos depois (14:24:18 UTC), o Sysmon Event ID 10 apontou tentativa do mesmo PID 0x1a4c de abrir handle contra C:\Windows\System32\lsass.exe. Antes de concluir seu parecer, você precisará validar na prática como seu próprio sistema operacional expõe processos, caminhos e tokens.',
    '["Concluir a leitura das 7 lições modulares de SO2.1.", "Conhecer os comandos básicos somente leitura do terminal PowerShell (Windows) ou Bash (Linux)."]'::jsonb,
    '["Windows PowerShell (Get-CimInstance, whoami /all) ou Linux Bash (ps -efH, id, /proc, getcap)", "Opcional: Microsoft Sysinternals Process Explorer em ambiente Windows", "Editor de texto para organizar seu parecer técnico de triagem"]'::jsonb,
    'Execução estritamente externa e somente leitura em sua máquina local ou VM de estudo isolada. Nenhuma amostra maliciosa deve ser baixada ou executada; a análise do incidente utiliza exclusivamente o recorte de telemetria Event ID 4688 documentado nas lições de SO2.1.',
    '["Etapa 1 — Coleta de baseline de processos: execute Get-CimInstance Win32_Process | Select-Object -First 20 ProcessId, ParentProcessId, Name, ExecutablePath (Windows) ou ps -efH | head -n 30 (Linux) e identifique pelo menos duas relações pai-filho legítimas.", "Etapa 2 — Auditoria de identidade e privilégios: execute whoami /all (Windows) verificando SID, nível de integridade (Medium vs. High) e privilégios ativos, OU id e getcap /usr/bin/* 2>/dev/null (Linux).", "Etapa 3 — Validação de caminho confiável: confirme o caminho completo em disco de um processo crítico (ex.: svchost.exe em C:\\Windows\\System32 ou /proc/1/exe no Linux) e explique por que apenas o nome do processo não basta contra Masquerading (T1036).", "Etapa 4 — Análise do caso WKSTN-FIN-014: interprete no seu relatório os campos CreatorProcessName, ProcessCommandLine, TokenElevationType (%%1938) e MandatoryLabel (S-1-16-8192) do Event ID 4688.", "Etapa 5 — Decisão de triagem N1: classifique o caso (True Positive vs. False Positive), explique o impacto de o processo rodar em integridade Medium ao tentar acessar o lsass.exe e escreva a recomendação de escalonamento para SOC N2 em UTC."]'::jsonb,
    'Considere que um colega recém-chegado ao SOC sugeriu encerrar o alerta da WKSTN-FIN-014 como Falso Positivo argumentando: "o powershell.exe está em C:\Windows\System32 e rodou sem elevação de administrador (Medium), então não conseguiu ler o LSASS". Refute tecnicamente essa hipótese na sua resposta usando os mecanismos reais de arquitetura de SO, privilégios e correlação de telemetria.',
    '["Apresentou saída real (ou captura) de inspeção somente leitura de processos pai-filho e privilégios/integridade do próprio ambiente.", "Interpretou corretamente os campos do Event ID 4688 (ancestralidade anômala, flags de ofuscação e nível de integridade Medium/Tipo 3).", "Refutou corretamente a hipótese de falso positivo diferenciando falha na escalação imediata de comprometimento ativo em User Mode.", "Estruturou recomendação clara de escalonamento N1 -> N2 citando quais eventos Sysmon adicionais (IDs 3, 11, 22) devem ser correlacionados em UTC."]'::jsonb,
    'Redija sua análise técnica estruturada no campo de entrega abaixo (cobrindo as 5 etapas e o desafio) e anexe ao menos 1 evidência real da coleta somente leitura (captura de tela PNG/JPG ou arquivo .txt/.md com a saída sanitizada — nunca inclua senhas, tokens ou dados corporativos confidenciais).',
    '["Captura de tela ou saída sanitizada (.txt/.md) da inspeção de processos pai-filho (PID/PPID)", "Captura ou saída sanitizada do contexto de privilégios (whoami /all ou id + /proc)", "Parecer técnico escrito respondendo ao desafio da estação WKSTN-FIN-014"]'::jsonb,
    45,
    'intermediate',
    true,
    true,
    1,
    'published',
    timezone('utc', now())
  )
  ON CONFLICT (user_id, slug) WHERE (archived_at IS NULL)
  DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    learning_objectives = EXCLUDED.learning_objectives,
    scenario = EXCLUDED.scenario,
    prerequisites_notes = EXCLUDED.prerequisites_notes,
    tools_required = EXCLUDED.tools_required,
    environment_notes = EXCLUDED.environment_notes,
    procedure_steps = EXCLUDED.procedure_steps,
    challenge_prompt = EXCLUDED.challenge_prompt,
    evaluation_criteria = EXCLUDED.evaluation_criteria,
    submission_instructions = EXCLUDED.submission_instructions,
    required_evidences = EXCLUDED.required_evidences,
    estimated_minutes = EXCLUDED.estimated_minutes,
    difficulty = EXCLUDED.difficulty,
    is_mandatory = EXCLUDED.is_mandatory,
    status = EXCLUDED.status,
    published_at = COALESCE(public.activities.published_at, EXCLUDED.published_at),
    updated_at = timezone('utc', now());

  -- ==========================================================================
  -- 2. PILOTO SO2.1 — Avaliação Teórica Objetiva (8 questões, 10 pontos, mín. 70%)
  -- ==========================================================================
  INSERT INTO public.assessments (
    user_id, topic_id, slug, title, description, instructions,
    passing_score_percent, estimated_minutes, is_mandatory, status, published_at
  ) VALUES (
    v_user_id,
    v_so21_id,
    'prova-so21-arquitetura-so-processos-permissoes',
    'Avaliação Oficial SO2.1 — Arquitetura de SO, Processos, Memória e Permissões',
    'Verificação objetiva de domínio sobre separação User/Kernel Mode, ancestralidade de processos, memória virtual, /proc, Access Tokens, Linux Capabilities e interpretação de telemetria Event ID 4688.',
    'Leia cada cenário com atenção antes de selecionar sua resposta. A avaliação possui 8 questões (múltipla escolha e verdadeiro/falso) totalizando 10 pontos, com nota mínima de aprovação de 70%. O gabarito e as explicações técnicas são exibidos exclusivamente após o envio final.',
    70,
    20,
    true,
    'published',
    timezone('utc', now())
  )
  ON CONFLICT (user_id, slug) WHERE (archived_at IS NULL)
  DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    instructions = EXCLUDED.instructions,
    passing_score_percent = EXCLUDED.passing_score_percent,
    estimated_minutes = EXCLUDED.estimated_minutes,
    is_mandatory = EXCLUDED.is_mandatory,
    status = EXCLUDED.status,
    published_at = COALESCE(public.assessments.published_at, EXCLUDED.published_at),
    updated_at = timezone('utc', now())
  RETURNING id INTO v_so21_assessment_id;

  -- Inserir questões de SO2.1 apenas se ainda não existirem (preserva integridade de tentativas futuras)
  IF NOT EXISTS (SELECT 1 FROM public.questions WHERE assessment_id = v_so21_assessment_id AND archived_at IS NULL) THEN
    -- Q1 (MC, beginner, 1pt)
    INSERT INTO public.questions (user_id, assessment_id, question_type, prompt, explanation, difficulty, points, sort_order)
    VALUES (
      v_user_id, v_so21_assessment_id, 'multiple_choice',
      'Por que o carregamento inesperado de um driver de kernel desconhecido recebe prioridade muito maior no SOC do que a falha isolada de um aplicativo em User Mode?',
      'No User Mode (Ring 3), cada processo opera em espaço de endereçamento virtual isolado e precisa passar por syscalls mediadas pelo kernel. No Kernel Mode (Ring 0), o código compartilha o espaço de memória do núcleo com acesso irrestrito ao hardware — podendo causar BSoD/Kernel Panic, ocultar processos ou desabilitar callbacks de telemetria de EDR (como em ataques BYOVD).',
      'beginner', 1, 1
    ) RETURNING id INTO v_q_id;
    INSERT INTO public.question_options (user_id, question_id, label, option_text, is_correct, sort_order) VALUES
      (v_user_id, v_q_id, 'A', 'Porque aplicativos em User Mode não geram nenhum tipo de log de segurança.', false, 1),
      (v_user_id, v_q_id, 'B', 'Porque código em Kernel Mode (Ring 0) compartilha memória do núcleo com acesso irrestrito ao hardware e pode adulterar telemetria defensiva.', true, 2),
      (v_user_id, v_q_id, 'C', 'Porque drivers de kernel não utilizam memória virtual e executam exclusivamente na placa de rede.', false, 3),
      (v_user_id, v_q_id, 'D', 'Porque processos em User Mode possuem privilégio maior que o sistema operacional.', false, 4);

    -- Q2 (MC, beginner, 1pt)
    INSERT INTO public.questions (user_id, assessment_id, question_type, prompt, explanation, difficulty, points, sort_order)
    VALUES (
      v_user_id, v_so21_assessment_id, 'multiple_choice',
      'Durante uma triagem Windows, qual combinação representa forte indício de Masquerading (MITRE ATT&CK T1036) envolvendo o nome svchost.exe?',
      'O svchost.exe legítimo executa a partir de C:\Windows\System32\svchost.exe e tem como processo pai o services.exe (normalmente com parâmetro -k). Uma instância executada a partir de C:\Users\Public\ com pai cmd.exe ou explorer.exe quebra o baseline esperado e caracteriza Masquerading (T1036).',
      'beginner', 1, 2
    ) RETURNING id INTO v_q_id;
    INSERT INTO public.question_options (user_id, question_id, label, option_text, is_correct, sort_order) VALUES
      (v_user_id, v_q_id, 'A', 'Múltiplas instâncias de C:\Windows\System32\svchost.exe iniciadas por services.exe com parâmetro -k.', false, 1),
      (v_user_id, v_q_id, 'B', 'Instância de svchost.exe iniciada a partir de C:\Users\Public\ tendo cmd.exe ou explorer.exe como processo pai.', true, 2),
      (v_user_id, v_q_id, 'C', 'Uma única instância de services.exe iniciada por wininit.exe durante o boot.', false, 3),
      (v_user_id, v_q_id, 'D', 'Processo notepad.exe iniciado por explorer.exe na sessão interativa do usuário.', false, 4);

    -- Q3 (MC, intermediate, 2pts)
    INSERT INTO public.questions (user_id, assessment_id, question_type, prompt, explanation, difficulty, points, sort_order)
    VALUES (
      v_user_id, v_so21_assessment_id, 'multiple_choice',
      'Em investigações de ataques em memória no Windows, qual combinação de conceitos e eventos Sysmon está diretamente associada a Process Injection (MITRE ATT&CK T1055)?',
      'Na técnica Process Injection (T1055), um processo aloca memória frequentemente com permissão RWX (PAGE_EXECUTE_READWRITE) em outro processo (VirtualAllocEx), grava shellcode (WriteProcessMemory) e dispara execução via thread remota (CreateRemoteThread), gerando eventos de altíssimo sinal como Sysmon Event ID 8 (CreateRemoteThread) e Event ID 10 (ProcessAccess).',
      'intermediate', 2, 3
    ) RETURNING id INTO v_q_id;
    INSERT INTO public.question_options (user_id, question_id, label, option_text, is_correct, sort_order) VALUES
      (v_user_id, v_q_id, 'A', 'Páginas somente leitura (PAGE_READONLY) e bloqueio de contas de usuário no Active Directory.', false, 1),
      (v_user_id, v_q_id, 'B', 'Alocação de páginas RWX em processo alvo e execução via thread remota, monitoráveis por Sysmon Event IDs 8 e 10.', true, 2),
      (v_user_id, v_q_id, 'C', 'Exclusão de arquivos em C:\Windows\Temp acompanhada apenas de alteração de fuso horário NTP.', false, 3),
      (v_user_id, v_q_id, 'D', 'Criação de partição GPT na inicialização UEFI antes do carregamento do kernel.', false, 4);

    -- Q4 (MC, intermediate, 1pt)
    INSERT INTO public.questions (user_id, assessment_id, question_type, prompt, explanation, difficulty, points, sort_order)
    VALUES (
      v_user_id, v_so21_assessment_id, 'multiple_choice',
      'Em um servidor Linux investigado, o comando ls -la /proc/4812/exe retorna o link apontando para /tmp/update (deleted). O que essa evidência indica ao analista?',
      'O pseudo-sistema /proc (proc(5)) expõe estruturas vivas do kernel. Quando /proc/<PID>/exe exibe (deleted), significa que o arquivo executável original foi apagado do disco após o início, mas o binário permanece ativo em memória RAM — técnica frequente para dificultar coleta em disco e evasão básica.',
      'intermediate', 1, 4
    ) RETURNING id INTO v_q_id;
    INSERT INTO public.question_options (user_id, question_id, label, option_text, is_correct, sort_order) VALUES
      (v_user_id, v_q_id, 'A', 'Que o processo 4812 já foi encerrado pelo kernel e o registro é apenas histórico antigo.', false, 1),
      (v_user_id, v_q_id, 'B', 'Que o arquivo executável foi removido do disco após iniciar, mas o processo continua executando em memória RAM.', true, 2),
      (v_user_id, v_q_id, 'C', 'Que o binário está protegido por assinatura digital oficial do Debian.', false, 3),
      (v_user_id, v_q_id, 'D', 'Que o diretório /tmp está montado em modo somente leitura.', false, 4);

    -- Q5 (TF, intermediate, 1pt)
    INSERT INTO public.questions (user_id, assessment_id, question_type, prompt, explanation, difficulty, points, sort_order)
    VALUES (
      v_user_id, v_so21_assessment_id, 'true_false',
      'Verdadeiro ou Falso: No Windows com UAC ativo, quando um evento 4688 registra TokenElevationType %%1938 (Tipo 3) e MandatoryLabel S-1-16-8192 (Medium Mandatory Level), o processo iniciou com privilégios administrativos já elevados em nível High.',
      'Falso. Sob o User Account Control (UAC), TokenElevationType %%1938 (Tipo 3 — Limited) combinado com S-1-16-8192 indica integridade Medium (token filtrado/limitado). Processos elevados via UAC apresentam TokenElevationType %%1937 (Tipo 2 — Full/Elevated) e integridade High (S-1-16-12288).',
      'intermediate', 1, 5
    ) RETURNING id INTO v_q_id;
    INSERT INTO public.question_options (user_id, question_id, label, option_text, is_correct, sort_order) VALUES
      (v_user_id, v_q_id, 'V', 'Verdadeiro', false, 1),
      (v_user_id, v_q_id, 'F', 'Falso', true, 2);

    -- Q6 (MC, advanced, 2pts)
    INSERT INTO public.questions (user_id, assessment_id, question_type, prompt, explanation, difficulty, points, sort_order)
    VALUES (
      v_user_id, v_so21_assessment_id, 'multiple_choice',
      'Em um Windows Security Event ID 4688 na estação financeira WKSTN-FIN-014, observa-se WINWORD.EXE criando powershell.exe -NoP -W Hidden -Enc ... em integridade Medium, seguido por Sysmon ID 10 tentando acessar lsass.exe. Qual é a conduta técnica correta do Analista SOC N1?',
      'A cadeia WINWORD.EXE -> powershell.exe oculto/codificado em Base64 (T1059.001) somada à tentativa de acesso ao lsass.exe (T1003.001) confirma atividade maliciosa ativa (True Positive). Mesmo rodando em integridade Medium no primeiro instante, o endpoint já executou código malicioso sob a conta do usuário — exigindo correlação de rede/arquivos/DNS, documentação em UTC e escalonamento imediato para SOC N2/IR conforme playbook.',
      'advanced', 2, 6
    ) RETURNING id INTO v_q_id;
    INSERT INTO public.question_options (user_id, question_id, label, option_text, is_correct, sort_order) VALUES
      (v_user_id, v_q_id, 'A', 'Encerrar como Falso Positivo, pois powershell.exe está em System32 e possui assinatura legítima da Microsoft.', false, 1),
      (v_user_id, v_q_id, 'B', 'Aguardar 24 horas para verificar se o usuário relata lentidão antes de abrir ticket.', false, 2),
      (v_user_id, v_q_id, 'C', 'Classificar como True Positive, correlacionar eventos de arquivo/rede/DNS do PID em UTC e escalar imediatamente para SOC N2/IR com linha do tempo e evidências.', true, 3),
      (v_user_id, v_q_id, 'D', 'Excluir os logs do Event ID 4688 para reduzir o volume de ingestão no SIEM.', false, 4);

    -- Q7 (TF, intermediate, 1pt)
    INSERT INTO public.questions (user_id, assessment_id, question_type, prompt, explanation, difficulty, points, sort_order)
    VALUES (
      v_user_id, v_so21_assessment_id, 'true_false',
      'Verdadeiro ou Falso: Todo evento Sysmon Event ID 10 (ProcessAccess) direcionado ao lsass.exe deve ser classificado automaticamente como ataque de Credential Dumping sem necessidade de verificar SourceImage ou GrantedAccess.',
      'Falso. Processos legítimos do próprio Windows, agentes de EDR e soluções antivírus consultam periodicamente o lsass.exe com máscaras de acesso restritas (como 0x1000 — PROCESS_QUERY_LIMITED_INFORMATION). O analista deve sempre avaliar SourceImage, assinatura digital, cadeia pai-filho e a máscara GrantedAccess.',
      'intermediate', 1, 7
    ) RETURNING id INTO v_q_id;
    INSERT INTO public.question_options (user_id, question_id, label, option_text, is_correct, sort_order) VALUES
      (v_user_id, v_q_id, 'V', 'Verdadeiro', false, 1),
      (v_user_id, v_q_id, 'F', 'Falso', true, 2);

    -- Q8 (MC, intermediate, 1pt)
    INSERT INTO public.questions (user_id, assessment_id, question_type, prompt, explanation, difficulty, points, sort_order)
    VALUES (
      v_user_id, v_so21_assessment_id, 'multiple_choice',
      'No Linux, ao auditar privilégios granulares com getcap, por que encontrar a capability CAP_SETUID atribuída a um interpretador como /usr/bin/python3 representa risco crítico?',
      'Linux Capabilities (capabilities(7)) dividem os poderes de root em unidades específicas. CAP_SETUID autoriza um processo a alterar livremente seu UID efetivo — permitindo que qualquer usuário comum invoque o interpretador Python e mude seu UID para 0 (root) sem precisar de sudo.',
      'intermediate', 1, 8
    ) RETURNING id INTO v_q_id;
    INSERT INTO public.question_options (user_id, question_id, label, option_text, is_correct, sort_order) VALUES
      (v_user_id, v_q_id, 'A', 'Porque permite que o processo altere seu UID efetivo para 0 (root), viabilizando escalação direta de privilégios sem sudo.', true, 1),
      (v_user_id, v_q_id, 'B', 'Porque impede o Python de abrir arquivos em /tmp.', false, 2),
      (v_user_id, v_q_id, 'C', 'Porque substitui o sistema de arquivos NTFS pelo VFS.', false, 3),
      (v_user_id, v_q_id, 'D', 'Porque desabilita automaticamente o protocolo SSH na porta 22.', false, 4);
  END IF;

  -- ==========================================================================
  -- 3. PILOTO F1.1 — Atividade Prática (Entrada Imediatamente Disponível)
  -- ==========================================================================
  INSERT INTO public.activities (
    user_id, topic_id, slug, title, description, learning_objectives,
    scenario, prerequisites_notes, tools_required, environment_notes,
    procedure_steps, challenge_prompt, evaluation_criteria,
    submission_instructions, required_evidences, estimated_minutes,
    difficulty, is_mandatory, allow_resubmission, sort_order, status, published_at
  ) VALUES (
    v_user_id,
    v_f11_id,
    'lab-f11-auditoria-hardware-uefi-higienizacao',
    'Laboratório Prático F1.1 — Auditoria de Hardware, UEFI/Secure Boot, TPM e Plano NIST SP 800-88 Rev. 2',
    'Coleta segura (somente leitura) do inventário real de CPU, memória, armazenamento, firmware UEFI, Secure Boot e TPM 2.0, acompanhada de recomendação técnica de higienização de SSD corporativo baseada na NIST SP 800-88 Rev. 2 (2025).',
    '["Coletar e interpretar dados reais de arquitetura da CPU, memória RAM e mídia de armazenamento sem alterar configurações do sistema.", "Verificar o modo de firmware (UEFI vs. BIOS legado), o estado do Secure Boot e a presença/versão do módulo TPM.", "Diferenciar as categorias Clear, Purge e Destroy e a distinção entre Verification e Validation na NIST SP 800-88 Rev. 2 (2025).", "Documentar evidências técnicas de forma sanitizada, sem expor números de série sensíveis ou credenciais."]'::jsonb,
    'Você está atuando no apoio de infraestrutura e segurança de uma empresa que precisa padronizar o inventário de estações corporativas e definir o descarte seguro de 12 notebooks com SSDs NVMe que conteriam relatórios financeiros e logs de auditoria. Antes de recomendar controles, você deve inspecionar uma máquina real (ou VM) usando comandos somente leitura para validar como CPU, RAM, NVMe, UEFI, Secure Boot e TPM são reportados pelo sistema operacional.',
    '["Concluir o estudo das 10 lições modulares de F1.1.", "Ter acesso a um terminal PowerShell (Windows) ou Bash (Linux) sem necessidade de alterar configurações de firmware."]'::jsonb,
    '["Windows PowerShell (Get-CimInstance, Confirm-SecureBootUEFI, Get-Tpm) ou Linux Bash (lscpu, free -h, lsblk, mokutil --sb-state)", "Editor de texto para estruturar o relatório técnico"]'::jsonb,
    'Ambiente externo local (seu próprio computador ou VM de estudo). Todos os comandos são estritamente somente leitura; não altere chaves UEFI, partições nem execute comandos de wipe/formatação em nenhum disco real.',
    '["Etapa 1 — CPU e Memória: execute Get-CimInstance Win32_Processor e Win32_PhysicalMemory (Windows) OU lscpu e free -h (Linux) e registre arquitetura, núcleos físicos/lógicos e capacidade de RAM.", "Etapa 2 — Armazenamento: execute Get-PhysicalDisk | Select-Object FriendlyName, MediaType, BusType (Windows) OU lsblk -d -o NAME,ROTA,TRAN,MODEL (Linux) para identificar se o disco é HDD, SSD SATA ou NVMe.", "Etapa 3 — Firmware, Secure Boot e TPM: execute Confirm-SecureBootUEFI e Get-Tpm (Windows, se disponível) OU teste [ -d /sys/firmware/efi ] e mokutil --sb-state (Linux).", "Etapa 4 — Análise de segurança de boot: explique como UEFI + Secure Boot (PK/KEK/db/dbx) + TPM 2.0 reduzem o risco de persistência em firmware (MITRE ATT&CK T1542).", "Etapa 5 — Plano NIST SP 800-88 Rev. 2 (2025): para os 12 SSDs NVMe que serão devolvidos ao fornecedor de locação, justifique por que formatação rápida e degaussing são inadequados e especifique o método correto (Clear, Purge via firmware/Cryptographic Erase ou Destroy) e como aplicar Verification vs. Validation."]'::jsonb,
    'O setor de compras sugeriu economizar tempo rodando apenas uma "formatação rápida" seguida de passar um ímã industrial (degaussing) nos 12 SSDs NVMe antes da devolução. Explique tecnicamente por que ambas as medidas falham em SSDs NAND (citando wear leveling / over-provisioning e a natureza não magnética da memória Flash) e apresente o procedimento adequado segundo a NIST SP 800-88 Rev. 2 (2025).',
    '["Coletou e apresentou saída sanitizada dos dados reais de CPU, RAM e tipo de barramento/mídia de armazenamento.", "Verificou e interpretou corretamente o estado de UEFI, Secure Boot e TPM no ambiente inspecionado.", "Refutou tecnicamente a formatação rápida e o degaussing em SSDs NVMe citando wear leveling e tecnologia Flash NAND.", "Especificou corretamente Purge (comando sanitizador nativo/IEEE 2883 ou Cryptographic Erase) ou Destroy conforme a NIST SP 800-88 Rev. 2, diferenciando Verification de Validation."]'::jsonb,
    'Preencha seu relatório técnico abaixo respondendo às 5 etapas e ao desafio de higienização e anexe ao menos 1 evidência da coleta somente leitura (print PNG/JPG ou saída sanitizada .txt/.md ocultando números de série ou dados pessoais).',
    '["Captura de tela ou saída sanitizada (.txt/.md) da coleta de CPU, RAM e tipo de disco", "Evidência da verificação de UEFI / Secure Boot / TPM (ou justificativa técnica se executado em VM sem vTPM)", "Recomendação estruturada de higienização de SSDs NVMe baseada na NIST SP 800-88 Rev. 2 (2025)"]'::jsonb,
    40,
    'beginner',
    true,
    true,
    1,
    'published',
    timezone('utc', now())
  )
  ON CONFLICT (user_id, slug) WHERE (archived_at IS NULL)
  DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    learning_objectives = EXCLUDED.learning_objectives,
    scenario = EXCLUDED.scenario,
    prerequisites_notes = EXCLUDED.prerequisites_notes,
    tools_required = EXCLUDED.tools_required,
    environment_notes = EXCLUDED.environment_notes,
    procedure_steps = EXCLUDED.procedure_steps,
    challenge_prompt = EXCLUDED.challenge_prompt,
    evaluation_criteria = EXCLUDED.evaluation_criteria,
    submission_instructions = EXCLUDED.submission_instructions,
    required_evidences = EXCLUDED.required_evidences,
    estimated_minutes = EXCLUDED.estimated_minutes,
    difficulty = EXCLUDED.difficulty,
    is_mandatory = EXCLUDED.is_mandatory,
    status = EXCLUDED.status,
    published_at = COALESCE(public.activities.published_at, EXCLUDED.published_at),
    updated_at = timezone('utc', now());

  -- ==========================================================================
  -- 4. PILOTO F1.1 — Avaliação Teórica Objetiva (8 questões, 10 pontos, mín. 70%)
  -- ==========================================================================
  INSERT INTO public.assessments (
    user_id, topic_id, slug, title, description, instructions,
    passing_score_percent, estimated_minutes, is_mandatory, status, published_at
  ) VALUES (
    v_user_id,
    v_f11_id,
    'prova-f11-hardware-arquitetura-inicializacao',
    'Avaliação Oficial F1.1 — Hardware, Arquitetura de Computadores e Fluxo de Inicialização',
    'Verificação objetiva sobre modelos Von Neumann/Harvard, CPU e ciclo de instrução, hierarquia de memória, CPUs específicas, remanescência/higienização (NIST SP 800-88 Rev. 2) e cadeia de boot segura UEFI/Secure Boot/TPM.',
    'Responda às 8 questões (múltipla escolha e verdadeiro/falso) totalizando 10 pontos. A nota mínima para aprovação é 70%. Ao finalizar o envio, o servidor corrige automaticamente a prova, exibe explicações detalhadas e atualiza o progresso no Roadmap.',
    70,
    20,
    true,
    'published',
    timezone('utc', now())
  )
  ON CONFLICT (user_id, slug) WHERE (archived_at IS NULL)
  DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    instructions = EXCLUDED.instructions,
    passing_score_percent = EXCLUDED.passing_score_percent,
    estimated_minutes = EXCLUDED.estimated_minutes,
    is_mandatory = EXCLUDED.is_mandatory,
    status = EXCLUDED.status,
    published_at = COALESCE(public.assessments.published_at, EXCLUDED.published_at),
    updated_at = timezone('utc', now())
  RETURNING id INTO v_f11_assessment_id;

  IF NOT EXISTS (SELECT 1 FROM public.questions WHERE assessment_id = v_f11_assessment_id AND archived_at IS NULL) THEN
    -- Q1 (MC, beginner, 1pt)
    INSERT INTO public.questions (user_id, assessment_id, question_type, prompt, explanation, difficulty, points, sort_order)
    VALUES (
      v_user_id, v_f11_assessment_id, 'multiple_choice',
      'Qual é a principal característica estrutural da arquitetura Von Neumann em comparação ao modelo Harvard clássico?',
      'Na arquitetura Von Neumann, instruções de programa e dados compartilham o mesmo espaço de memória e o mesmo barramento de acesso (o que origina o chamado gargalo de Von Neumann e explica por que controles como DEP/NX são essenciais para impedir execução de dados como código). No modelo Harvard clássico, há memórias e barramentos fisicamente separados para instruções e dados.',
      'beginner', 1, 1
    ) RETURNING id INTO v_q_id;
    INSERT INTO public.question_options (user_id, question_id, label, option_text, is_correct, sort_order) VALUES
      (v_user_id, v_q_id, 'A', 'Instruções e dados compartilham a mesma memória principal e o mesmo barramento de comunicação com a CPU.', true, 1),
      (v_user_id, v_q_id, 'B', 'Instruções ficam armazenadas exclusivamente no HDD enquanto dados ficam apenas no TPM.', false, 2),
      (v_user_id, v_q_id, 'C', 'O modelo Von Neumann não utiliza registradores nem Unidade Lógica e Aritmética.', false, 3),
      (v_user_id, v_q_id, 'D', 'O modelo Harvard é usado exclusivamente em servidores x86-64 corporativos sem cache.', false, 4);

    -- Q2 (MC, beginner, 1pt)
    INSERT INTO public.questions (user_id, assessment_id, question_type, prompt, explanation, difficulty, points, sort_order)
    VALUES (
      v_user_id, v_f11_assessment_id, 'multiple_choice',
      'No ciclo clássico de instrução da CPU (Fetch -> Decode -> Execute -> Writeback), qual é a função específica da Unidade de Controle (UC) e da ULA (ALU)?',
      'A Unidade de Controle (UC) busca a instrução apontada pelo Program Counter, decodifica o opcode e coordena os sinais de controle entre memória, registradores e barramentos. A ULA (Unidade Lógica e Aritmética) executa efetivamente cálculos aritméticos e operações lógicas (AND, OR, XOR, comparações).',
      'beginner', 1, 2
    ) RETURNING id INTO v_q_id;
    INSERT INTO public.question_options (user_id, question_id, label, option_text, is_correct, sort_order) VALUES
      (v_user_id, v_q_id, 'A', 'A ULA gerencia a bateria CMOS e a UC armazena arquivos persistentes do usuário.', false, 1),
      (v_user_id, v_q_id, 'B', 'A UC coordena busca, decodificação e sinais de controle; a ULA realiza operações aritméticas e lógicas sobre os operandos.', true, 2),
      (v_user_id, v_q_id, 'C', 'Apenas a ULA acessa a rede PCIe, enquanto a UC substitui a memória RAM.', false, 3),
      (v_user_id, v_q_id, 'D', 'Ambas funcionam apenas durante o POST e ficam inativas após o boot do SO.', false, 4);

    -- Q3 (TF, beginner, 1pt)
    INSERT INTO public.questions (user_id, assessment_id, question_type, prompt, explanation, difficulty, points, sort_order)
    VALUES (
      v_user_id, v_f11_assessment_id, 'true_false',
      'Verdadeiro ou Falso: Na hierarquia de memória, os registradores e a cache L1 (SRAM) são mais rápidos e menores do que a memória RAM principal (DRAM), e tanto a cache quanto a RAM são voláteis — perdendo seu conteúdo quando a energia é cortada.',
      'Verdadeiro. Quanto mais próxima da CPU (Registradores -> Cache L1/L2/L3 SRAM -> RAM DRAM -> SSD NVMe), menor é a latência e menor a capacidade; registradores, caches e RAM são voláteis, motivo pelo qual artefatos voláteis (credenciais e processos fileless) exigem coleta em memória antes de desligar um host comprometido.',
      'beginner', 1, 3
    ) RETURNING id INTO v_q_id;
    INSERT INTO public.question_options (user_id, question_id, label, option_text, is_correct, sort_order) VALUES
      (v_user_id, v_q_id, 'V', 'Verdadeiro', true, 1),
      (v_user_id, v_q_id, 'F', 'Falso', false, 2);

    -- Q4 (MC, intermediate, 1pt)
    INSERT INTO public.questions (user_id, assessment_id, question_type, prompt, explanation, difficulty, points, sort_order)
    VALUES (
      v_user_id, v_f11_assessment_id, 'multiple_choice',
      'Por que GPUs e ASICs conseguem testar bilhões de combinações de hashes de senha por segundo muito mais rápido do que uma CPU x86-64 de propósito geral?',
      'CPUs de propósito geral otimizam baixa latência para fluxos complexos e ramificados com poucos núcleos sofisticados. GPUs reúnem milhares de núcleos menores dedicados a paralelismo massivo (SIMD), e ASICs implementam algoritmos específicos diretamente em silício — acelerando drasticamente tarefas paralelas repetitivas como força bruta offline de hashes fracos.',
      'intermediate', 1, 4
    ) RETURNING id INTO v_q_id;
    INSERT INTO public.question_options (user_id, question_id, label, option_text, is_correct, sort_order) VALUES
      (v_user_id, v_q_id, 'A', 'Porque GPUs executam diretamente sobre a memória ROM UEFI sem passar por barramentos.', false, 1),
      (v_user_id, v_q_id, 'B', 'Porque GPUs possuem milhares de núcleos otimizados para paralelismo massivo e ASICs gravam a lógica específica diretamente no circuito.', true, 2),
      (v_user_id, v_q_id, 'C', 'Porque CPUs x86-64 não suportam operações lógicas como XOR ou deslocamento de bits.', false, 3),
      (v_user_id, v_q_id, 'D', 'Porque GPUs substituem a necessidade de algoritmos de hashing criptográfico.', false, 4);

    -- Q5 (TF, intermediate, 1pt)
    INSERT INTO public.questions (user_id, assessment_id, question_type, prompt, explanation, difficulty, points, sort_order)
    VALUES (
      v_user_id, v_f11_assessment_id, 'true_false',
      'Verdadeiro ou Falso: Passar um desmagnetizador industrial (degaussing) ou realizar uma formatação rápida no sistema operacional é um método confiável de Purge para eliminar dados residuais em SSDs NVMe.',
      'Falso. Formatação rápida remove apenas ponteiros lógicos do sistema de arquivos, mantendo os bytes recuperáveis (remanescência). Além disso, SSDs utilizam células elétricas Flash NAND com wear leveling e blocos ocultos de over-provisioning — não mídia magnética — tornando o degaussing completamente ineficaz em SSDs.',
      'intermediate', 1, 5
    ) RETURNING id INTO v_q_id;
    INSERT INTO public.question_options (user_id, question_id, label, option_text, is_correct, sort_order) VALUES
      (v_user_id, v_q_id, 'V', 'Verdadeiro', false, 1),
      (v_user_id, v_q_id, 'F', 'Falso', true, 2);

    -- Q6 (MC, advanced, 2pts)
    INSERT INTO public.questions (user_id, assessment_id, question_type, prompt, explanation, difficulty, points, sort_order)
    VALUES (
      v_user_id, v_f11_assessment_id, 'multiple_choice',
      'Segundo a NIST SP 800-88 Rev. 2 (2025 — Guidelines for Media Sanitization), qual afirmação descreve corretamente o tratamento seguro de SSDs reutilizáveis e o papel de Verification vs. Validation?',
      'A NIST SP 800-88 Rev. 2 (2025) diferencia Clear (proteção lógica básica), Purge (torna recuperação inviável mesmo em laboratório, via comandos nativos de firmware/IEEE 2883 ou Cryptographic Erase quando a mídia foi criptografada adequadamente) e Destroy (destruição física). Além disso, distingue Verification (confirmar que o processo de higienização foi concluído em cada mídia) de Validation (comprovar tecnicamente que o método/ferramenta realmente alcança o efeito esperado).',
      'advanced', 2, 6
    ) RETURNING id INTO v_q_id;
    INSERT INTO public.question_options (user_id, question_id, label, option_text, is_correct, sort_order) VALUES
      (v_user_id, v_q_id, 'A', 'Apenas esvaziar a Lixeira equivale ao nível Purge na NIST SP 800-88 Rev. 2.', false, 1),
      (v_user_id, v_q_id, 'B', 'Para SSDs reutilizáveis com dados sensíveis, recomenda-se Purge via comandos nativos de firmware/IEEE 2883 ou Cryptographic Erase; Verification confirma a execução por mídia e Validation comprova a eficácia do método.', true, 2),
      (v_user_id, v_q_id, 'C', 'A NIST SP 800-88 Rev. 2 proíbe Cryptographic Erase e exige exclusivamente degaussing em SSDs NVMe.', false, 3),
      (v_user_id, v_q_id, 'D', 'Verification e Validation são sinônimos usados apenas para backups em nuvem.', false, 4);

    -- Q7 (MC, intermediate, 1pt)
    INSERT INTO public.questions (user_id, assessment_id, question_type, prompt, explanation, difficulty, points, sort_order)
    VALUES (
      v_user_id, v_f11_assessment_id, 'multiple_choice',
      'Qual sequência descreve corretamente a ordem do fluxo de inicialização em um servidor moderno com firmware UEFI e particionamento GPT?',
      'Em plataformas modernas, ao energizar a placa-mãe, o firmware UEFI (armazenado na memória SPI Flash) inicializa o hardware e executa o POST, localiza a EFI System Partition (ESP) no disco GPT, valida e carrega o bootloader (ex.: bootmgfw.efi ou GRUB/shim) e só então entrega o controle ao kernel do sistema operacional.',
      'intermediate', 1, 7
    ) RETURNING id INTO v_q_id;
    INSERT INTO public.question_options (user_id, question_id, label, option_text, is_correct, sort_order) VALUES
      (v_user_id, v_q_id, 'A', 'Kernel do SO -> Bootloader -> POST -> Firmware UEFI -> Energia.', false, 1),
      (v_user_id, v_q_id, 'B', 'Energia -> Firmware UEFI e POST -> Partição ESP (GPT) e Bootloader -> Kernel do SO -> Serviços e Login.', true, 2),
      (v_user_id, v_q_id, 'C', 'Serviços de rede -> Login do usuário -> Firmware UEFI -> Memória Cache L1.', false, 3),
      (v_user_id, v_q_id, 'D', 'MBR 16-bit -> Kernel do SO -> Detecção de memória RAM -> POST.', false, 4);

    -- Q8 (MC, advanced, 2pts)
    INSERT INTO public.questions (user_id, assessment_id, question_type, prompt, explanation, difficulty, points, sort_order)
    VALUES (
      v_user_id, v_f11_assessment_id, 'multiple_choice',
      'Como o UEFI Secure Boot e o TPM 2.0 cooperam na defesa contra persistência pré-sistema operacional (como bootkits — MITRE ATT&CK T1542)?',
      'O UEFI Secure Boot valida criptograficamente as assinaturas do bootloader e drivers EFI usando as bases PK, KEK, db (permitidos) e dbx (revogados), impedindo a execução de código não assinado ou revogado. O TPM 2.0 complementa essa defesa com Measured Boot (gravando hashes da cadeia de boot em registradores PCR) e proteção de chaves de criptografia de disco (como BitLocker).',
      'advanced', 2, 8
    ) RETURNING id INTO v_q_id;
    INSERT INTO public.question_options (user_id, question_id, label, option_text, is_correct, sort_order) VALUES
      (v_user_id, v_q_id, 'A', 'Secure Boot valida assinaturas do bootloader contra db/dbx antes de executá-lo, enquanto o TPM 2.0 registra medições criptográficas (PCRs) da cadeia de boot e protege chaves.', true, 1),
      (v_user_id, v_q_id, 'B', 'Secure Boot substitui firewalls corporativos e o TPM 2.0 armazena arquivos de log do navegador.', false, 2),
      (v_user_id, v_q_id, 'C', 'Ambos desabilitam a memória virtual para acelerar jogos 3D.', false, 3),
      (v_user_id, v_q_id, 'D', 'O TPM 2.0 atua somente após o usuário fazer login no navegador web.', false, 4);
  END IF;

END $seed$;
