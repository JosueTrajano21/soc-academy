-- Migration 3: Seed modular lessons for F1.3 (7), F1.4 (7), SO2.1 (7),
-- remove residual ASCII diagrams from topic_contents (preserving literal Event ID 4688),
-- and execute the user-authorized reset of test learning progress on the primary roadmap.

DO $migration$
DECLARE
  v_user_id uuid;
  v_roadmap_id uuid;
  v_f13_id uuid;
  v_f14_id uuid;
  v_so21_id uuid;
  v_f11_id uuid;
BEGIN
  SELECT r.id, r.user_id
    INTO v_roadmap_id, v_user_id
  FROM public.roadmaps r
  WHERE r.slug = 'formacao-soc-n1-blue-team-junior'
    AND r.archived_at IS NULL
  LIMIT 1;

  IF v_roadmap_id IS NULL OR v_user_id IS NULL THEN
    RAISE EXCEPTION 'Primary roadmap formacao-soc-n1-blue-team-junior not found';
  END IF;

  SELECT id INTO v_f11_id FROM public.topics WHERE roadmap_id = v_roadmap_id AND code = 'F1.1' AND archived_at IS NULL;
  SELECT id INTO v_f13_id FROM public.topics WHERE roadmap_id = v_roadmap_id AND code = 'F1.3' AND archived_at IS NULL;
  SELECT id INTO v_f14_id FROM public.topics WHERE roadmap_id = v_roadmap_id AND code = 'F1.4' AND archived_at IS NULL;
  SELECT id INTO v_so21_id FROM public.topics WHERE roadmap_id = v_roadmap_id AND code = 'SO2.1' AND archived_at IS NULL;

  IF v_f11_id IS NULL OR v_f13_id IS NULL OR v_f14_id IS NULL OR v_so21_id IS NULL THEN
    RAISE EXCEPTION 'Required topics (F1.1, F1.3, F1.4, SO2.1) not found in primary roadmap';
  END IF;

  -- ==========================================================================
  -- 1. F1.3 — Software, Arquitetura de Aplicações e Gerenciamento de Pacotes (7 lições)
  -- ==========================================================================
  INSERT INTO public.topic_lessons (
    user_id, topic_id, slug, title, summary, objective, body_markdown,
    key_takeaways, estimated_minutes, sort_order, status, published_at
  ) VALUES
  (
    v_user_id, v_f13_id,
    'hardware-vs-software-e-camadas',
    'Hardware vs. software e as três camadas do software',
    'Diferença prática entre hardware e software e a divisão em firmware, software de sistema e software aplicativo.',
    'Diferenciar hardware, firmware, software de sistema e software aplicativo em ambientes corporativos e identificar o impacto de segurança de cada camada.',
    $md$
## Como instruções viram sistemas em produção

Se o hardware fornece a capacidade física de processar e armazenar bits (**F1.1** e **F1.2**), o **software** é o conjunto estruturado de instruções armazenadas como dados binários que dizem ao hardware exatamente o que fazer. Todo ambiente corporativo é formado por centenas de softwares interagindo entre si: sistemas operacionais, serviços de rede, bancos de dados, navegadores, agentes de monitoramento e aplicações web.

Para um futuro Analista SOC N1, entender **como softwares são estruturados, instalados, atualizados e executados** evita tratar alertas como caixas-pretas. Grande parte dos incidentes reais nasce nessa camada: bibliotecas desatualizadas, instaladores comprometidos, serviços com privilégios excessivos ou APIs web expostas sem controle adequado.

> [!IMPORTANT]
> **Princípio de arquitetura:** software nunca opera isolado. Toda aplicação depende de hardware, firmware, sistema operacional, bibliotecas/runtimes, permissões de execução e gestão contínua de atualizações para permanecer segura.

## As três camadas clássicas do software

Enquanto **hardware** representa os componentes físicos tangíveis (CPU, memória RAM, SSD, placa de rede), o **software** organiza-se em três camadas funcionais sobre o hardware:

![Pilha de camadas do software e modelos de execução de programas](/images/diagrams/f13-software-stack-execution.svg "Pilha de camadas (Hardware -> Firmware -> Sistema Operacional/Drivers -> Aplicativos) e modelos de execução — Diagrama técnico SOC Academy")

| Camada | Função principal | Exemplos reais | Superfície de risco típica |
| :--- | :--- | :--- | :--- |
| **Firmware** | Software gravado em memória não volátil dentro do hardware para inicializá-lo e expor controles básicos | UEFI da placa-mãe, firmware de roteadores, controladoras NVMe e switches | Persistência de baixo nível (bootkits), vulnerabilidades em equipamentos de borda sem patch |
| **Software de Sistema** | Gerencia os recursos físicos e oferece uma plataforma estável e isolada para outros programas executarem | Windows, Linux, macOS, drivers de dispositivo, utilitários de kernel | Drivers vulneráveis (BYOVD), escalação de privilégio local, desconfiguração de auditoria |
| **Software Aplicativo** | Resolve tarefas específicas de negócio, produtividade ou operação de TI/Segurança | Navegadores, suítes Office, SIEMs, servidores web (Nginx), bancos de dados (PostgreSQL) | Vulnerabilidades em bibliotecas, exposição de APIs, instalação de software não homologado (*Shadow IT*) |

## Relação direta com a atuação no SOC

Quando um alerta aponta comportamento anômalo em um servidor ou estação, o analista identifica primeiro **em qual camada o evento ocorreu**:

- Um erro em **aplicativo** (como uma requisição maliciosa ao Nginx ou macro no Word) exige análise de logs da aplicação e dos processos filhos criados.
- Uma alteração no **software de sistema** (como carregamento de um novo driver `.sys` ou módulo de kernel `.ko`) eleva imediatamente a severidade pela proximidade com o hardware e potencial de evasão de EDR.
- Uma falha crítica em **firmware** de roteador ou VPN corporativa costuma virar prioridade emergencial de mitigação e monitoramento de borda.
$md$,
    '["Hardware é a infraestrutura física; software são instruções binárias divididas em firmware, software de sistema e software aplicativo.","Cada camada opera com diferentes níveis de privilégio e diferentes superfícies de risco em incidentes.","Identificar em qual camada um evento nasceu orienta imediatamente a prioridade e os logs corretos da investigação SOC."]'::jsonb,
    7, 1, 'published', timezone('utc', now())
  ),
  (
    v_user_id, v_f13_id,
    'sistema-operacional-programas-processos-servicos',
    'Sistema operacional, programas, processos e serviços',
    'O papel mediador do sistema operacional e a distinção fundamental entre programa em disco, processo ativo e serviço/daemon em segundo plano.',
    'Entender o papel mediador do sistema operacional e distinguir claramente arquivo executável, processo ativo em memória e serviço ou daemon em segundo plano.',
    $md$
## O sistema operacional como mediador obrigatório

O **Sistema Operacional (SO)** atua como o grande mediador entre hardware e aplicativos. Um aplicativo comum não conversa diretamente com setores físicos do SSD nem decide sozinho quanto tempo fica na CPU. Em vez disso, o SO:

1. **Agenda o uso da CPU:** alterna rapidamente entre dezenas ou centenas de programas (*multitarefa preemptiva*), criando a sensação de execução simultânea.
2. **Isola a memória RAM:** impede que um aplicativo com bug (ou comprometido) leia ou corrompa diretamente os dados de outro aplicativo na memória.
3. **Controla acesso a arquivos, rede e dispositivos:** valida se a conta de usuário ou serviço realmente tem permissão antes de permitir leitura, gravação ou abertura de porta de rede.

## Programa, processo e serviço: três conceitos diferentes

Na rotina de TI e monitoramento de segurança, confundir esses três termos gera erros graves na leitura de alertas. Você aprofundará a mecânica interna em **SO2.1**, mas a base começa aqui:

| Conceito | Onde vive | Estado | Exemplos concretos |
| :--- | :--- | :--- | :--- |
| **Programa (Executável)** | Armazenado no disco (SSD/HDD) | Estático (passivo) | `/usr/sbin/nginx`, `C:\Windows\System32\notepad.exe` |
| **Processo** | Carregado na memória RAM | Ativo (possui PID, memória e permissões) | Uma instância em execução do navegador, do PowerShell ou do `python3` |
| **Serviço (Windows) / Daemon (Linux)** | Gerenciado em segundo plano pelo SO | Contínuo, sem interface interativa direta | `sshd` (SSH), `postgresql`, `WazuhSvc`, `WinDefend`, servidor DNS |

### Como serviços e daemons são gerenciados

- No **Windows**, serviços em segundo plano são iniciados e controlados pelo **Service Control Manager (`services.exe`)**, frequentemente agrupados em instâncias de `svchost.exe` ou executando seus próprios binários de serviço.
- No **Linux moderno**, daemons são gerenciados pelo **`systemd`** (PID `1`) através de arquivos de unidade (`.service`), controlados via `systemctl`.

> [!TIP]
> **Conexão com persistência em incidentes:** atacantes frequentemente tentam registrar um executável malicioso como **serviço do Windows** ou **serviço `systemd`** para garantir que o código volte a executar automaticamente toda vez que a máquina reiniciar. Conhecer o baseline de serviços legítimos do host é uma das habilidades mais úteis no SOC N1.

## Permissão herdada na execução

Quando um programa vira processo ou serviço, ele **herda o contexto de permissão da conta que o iniciou**:

- Um servidor web rodando com conta dedicada e restrita (ex.: `www-data` ou `IIS AppPool`) limita o dano caso uma vulnerabilidade web seja explorada.
- O mesmo servidor configurado indevidamente para rodar como `root` (Linux) ou `NT AUTHORITY\SYSTEM` (Windows) transforma qualquer falha da aplicação em comprometimento completo do servidor.
$md$,
    '["O sistema operacional media o acesso ao hardware, agenda a CPU, isola a memória RAM e impõe permissões.","Programa é o arquivo estático em disco; processo é a instância ativa em RAM; serviço/daemon é o processo contínuo gerenciado em segundo plano.","Todo processo herda os privilégios da conta que o iniciou — rodar serviços com menor privilégio reduz drasticamente o raio de impacto."]'::jsonb,
    9, 2, 'published', timezone('utc', now())
  ),
  (
    v_user_id, v_f13_id,
    'codigo-compilado-interpretado-e-runtimes',
    'Código compilado (PE/ELF), interpretado e runtimes gerenciados',
    'Comparação técnica entre binários nativos PE (.exe/.dll) e ELF, scripts interpretados (Python, Bash, PowerShell) e runtimes gerenciados (JVM, .NET, V8).',
    'Comparar binários nativos PE e ELF com scripts interpretados e runtimes gerenciados, identificando formatos executáveis, cabeçalhos e implicações defensivas.',
    $md$
## Do código-fonte às instruções que a CPU entende

Desenvolvedores escrevem **código-fonte** em linguagens legíveis por humanos (como C, C++, Rust, Go, Python, Java ou TypeScript). Contudo, a CPU executa apenas **código de máquina** da sua arquitetura (como `x86-64` ou `ARM64`). Para cruzar essa ponte, existem três modelos principais de execução:

![Modelos de execução de software: compilado nativo, interpretado e runtime gerenciado](/images/diagrams/f13-software-stack-execution.svg "Comparação entre compilação nativa (PE/ELF), interpretação direta (Python/PowerShell/Bash) e bytecode em runtime (JVM/.NET/V8) — Diagrama técnico SOC Academy")

### 1. Código Compilado (Binário Nativo)

Um **compilador** traduz o código-fonte antecipadamente para instruções nativas da CPU e da plataforma alvo, gerando um arquivo executável pronto para o sistema operacional carregar:

- **Windows — formato PE (*Portable Executable*):** usado em arquivos `.exe`, `.dll` e `.sys`, documentado oficialmente na referência *PE Format* da Microsoft. Começa pelos magic bytes **`4D 5A`** (`MZ`, vistos em **F1.2**) e carrega metadados de seções (`.text`, `.data`, `.rdata`) e flags de proteção modernas como **ASLR** (randomização de endereços na memória) e **DEP/NX** (impedir execução de código em páginas de dados).
- **Linux — formato ELF (*Executable and Linking Format*):** usado em binários e bibliotecas `.so`, documentado em `elf(5)`. Começa pelos magic bytes **`7F 45 4C 46`** (`\x7fELF`).

### 2. Código Interpretado (Scripts)

Um programa chamado **interpretador** lê o código-fonte (ou script) e executa as instruções em tempo real, linha a linha ou via compilação interna rápida. No cotidiano de TI e Blue Team, os interpretadores mais presentes são:

- **PowerShell** (`powershell.exe` / `pwsh`) no Windows;
- **Bash / sh** (`/bin/bash`, `/bin/sh`) no Linux;
- **Python** (`python3`), muito usado tanto em automação defensiva quanto em scripts ofensivos.

### 3. Modelo Híbrido com Runtime Gerenciado (Bytecode / JIT)

O código-fonte é compilado para um formato intermediário chamado **bytecode** (independente de CPU) e executado por um **runtime** (máquina virtual de linguagem) que compila trechos quentes em tempo real (**JIT — *Just-In-Time***) e gerencia memória automaticamente:

- **JVM** (Java, Kotlin);
- **.NET CLR** (C#, PowerShell moderno);
- **Motor V8** (Node.js e navegadores Chromium).

## Comparação prática para análise defensiva

| Modelo | Exemplos | Como aparece nos logs do endpoint | Ponto de atenção para o SOC |
| :--- | :--- | :--- | :--- |
| **Compilado (PE / ELF)** | `nginx`, `notepad.exe`, agentes Go/Rust/C | Processo exibe diretamente o caminho do binário compilado | Verificar assinatura digital (Authenticode), hash SHA-256 e diretório de origem |
| **Interpretado (Script)** | `python3`, `powershell.exe`, `bash` | Processo pai/filho mostra o **interpretador** + argumentos/script na linha de comando | Inspecionar `CommandLine` completa (ofuscação, Base64, scripts em `/tmp` ou `%TEMP%`) |
| **Runtime Gerenciado** | `java.exe`, `node`, `dotnet` | Processo mostra o executável do runtime carregando um `.jar`, `.dll` .NET ou `.js` | Um binário `java.exe` assinado e legítimo pode estar executando uma aplicação web vulnerável ou um `.jar` malicioso |

> [!WARNING]
> **Pegadinha clássica na triagem:** ver que `powershell.exe`, `python3` ou `java.exe` possuem assinatura digital legítima **não significa que a execução seja benigna**. O interpretador/runtime é legítimo, mas o comportamento depende do **script, bytecode ou argumento** que ele recebeu para executar.
$md$,
    '["Executáveis nativos seguem o formato PE (MZ) no Windows e ELF (7F 45 4C 46) no Linux, contendo seções e flags de segurança como ASLR e DEP.","Scripts interpretados (PowerShell, Bash, Python) e runtimes (JVM, .NET, V8) exigem inspeção da linha de comando e do código carregado, não apenas do binário hospedeiro.","O formato PE/ELF conecta diretamente a representação de bytes (F1.2) à arquitetura de processos do sistema operacional (SO2.1)."]'::jsonb,
    10, 3, 'published', timezone('utc', now())
  ),
  (
    v_user_id, v_f13_id,
    'bibliotecas-compartilhadas-dependencias-e-riscos',
    'Bibliotecas compartilhadas (DLL/.so), dependências e riscos',
    'Como funciona a vinculação dinâmica de bibliotecas (.dll e .so), seus benefícios de engenharia e os riscos de cadeia de suprimentos e DLL Search Order Hijacking.',
    'Explicar como aplicações reutilizam bibliotecas compartilhadas via vinculação dinâmica e identificar riscos de vulnerabilidades transitivas e DLL Hijacking.',
    $md$
## Por que softwares não reinventam a roda

Se cada programa instalado no computador precisasse implementar do zero criptografia TLS, compressão ZIP, leitura de JSON e comunicação com a rede, os binários seriam gigantescos e cada falha de segurança teria de ser corrigida individualmente em centenas de aplicativos.

A solução da engenharia de software é a **reutilização de código por bibliotecas**:

- **Vinculação estática (*Static Linking*):** o código da biblioteca é copiado para dentro do próprio executável no momento da compilação. O binário fica autossuficiente, porém maior — e se uma vulnerabilidade surgir na biblioteca, o executável inteiro precisa ser recompilado.
- **Vinculação dinâmica (*Dynamic Linking*):** o executável armazena apenas a referência às funções necessárias e carrega a biblioteca em tempo de execução a partir do sistema operacional.

## Bibliotecas compartilhadas no Windows e no Linux

| Sistema | Extensão / Nome | Diretórios padrão confiáveis | Onde consultar dependências |
| :--- | :--- | :--- | :--- |
| **Windows** | **`.dll`** (*Dynamic-Link Library*) | `C:\Windows\System32\`, pasta da própria aplicação | Process Explorer, Sysmon Event ID 7 (*Image Loaded*) |
| **Linux** | **`.so`** (*Shared Object*, ex.: `libssl.so.3`) | `/lib`, `/usr/lib`, `/usr/lib64` | Comando somente leitura `ldd <binario>` |

### Benefícios concretos

1. **Economia de disco e RAM:** quando vários programas usam `OpenSSL` ou `kernel32.dll`, o sistema operacional pode mapear o código somente leitura da biblioteca na RAM e compartilhá-lo entre processos.
2. **Correção centralizada:** atualizar uma biblioteca central vulnerável corrige simultaneamente todas as aplicações que dependem dela dinamicamente.

## Dois riscos reais que aparecem no cotidiano do SOC

### 1. Vulnerabilidades em dependências e cadeia de suprimentos (*Supply Chain*)

Aplicações modernas em Node.js (`npm`), Python (`pip`), Java (Maven) ou C/C++ importam dezenas ou centenas de pacotes de terceiros — que por sua vez dependem de outros pacotes (**dependências transitivas**). Casos emblemáticos como falhas críticas em bibliotecas de logging (ex.: Log4j) ou compressão/criptografia mostram que **uma vulnerabilidade em uma única dependência compartilhada pode expor sistemas inteiros**, mesmo quando o código principal da empresa está bem escrito.

### 2. *DLL Search Order Hijacking* (Windows)

Conforme a documentação oficial *Dynamic-Link Libraries* da Microsoft, quando um programa solicita uma DLL pelo nome sem especificar o caminho absoluto, o Windows percorre uma **ordem de busca** de diretórios (incluindo o diretório de onde a aplicação foi carregada). Se um atacante conseguir gravar uma **DLL maliciosa com o mesmo nome** em uma pasta pesquisada antes de `C:\Windows\System32`, um executável legítimo e assinado acaba carregando e executando o código malicioso dentro do seu próprio processo (técnica catalogada no MITRE ATT&CK como *Hijack Execution Flow*).

> [!IMPORTANT]
> **Erro comum de iniciante:** tentar clicar duas vezes para "abrir" uma `.dll` ou `.so` como se fosse um aplicativo independente. Bibliotecas compartilhadas exportam funções para serem carregadas por um **processo hospedeiro** (embora no Windows utilitários legítimos como `rundll32.exe` possam invocar funções específicas de uma DLL — algo muito abusado por atacantes e monitorado no SOC).
$md$,
    '["Bibliotecas compartilhadas (.dll no Windows e .so no Linux) permitem reutilização de código, economia de memória e correções centralizadas.","Dependências transitivas ampliam a superfície de risco: uma falha em uma biblioteca amplamente usada afeta todas as aplicações que a carregam.","Em Windows, a ordem de busca de DLLs pode ser abusada (DLL Search Order Hijacking) para executar código malicioso sob um processo legítimo."]'::jsonb,
    9, 4, 'published', timezone('utc', now())
  ),
  (
    v_user_id, v_f13_id,
    'arquiteturas-desktop-cliente-servidor-e-web',
    'Arquiteturas de aplicações: desktop, cliente-servidor e web multi-camadas',
    'Diferenças entre aplicações desktop, modelo cliente-servidor e arquitetura web multi-camadas (navegador, proxy reverso/WAF, API backend e banco de dados).',
    'Mapear onde cada componente de uma aplicação executa (desktop, cliente-servidor e web multi-camadas) e identificar os pontos estratégicos de geração de logs defensivos.',
    $md$
## Onde o código realmente roda em um ambiente corporativo

Em empresas reais, raramente um sistema executa inteiro dentro de um único computador. Saber **onde termina o cliente e onde começa o servidor** é essencial para investigar alertas de rede, ler logs HTTP/API e entender limites de confiança.

![Arquitetura web multi-camadas e fluxo seguro de gerenciadores de pacotes](/images/diagrams/f13-web-architecture-packages.svg "Arquitetura Web Multi-Camadas com pontos de telemetria (Proxy/WAF, API e Banco) e fluxo seguro de pacotes assinados — Diagrama técnico SOC Academy")

## Três modelos arquiteturais fundamentais

### 1. Aplicação Desktop (Execução Local)

O aplicativo inteiro roda na estação do usuário, acessando arquivos e recursos locais — exemplos clássicos são **Wireshark**, **Process Explorer**, editores de texto locais e clientes de análise forense. A telemetria relevante fica concentrada nos logs do próprio endpoint (criação de processos, acesso a arquivos e memória).

### 2. Arquitetura Cliente-Servidor

Um software **cliente** inicia conexões pela rede para um **servidor** central que processa requisições e devolve respostas:

- Um administrador usa um cliente **SSH** para conectar ao daemon `sshd` em um servidor Linux;
- Uma estação corporativa consulta um controlador de domínio (**Active Directory**) para autenticação;
- Uma aplicação conecta a um servidor **PostgreSQL** via rede interna.

### 3. Aplicação Web Moderna (Multi-Camadas)

É a especialização mais comum da arquitetura cliente-servidor, construída sobre o protocolo **HTTP/HTTPS** (detalhado na documentação *An Overview of HTTP* da MDN Web Docs):

| Camada | Onde executa | Responsabilidade principal | Telemetria gerada para o SOC |
| :--- | :--- | :--- | :--- |
| **Cliente / Frontend** | Navegador do usuário (HTML, CSS, JavaScript) | Renderizar interface e enviar requisições HTTPS | Nenhum controle confiável de segurança — o cliente está fora do controle do servidor |
| **Proxy Reverso / WAF** | Borda da rede ou nuvem (ex.: Nginx, Cloudflare, WAF) | Encerrar TLS (HTTPS), balancear carga, bloquear padrões maliciosos e limitar taxa | Logs de acesso HTTP (IP de origem, método, URL, `User-Agent`, status `200`/`403`/`500`) e alertas WAF |
| **Backend / API** | Servidor de aplicação (Node.js, Python, Java, Go) | **Validar autenticação, autorização e regras de negócio** | Logs de login, falhas de permissão, erros de aplicação e auditoria de ações |
| **Camada de Dados** | Banco de dados (PostgreSQL) e cache/storage privados | Persistir dados com integridade e controle de acesso (ex.: RLS) | Logs de consultas lentas/anômalas, erros de autenticação no banco e auditoria |

> [!WARNING]
> **Regra de ouro de segurança web:** validação feita apenas no navegador (JavaScript) serve exclusivamente para conveniência de interface — qualquer usuário ou script pode enviar requisições HTTP diretamente à API ignorando o navegador. **Autenticação, autorização e validação de entrada precisam sempre ser impostas no servidor (Backend e Banco de Dados).**

## Por que o SOC precisa dessa visão em camadas

Quando um alerta de tentativa de ataque web (como *SQL Injection* ou força bruta em `/login`, estudados em **IR6.2** e **IR6.3**) chega ao SIEM:
- O **WAF/Proxy Reverso** mostra **quem** atacou, **qual URL** foi alvejada e se a requisição foi bloqueada (`403`) ou encaminhada;
- Os **logs da API/Backend** revelam se houve resposta anômala (`500`) ou login bem-sucedido (`200`);
- Os **logs do Banco/Endpoint** confirmam se o ataque gerou impacto real nos dados ou execução de comandos no servidor.
$md$,
    '["Aplicações corporativas dividem-se em desktop (local), cliente-servidor e web multi-camadas (Frontend -> Proxy/WAF -> API Backend -> Banco de Dados).","Cada camada gera telemetria complementar indispensável para confirmar se uma tentativa de ataque foi bloqueada na borda ou alcançou o backend.","Controles reais de autenticação e autorização nunca podem depender apenas do navegador: precisam ser impostos no servidor."]'::jsonb,
    10, 5, 'published', timezone('utc', now())
  ),
  (
    v_user_id, v_f13_id,
    'instaladores-gerenciadores-de-pacotes-e-integridade',
    'Instaladores, gerenciadores de pacotes (apt, dnf, winget) e integridade',
    'Por que gerenciadores de pacotes com repositórios assinados superam instaladores avulsos e como verificar autenticidade via GPG, Authenticode e SHA-256.',
    'Comparar instaladores manuais com gerenciadores de pacotes (apt, dnf, winget, npm, pip) e aplicar verificações de integridade e assinatura digital.',
    $md$
## O problema dos instaladores avulsos baixados da internet

Baixar manualmente um arquivo `.exe`, `.msi` ou `.deb` em sites variados cria quatro problemas sérios em ambientes corporativos e pessoais:

1. **Risco de *Malvertising*:** anúncios patrocinados maliciosos em buscadores frequentemente imitam páginas oficiais de ferramentas técnicas (como PuTTY, Wireshark, WinSCP ou 7-Zip) distribuindo instaladores trojanizados.
2. **Falta de inventário centralizado:** cada software é instalado e atualizado de um jeito diferente (ou nunca é atualizado).
3. **Conflito de dependências:** bibliotecas faltantes ou incompatíveis quebram outros programas.
4. **Dificuldade de auditoria:** não há histórico claro de quem instalou qual versão e de qual origem confiável.

## Como funcionam os gerenciadores de pacotes

**Gerenciadores de pacotes** automatizam descoberta, verificação criptográfica, resolução de dependências, instalação, atualização e remoção a partir de **repositórios oficiais**:

![Fluxo de instalação segura com repositórios assinados versus risco de instaladores avulsos](/images/diagrams/f13-web-architecture-packages.svg "Cadeia de confiança de gerenciadores de pacotes (repositório oficial -> validação GPG/SHA-256 -> resolução de dependências -> instalação auditável) — Diagrama técnico SOC Academy")

| Ecossistema | Gerenciadores principais | Mecanismos de confiança e segurança |
| :--- | :--- | :--- |
| **Linux (Debian / Ubuntu)** | `apt` / `dpkg` (`apt(8)`) | Metadados de repositório assinados com chaves **GPG** + verificação automática de hashes SHA-256 antes de descompactar |
| **Linux (RHEL / Fedora)** | `dnf` / `rpm` | Assinatura digital de pacotes RPM, histórico transacional reversível e canais oficiais de correções de segurança (*errata*) |
| **Windows** | `winget` (*Windows Package Manager*) | Catálogo oficial controlado por manifestos revisados e conferência obrigatória de **hash SHA-256** do instalador |
| **Ecossistemas de código** | `npm` (Node.js), `pip` (Python) | Arquivos de trava (*lockfiles* como `package-lock.json`) que fixam versões/hashes e comandos de auditoria (`npm audit`) |

## Três verificações práticas de integridade antes de confiar em um software

Mesmo quando é obrigatório usar um instalador oficial baixado diretamente do site do fabricante (por exemplo, um agente de monitoramento ou ferramenta forense), aplique sempre:

1. **Origem oficial verificada (HTTPS):** acesse diretamente o domínio oficial do fabricante ou repositório institucional — nunca links encurtados ou anúncios patrocinados.
2. **Assinatura digital do fabricante:**
   - No **Windows**, verifique a assinatura **Authenticode** (certificado válido e nome do editor oficial);
   - No **Linux**, valide assinaturas **GPG** ou use repositórios oficiais assinados.
3. **Conferência de checksum SHA-256:** calcule o hash local (`Get-FileHash` no PowerShell ou `sha256sum` no Linux) e compare byte a byte com o hash publicado oficialmente. Qualquer divergência de um único caractere hexadecimal indica corrupção ou adulteração do arquivo.

> [!TIP]
> **Conexão prática na própria SOC Academy:** este projeto utiliza `package-lock.json` e executa `npm audit` no pipeline de CI do GitHub Actions exatamente para garantir que todas as dependências instaladas correspondam aos hashes verificados e sem vulnerabilidades conhecidas de severidade alta ou crítica.
$md$,
    '["Instaladores avulsos de sites variados expõem usuários a malvertising, ausência de atualizações e falta de inventário.","Gerenciadores de pacotes (apt, dnf, winget, npm) validam assinaturas GPG ou hashes SHA-256, resolvem dependências e centralizam atualizações.","Antes de executar qualquer binário externo, confirme domínio oficial, assinatura digital (Authenticode/GPG) e hash SHA-256."]'::jsonb,
    10, 6, 'published', timezone('utc', now())
  ),
  (
    v_user_id, v_f13_id,
    'versionamento-cves-gestao-patches-e-auditoria',
    'Versionamento, CVEs, gestão de patches (NIST SP 800-40) e menor privilégio',
    'Versionamento semântico (SemVer), identificadores CVE, ciclo formal de gestão de patches segundo NIST SP 800-40 Rev. 4, combate ao Shadow IT e comandos seguros de auditoria.',
    'Interpretar versões SemVer e CVEs, aplicar o ciclo corporativo de gestão de patches (NIST SP 800-40 Rev. 4) e executar comandos somente leitura de auditoria de software e serviços.',
    $md$
## Versionamento semântico e identificadores CVE

A maioria dos softwares e bibliotecas adota o **Versionamento Semântico (`MAJOR.MINOR.PATCH`, por exemplo `2.4.1`)**:

- **`MAJOR` (`2`):** mudanças estruturais que podem alterar contratos ou quebrar compatibilidade com versões antigas;
- **`MINOR` (`4`):** adição de novos recursos mantendo compatibilidade dentro da mesma versão principal;
- **`PATCH` (`1`):** correções de defeitos e **correções de vulnerabilidades de segurança**.

Quando uma falha de segurança é descoberta publicamente em um software, biblioteca ou firmware, ela recebe um código padronizado **CVE (*Common Vulnerabilities and Exposures*)** — como `CVE-2024-3094` — acompanhado de uma métrica de gravidade (**CVSS**, estudada em **SG4.1**).

## Gestão de patches segundo o NIST SP 800-40 Rev. 4

Muitas pessoas imaginam gestão de patches como "clicar em atualizar tudo na sexta-feira à noite". O guia oficial **NIST SP 800-40 Rev. 4 (*Guide to Enterprise Patch Management Planning*)** mostra que, em ambientes profissionais, atualização é um processo contínuo de gestão de risco:

1. **Inventário atualizado:** você não consegue proteger nem atualizar softwares que desconhece — daí a importância de combater o ***Shadow IT*** (programas instalados sem homologação ou registro).
2. **Priorização orientada a risco:** vulnerabilidades com exploração ativa na internet em servidores expostos têm prioridade emergencial sobre falhas internas de baixo impacto.
3. **Teste controlado:** validar o patch em ambiente de homologação reduz o risco de indisponibilidade operacional.
4. **Implantação e verificação:** após aplicar o patch, confirmar via inventário/scanner que a versão vulnerável realmente foi substituída em todos os hosts.

## Auditoria prática de software e serviços (comandos somente leitura)

Os comandos abaixo realizam **exclusivamente consulta** e ilustram como inventariar softwares, conferir assinaturas e inspecionar serviços e bibliotecas:

### Windows (PowerShell)

```powershell
# 1. Lista aplicativos instalados reconhecidos pelo Windows Package Manager (WinGet) e versões disponíveis.
# Finalidade: inventariar software e identificar rapidamente versões desatualizadas.
winget list

# 2. Verifica a assinatura digital (Authenticode) de um binário do sistema.
# Finalidade: confirmar integridade e autenticidade do fabricante antes de confiar em um executável.
Get-AuthenticodeSignature "C:\Windows\System32\notepad.exe" |
  Select-Object Status, SignerCertificate

# 3. Lista serviços do Windows atualmente em execução.
# Finalidade: observar programas rodando continuamente em segundo plano (baseline).
Get-Service | Where-Object { $_.Status -eq "Running" } | Select-Object -First 15 Name, DisplayName
```

### Linux (Bash)

```bash
# 1. Lista pacotes instalados gerenciados pelo APT no Debian/Ubuntu (somente consulta).
# Finalidade: auditar inventário de software instalado via repositório oficial.
apt list --installed 2>/dev/null | head -n 15

# 2. Inspeciona as bibliotecas compartilhadas (.so) exigidas por um binário ELF.
# Finalidade: visualizar concretamente as dependências dinâmicas de um executável Linux.
ldd /bin/ls

# 3. Lista serviços (daemons) ativos gerenciados pelo systemd.
# Finalidade: conhecer quais serviços de sistema e rede estão rodando no host.
systemctl list-units --type=service --state=running --no-pager | head -n 20
```

## Erros comuns a evitar

- **Adiar patches críticos indefinidamente por medo de indisponibilidade:** o caminho seguro do NIST SP 800-40 é testar em homologação e aplicar em janelas planejadas — deixar sistemas expostos com CVEs conhecidas convida exploração automatizada.
- **Conceder permissão de Administrador/`root` para "resolver" erro de um aplicativo:** mascara problemas de configuração e transforma qualquer falha daquela aplicação em comprometimento total da máquina.
- **Ignorar softwares instalados por fora do catálogo (*Shadow IT*):** aplicações fora do inventário escapam da rotina de patches e viram porta de entrada silenciosa.

## Conexão com os próximos tópicos do currículo

| Próximo Tópico | Como o conhecimento de F1.3 será aplicado |
| :--- | :--- |
| **F1.4 — Virtualização e Containers** | Empacotamento de aplicações, runtimes e dependências dentro de VMs e imagens Docker. |
| **SO2.1 — Arquitetura de SO, Processos e Memória** | Aprofundamento em como o kernel carrega executáveis PE/ELF, mapeia DLLs/`.so` e impõe tokens/permissões. |
| **RD3.2 — Protocolos Críticos para SOC** | Estudo detalhado de HTTP/HTTPS, DNS, SSH e SMB que conectam clientes e servidores na rede. |
| **IR6.3 — Detecção de Ataques Web em Logs e WAF** | Análise de logs de servidores web, proxies reversos e APIs para identificar exploração de aplicações web. |
$md$,
    '["SemVer (MAJOR.MINOR.PATCH) sinaliza o impacto de mudanças; falhas públicas recebem códigos CVE.","Segundo o NIST SP 800-40 Rev. 4, gestão de patches exige inventário (sem Shadow IT), priorização por risco, teste controlado e verificação pós-deploy.","Comandos somente leitura como winget list, Get-AuthenticodeSignature, apt list, ldd e systemctl permitem auditar software e serviços com segurança."]'::jsonb,
    10, 7, 'published', timezone('utc', now())
  ),

  -- ==========================================================================
  -- 2. F1.4 — Virtualização, Máquinas Virtuais e Noções de Containers (7 lições)
  -- ==========================================================================
  (
    v_user_id, v_f14_id,
    'conceitos-virtualizacao-hypervisors-tipo-1-e-2',
    'Conceitos de virtualização e hypervisors Tipo 1 vs. Tipo 2',
    'Como a virtualização assistida por hardware (Intel VT-x / AMD-V) permite rodar vários sistemas operacionais isolados e a diferença entre hypervisors Tipo 1 e Tipo 2.',
    'Compreender a virtualização assistida por hardware (VT-x/AMD-V) e diferenciar hypervisors Tipo 1 (Bare-Metal) de Tipo 2 (Hosted) em produção e em laboratórios.',
    $md$
## Por que virtualização está em toda a infraestrutura moderna

No passado, cada servidor corporativo rodava apenas um sistema operacional e uma aplicação, deixando boa parte da CPU e da memória RAM ociosas. Hoje, praticamente todo datacenter, provedor de nuvem e **Home Lab de Cibersegurança** opera sobre **virtualização** e **containers**.

Para um futuro Analista SOC N1, dominar esse tema tem dois ganhos imediatos:
1. **Prática segura em laboratório:** montar ambientes completos (SIEM Wazuh, estação Windows com Sysmon, servidor Linux) dentro do próprio computador sem arriscar o sistema principal nem a rede doméstica.
2. **Realidade corporativa:** os alertas do cotidiano vêm de servidores virtualizados em KVM, Hyper-V, VMware ESXi e cargas containerizadas na nuvem.

> [!IMPORTANT]
> **Ideia central:** **virtualização** abstrai o **hardware físico** para rodar vários sistemas operacionais completos e independentes (*Máquinas Virtuais*); **containerização** abstrai o **espaço de usuário** para rodar processos isolados compartilhando o **mesmo kernel** do hospedeiro.

## Virtualização assistida por hardware e Hypervisors

A camada responsável por criar, agendar e isolar Máquinas Virtuais (*VMs*) chama-se **Hypervisor** (ou VMM — *Virtual Machine Monitor*). Para executar sistemas convidados com velocidade próxima ao hardware real, hipervisores modernos dependem de extensões da própria CPU habilitadas no firmware UEFI:

- **Intel VT-x** (em processadores Intel);
- **AMD-V** (em processadores AMD).

![Arquitetura comparativa de Hypervisor Tipo 1 versus Tipo 2 e modos de rede virtual](/images/diagrams/f14-hypervisors-vm-networking.svg "Comparação entre Hypervisor Tipo 1 (Bare-Metal) e Hypervisor Tipo 2 (Hosted), além da matriz de isolamento de redes virtuais — Diagrama técnico SOC Academy")

### Hypervisor Tipo 1 (Bare-Metal) vs. Tipo 2 (Hosted)

| Tipo de Hypervisor | Onde executa | Exemplos principais | Uso típico |
| :--- | :--- | :--- | :--- |
| **Tipo 1 (Bare-Metal / Nativo)** | Diretamente sobre o hardware físico, sem um SO desktop intermediário | **KVM/QEMU** (Linux), **Microsoft Hyper-V**, **VMware ESXi**, Proxmox VE | Datacenters corporativos, provedores de nuvem e servidores de produção |
| **Tipo 2 (Hosted / Hospedado)** | Como software aplicativo instalado sobre um SO hospedeiro (Windows, Linux ou macOS) | **Oracle VirtualBox**, **VMware Workstation / Fusion** | Notebooks pessoais, testes rápidos e laboratórios de estudo locais |

> [!NOTE]
> **Detalhe arquitetural importante sobre o Hyper-V:** segundo a documentação oficial da Microsoft (*Hyper-V Technology Overview*), o **Hyper-V** é um hipervisor **Tipo 1** mesmo quando ativado no Windows 10/11 Pro. Quando habilitado, o hipervisor assume o controle direto sobre o hardware e coloca o próprio Windows principal em uma *partição raiz* privilegiada, enquanto as VMs executam em *partições filhas* isoladas.
$md$,
    '["Hypervisors (VMM) criam e isolam Máquinas Virtuais aproveitando extensões de CPU como Intel VT-x e AMD-V habilitadas na UEFI.","Hypervisors Tipo 1 (KVM, Hyper-V, ESXi) rodam diretamente sobre o hardware e dominam produção/nuvem; Tipo 2 (VirtualBox, VMware Workstation) rodam sobre um SO hospedeiro.","Mesmo no Windows desktop, o Hyper-V opera como hipervisor Tipo 1 com partição raiz e partições filhas."]'::jsonb,
    9, 1, 'published', timezone('utc', now())
  ),
  (
    v_user_id, v_f14_id,
    'anatomia-maquina-virtual-vcpu-ram-disco-vnic',
    'Anatomia de uma máquina virtual: vCPU, RAM, disco e vNIC',
    'Como o sistema convidado (Guest) enxerga hardware virtualizado gerenciado pelo Host e como dimensionar vCPU, RAM e discos virtuais sem degradar o hospedeiro.',
    'Explicar o mapeamento entre recursos físicos do Host e dispositivos virtuais do Guest (vCPU, RAM, disco virtual e vNIC) e planejar alocações seguras.',
    $md$
## Host (Hospedeiro) vs. Guest (Convidado)

Em virtualização, usamos dois termos precisos que aparecem constantemente em manuais e investigações:

- **Host (Hospedeiro):** a máquina física (CPU, RAM, SSD e placa de rede reais) onde o hypervisor executa.
- **Guest (Convidado):** o sistema operacional instalado dentro da Máquina Virtual, que "acredita" estar rodando em um computador físico independente.

## Os quatro componentes virtuais essenciais de uma VM

| Componente Virtual | Como funciona internamente | Boas práticas de dimensionamento |
| :--- | :--- | :--- |
| **vCPU (CPU Virtual)** | Fatias de tempo agendadas pelo hypervisor sobre os núcleos físicos da CPU do host | Nunca atribua mais vCPUs a uma VM do que o número de núcleos físicos disponíveis; para laboratórios Linux/Windows leves, 2 vCPUs costumam bastar |
| **RAM Virtual** | Porção da memória física reservada para a VM enquanto ela permanece ligada | A soma da RAM de todas as VMs ligadas simultaneamente precisa deixar folga confortável (pelo menos 4 GB livres) para o sistema hospedeiro |
| **Disco Virtual (`.vdi`, `.vmdk`, `.vhdx`)** | Um arquivo armazenado no disco do host que o guest enxerga como um HDD/SSD completo | **Dinamicamente alocado (*Thin*):** cresce sob demanda até o teto configurado (economiza espaço em labs). **Tamanho fixo (*Thick*):** reserva tudo na criação (melhor previsibilidade de I/O em produção) |
| **Placa de Rede Virtual (vNIC)** | Interface de rede emulada ou paravirtualizada (ex.: `virtio-net`) ligada a um switch virtual | Prefira drivers paravirtualizados (`virtio`) para menor latência e escolha cuidadosamente o modo de rede virtual (próxima lição) |

## Armadilha clássica de desempenho em notebooks de estudo

Imagine um notebook com **16 GB de RAM física** e **4 núcleos de CPU**:
- Se o estudante configurar uma VM Windows com **12 GB de RAM** e ligar outra VM Linux com **4 GB**, o sistema hospedeiro fica sem memória livre e começa a fazer *paging/swap* intenso no SSD.
- O resultado é travamento generalizado tanto no host quanto nas VMs.

> [!TIP]
> **Planejamento realista de laboratório:** em um host de 16 GB de RAM, alocar `4 GB` para uma VM Windows de laboratório, `4 GB` para um servidor SIEM Linux leve e manter `8 GB` livres para o sistema hospedeiro e navegador entrega uma experiência fluida e estável.
$md$,
    '["O Host fornece os recursos físicos reais; cada VM Guest opera sobre dispositivos virtualizados (vCPU, RAM virtual, arquivo de disco e vNIC).","Discos dinamicamente alocados economizam espaço em laboratórios, enquanto discos de tamanho fixo evitam crescimento inesperado em produção.","Superalocar RAM ou vCPUs sufoca o hospedeiro, dispara swap em disco e compromete a estabilidade de todo o ambiente."]'::jsonb,
    9, 2, 'published', timezone('utc', now())
  ),
  (
    v_user_id, v_f14_id,
    'modos-de-rede-virtual-nat-bridged-host-only-internal',
    'Modos de rede virtual: NAT, Bridged, Host-Only e Internal Network',
    'Matriz comparativa de isolamento dos modos de rede virtual em hypervisors e critérios de segurança para nunca expor uma VM de laboratório à rede local.',
    'Selecionar o modo de rede virtual adequado (NAT, NAT Network, Bridged, Host-Only ou Internal Network) de acordo com os requisitos de comunicação e isolamento de segurança.',
    $md$
## Por que o modo de rede virtual é uma decisão crítica de segurança

Cada placa de rede virtual (**vNIC**) conecta a VM a um tipo de switch virtual gerenciado pelo hypervisor. Escolher o modo errado em um laboratório pode **expor uma máquina propositalmente vulnerável — ou um artefato suspeito — diretamente à sua rede doméstica ou corporativa**.

![Matriz de isolamento dos modos de rede virtual em hypervisors](/images/diagrams/f14-hypervisors-vm-networking.svg "Comparação de acesso à Internet, visibilidade na LAN física e comunicação entre VMs nos modos NAT, Bridged, Host-Only e Internal Network — Diagrama técnico SOC Academy")

## Comparação completa dos cinco modos de rede

| Modo de Rede Virtual | Saída para Internet? | Visível na LAN física? | Comunicação entre VMs? | Comunicação direta com o Host? | Caso de uso recomendado |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **NAT** | Sim | Não | Não (cada VM isolada) | Apenas com port-forwarding | Instalar e atualizar pacotes do SO convidado sem expor a VM à rede física |
| **NAT Network** | Sim | Não | **Sim** (na mesma sub-rede NAT) | Via port-forwarding | Laboratório multi-VM onde as máquinas precisam falar entre si e baixar pacotes |
| **Bridged (Ponte)** | Sim | **Sim (recebe IP real da LAN)** | Sim | Sim | Somente quando a VM precisa atuar como servidor legítimo acessível por outros dispositivos da LAN |
| **Host-Only** | **Não** | **Não** | Sim | **Sim** | Administrar a VM via SSH ou navegador do Host sem nenhuma saída para a internet |
| **Internal Network** | **Não** | **Não** | **Sim (somente entre VMs)** | **Não** | **Padrão ouro para simulações de ataque controlado e triagem isolada de artefatos** |

## Como combinar interfaces em um laboratório realista

Uma mesma VM pode ter **mais de uma placa de rede virtual (vNIC)** quando necessário — ou ter sua rede alternada conforme a fase do laboratório:

1. **Fase de preparação (Setup):** ligue a VM em **NAT** apenas para instalar atualizações de segurança e agentes (como Sysmon ou agente Wazuh).
2. **Fase de isolamento (Operação/Triagem):** remova o adaptador NAT e conecte as VMs exclusivamente em **Internal Network** (ou **Host-Only** para consultar a interface web do SIEM no navegador do host), tirando um **snapshot limpo** antes de iniciar qualquer experimento.

> [!WARNING]
> **Regra obrigatória de laboratório seguro:** jamais coloque uma VM propositalmente vulnerável (como ambientes de treino de exploração) ou uma VM usada para triagem de arquivos suspeitos em modo **Bridged**, pois ela receberá um endereço IP direto da sua rede física e poderá alcançar — ou ser alcançada por — outros dispositivos da casa ou empresa.
$md$,
    '["Modo NAT permite saída à internet mantendo a VM oculta da LAN física; NAT Network conecta várias VMs em uma mesma sub-rede NAT.","Bridged expõe a VM diretamente como um dispositivo da LAN física e deve ser evitado em VMs vulneráveis ou de análise.","Host-Only remove saída à internet mantendo gerenciamento pelo Host; Internal Network isola completamente a comunicação apenas entre as VMs."]'::jsonb,
    10, 3, 'published', timezone('utc', now())
  ),
  (
    v_user_id, v_f14_id,
    'imagens-ova-ovf-templates-snapshots-vs-backups',
    'Imagens (OVA/OVF), templates e snapshots vs. backups',
    'Uso de appliances OVA/OVF, mecânica de snapshots diferenciais para reversão instantânea em laboratórios e por que snapshot nunca substitui backup.',
    'Diferenciar appliances OVA/OVF, templates, snapshots diferenciais e backups independentes, aplicando boas práticas de reversão e preservação de dados.',
    $md$
## Replicando ambientes: imagens OVA/OVF e templates

Configurar um sistema operacional, políticas de auditoria e agentes do zero toda semana consome tempo precioso. Para padronizar ambientes, hipervisores trabalham com:

- **OVF (*Open Virtualization Format*) e OVA (*Open Virtual Appliance*):** padrões abertos de empacotamento que reúnem o arquivo de disco virtual e os metadados de hardware (vCPU, RAM, NIC) em um pacote portátil (`.ova` é essencialmente um arquivo único `.tar` contendo o descritor OVF e o disco). Muito usado para distribuir appliances prontos de laboratório.
- **Templates (modelos):** em hipervisores corporativos (ESXi, Proxmox, nuvem), uma VM base endurecida e atualizada é convertida em template somente leitura para clonar novos servidores padronizados em minutos.

## Como snapshots realmente funcionam

Um **snapshot** registra o estado exato de uma VM em um ponto no tempo (disco virtual e, opcionalmente, o conteúdo da memória RAM). A partir daquele momento:

1. O **disco base original** passa a ser tratado como **somente leitura**;
2. Todas as gravações posteriores da VM passam a ser registradas em um **arquivo diferencial (*delta*)** separado;
3. Ao restaurar o snapshot, o hypervisor descarta as gravações do arquivo diferencial e retorna instantaneamente ao estado limpo anterior.

![Cadeia de snapshots diferenciais comparada a backup independente e containers vs VMs](/images/diagrams/f14-snapshots-vms-vs-containers.svg "Árvore de snapshots (disco base + deltas) versus cópia independente de backup e comparação estrutural entre VM e Container — Diagrama técnico SOC Academy")

## Por que snapshot NÃO é backup

> [!WARNING]
> **Armadilha clássica em TI e produção:** um snapshot **nunca substitui um backup**. Todos os arquivos diferenciais dependem diretamente da integridade do disco base no mesmo armazenamento físico. Se o disco base corromper ou o SSD falhar, **toda a árvore de snapshots é perdida de uma só vez**.

| Critério | Snapshot de VM | Backup Real |
| :--- | :--- | :--- |
| **Independência física** | Depende do disco base no mesmo storage | Cópia autossuficiente armazenada em mídia ou local separado |
| **Objetivo principal** | Reversão rápida em testes, laboratórios e pré-atualização | Recuperação contra falha física, exclusão acidental ou ransomware |
| **Impacto de manter por meses** | Degrada desempenho de I/O e consome espaço crescente nos arquivos delta | Gerenciado por política de retenção externa sem degradar a VM ativa |

## Uso correto de snapshots no estudo de cibersegurança

No seu Home Lab SOC, snapshots são aliados extraordinários quando usados com disciplina:
- Crie **um snapshot "Estado Limpo"** logo após instalar o SO, atualizar pacotes e configurar Sysmon/Wazuh;
- Execute seus testes, simulações ou configurações;
- Ao encerrar, reverta ao snapshot limpo em segundos — e evite acumular dezenas de snapshots encadeados antigos.
$md$,
    '["Pacotes OVA/OVF e templates padronizam a criação e portabilidade de máquinas virtuais.","Snapshots congelam o disco base e gravam mudanças em arquivos diferenciais (deltas), permitindo reversão rápida em laboratórios.","Snapshot não é backup: depende da integridade do disco base no mesmo storage e degrada I/O se mantido indefinidamente."]'::jsonb,
    8, 4, 'published', timezone('utc', now())
  ),
  (
    v_user_id, v_f14_id,
    'containers-docker-namespaces-cgroups-imagens-volumes',
    'Containers e Docker: Namespaces, cgroups, imagens e volumes',
    'Como containers Linux operam sem mágica usando Namespaces e cgroups do kernel, além do ciclo Dockerfile, imagem em camadas, container efêmero e volumes persistentes.',
    'Explicar como o kernel Linux isola containers por meio de namespaces(7) e cgroups(7) e descrever o papel de Dockerfile, imagens em camadas, containers e volumes.',
    $md$
## O que realmente é um container Linux

Ao contrário de uma Máquina Virtual, um **container** não carrega um kernel completo nem emula hardware físico. No Linux — base tecnológica do **Docker** e de runtimes modernos — um container é simplesmente **um conjunto de processos comuns do sistema operacional hospedeiro** isolados por dois mecanismos nativos do kernel Linux:

### 1. Linux Namespaces (`namespaces(7)`) — o que o processo pode enxergar

Namespaces criam visões isoladas de recursos globais do sistema para cada grupo de processos:

- **`pid`:** o processo principal do container enxerga a si mesmo como `PID 1`, sem ver processos do host ou de outros containers;
- **`net`:** pilha de rede própria (endereço IP virtual, portas, tabela de rotas e regras de firewall isoladas);
- **`mnt`:** árvore de diretórios raiz (`/`) própria montada a partir da imagem do container;
- **`uts`:** hostname próprio independente do host;
- **`user`:** mapeamento isolado de UIDs/GIDs (permitindo que o `root` interno do container seja mapeado para um usuário sem privilégios no host).

### 2. Control Groups (`cgroups(7)`) — quanto o processo pode consumir

Os **cgroups** impõem limites rígidos de consumo de **CPU, memória RAM, I/O de disco e número máximo de processos**. Isso impede que uma aplicação com vazamento de memória dentro de um container derrube o servidor hospedeiro inteiro.

## Os quatro blocos do ecossistema Docker

| Conceito | Natureza | Papel na prática |
| :--- | :--- | :--- |
| **`Dockerfile`** | Receita declarativa em texto | Define passo a passo qual imagem base usar, quais pacotes instalar, qual usuário não-root usar e qual comando iniciar |
| **Imagem Docker** | Molde **imutável (somente leitura)** em camadas | Empacota aplicação + runtime + bibliotecas; camadas idênticas são reutilizadas entre imagens para economizar disco |
| **Container** | **Instância ativa** de uma imagem | Adiciona uma camada gravável efêmera no topo da imagem; quando o container é removido, o que ficou apenas nessa camada desaparece |
| **Volume** | Armazenamento **persistente** externo à camada efêmera | Preserva bancos de dados, índices do SIEM e logs mesmo quando o container é recriado ou atualizado |

> [!NOTE]
> **Como Docker funciona no Windows e no macOS?** Como containers Linux exigem um kernel Linux para `namespaces` e `cgroups`, o Docker Desktop no Windows (via **WSL2**) ou macOS executa automaticamente uma **micro-VM Linux transparente** nos bastidores para hospedar os containers.
$md$,
    '["Um container Linux é um processo comum do host isolado por namespaces(7) (visibilidade) e limitado por cgroups(7) (consumo de recursos).","Imagens Docker são moldes imutáveis em camadas construídos via Dockerfile; containers são instâncias em execução com camada gravável efêmera.","Dados que precisam sobreviver à recriação de containers (bancos de dados e logs) devem sempre ser gravados em volumes persistentes."]'::jsonb,
    10, 5, 'published', timezone('utc', now())
  ),
  (
    v_user_id, v_f14_id,
    'maquinas-virtuais-vs-containers-quando-escolher',
    'Máquinas virtuais vs. containers: quando escolher cada tecnologia',
    'Comparação objetiva entre fronteira de kernel, sobrecarga de recursos, velocidade de inicialização e critérios práticos para escolher entre VM e container.',
    'Comparar Máquinas Virtuais e Containers em isolamento, consumo de recursos e compatibilidade de SO, decidindo quando empregar cada arquitetura em produção e no Home Lab.',
    $md$
## Fronteira de isolamento: a diferença que mais importa em segurança

A distinção arquitetural definitiva entre uma **Máquina Virtual** e um **Container** está na **fronteira do kernel**:

- Em uma **Máquina Virtual**, cada VM executa seu **próprio kernel de sistema operacional** sobre hardware virtualizado pelo hypervisor.
- Em um **Container**, todos os containers do mesmo servidor compartilham o **mesmo kernel do sistema hospedeiro**.

![Comparação arquitetural lado a lado entre Máquina Virtual e Container](/images/diagrams/f14-snapshots-vms-vs-containers.svg "Diferença estrutural entre Máquina Virtual (kernel próprio por guest) e Container (kernel compartilhado com isolamento de namespaces e cgroups) — Diagrama técnico SOC Academy")

## Tabela comparativa direta

| Critério | Máquina Virtual (VM) | Container (Docker) |
| :--- | :--- | :--- |
| **Nível de isolamento** | Hardware virtualizado + **kernel próprio** (fronteira mais robusta) | Espaço de usuário sobre **kernel compartilhado** do hospedeiro |
| **Sistemas operacionais suportados** | Qualquer SO (ex.: VM Windows sobre host Linux ou vice-versa) | Compartilha o kernel do host (containers Linux exigem kernel Linux) |
| **Consumo de RAM e disco** | Alto (vários GB por VM por carregar um SO inteiro) | Baixo (dezenas a centenas de MB; imagens compartilham camadas) |
| **Tempo de inicialização** | Dezenas de segundos (boot completo do SO convidado) | Frações de segundo a poucos segundos (sobe apenas o processo) |
| **Ideal para…** | Simular estações Windows/AD com Sysmon; isolar triagem de artefatos suspeitos; rodar múltiplos SOs distintos | Subir serviços rapidamente (SIEM Wazuh, APIs, bancos, microserviços e ferramentas de análise padronizadas) |

## Na prática, VMs e containers trabalham juntos

Em ambientes corporativos modernos e na nuvem, **não é uma escolha excludente ("ou VM ou container")**: é extremamente comum executar **clusters de containers dentro de Máquinas Virtuais** em provedores de nuvem — combinando o forte isolamento de hardware entre clientes/ambientes oferecido pelas VMs com a agilidade de empacotamento e deploy dos containers.

> [!IMPORTANT]
> **Erro comum de iniciante:** acreditar que um container isola código potencialmente malicioso com a mesma segurança de uma Máquina Virtual dedicada. Por compartilharem o kernel do host, containers nunca devem ser usados isoladamente como sandbox para detonar arquivos suspeitos desconhecidos.
$md$,
    '["VMs executam um kernel próprio por convidado (fronteira de isolamento mais forte); containers compartilham o kernel do host (menor sobrecarga e boot quase instantâneo).","VMs permitem misturar sistemas operacionais diferentes (Windows + Linux no mesmo host); containers Linux dependem de kernel Linux.","Na prática corporativa e em Home Labs, VMs e containers são complementares: containers sobem serviços rápidos e VMs isolam endpoints completos e análises sensíveis."]'::jsonb,
    9, 6, 'published', timezone('utc', now())
  ),
  (
    v_user_id, v_f14_id,
    'laboratorios-seguranca-escape-t1611-nist-800-190',
    'Laboratórios de segurança, riscos de escape (T1611) e NIST SP 800-190',
    'Arquitetura segura de Home Lab SOC, riscos reais de escape (MITRE ATT&CK T1611), diretrizes do NIST SP 800-190 e comandos somente leitura para auditar virtualização e containers.',
    'Projetar um Home Lab SOC isolado, identificar má configurações perigosas que habilitam Escape to Host (T1611) e executar comandos somente leitura de inspeção de virtualização e Docker.',
    $md$
## Arquitetura segura de Home Lab SOC

Na Etapa E07 (**AP7.4**), você aplicará tudo o que aprendeu aqui para montar um laboratório realista combinando VMs e containers:

- **1 servidor Linux (ou stack Docker)** executando o SIEM **Wazuh**;
- **1 VM Windows** com **Sysmon** enviando telemetria para o SIEM;
- **1 VM Linux** isolada na mesma rede virtual interna para simular eventos controlados;
- **Snapshots limpos** capturados logo após a configuração inicial para restaurar cenários em segundos.

## Riscos reais de isolamento: Escape e Má Configuração

Virtualização e containers reduzem a superfície de risco, mas **não oferecem isolamento mágico quando mal configurados**:

1. **Escape para o Host (`MITRE ATT&CK T1611 — Escape to Host`):** vulnerabilidades no kernel compartilhado, em drivers do hypervisor ou permissões excessivas permitem que um atacante saia do container ou da VM e alcance o sistema hospedeiro.
2. **Flags perigosas no Docker:**
   - Executar um container com `--privileged` desativa quase todas as barreiras de isolamento contra o kernel do host;
   - Montar o socket **`/var/run/docker.sock`** dentro de um container permite controlar o daemon Docker do host e criar novos containers privilegiados montando o sistema de arquivos raiz (`/`) do servidor;
   - Adicionar usuários comuns ao grupo `docker` no Linux concede, na prática, privilégio equivalente a `root` no hospedeiro.
3. **Quebra de isolamento em VMs de análise:** habilitar **pastas compartilhadas**, **área de transferência bidirecional** ou modo de rede **Bridged** em uma VM destinada à análise de arquivos suspeitos abre pontes diretas para o computador principal.
4. **Ciclo seguro de containers (`NIST SP 800-190`):** o *Application Container Security Guide* recomenda imagens mínimas de fontes confiáveis, varredura de vulnerabilidades antes do deploy, execução com **usuário não-root** dentro do container, remoção de *capabilities* desnecessárias e perfis de restrição (`seccomp` / AppArmor).

## Exemplos práticos: inspeção somente leitura de virtualização e containers

### Windows (PowerShell)

```powershell
# 1. Verifica se as extensões de virtualização de hardware estão habilitadas no firmware.
# Finalidade: confirmar pré-requisito para rodar Hyper-V, WSL2 ou VirtualBox 64-bit.
Get-CimInstance Win32_Processor |
  Select-Object Name, VirtualizationFirmwareEnabled, SecondLevelAddressTranslationExtensions

# 2. Consulta fabricante e modelo do sistema para identificar se o host já é uma VM.
# Finalidade: útil em triagem de endpoints para saber se o alerta veio de servidor físico ou VM.
Get-CimInstance Win32_ComputerSystem | Select-Object Manufacturer, Model
```

### Linux (Bash)

```bash
# 1. Confirma suporte a virtualização na CPU (VT-x em Intel, AMD-V em AMD).
# Finalidade: verificar se o host suporta hipervisores acelerados por hardware (KVM/VirtualBox).
lscpu | grep -iE 'Virtualization|Hypervisor'

# 2. Detecta se o Linux atual está executando em hardware físico, VM ou container.
# Finalidade: identificar rapidamente o tipo de ambiente durante uma investigação (retorna 'none' em bare-metal).
systemd-detect-virt

# 3. Inspeciona containers em execução e portas publicadas no Docker (se instalado).
# Finalidade: auditar cargas containerizadas ativas e exposição de rede no host.
docker ps --format "table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}"
```

## Erros comuns a evitar

- Rodar containers com `--privileged`, como `root` irrestrito ou expondo `/var/run/docker.sock`;
- Deixar pastas compartilhadas, clipboard bidirecional ou rede *Bridged* ligados em VMs de laboratório sensível;
- Adicionar usuários não administrativos ao grupo `docker` sem considerar que isso equivale a acesso `root` no host.

## Conexão com os próximos tópicos do currículo

| Próximo Tópico | Como o conhecimento de F1.4 será utilizado |
| :--- | :--- |
| **SO2.2 / SO2.3 — Linux e Windows Defensivo** | Uso de VMs com snapshots limpos para praticar administração, logs e hardening sem risco. |
| **RD3.3 — Arquitetura e Controles de Rede** | Compreensão prática de NAT, segmentação de rede, switches virtuais e zonas isoladas. |
| **IR6.7 — Triagem de Malware e Sandboxes** | Uso seguro de ambientes isolados, redes sem saída e reversão via snapshot ao lidar com artefatos suspeitos. |
| **AP7.4 — Arquitetura de Home Lab SOC** | Implantação completa do laboratório Wazuh + Windows/Sysmon + Linux usando VMs e containers Docker. |
$md$,
    '["MITRE ATT&CK T1611 (Escape to Host) explora falhas de kernel ou configurações perigosas como --privileged e montagem de /var/run/docker.sock.","O NIST SP 800-190 orienta usar imagens mínimas verificadas, usuários não-root, perfis seccomp/AppArmor e controle rigoroso do runtime.","Comandos somente leitura como systemd-detect-virt, lscpu, Get-CimInstance e docker ps permitem auditar ambientes virtualizados e containerizados."]'::jsonb,
    10, 7, 'published', timezone('utc', now())
  ),

  -- ==========================================================================
  -- 3. SO2.1 — Arquitetura de SO, Processos, Memória e Permissões (7 lições — Piloto preservado)
  -- ==========================================================================
  (
    v_user_id, v_so21_id,
    'contextualizacao-soc-user-mode-vs-kernel-mode',
    'Contextualização SOC e fronteira User Mode vs. Kernel Mode',
    'Por que eventos primitivos do sistema operacional definem a qualidade da triagem SOC N1 e como funciona a fronteira de privilégio entre User Mode (Ring 3) e Kernel Mode (Ring 0).',
    'Explicar a separação entre User Mode (Ring 3) e Kernel Mode (Ring 0), o papel das chamadas de sistema (syscalls) e o impacto defensivo de falhas ou código malicioso em cada camada.',
    $md$
## Por que este tema define a qualidade de um Analista SOC N1

Quando um alerta chega à fila de um Security Operations Center (SOC) — seja originado por um SIEM, um agente EDR ou um log nativo do sistema operacional — ele raramente descreve uma invasão pronta em linguagem humana. Na prática, o alerta descreve **eventos primitivos do sistema operacional**: um processo criou outro processo, uma thread solicitou acesso à memória do `lsass.exe`, um token recebeu privilégios elevados ou um binário foi executado a partir de um diretório temporário.

Um analista que apenas decora nomes de ferramentas ou confia cegamente no veredito automático do SIEM tende a cometer dois erros críticos: encerrar incidentes reais como falso positivo ou escalar alertas rotineiros sem evidência técnica consistente. Dominar a arquitetura do sistema operacional — como ele separa espaço de usuário e kernel, gerencia processos e threads, protege regiões de memória e valida permissões — é o que transforma leitura superficial de logs em **investigação defensiva fundamentada**.

> [!IMPORTANT]
> **Princípio operacional de SOC:** todo ataque bem-sucedido em um endpoint precisa interagir com recursos gerenciados pelo sistema operacional (CPU, processos, memória, arquivos, registro ou rede). Entender o comportamento legítimo desses mecanismos é a linha de base para reconhecer anomalias.

## Espaço de Usuário (User Mode) vs. Espaço de Kernel (Kernel Mode)

Os processadores modernos utilizados em servidores e estações corporativas implementam níveis de privilégio em hardware (anéis de proteção). Tanto o Windows quanto o Linux utilizam, na prática, dois modos principais de execução: **User Mode (Modo Usuário / Ring 3)** e **Kernel Mode (Modo Kernel / Ring 0)**.

![Fronteira User Mode vs Kernel Mode, syscalls e ancestralidade de processos](/images/diagrams/so21-user-kernel-processes.svg "Separação User Mode (Ring 3) vs. Kernel Mode (Ring 0), fronteira de syscalls com telemetria defensiva e contraste entre árvores de processos normais e suspeitas — Diagrama técnico SOC Academy")

### Como a fronteira funciona na prática

1. **Isolamento no User Mode:** segundo a documentação oficial da Microsoft (*User Mode and Kernel Mode*), ao iniciar uma aplicação em espaço de usuário, o sistema cria um processo com **espaço de endereçamento virtual privado** e tabela de *handles* própria. Se um aplicativo falha, apenas aquele processo é encerrado, sem derrubar o sistema inteiro.
2. **Acesso indireto via chamadas de sistema (syscalls):** um processo comum não grava diretamente em setores do disco nem manipula tabelas internas de memória. Ele solicita essas operações ao kernel por meio de APIs (no Windows, via subsistema Win32 e `ntdll.dll`; no Linux, via `libc` e instrução `syscall`), momento em que o kernel verifica permissões e tokens antes de executar a ação.
3. **Poder e risco do Kernel Mode:** todo código em modo kernel compartilha o mesmo espaço de endereçamento virtual e opera com controle irrestrito sobre memória e hardware. Um erro em driver de kernel causa parada crítica (*Blue Screen of Death* no Windows ou *Kernel Panic* no Linux). Do ponto de vista ofensivo, código malicioso que atinge o kernel pode ocultar processos, desabilitar callbacks de telemetria e comprometer agentes de segurança (como ocorre em ataques *Bring Your Own Vulnerable Driver — BYOVD*).

| Dimensão | User Mode (Ring 3) | Kernel Mode (Ring 0) | Impacto para o SOC N1 |
| :--- | :--- | :--- | :--- |
| **O que executa** | Aplicações de usuário, shells, serviços comuns, scripts | Núcleo do SO (`ntoskrnl.exe` / kernel Linux), drivers de kernel | A maioria dos alertas N1 ocorre no User Mode; carregamento de driver desconhecido exige prioridade alta |
| **Memória virtual** | Privada e isolada por processo | Compartilhada entre todos os componentes de kernel | Tentativas de um processo em User Mode ler memória de outro (ex.: `lsass.exe`) são anômalas e auditáveis |
| **Impacto de falha** | Encerramento isolado do processo | BSoD (Windows) ou Kernel Panic (Linux) | Travamentos súbitos em hosts críticos podem indicar driver corrompido ou exploração de kernel |
| **Telemetria defensiva** | Logs de aplicação, Event ID 4688, Sysmon, `auditd` | Callbacks de kernel do EDR, drivers minifiltro, Sysmon driver | O EDR opera com componente em kernel justamente para resistir a adulteração por malware em User Mode |
$md$,
    '["Alertas de endpoint descrevem eventos primitivos do sistema operacional (criação de processo, acesso à memória, uso de tokens).","User Mode (Ring 3) isola memória por processo e depende de syscalls para solicitar recursos ao Kernel Mode (Ring 0).","Código em Kernel Mode compartilha memória e possui controle total do hardware — motivo pelo qual drivers vulneráveis (BYOVD) têm prioridade alta no SOC."]'::jsonb,
    6, 1, 'published', timezone('utc', now())
  ),
  (
    v_user_id, v_so21_id,
    'processos-threads-e-ancestralidade-ppid',
    'Processos, threads e ancestralidade pai-filho (PPID)',
    'Anatomia de processos e threads, hierarquias esperadas de boot e detecção de cadeias pai-filho anômalas e Masquerading (T1036) na triagem N1.',
    'Diferenciar programa, processo e thread, ler cadeias de ancestralidade PID/PPID no Windows e Linux e identificar anomalias clássicas de execução suspeita.',
    $md$
## Anatomia de um processo e papel das threads

Um **programa** armazenado em disco (como `powershell.exe` ou `/usr/bin/python3`) é apenas um arquivo estático. Quando o sistema operacional carrega esse binário na memória para execução, cria-se um **processo** — o contêiner de recursos que agrupa:

- **PID (Process Identifier):** número identificador único enquanto o processo está ativo.
- **PPID (Parent Process Identifier):** PID do processo pai que originou sua criação.
- **Imagem executável e linha de comando:** caminho completo do binário no disco e argumentos passados na invocação.
- **Espaço de memória virtual:** código executável, bibliotecas carregadas (DLLs no Windows, `.so` no Linux), *stack* e *heap*.
- **Contexto de segurança:** *Access Token* (Windows) ou credenciais UID/GID/Capabilities (Linux).
- **Handles / Descritores de arquivo:** referências abertas para arquivos, chaves de Registro, sockets de rede e pipes.

Dentro de um processo executam uma ou mais **threads**. A thread é a unidade efetiva agendada pela CPU para executar instruções. Todas as threads de um mesmo processo compartilham o mesmo espaço de memória virtual e os mesmos handles abertos — motivo pelo qual técnicas de injeção de código costumam criar uma **thread remota** dentro de um processo legítimo já em execução.

![Árvore de processos normal versus cadeia pai-filho suspeita na triagem SOC](/images/diagrams/so21-user-kernel-processes.svg "Hierarquia legítima de processos versus cadeia anômala (WINWORD.EXE -> powershell.exe) — Diagrama técnico SOC Academy")

## Ancestralidade Pai-Filho na triagem de SOC

No Windows e no Linux, processos nascem formando uma hierarquia previsível. No Linux, o processo inicial PID `1` (`systemd`) origina os serviços do sistema por meio de `fork()`/`clone()` e `execve()`. No Windows, o boot cria uma cadeia estável (`System` PID 4 → `smss.exe` → `wininit.exe` → `services.exe` e `lsass.exe`), enquanto aplicativos interativos abertos pelo usuário costumam descender de `explorer.exe`.

| Processo Observado | Cadeia Pai-Filho Esperada (Normal) | Cadeia Suspeita de Alto Sinal (Investigar) | Técnica Relacionada |
| :--- | :--- | :--- | :--- |
| `svchost.exe` | Pai: `services.exe` · Caminho: `C:\Windows\System32\svchost.exe` | Pai: `cmd.exe`, `powershell.exe` ou `explorer.exe`; binário fora de `System32` | Masquerading (`T1036`) |
| `lsass.exe` | Pai: `wininit.exe` · Instância única · `C:\Windows\System32\lsass.exe` | Múltiplas instâncias, nome parecido (`lsas.exe`, `1sass.exe`) ou acesso externo à memória | Credential Dumping (`T1003.001`) / `T1036` |
| `powershell.exe` / `cmd.exe` | Pai: `explorer.exe`, terminal administrativo ou ferramenta de gestão autorizada | Pai: `winword.exe`, `excel.exe`, `outlook.exe`, `acrord32.exe` ou `wmiprvse.exe` | Command & Scripting Interpreter (`T1059`) |
| `/bin/sh` ou `/bin/bash` | Pai: `sshd`, `login`, `systemd` ou sessão interativa de administrador | Pai: `nginx`, `apache2`, `php-fpm`, `java` ou `postgres` (usuário `www-data`) | Web Shell / Execução Remota (`T1059.004`) |

> [!WARNING]
> **Ponto de atenção (Masquerading — MITRE ATT&CK T1036):** nunca valide um processo olhando apenas o nome do arquivo. Um atacante pode renomear um executável malicioso para `svchost.exe` dentro de `C:\Users\Public\`. Sempre verifique em conjunto: **caminho completo da imagem**, **processo pai (PPID)**, **assinatura digital**, **hash** e **linha de comando completa**.
$md$,
    '["Um processo agrupa PID, PPID, caminho do binário, linha de comando, memória virtual, contexto de segurança e handles; threads são as unidades agendadas pela CPU.","Cadeias pai-filho fora do baseline (como WINWORD.EXE -> powershell.exe ou nginx -> /bin/sh) são sinais de altíssimo valor na triagem N1.","Para derrotar Masquerading (T1036), nunca confie só no nome do processo: confirme caminho completo, PPID, assinatura digital, hash e linha de comando."]'::jsonb,
    6, 2, 'published', timezone('utc', now())
  ),
  (
    v_user_id, v_so21_id,
    'memoria-virtual-permissoes-paginas-e-vetores',
    'Memória virtual, permissões de páginas e vetores em memória',
    'Como a MMU e o kernel protegem páginas de memória (R, RW, RX, RWX) e por que Process Injection (T1055), acesso ao LSASS (T1003.001) e ataques fileless geram alertas críticos.',
    'Explicar permissões de páginas de memória virtual (R, RW, RX, RWX) e relacionar memória de processos às técnicas Process Injection (T1055), LSASS Dumping (T1003.001) e execução fileless.',
    $md$
## Mapa de memória virtual e permissões de páginas

Cada processo em espaço de usuário enxerga um mapa contínuo de **memória virtual** traduzido pelo sistema operacional e pela **MMU (*Memory Management Unit*)** para endereços físicos na RAM. Esse espaço é dividido em **páginas** com permissões explícitas controladas pelo kernel:

- **Leitura (`R` / `PAGE_READONLY`):** dados constantes que não devem ser alterados.
- **Leitura e Escrita (`RW` / `PAGE_READWRITE`):** variáveis, *stack* e *heap* (dados não executáveis).
- **Leitura e Execução (`RX` / `PAGE_EXECUTE_READ`):** código compilado do programa e bibliotecas legítimas.
- **Leitura, Escrita e Execução (`RWX` / `PAGE_EXECUTE_READWRITE`):** região que permite gravar bytes e executá-los em seguida — legítima em cenários específicos (como compiladores JIT de navegadores e .NET), mas fortemente associada a *shellcode* e *loaders* em memória quando aparece em processos comuns.

![Permissões de páginas de memória, vetores em memória e modelo de tokens/permissões](/images/diagrams/so21-memory-tokens-triage.svg "Proteção de páginas de memória virtual (R/RW/RX/RWX), vetores T1055/T1003.001 e camadas de permissões Windows/Linux — Diagrama técnico SOC Academy")

## Por que memória virtual é tema central em alertas N1

1. **Process Injection (`MITRE ATT&CK T1055`):** em vez de gravar um executável suspeito no disco, um atacante aloca memória em outro processo em execução (ex.: `VirtualAllocEx`), grava o código malicioso (`WriteProcessMemory`) e força sua execução via thread remota (`CreateRemoteThread`). Isso permite herdar o contexto de rede e a aparência de um processo confiável. No monitoramento Windows, esse padrão gera eventos críticos como **Sysmon Event ID 8 (`CreateRemoteThread`)** e **Sysmon Event ID 10 (`ProcessAccess`)**.
2. **OS Credential Dumping — LSASS Memory (`MITRE ATT&CK T1003.001`):** no Windows, o processo `lsass.exe` (*Local Security Authority Subsystem Service*) valida logons e mantém material criptográfico de sessões ativas em memória (hashes NTLM e tickets Kerberos). Quando um processo não autorizado solicita acesso de leitura à memória do `lsass.exe` (por exemplo, para gerar um *minidump* com utilitários legítimos ou ferramentas ofensivas), trata-se de um dos alertas de maior criticidade no SOC.
3. **Execução sem arquivo em disco (*Fileless*):** comandos PowerShell ofuscados ou scripts carregados diretamente na memória evitam criação de binários tradicionais no disco, reforçando por que a análise de **linha de comando** e **telemetria comportamental** é indispensável.
$md$,
    '["A MMU e o kernel impõem permissões por página de memória (R, RW, RX, RWX); regiões RWX em processos comuns merecem atenção imediata.","Process Injection (T1055) injeta código em processos legítimos (monitorável via Sysmon IDs 8 e 10), enquanto T1003.001 mira credenciais na memória do lsass.exe.","Execuções fileless evitam gravação tradicional em disco, tornando indispensável a análise de linha de comando e comportamento em memória."]'::jsonb,
    5, 3, 'published', timezone('utc', now())
  ),
  (
    v_user_id, v_so21_id,
    'sistema-arquivos-ntfs-vfs-handles-e-proc',
    'Sistema de arquivos (NTFS/VFS), handles e pseudo-sistema /proc',
    'Diretórios confiáveis versus diretórios graváveis no Windows (NTFS) e Linux (VFS), controle via handles e investigação ao vivo de processos pelo pseudo-sistema /proc.',
    'Distinguir diretórios confiáveis de diretórios de staging no Windows e Linux, compreender o papel dos handles e extrair evidências de processos ativos via /proc.',
    $md$
## Sistema de arquivos como superfície de detecção

O sistema de arquivos organiza dados persistentes e também serve de termômetro imediato para reconhecer execuções fora do padrão em um endpoint.

### No Windows (NTFS e Handles)

- **Diretórios confiáveis protegidos:** binários legítimos do sistema e aplicações instaladas formalmente residem em caminhos protegidos por ACLs administrativas, como `C:\Windows\System32` e `C:\Program Files`.
- **Diretórios graváveis (alto risco para staging):** execuções iniciadas a partir de pastas graváveis por qualquer usuário padrão — como `C:\Users\<usuario>\AppData\Local\Temp\`, `C:\Users\Public\` ou `C:\ProgramData\` — merecem escrutínio imediato na triagem.
- **Handles:** o kernel controla todo acesso de um processo a arquivos, outros processos, pipes e chaves do Registro por meio de **handles** validados contra o Access Token solicitante.

### No Linux (VFS e o pseudo-sistema `/proc`)

No Linux, diretórios graváveis por usuários comuns como **`/tmp`**, **`/var/tmp`** e **`/dev/shm`** (memória compartilhada em RAM) são alvos recorrentes para staging de scripts e binários.

Além dos arquivos em disco, o pseudo-sistema de arquivos **`/proc`** (documentado na página de manual `proc(5)`) expõe diretamente estruturas vivas do kernel para cada processo ativo:

| Caminho em `/proc` | O que revela ao analista | Sinal clássico de anomalia |
| :--- | :--- | :--- |
| `/proc/<PID>/cmdline` | Linha de comando exata com a qual o processo foi iniciado (campos separados por byte nulo `\0`) | Argumentos ofuscados, downloads via `curl`/`wget` encadeados em pipe para shell |
| `/proc/<PID>/exe` | Link simbólico apontando para o arquivo executável em disco | Exibir `(deleted)` indica que o binário foi apagado do disco mas **continua rodando em memória** |
| `/proc/<PID>/status` | Exibe UID/GID reais e efetivos, PPID e máscaras de *capabilities* (`CapEff`) | Processo comum com `Uid: 0` inesperado ou `CapEff` elevada |
| `/proc/<PID>/fd` | Lista descritores de arquivo abertos (arquivos locais, pipes e sockets de rede) | Redirecionamento de entrada/saída (`0`, `1`, `2`) para socket de rede (típico de *reverse shell*) |
$md$,
    '["Execuções oriundas de diretórios graváveis por usuários comuns (%TEMP%, C:\\Users\\Public, /tmp, /dev/shm) são fortes sinais de staging.","No Windows, todo acesso a arquivos, processos e Registro ocorre por handles validados pelo kernel.","No Linux, /proc/<PID> (cmdline, exe, status, fd) expõe evidências ao vivo do kernel — incluindo binários marcados como (deleted) rodando apenas em RAM."]'::jsonb,
    4, 4, 'published', timezone('utc', now())
  ),
  (
    v_user_id, v_so21_id,
    'modelos-permissao-windows-tokens-linux-capabilities',
    'Modelos de permissão: Windows Access Tokens vs. Linux UID/Capabilities',
    'Como Windows (SID, Access Token, Mandatory Integrity Control e UAC) e Linux (UID/GID, SUID e Capabilities) controlam privilégios e como isso aparece nos logs do SOC.',
    'Comparar o modelo de segurança do Windows (SID, Access Token, níveis de integridade e UAC) com o modelo do Linux (UID/GID, SUID e Capabilities) na análise de elevação de privilégios.',
    $md$
## A pergunta central do controle de acesso

O controle de acesso do sistema operacional responde continuamente a uma pergunta objetiva: **"esta identidade tem autorização para realizar esta ação sobre este objeto?"**. Windows e Linux implementam essa verificação com mecanismos próprios que aparecem diretamente nos logs do SOC.

![Modelo de permissões Windows Access Tokens e Linux UID/Capabilities](/images/diagrams/so21-memory-tokens-triage.svg "Comparação entre níveis de integridade / Access Tokens do Windows e modelo UID/SUID/Capabilities do Linux — Diagrama técnico SOC Academy")

## Modelo de Segurança do Windows

1. **SID (*Security Identifier*):** identificador único e imutável atribuído a cada usuário, grupo ou conta de máquina (por exemplo, contas administrativas locais terminam em `-500`; `S-1-5-18` representa `NT AUTHORITY\SYSTEM`).
2. **Access Token:** estrutura mantida no kernel que acompanha cada processo e thread, contendo o SID do usuário, os grupos aos quais pertence, os **privilégios** específicos (como `SeDebugPrivilege`, que permite inspecionar/depurar processos de outros usuários) e o estado de elevação.
3. **Mandatory Integrity Control (Níveis de Integridade):** além de permissões ACL (DACL/SACL), processos recebem um rótulo de integridade:
   - **Low:** sandboxes de navegador (acesso altamente restrito).
   - **Medium:** processos padrão de usuário comum (e de administradores **antes** de elevar via UAC).
   - **High:** processos elevados via UAC ("Executar como administrador").
   - **System:** serviços críticos do núcleo (`SYSTEM`).
4. **UAC e `TokenElevationType`:** sob o *User Account Control*, quando um administrador faz logon, o Windows cria um token filtrado (**Tipo 3 — Limited**, integridade *Medium*) para uso diário e reserva o token elevado (**Tipo 2 — Elevated**, integridade *High*) apenas para ações explicitamente elevadas. Em **Event ID 4688**, inspecionar `TokenElevationType` e `MandatoryLabel` revela se o processo rodou como usuário comum ou com privilégios administrativos ativos.

## Modelo de Segurança do Linux

1. **Identidades UID/GID (`credentials(7)`):** cada processo possui *Real UID*, *Effective UID* (`euid`, usada na maioria das verificações de permissão) e *Saved Set-User-ID*. `UID 0` corresponde ao superusuário `root`.
2. **Permissões POSIX e bits especiais:** cada arquivo define leitura (`r`), escrita (`w`) e execução (`x`) para dono, grupo e outros. O bit **SUID (`4xxx`)** faz um binário executar temporariamente com a identidade efetiva do seu proprietário (ex.: `/usr/bin/passwd` precisa alterar `/etc/shadow`). Binários com SUID mal configurados são vetor clássico de escalação de privilégios (`MITRE ATT&CK T1548.001`).
3. **Linux Capabilities (`capabilities(7)`):** em vez de conceder poder total de `root`, o kernel moderno divide privilégios em unidades granulares — como `CAP_NET_BIND_SERVICE` (abrir portas abaixo de 1024), `CAP_SETUID` (alterar UID do processo) e `CAP_SYS_ADMIN`. Se um binário de interpretação (como Python ou Perl) receber `CAP_SETUID`, um usuário comum pode escalar para `root` sem usar `sudo`.
$md$,
    '["No Windows, SIDs, Access Tokens, Mandatory Integrity Levels (Low/Medium/High/System) e UAC determinam o poder real de cada processo.","Mesmo contas administradoras no Windows executam processos comuns com token filtrado (Tipo 3 / Medium) até elevação explícita via UAC (Tipo 2 / High).","No Linux, o controle combina UID/GID efetivos, bits especiais como SUID (T1548.001) e Capabilities granulares do kernel (capabilities(7))."]'::jsonb,
    6, 5, 'published', timezone('utc', now())
  ),
  (
    v_user_id, v_so21_id,
    'telemetria-real-event-id-4688-e-triagem-n1',
    'Leitura de telemetria real (Event ID 4688) e cenário de triagem N1',
    'Dissecação campo a campo de um log Windows Security Event ID 4688 e walkthrough completo de triagem SOC N1 em um cenário plausível envolvendo Office, PowerShell e LSASS.',
    'Interpretar os campos essenciais de um Windows Security Event ID 4688 e conduzir uma triagem estruturada de alerta N1 correlacionando ancestralidade, token e acesso ao LSASS.',
    $md$
## Como isso aparece na telemetria real do SOC

Abaixo está um recorte ilustrativo (com dados de ambiente simulado) de como a criação de um processo suspeito aparece no **Windows Security Event ID 4688** (*A new process has been created*, com auditoria de linha de comando habilitada):

```text
EventID: 4688
TimeCreated (UTC): 2026-12-15T14:22:09Z
Computer: WKSTN-FIN-014.corp.local
SubjectUserSid: S-1-5-21-3623811015-3361044348-30300820-1142
SubjectUserName: m.silva
SubjectDomainName: CORP
NewProcessId: 0x1a4c
NewProcessName: C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe
TokenElevationType: %%1938  (Type 3 — Token limitado / padrão UAC)
MandatoryLabel: S-1-16-8192 (Medium Mandatory Level)
CreatorProcessId: 0x0f20
CreatorProcessName: C:\Program Files\Microsoft Office\root\Office16\WINWORD.EXE
ProcessCommandLine: powershell.exe -NoP -W Hidden -Enc JABjAGwAaQBlAG4AdAA9...
```

### Leitura técnica de cada campo pelo Analista SOC N1

- **`CreatorProcessName` → `NewProcessName`:** `WINWORD.EXE` gerando `powershell.exe` quebra completamente a cadeia pai-filho esperada de um documento de escritório.
- **`ProcessCommandLine`:** flags `-NoP` (`-NoProfile`), `-W Hidden` (janela oculta) e `-Enc` (comando codificado em Base64) são indicadores clássicos de tentativa de evasão durante execução via script (`T1059.001`).
- **`TokenElevationType: %%1938` e `MandatoryLabel: S-1-16-8192`:** mostram que o processo iniciou em nível de integridade **Medium** (não elevado). Isso informa ao analista que, naquele instante exato, o código malicioso executou apenas com os privilégios da conta `m.silva` — mas qualquer evento subsequente mostrando mudança para `High` (`S-1-16-12288`) ou acesso ao `lsass.exe` indicará tentativa ou sucesso de escalação de privilégio.

## Cenário Plausível de Operação SOC N1 (Triagem Estruturada)

**Situação:** às `14:23 UTC`, o SIEM dispara um alerta de severidade Alta na estação `WKSTN-FIN-014` (usuário `m.silva`, departamento financeiro): *"PowerShell oculto iniciado por processo do Microsoft Office"*. Dois minutos depois, surge um alerta complementar de **Sysmon Event ID 10 (`ProcessAccess`)** indicando que `powershell.exe` (PID `6732` / `0x1a4c`) tentou abrir um handle para `C:\Windows\System32\lsass.exe`.

**Raciocínio estruturado do Analista N1 com base na arquitetura do SO:**

1. **Validar a ancestralidade e o binário:** confirma-se que `WINWORD.EXE` (PID `3872` / `0x0f20`) gerou `powershell.exe` (PID `6732` / `0x1a4c`). Não há uso administrativo esperado de PowerShell oculto a partir do Word no setor financeiro.
2. **Avaliar o contexto de segurança (Token e Integridade):** o Event ID 4688 indica `Medium Mandatory Level` (`TokenElevationType` Tipo 3). Como `lsass.exe` roda em nível `System`, uma tentativa de leitura de memória a partir de integridade `Medium` tende a falhar se não houver escalação — mas a própria tentativa confirma **intenção maliciosa ativa (`T1003.001`)**.
3. **Correlacionar eventos subsequentes no host:** verificar no SIEM/EDR se houve criação de arquivos em `%TEMP%` ou `%APPDATA%` (Sysmon ID 11), conexões de saída iniciadas pelo PID `6732` (Sysmon ID 3) ou consultas DNS anômalas (Sysmon ID 22).
4. **Decisão operacional N1:** classificar como **True Positive**, registrar linha do tempo em UTC com PIDs, PPIDs, usuário, linha de comando decodificada e alertas correlacionados, e **escalar imediatamente para SOC N2 / Resposta a Incidentes** solicitando isolamento de rede do host `WKSTN-FIN-014` conforme playbook da organização.
$md$,
    '["No Event ID 4688, cruzar CreatorProcessName, NewProcessName, ProcessCommandLine, TokenElevationType e MandatoryLabel responde quem executou o quê e com qual privilégio.","Mesmo quando um acesso ao lsass.exe parte de integridade Medium, a tentativa combinada com WINWORD -> powershell.exe confirma True Positive de alta prioridade.","Uma escalação N1 -> N2 qualificada inclui linha do tempo em UTC, PIDs/PPIDs, conta envolvida, linha de comando e alertas correlacionados."]'::jsonb,
    5, 6, 'published', timezone('utc', now())
  ),
  (
    v_user_id, v_so21_id,
    'comandos-defensivos-erros-comuns-e-conexoes',
    'Comandos defensivos somente leitura, erros comuns e conexões curriculares',
    'Comandos seguros de inspeção no Windows e Linux, boas práticas de endurecimento (RunAsPPL, auditoria), seis erros clássicos de iniciantes e conexão com os próximos módulos.',
    'Executar comandos somente leitura de inspeção de processos, tokens e capabilities no Windows e Linux e evitar os seis erros mais frequentes na triagem de endpoints.',
    $md$
## Comandos Defensivos Seguros (Somente Leitura)

Os comandos abaixo realizam **apenas inspeção (somente leitura)** e são usados em triagem de endpoints, laboratórios ou validação de baseline — sempre respeitando a autorização formal do ambiente.

### Inspeção em Windows (PowerShell)

```powershell
# 1. Lista PID, PPID, nome e linha de comando completa dos processos ativos.
# Finalidade: identificar relações pai-filho anômalas e argumentos ofuscados.
Get-CimInstance Win32_Process |
  Select-Object ProcessId, ParentProcessId, Name, ExecutablePath, CommandLine |
  Format-Table -AutoSize

# 2. Exibe usuário atual, SID, grupos, nível de integridade e privilégios do token.
# Finalidade: verificar se a sessão possui privilégios sensíveis (ex.: SeDebugPrivilege)
# ou integridade Medium vs. High.
whoami /all
```

> [!TIP]
> **Ferramenta visual oficial (Microsoft Sysinternals):** o **Process Explorer** permite visualizar em tempo real a árvore pai-filho colorida, verificar assinatura digital dos executáveis, inspecionar DLLs carregadas e consultar a aba *Security* de cada processo para ver SIDs, Integrity Level e privilégios ativos do token.

### Inspeção em Linux (Bash)

```bash
# 1. Exibe árvore completa de processos (pai -> filho) com usuário, PID, PPID e argumentos.
# Finalidade: detectar shells iniciados por serviços web ou processos fora do padrão.
ps -efH

# 2. Mostra UID, GID e grupos da sessão atual.
# Finalidade: confirmar identidade efetiva e participação em grupos privilegiados (sudo, docker, adm).
id

# 3. Inspeciona o executável real e a linha de comando de um PID específico via /proc.
# Finalidade: detectar binários apagados em disco ('deleted') que continuam ativos em memória.
ls -la /proc/1/exe
tr '\0' ' ' < /proc/1/cmdline; echo

# 4. Lista binários com capabilities atribuídas no sistema de arquivos (ex.: /usr/bin).
# Finalidade: auditar privilégios granulares fora do modelo tradicional de root/SUID.
getcap /usr/bin/* 2>/dev/null
```

### Boas práticas defensivas diretamente ligadas a este tópico

- **Princípio do menor privilégio:** contas de uso diário não devem operar com token elevado permanente nem como `root`.
- **Proteção do LSASS:** habilitar *Protected Process Light (RunAsPPL)* e *Windows Defender Credential Guard* para impedir leitura indevida de memória do `lsass.exe` mesmo por processos elevados.
- **Telemetria mínima obrigatória:** habilitar auditoria de criação de processos com inclusão de linha de comando (`Event ID 4688`) e complementar com **Sysmon** (Windows) ou **auditd** (Linux).

## Erros Comuns de Analistas Iniciantes e Pontos de Atenção

1. **Julgar um processo apenas pelo nome do executável:** ver `svchost.exe` e assumir legitimidade sem checar o caminho (`C:\Windows\System32\svchost.exe`) e o processo pai (`services.exe`).
2. **Assustar-se com múltiplos `svchost.exe` legítimos:** o Windows executa dezenas de instâncias de `svchost.exe` simultaneamente para isolar serviços; a anomalia está no pai incorreto, caminho incorreto ou linha de comando sem o parâmetro `-k`.
3. **Ignorar o `TokenElevationType` e o nível de integridade:** tratar todo processo de uma conta administradora como se já estivesse elevado, esquecendo que o UAC mantém processos comuns em integridade `Medium` até a elevação explícita.
4. **Classificar todo acesso ao `lsass.exe` como incidente sem verificar o originador:** agentes de EDR, antivírus e processos nativos do próprio Windows também consultam o `lsass.exe` com máscaras restritas (ex.: `0x1000 — PROCESS_QUERY_LIMITED_INFORMATION`). É obrigatório avaliar `SourceImage`, assinatura digital e a máscara `GrantedAccess`.
5. **Esquecer o diretório de execução em Linux:** deixar de checar `/proc/<PID>/exe` quando um processo aparece com nome comum na lista do `ps`, perdendo binários executados a partir de `/tmp`, `/dev/shm` ou já deletados do disco.
6. **Analisar eventos fora de UTC:** comparar um log de endpoint no horário local com um log de firewall em UTC gera reconstrução equivocada da ordem de criação dos processos.

## Conexão com o Restante do Currículo da SOC Academy

| Tópico Futuro | Como este fundamento é aplicado na prática |
| :--- | :--- |
| **SO2.2 — Linux Essencial para Defesa** | Aprofundamento em usuários, permissões POSIX, serviços `systemd` e inspeção avançada de processos no Linux. |
| **SO2.3 — Windows Internals e Administração Defensiva** | Detalhamento de processos críticos do Windows, Registro, tarefas agendadas e comandos defensivos avançados em PowerShell. |
| **SO2.4 — Fundamentos de Active Directory** | Expansão dos tokens e SIDs locais para identidades de domínio, grupos privilegiados, NTLM e tickets Kerberos. |
| **OC5.3 — Windows Event Logs Essenciais** | Investigação operacional de Event IDs `4624`, `4625`, `4672` (privilégios especiais no logon) e `4688`. |
| **OC5.5 — Telemetria Profunda com Sysmon** | Uso prático dos Event IDs `1` (criação de processo), `8` (`CreateRemoteThread`) e `10` (`ProcessAccess` no LSASS). |
| **OC5.6 — Logs e Auditoria em Linux** | Rastreamento de execuções (`execve`), elevações via `sudo` e persistência com `auditd` e `journalctl`. |
| **IR6.6 — Malware, LotL e Persistência** | Reconhecimento de injeção em memória, abuso de LOLBins e técnicas de evasão sobre mecanismos do SO. |
$md$,
    '["Comandos somente leitura como Get-CimInstance Win32_Process, whoami /all, ps -efH, /proc/<PID> e getcap dão visibilidade segura de processos e privilégios.","Habilitar RunAsPPL, Credential Guard, linha de comando no Event ID 4688 e Sysmon/auditd fortalece prevenção e detecção.","Sempre normalize timestamps em UTC e avalie origem, assinatura e máscara GrantedAccess antes de classificar alertas de LSASS ou svchost.exe."]'::jsonb,
    5, 7, 'published', timezone('utc', now())
  )
  ON CONFLICT (topic_id, slug) WHERE (archived_at IS NULL)
  DO UPDATE SET
    title = EXCLUDED.title,
    summary = EXCLUDED.summary,
    objective = EXCLUDED.objective,
    body_markdown = EXCLUDED.body_markdown,
    key_takeaways = EXCLUDED.key_takeaways,
    estimated_minutes = EXCLUDED.estimated_minutes,
    sort_order = EXCLUDED.sort_order,
    status = EXCLUDED.status,
    published_at = COALESCE(public.topic_lessons.published_at, EXCLUDED.published_at),
    updated_at = timezone('utc', now());

  -- ==========================================================================
  -- 4. Clean residual ASCII diagrams from public.topic_contents (F1.3, F1.4, SO2.1)
  --    while preserving literal Event ID 4688 log block in SO2.1!
  -- ==========================================================================
  UPDATE public.topic_contents
  SET body_markdown = regexp_replace(
        body_markdown,
        E'```text\\n  \\[USUÁRIO / CLIENTE\\][\\s\\S]*?```',
        '![Arquitetura Web Multi-Camadas e fluxo seguro de gerenciadores de pacotes](/images/diagrams/f13-web-architecture-packages.svg "Arquitetura Web Multi-Camadas com pontos de telemetria — Diagrama técnico SOC Academy")'
      ),
      updated_at = timezone('utc', now())
  WHERE topic_id = v_f13_id;

  UPDATE public.topic_contents
  SET body_markdown = regexp_replace(
        body_markdown,
        E'```text\\n   HYPERVISOR TIPO 1[\\s\\S]*?```',
        '![Hypervisor Tipo 1 vs Tipo 2 e modos de rede virtual](/images/diagrams/f14-hypervisors-vm-networking.svg "Comparação entre Hypervisor Tipo 1 (Bare-Metal) e Tipo 2 (Hosted) — Diagrama técnico SOC Academy")'
      ),
      updated_at = timezone('utc', now())
  WHERE topic_id = v_f14_id;

  UPDATE public.topic_contents
  SET body_markdown = regexp_replace(
        body_markdown,
        E'```text\\n\\+-------------------------------------------------------------------------\\+[\\s\\S]*?```',
        '![Fronteira User Mode vs Kernel Mode e árvores de processos](/images/diagrams/so21-user-kernel-processes.svg "Separação User Mode (Ring 3) vs. Kernel Mode (Ring 0) e fronteira de syscalls — Diagrama técnico SOC Academy")'
      ),
      updated_at = timezone('utc', now())
  WHERE topic_id = v_so21_id;

  -- ==========================================================================
  -- 5. User-authorized reset of test learning progress ONLY
  --    (Preserves users, profile, settings, UUIDs, slugs, DAG edges, contents, resources & links)
  -- ==========================================================================
  DELETE FROM public.lesson_progress
  WHERE user_id = v_user_id;

  UPDATE public.topic_progress tp
  SET
    status = CASE WHEN tp.topic_id = v_f11_id THEN 'available' ELSE 'locked' END,
    theory_completed = false,
    theory_completed_at = NULL,
    activity_completed = false,
    activity_completed_at = NULL,
    assessment_passed = false,
    assessment_passed_at = NULL,
    started_at = NULL,
    completed_at = NULL,
    updated_at = timezone('utc', now())
  FROM public.topics t
  WHERE t.id = tp.topic_id
    AND t.roadmap_id = v_roadmap_id
    AND t.archived_at IS NULL
    AND tp.user_id = v_user_id;

END $migration$;
