do $$
declare
  v_user_id uuid;
  v_roadmap_id uuid;
  v_t11 uuid;
  v_t12 uuid;
  v_t13 uuid;
  v_t24 uuid;
  v_t32 uuid;
  v_t34 uuid;
  v_t42 uuid;
  v_t44 uuid;
  v_t45 uuid;
  v_t53 uuid;
  v_t54 uuid;
  v_t63 uuid;
  v_t73 uuid;
  v_t81 uuid;
  v_t93 uuid;
  v_res_id uuid;
  v_pilot_md text;
begin
  select id into v_user_id
  from public.profiles
  where lower(email) = 'josuedev.trajano@gmail.com'
  limit 1;

  if v_user_id is null then
    raise notice 'Perfil autorizado nao encontrado; seed da Fase 6 ignorado.';
    return;
  end if;

  select id into v_roadmap_id
  from public.roadmaps
  where user_id = v_user_id
    and slug = 'formacao-soc-n1-blue-team-junior'
    and archived_at is null
  limit 1;

  if v_roadmap_id is null then
    raise notice 'Roadmap principal nao encontrado; seed da Fase 6 ignorado.';
    return;
  end if;

  select id into v_t11 from public.topics where roadmap_id = v_roadmap_id and code = '1.1' and archived_at is null limit 1;
  select id into v_t12 from public.topics where roadmap_id = v_roadmap_id and code = '1.2' and archived_at is null limit 1;
  select id into v_t13 from public.topics where roadmap_id = v_roadmap_id and code = '1.3' and archived_at is null limit 1;
  select id into v_t24 from public.topics where roadmap_id = v_roadmap_id and code = '2.4' and archived_at is null limit 1;
  select id into v_t32 from public.topics where roadmap_id = v_roadmap_id and code = '3.2' and archived_at is null limit 1;
  select id into v_t34 from public.topics where roadmap_id = v_roadmap_id and code = '3.4' and archived_at is null limit 1;
  select id into v_t42 from public.topics where roadmap_id = v_roadmap_id and code = '4.2' and archived_at is null limit 1;
  select id into v_t44 from public.topics where roadmap_id = v_roadmap_id and code = '4.4' and archived_at is null limit 1;
  select id into v_t45 from public.topics where roadmap_id = v_roadmap_id and code = '4.5' and archived_at is null limit 1;
  select id into v_t53 from public.topics where roadmap_id = v_roadmap_id and code = '5.3' and archived_at is null limit 1;
  select id into v_t54 from public.topics where roadmap_id = v_roadmap_id and code = '5.4' and archived_at is null limit 1;
  select id into v_t63 from public.topics where roadmap_id = v_roadmap_id and code = '6.3' and archived_at is null limit 1;
  select id into v_t73 from public.topics where roadmap_id = v_roadmap_id and code = '7.3' and archived_at is null limit 1;
  select id into v_t81 from public.topics where roadmap_id = v_roadmap_id and code = '8.1' and archived_at is null limit 1;
  select id into v_t93 from public.topics where roadmap_id = v_roadmap_id and code = '9.3' and archived_at is null limit 1;

  v_pilot_md := $md$
## 1. Contextualização: por que este tema define a qualidade de um Analista SOC N1

Quando um alerta chega à fila de um Security Operations Center (SOC) — seja originado por um SIEM, um agente EDR ou um log nativo do sistema operacional — ele raramente descreve uma invasão pronta em linguagem humana. Na prática, o alerta descreve **eventos primitivos do sistema operacional**: um processo criou outro processo, uma thread solicitou acesso à memória do `lsass.exe`, um token recebeu privilégios elevados ou um binário foi executado a partir de um diretório temporário.

Um analista que apenas decora nomes de ferramentas ou confia cegamente no veredito automático do SIEM tende a cometer dois erros críticos: encerrar incidentes reais como falso positivo ou escalar alertas rotineiros sem evidência técnica consistente. Dominar a arquitetura do sistema operacional — como ele separa espaço de usuário e kernel, gerencia processos e threads, protege regiões de memória e valida permissões — é o que transforma leitura superficial de logs em **investigação defensiva fundamentada**.

> [!IMPORTANT]
> **Princípio operacional de SOC:** todo ataque bem-sucedido em um endpoint precisa interagir com recursos gerenciados pelo sistema operacional (CPU, processos, memória, arquivos, registro ou rede). Entender o comportamento legítimo desses mecanismos é a linha de base para reconhecer anomalias.

---

## 2. Espaço de Usuário (User Mode) vs. Espaço de Kernel (Kernel Mode)

Os processadores modernos utilizados em servidores e estações corporativas implementam níveis de privilégio em hardware (anéis de proteção). Tanto o Windows quanto o Linux utilizam, na prática, dois modos principais de execução: **User Mode (Modo Usuário / Ring 3)** e **Kernel Mode (Modo Kernel / Ring 0)**.

```text
+-------------------------------------------------------------------------+
|  USER MODE (Ring 3 — Espaço de Usuário)                                 |
|  Cada processo possui espaço de endereçamento virtual isolado e         |
|  tabela própria de handles / descritores de arquivo.                    |
|                                                                         |
|  [Navegador]   [PowerShell / Bash]   [Office]   [Agente Wazuh / App]    |
|        \               |                /               /               |
|         +--------------+---------------+---------------+                |
|                        |  Win32 API / ntdll.dll (Windows)               |
|                        |  glibc / POSIX API     (Linux)                 |
+========================|================================================+
|  FRONTEIRA DE SYSTEM CALL (syscall / sysenter)                          |
|  Pontos de coleta defensiva: ETW, Sysmon, Kernel Callbacks, auditd      |
+========================|================================================+
|  KERNEL MODE (Ring 0 — Espaço de Kernel)                                |
|  Espaço de endereçamento virtual COMPARTILHADO e acesso total ao HW.    |
|                                                                         |
|  [Gerenciador de Processos] [Gerenciador de Memória] [Sistema Arquivos] |
|  [Subsistema de Segurança / Tokens / LSM]   [Drivers de Kernel]         |
+-------------------------------------------------------------------------+
|  HARDWARE (CPU, RAM, Disco, NIC, TPM)                                   |
+-------------------------------------------------------------------------+
```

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

---

## 3. Processos, Threads e Árvore de Processos (Relação Pai-Filho)

Um **programa** armazenado em disco (como `powershell.exe` ou `/usr/bin/python3`) é apenas um arquivo estático. Quando o sistema operacional carrega esse binário na memória para execução, cria-se um **processo** — o contêiner de recursos que agrupa:

- **PID (Process Identifier):** número identificador único enquanto o processo está ativo.
- **PPID (Parent Process Identifier):** PID do processo pai que originou sua criação.
- **Imagem executável e linha de comando:** caminho completo do binário no disco e argumentos passados na invocação.
- **Espaço de memória virtual:** código executável, bibliotecas carregadas (DLLs no Windows, `.so` no Linux), *stack* e *heap*.
- **Contexto de segurança:** *Access Token* (Windows) ou credenciais UID/GID/Capabilities (Linux).
- **Handles / Descritores de arquivo:** referências abertas para arquivos, chaves de Registro, sockets de rede e pipes.

Dentro de um processo executam uma ou mais **threads**. A thread é a unidade efetiva agendada pela CPU para executar instruções. Todas as threads de um mesmo processo compartilham o mesmo espaço de memória virtual e os mesmos handles abertos — motivo pelo qual técnicas de injeção de código costumam criar uma **thread remota** dentro de um processo legítimo já em execução.

### Ancestralidade Pai-Filho na triagem de SOC

No Windows e no Linux, processos nascem formando uma hierarquia previsível. No Linux, o processo inicial PID `1` (`systemd`) origina os serviços do sistema por meio de `fork()`/`clone()` e `execve()`. No Windows, o boot cria uma cadeia estável (`System` PID 4 → `smss.exe` → `wininit.exe` → `services.exe` e `lsass.exe`), enquanto aplicativos interativos abertos pelo usuário costumam descender de `explorer.exe`.

| Processo Observado | Cadeia Pai-Filho Esperada (Normal) | Cadeia Suspeita de Alto Sinal (Investigar) | Técnica Relacionada |
| :--- | :--- | :--- | :--- |
| `svchost.exe` | Pai: `services.exe` · Caminho: `C:\Windows\System32\svchost.exe` | Pai: `cmd.exe`, `powershell.exe` ou `explorer.exe`; binário fora de `System32` | Masquerading (`T1036`) |
| `lsass.exe` | Pai: `wininit.exe` · Instância única · `C:\Windows\System32\lsass.exe` | Múltiplas instâncias, nome parecido (`lsas.exe`, `1sass.exe`) ou acesso externo à memória | Credential Dumping (`T1003.001`) / `T1036` |
| `powershell.exe` / `cmd.exe` | Pai: `explorer.exe`, terminal administrativo ou ferramenta de gestão autorizada | Pai: `winword.exe`, `excel.exe`, `outlook.exe`, `acrord32.exe` ou `wmiprvse.exe` | Command & Scripting Interpreter (`T1059`) |
| `/bin/sh` ou `/bin/bash` | Pai: `sshd`, `login`, `systemd` ou sessão interativa de administrador | Pai: `nginx`, `apache2`, `php-fpm`, `java` ou `postgres` (usuário `www-data`) | Web Shell / Execução Remota (`T1059.004`) |

> [!WARNING]
> **Ponto de atenção (Masquerading — MITRE ATT&CK T1036):** nunca valide um processo olhando apenas o nome do arquivo. Um atacante pode renomear um executável malicioso para `svchost.exe` dentro de `C:\Users\Public\`. Sempre verifique em conjunto: **caminho completo da imagem**, **processo pai (PPID)**, **assinatura digital**, **hash** e **linha de comando completa**.

---

## 4. Memória Virtual, Permissões de Páginas e Vetores em Memória

Cada processo em espaço de usuário enxerga um mapa contínuo de memória virtual traduzido pelo sistema operacional e pela MMU (*Memory Management Unit*) para endereços físicos na RAM. Esse espaço é dividido em **páginas** com permissões explícitas controladas pelo kernel:

- **Leitura (`R` / `PAGE_READONLY`):** dados constantes que não devem ser alterados.
- **Leitura e Escrita (`RW` / `PAGE_READWRITE`):** variáveis, *stack* e *heap* (dados não executáveis).
- **Leitura e Execução (`RX` / `PAGE_EXECUTE_READ`):** código compilado do programa e bibliotecas legítimas.
- **Leitura, Escrita e Execução (`RWX` / `PAGE_EXECUTE_READWRITE`):** região que permite gravar bytes e executá-los em seguida — legítima em cenários específicos (como compiladores JIT de navegadores e .NET), mas fortemente associada a *shellcode* e *loaders* em memória quando aparece em processos comuns.

### Por que memória virtual é tema central em alertas N1

1. **Process Injection (`MITRE ATT&CK T1055`):** em vez de gravar um executável suspeito no disco, um atacante aloca memória em outro processo em execução (ex.: `VirtualAllocEx`), grava o código malicioso (`WriteProcessMemory`) e força sua execução via thread remota (`CreateRemoteThread`). Isso permite herdar o contexto de rede e a aparência de um processo confiável. No monitoramento Windows, esse padrão gera eventos críticos como **Sysmon Event ID 8 (`CreateRemoteThread`)** e **Sysmon Event ID 10 (`ProcessAccess`)**.
2. **OS Credential Dumping — LSASS Memory (`MITRE ATT&CK T1003.001`):** no Windows, o processo `lsass.exe` (*Local Security Authority Subsystem Service*) valida logons e mantém material criptográfico de sessões ativas em memória (hashes NTLM e tickets Kerberos). Quando um processo não autorizado solicita acesso de leitura à memória do `lsass.exe` (por exemplo, para gerar um *minidump* com utilitários legítimos ou ferramentas ofensivas), trata-se de um dos alertas de maior criticidade no SOC.
3. **Execução sem arquivo em disco (Fileless):** comandos PowerShell ofuscados ou scripts carregados diretamente na memória evitam criação de binários tradicionais no disco, reforçando por que a análise de **linha de comando** e **telemetria comportamental** é indispensável.

---

## 5. Sistema de Arquivos, Handles e o Pseudo-Sistema `/proc`

O sistema de arquivos organiza dados persistentes e também serve de superfície de detecção para o analista:

- **No Windows (NTFS):** binários legítimos do sistema residem em diretórios protegidos como `C:\Windows\System32` e `C:\Program Files`. Execuções iniciadas a partir de caminhos graváveis por qualquer usuário padrão — como `C:\Users\<usuario>\AppData\Local\Temp\`, `C:\Users\Public\` ou `C:\ProgramData\` — merecem escrutínio imediato. Além disso, o kernel controla todo acesso a arquivos, processos e chaves do Registro por meio de **handles** validados contra o token do processo solicitante.
- **No Linux (VFS e `/proc`):** diretórios graváveis por usuários comuns como `/tmp`, `/var/tmp` e `/dev/shm` (memória compartilhada em RAM) são alvos recorrentes para staging de artefatos. O pseudo-sistema de arquivos **`/proc`** (documentado na página de manual `proc(5)`) expõe diretamente estruturas internas do kernel para cada processo ativo:
  - `/proc/<PID>/cmdline`: linha de comando exata com a qual o processo foi iniciado.
  - `/proc/<PID>/exe`: link simbólico apontando para o executável em disco (se exibir `(deleted)`, o binário foi apagado do disco mas continua rodando em memória — forte indício suspeito).
  - `/proc/<PID>/status`: mostra UID/GID reais e efetivos, PPID e máscaras de *capabilities* (`CapEff`).
  - `/proc/<PID>/fd`: lista os descritores de arquivo e sockets mantidos abertos pelo processo.

---

## 6. Modelos de Permissão, Access Tokens e Elevação de Privilégios

O controle de acesso do sistema operacional responde a uma pergunta simples: **"esta identidade tem autorização para realizar esta ação sobre este objeto?"**. Windows e Linux implementam esse controle com mecanismos próprios que aparecem diretamente nos logs do SOC.

### Modelo de Segurança do Windows

1. **SID (Security Identifier):** identificador único e imutável atribuído a cada usuário, grupo ou conta de máquina (por exemplo, contas administrativas locais terminam em `-500`; `S-1-5-18` representa `NT AUTHORITY\SYSTEM`).
2. **Access Token:** estrutura mantida no kernel que acompanha cada processo e thread, contendo o SID do usuário, os grupos aos quais pertence, os **privilégios** específicos (como `SeDebugPrivilege`, que permite inspecionar/depurar processos de outros usuários) e o estado de elevação.
3. **Mandatory Integrity Control (Níveis de Integridade):** além de permissões ACL (DACL/SACL), processos recebem um rótulo de integridade:
   - **Low:** sandboxes de navegador (acesso altamente restrito).
   - **Medium:** processos padrão de usuário comum (e de administradores antes de elevar via UAC).
   - **High:** processos elevados via UAC ("Executar como administrador").
   - **System:** serviços críticos do núcleo (`SYSTEM`).
4. **UAC e `TokenElevationType`:** sob o *User Account Control*, quando um administrador faz logon, o Windows cria um token filtrado (**Tipo 3 — Limited**, integridade *Medium*) para uso diário e reserva o token elevado (**Tipo 2 — Elevated**, integridade *High*) apenas para ações explicitamente elevadas. Em **Event ID 4688**, inspecionar `TokenElevationType` e `MandatoryLabel` revela se o processo rodou como usuário comum ou com privilégios administrativos ativos.

### Modelo de Segurança do Linux

1. **Identidades UID/GID (`credentials(7)`):** cada processo possui *Real UID*, *Effective UID* (`euid`, usada na maioria das verificações de permissão) e *Saved Set-User-ID*. `UID 0` corresponde ao superusuário `root`.
2. **Permissões POSIX e bits especiais:** cada arquivo define leitura (`r`), escrita (`w`) e execução (`x`) para dono, grupo e outros. O bit **SUID (`4xxx`)** faz um binário executar temporariamente com a identidade efetiva do seu proprietário (ex.: `/usr/bin/passwd` precisa alterar `/etc/shadow`). Binários com SUID mal configurados são vetor clássico de escalação de privilégios (`MITRE ATT&CK T1548.001`).
3. **Linux Capabilities (`capabilities(7)`):** em vez de conceder poder total de `root`, o kernel moderno divide privilégios em unidades granulares — como `CAP_NET_BIND_SERVICE` (abrir portas abaixo de 1024), `CAP_SETUID` (alterar UID do processo) e `CAP_SYS_ADMIN`. Se um binário de interpretação (como Python ou Perl) receber `CAP_SETUID`, um usuário comum pode escalar para `root` sem usar `sudo`.

---

## 7. Como isso aparece na telemetria real do SOC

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

---

## 8. Cenário Plausível de Operação SOC N1 (Triagem Estruturada)

**Situação:** às `14:23 UTC`, o SIEM dispara um alerta de severidade Alta na estação `WKSTN-FIN-014` (usuário `m.silva`, departamento financeiro): *"PowerShell oculto iniciado por processo do Microsoft Office"*. Dois minutos depois, surge um alerta complementar de **Sysmon Event ID 10 (`ProcessAccess`)** indicando que `powershell.exe` (PID `6732` / `0x1a4c`) tentou abrir um handle para `C:\Windows\System32\lsass.exe`.

**Raciocínio estruturado do Analista N1 com base na arquitetura do SO:**

1. **Validar a ancestralidade e o binário:** confirma-se que `WINWORD.EXE` (PID `3872`) gerou `powershell.exe` (PID `6732`). Não há uso administrativo esperado de PowerShell oculto a partir do Word no setor financeiro.
2. **Avaliar o contexto de segurança (Token e Integridade):** o Event ID 4688 indica `Medium Mandatory Level` (`TokenElevationType` Tipo 3). Como `lsass.exe` roda em nível `System`, uma tentativa de leitura de memória a partir de integridade `Medium` tende a falhar se não houver escalação — mas a própria tentativa confirma **intenção maliciosa ativa (`T1003.001`)**.
3. **Correlacionar eventos subsequentes no host:** verificar no SIEM/EDR se houve criação de arquivos em `%TEMP%` ou `%APPDATA%` (Sysmon ID 11), conexões de saída iniciadas pelo PID `6732` (Sysmon ID 3) ou consultas DNS anômalas (Sysmon ID 22).
4. **Decisão operacional N1:** classificar como **True Positive**, registrar linha do tempo em UTC com PIDs, PPIDs, usuário, linha de comando decodificada e alertas correlacionados, e **escalar imediatamente para SOC N2 / Resposta a Incidentes** solicitando isolamento de rede do host `WKSTN-FIN-014` conforme playbook da organização.

---

## 9. Comandos Defensivos Seguros (Somente Leitura) e Boas Práticas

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

---

## 10. Erros Comuns de Analistas Iniciantes e Pontos de Atenção

1. **Julgar um processo apenas pelo nome do executável:** ver `svchost.exe` e assumir legitimidade sem checar o caminho (`C:\Windows\System32\svchost.exe`) e o processo pai (`services.exe`).
2. **Assustar-se com múltiplos `svchost.exe` legítimos:** o Windows executa dezenas de instâncias de `svchost.exe` simultaneamente para isolar serviços; a anomalia está no pai incorreto, caminho incorreto ou linha de comando sem o parâmetro `-k`.
3. **Ignorar o `TokenElevationType` e o nível de integridade:** tratar todo processo de uma conta administradora como se já estivesse elevado, esquecendo que o UAC mantém processos comuns em integridade `Medium` até a elevação explícita.
4. **Classificar todo acesso ao `lsass.exe` como incidente sem verificar o originador:** agentes de EDR, antivírus e processos nativos do próprio Windows também consultam o `lsass.exe` com máscaras restritas (ex.: `0x1000 — PROCESS_QUERY_LIMITED_INFORMATION`). É obrigatório avaliar `SourceImage`, assinatura digital e a máscara `GrantedAccess`.
5. **Esquecer o diretório de execução em Linux:** deixar de checar `/proc/<PID>/exe` quando um processo aparece com nome comum na lista do `ps`, perdendo binários executados a partir de `/tmp`, `/dev/shm` ou já deletados do disco.
6. **Analisar eventos fora de UTC:** comparar um log de endpoint no horário local com um log de firewall em UTC gera reconstrução equivocada da ordem de criação dos processos.

---

## 11. Conexão com o Restante do Currículo da SOC Academy

| Tópico Futuro | Como este fundamento é aplicado na prática |
| :--- | :--- |
| **1.2 — Linux Essencial para Defesa** | Aprofundamento em usuários, permissões POSIX, serviços `systemd` e inspeção avançada de processos no Linux. |
| **1.3 — Windows Internals Essencial** | Detalhamento de processos críticos do Windows, Registro, tarefas agendadas e comandos defensivos avançados em PowerShell. |
| **1.4 — Fundamentos de Active Directory** | Expansão dos tokens e SIDs locais para identidades de domínio, grupos privilegiados, NTLM e tickets Kerberos. |
| **4.2 — Windows Event Logs Essenciais** | Investigação operacional de Event IDs `4624`, `4625`, `4672` (privilégios especiais no logon) e `4688`. |
| **4.4 — Telemetria Profunda com Sysmon** | Uso prático dos Event IDs `1` (criação de processo), `8` (`CreateRemoteThread`) e `10` (`ProcessAccess` no LSASS). |
| **4.5 — Logs e Auditoria em Linux** | Rastreamento de execuções (`execve`), elevações via `sudo` e persistência com `auditd` e `journalctl`. |
| **7.3 — Malware, LotL e Persistência** | Reconhecimento de injeção em memória, abuso de LOLBins e técnicas de evasão sobre mecanismos do SO. |

---

## 12. Referências Oficiais Utilizadas

Todas as fontes abaixo estão catalogadas na **Biblioteca de Recursos** da SOC Academy e vinculadas a este tópico:

- **Microsoft Learn (Documentação Oficial):** *User Mode and Kernel Mode — Windows Drivers* — explicação oficial da separação de anéis, memória virtual isolada vs. compartilhada e impacto de falhas.
- **Microsoft Learn (Documentação Oficial):** *Processes and Threads (Win32)* e *Access Tokens (Win32)* — estrutura de processos, threads, SIDs, tokens primários e níveis de integridade.
- **Microsoft Learn (Documentação Oficial):** *4688(S): A new process has been created* — detalhamento dos campos `TokenElevationType`, `MandatoryLabel`, `CreatorProcessName` e auditoria de linha de comando.
- **Microsoft Sysinternals (Ferramenta Oficial):** *Process Explorer* e *Sysmon* — inspeção ao vivo de processos/tokens e coleta de telemetria profunda de endpoint.
- **Linux man-pages / man7.org (Documentação Oficial):** `proc(5)`, `credentials(7)` e `capabilities(7)` — pseudo-sistema `/proc`, modelo de UID/GID e capabilities granulares do kernel Linux.
- **MITRE ATT&CK (Framework Oficial):** técnicas `T1055` (*Process Injection*), `T1003.001` (*OS Credential Dumping: LSASS Memory*), `T1036` (*Masquerading*) e `T1548` (*Abuse Elevation Control Mechanism*).
$md$;

  -- Upsert idempotente do conteúdo piloto do tópico 1.1
  if v_t11 is not null and not exists (
    select 1 from public.topic_contents
    where user_id = v_user_id and topic_id = v_t11 and archived_at is null
  ) then
    insert into public.topic_contents (
      user_id,
      topic_id,
      status,
      version,
      summary,
      body_markdown,
      learning_objectives,
      key_takeaways,
      estimated_read_minutes,
      editorial_notes,
      published_at
    )
    values (
      v_user_id,
      v_t11,
      'published',
      1,
      'Base técnica essencial sobre separação User Mode vs. Kernel Mode, anatomia de processos e threads, memória virtual, sistema de arquivos e modelos de permissão (Windows e Linux) aplicados diretamente à triagem de alertas em um SOC N1.',
      trim(v_pilot_md),
      jsonb_build_array(
        'Diferenciar espaço de usuário (User Mode) e espaço de kernel (Kernel Mode), compreendendo a fronteira de syscalls e os pontos de coleta de telemetria defensiva.',
        'Interpretar relações pai-filho de processos, caminhos de executáveis e linhas de comando para separar atividade legítima de anomalias como Masquerading (T1036).',
        'Explicar como memória virtual e permissões de páginas (RW/RX/RWX) se relacionam com Process Injection (T1055) e acesso indevido ao LSASS (T1003.001).',
        'Distinguir modelos de privilégio do Windows (SID, Access Token, UAC, Integrity Level) e do Linux (UID/GID, POSIX, SUID e Capabilities) ao ler eventos como Event ID 4688 e saídas de /proc.'
      ),
      jsonb_build_array(
        'User Mode isola a memória virtual de cada processo; Kernel Mode compartilha um único espaço de memória com acesso total ao hardware.',
        'Nunca julgue um processo apenas pelo nome do arquivo: valide sempre imagem completa, processo pai (PPID), linha de comando, assinatura e contexto de privilégio.',
        'No Event ID 4688, TokenElevationType (1/Full, 2/Elevated, 3/Limited) e MandatoryLabel (Medium vs. High/System) indicam o poder real do processo criado.',
        'No Linux, /proc/<PID>/exe, /proc/<PID>/cmdline e capabilities(7) expõem evidências diretas de execução suspeita e caminhos alternativos de escalação de privilégio.'
      ),
      35,
      'Conteúdo piloto oficial da Fase 6 (v0.3.0) produzido para validação qualitativa antes da escala dos demais 38 tópicos.',
      now()
    );
  end if;

  -- Biblioteca oficial verificada (URLs validadas com HTTP 200)
  -- 1..14: Referências técnicas oficiais de SO, processos, permissões, telemetria e ATT&CK (muitas vinculadas ao tópico 1.1)
  -- 15..22: Referências oficiais de SIEM, Redes, IR, Web, Frameworks, Cursos e Laboratórios SOC N1

  -- 1
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'User Mode and Kernel Mode — Windows Drivers', 'Documentação oficial da Microsoft explicando separação entre espaço de usuário e modo kernel, isolamento de memória virtual e impacto de falhas em drivers.', 'https://learn.microsoft.com/en-us/windows-hardware/drivers/gettingstarted/user-mode-and-kernel-mode', 'Microsoft Learn', 'Documentação Oficial', 'official_docs', 'documentation', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://learn.microsoft.com/en-us/windows-hardware/drivers/gettingstarted/user-mode-and-kernel-mode' and archived_at is null;
  if v_res_id is not null and v_t11 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t11, v_res_id, 'primary_reference', 1) on conflict do nothing;
  end if;
  if v_res_id is not null and v_t13 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t13, v_res_id, 'official_doc', 1) on conflict do nothing;
  end if;

  -- 2
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Processes and Threads — Win32 Apps', 'Referência técnica oficial da arquitetura Win32 sobre processos, threads, espaço de endereçamento virtual e ciclo de vida de execução no Windows.', 'https://learn.microsoft.com/en-us/windows/win32/procthread/processes-and-threads', 'Microsoft Learn', 'Documentação Oficial', 'official_docs', 'documentation', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://learn.microsoft.com/en-us/windows/win32/procthread/processes-and-threads' and archived_at is null;
  if v_res_id is not null and v_t11 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t11, v_res_id, 'primary_reference', 2) on conflict do nothing;
  end if;
  if v_res_id is not null and v_t13 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t13, v_res_id, 'official_doc', 2) on conflict do nothing;
  end if;

  -- 3
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Access Tokens — Windows Security Architecture', 'Especificação oficial de tokens de acesso do Windows: SIDs, grupos, privilégios, tokens primários, impersonação e níveis de integridade.', 'https://learn.microsoft.com/en-us/windows/win32/secauthz/access-tokens', 'Microsoft Learn', 'Documentação Oficial', 'official_docs', 'documentation', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://learn.microsoft.com/en-us/windows/win32/secauthz/access-tokens' and archived_at is null;
  if v_res_id is not null and v_t11 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t11, v_res_id, 'primary_reference', 3) on conflict do nothing;
  end if;
  if v_res_id is not null and v_t13 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t13, v_res_id, 'official_doc', 3) on conflict do nothing;
  end if;

  -- 4
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Event ID 4688: A new process has been created', 'Documentação oficial de auditoria do Windows detalhando todos os campos do Event ID 4688, incluindo TokenElevationType, MandatoryLabel e ProcessCommandLine.', 'https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-10/security/threat-protection/auditing/event-4688', 'Microsoft Learn', 'Documentação Oficial', 'official_docs', 'documentation', 'intermediate', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-10/security/threat-protection/auditing/event-4688' and archived_at is null;
  if v_res_id is not null and v_t11 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t11, v_res_id, 'official_doc', 4) on conflict do nothing;
  end if;
  if v_res_id is not null and v_t42 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t42, v_res_id, 'primary_reference', 1) on conflict do nothing;
  end if;

  -- 5
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Linux Manual Page — proc(5)', 'Manual oficial do pseudo-sistema de arquivos /proc no Linux: inspeção de /proc/[pid]/cmdline, exe, status, fd e estruturas de processo expostas pelo kernel.', 'https://man7.org/linux/man-pages/man5/proc.5.html', 'Linux man-pages (man7.org)', 'Documentação Oficial', 'official_docs', 'documentation', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://man7.org/linux/man-pages/man5/proc.5.html' and archived_at is null;
  if v_res_id is not null and v_t11 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t11, v_res_id, 'official_doc', 5) on conflict do nothing;
  end if;
  if v_res_id is not null and v_t12 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t12, v_res_id, 'official_doc', 1) on conflict do nothing;
  end if;

  -- 6
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Linux Manual Page — credentials(7)', 'Referência oficial sobre identidades de processos no Linux: PID, PPID, Real/Effective/Saved UID e GID e herança de credenciais.', 'https://man7.org/linux/man-pages/man7/credentials.7.html', 'Linux man-pages (man7.org)', 'Documentação Oficial', 'official_docs', 'documentation', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://man7.org/linux/man-pages/man7/credentials.7.html' and archived_at is null;
  if v_res_id is not null and v_t11 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t11, v_res_id, 'official_doc', 6) on conflict do nothing;
  end if;
  if v_res_id is not null and v_t12 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t12, v_res_id, 'official_doc', 2) on conflict do nothing;
  end if;

  -- 7
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Linux Manual Page — capabilities(7)', 'Documentação oficial de Linux Capabilities, explicando a divisão granular de privilégios de superusuário (CAP_SETUID, CAP_NET_BIND_SERVICE, CAP_SYS_ADMIN).', 'https://man7.org/linux/man-pages/man7/capabilities.7.html', 'Linux man-pages (man7.org)', 'Documentação Oficial', 'official_docs', 'documentation', 'intermediate', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://man7.org/linux/man-pages/man7/capabilities.7.html' and archived_at is null;
  if v_res_id is not null and v_t11 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t11, v_res_id, 'complementary', 7) on conflict do nothing;
  end if;
  if v_res_id is not null and v_t45 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t45, v_res_id, 'official_doc', 1) on conflict do nothing;
  end if;

  -- 8
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Microsoft Sysinternals — Process Explorer', 'Ferramenta oficial da suíte Sysinternals para inspecionar árvore pai-filho, DLLs carregadas, handles abertos, assinatura digital e tokens de segurança em tempo real.', 'https://learn.microsoft.com/en-us/sysinternals/downloads/process-explorer', 'Microsoft Sysinternals', 'Ferramenta Oficial', 'security_tools', 'tool', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://learn.microsoft.com/en-us/sysinternals/downloads/process-explorer' and archived_at is null;
  if v_res_id is not null and v_t11 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t11, v_res_id, 'complementary', 8) on conflict do nothing;
  end if;
  if v_res_id is not null and v_t13 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t13, v_res_id, 'primary_reference', 4) on conflict do nothing;
  end if;

  -- 9
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Microsoft Sysinternals — Sysmon', 'Serviço e driver de sistema oficial para telemetria avançada no Windows: criação de processos (ID 1), rede (ID 3), injeção de threads (ID 8) e acesso a processos (ID 10).', 'https://learn.microsoft.com/en-us/sysinternals/downloads/sysmon', 'Microsoft Sysinternals', 'Ferramenta Oficial', 'security_tools', 'tool', 'intermediate', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://learn.microsoft.com/en-us/sysinternals/downloads/sysmon' and archived_at is null;
  if v_res_id is not null and v_t44 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t44, v_res_id, 'primary_reference', 1) on conflict do nothing;
  end if;

  -- 10
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'MITRE ATT&CK — T1055: Process Injection', 'Catalogação oficial de técnicas de injeção de código em espaço de endereçamento de processos legítimos, incluindo detecções e mitigações.', 'https://attack.mitre.org/techniques/T1055/', 'MITRE ATT&CK', 'Framework Oficial', 'frameworks', 'framework', 'intermediate', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://attack.mitre.org/techniques/T1055/' and archived_at is null;
  if v_res_id is not null and v_t11 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t11, v_res_id, 'complementary', 9) on conflict do nothing;
  end if;
  if v_res_id is not null and v_t73 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t73, v_res_id, 'primary_reference', 1) on conflict do nothing;
  end if;

  -- 11
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'MITRE ATT&CK — T1003.001: OS Credential Dumping (LSASS Memory)', 'Detalhamento técnico da extração de credenciais a partir da memória do processo lsass.exe, fontes de dados de detecção e controles de mitigação.', 'https://attack.mitre.org/techniques/T1003/001/', 'MITRE ATT&CK', 'Framework Oficial', 'frameworks', 'framework', 'intermediate', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://attack.mitre.org/techniques/T1003/001/' and archived_at is null;
  if v_res_id is not null and v_t11 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t11, v_res_id, 'complementary', 10) on conflict do nothing;
  end if;
  if v_res_id is not null and v_t44 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t44, v_res_id, 'official_doc', 2) on conflict do nothing;
  end if;

  -- 12
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'MITRE ATT&CK — T1036: Masquerading', 'Descrição oficial das técnicas em que adversários manipulam nomes e caminhos de processos ou arquivos para se passarem por componentes legítimos do sistema.', 'https://attack.mitre.org/techniques/T1036/', 'MITRE ATT&CK', 'Framework Oficial', 'frameworks', 'framework', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://attack.mitre.org/techniques/T1036/' and archived_at is null;
  if v_res_id is not null and v_t11 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t11, v_res_id, 'complementary', 11) on conflict do nothing;
  end if;

  -- 13
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'MITRE ATT&CK — T1548: Abuse Elevation Control Mechanism', 'Técnicas de abuso de controles nativos de elevação de privilégio (UAC no Windows, SUID/SGID e sudo no Linux) e estratégias de detecção.', 'https://attack.mitre.org/techniques/T1548/', 'MITRE ATT&CK', 'Framework Oficial', 'frameworks', 'framework', 'intermediate', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://attack.mitre.org/techniques/T1548/' and archived_at is null;
  if v_res_id is not null and v_t11 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t11, v_res_id, 'complementary', 12) on conflict do nothing;
  end if;

  -- 14
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'MITRE ATT&CK Enterprise Matrix', 'Base de conhecimento global de táticas, técnicas e procedimentos adversariais amplamente utilizada em detecção, triagem e mapeamento de alertas em SOC.', 'https://attack.mitre.org/', 'MITRE ATT&CK', 'Framework Oficial', 'frameworks', 'framework', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://attack.mitre.org/' and archived_at is null;
  if v_res_id is not null and v_t34 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t34, v_res_id, 'primary_reference', 1) on conflict do nothing;
  end if;

  -- 15
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'NIST NICE Workforce Framework for Cybersecurity', 'Taxonomia oficial de competências, conhecimentos e tarefas profissionais para papéis defensivos como Cyber Defense Analyst e Incident Responder.', 'https://www.nist.gov/itl/applied-cybersecurity/nice/nice-framework-resource-center', 'NIST', 'Framework Oficial', 'frameworks', 'framework', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://www.nist.gov/itl/applied-cybersecurity/nice/nice-framework-resource-center' and archived_at is null;
  if v_res_id is not null and v_t32 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t32, v_res_id, 'official_doc', 1) on conflict do nothing;
  end if;

  -- 16
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'CISA Incident and Vulnerability Response Playbooks', 'Guias operacionais padronizados pela CISA para detecção, análise, contenção, erradicação e recuperação de incidentes cibernéticos.', 'https://www.cisa.gov/resources-tools/resources/federal-government-cybersecurity-incident-and-vulnerability-response-playbooks', 'CISA', 'Guia Técnico Oficial', 'technical_guides', 'guide', 'intermediate', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://www.cisa.gov/resources-tools/resources/federal-government-cybersecurity-incident-and-vulnerability-response-playbooks' and archived_at is null;
  if v_res_id is not null and v_t81 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t81, v_res_id, 'primary_reference', 1) on conflict do nothing;
  end if;

  -- 17
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Wazuh Official Documentation', 'Documentação completa do Wazuh SIEM/XDR open source: arquitetura de agentes, decoders, regras XML, File Integrity Monitoring e mapeamento MITRE ATT&CK.', 'https://documentation.wazuh.com/', 'Wazuh', 'Documentação Oficial', 'official_docs', 'documentation', 'intermediate', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://documentation.wazuh.com/' and archived_at is null;
  if v_res_id is not null and v_t53 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t53, v_res_id, 'primary_reference', 1) on conflict do nothing;
  end if;

  -- 18
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'SigmaHQ — Generic Signature Format for SIEM Systems', 'Projeto aberto de regras portáveis de detecção em YAML convertíveis para consultas Splunk, KQL, Wazuh e Elastic.', 'https://sigmahq.io/', 'SigmaHQ', 'Ferramenta e Padrão Aberto', 'security_tools', 'repository', 'intermediate', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://sigmahq.io/' and archived_at is null;
  if v_res_id is not null and v_t93 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t93, v_res_id, 'primary_reference', 1) on conflict do nothing;
  end if;

  -- 19
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Wireshark Official User Guide & Documentation', 'Guia oficial do Wireshark para captura de pacotes, filtros de exibição (display filters) e reconstrução de fluxos TCP/HTTP/DNS em arquivos PCAP.', 'https://www.wireshark.org/docs/', 'Wireshark Foundation', 'Guia Técnico Oficial', 'technical_guides', 'guide', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://www.wireshark.org/docs/' and archived_at is null;
  if v_res_id is not null and v_t24 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t24, v_res_id, 'primary_reference', 1) on conflict do nothing;
  end if;

  -- 20
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'OWASP Top 10 Web Application Security Risks', 'Referência aberta dos dez riscos mais críticos em aplicações web, essencial para reconhecer tentativas de SQLi, XSS e abuso de controle de acesso em logs e WAF.', 'https://owasp.org/www-project-top-ten/', 'OWASP Foundation', 'Material de Referência Oficial', 'reference_articles', 'article', 'intermediate', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://owasp.org/www-project-top-ten/' and archived_at is null;
  if v_res_id is not null and v_t63 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t63, v_res_id, 'primary_reference', 1) on conflict do nothing;
  end if;

  -- 21
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Microsoft Learn — Security Operations Analyst (SC-200)', 'Trilha gratuita oficial da Microsoft cobrindo consultas KQL, investigação de alertas no Microsoft Sentinel e triagem no Microsoft Defender XDR.', 'https://learn.microsoft.com/en-us/credentials/certifications/security-operations-analyst/', 'Microsoft Learn', 'Curso Oficial Gratuito', 'courses_platforms', 'course', 'intermediate', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://learn.microsoft.com/en-us/credentials/certifications/security-operations-analyst/' and archived_at is null;
  if v_res_id is not null and v_t54 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t54, v_res_id, 'primary_reference', 1) on conflict do nothing;
  end if;

  -- 22
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Cisco Networking Academy — Junior Cybersecurity Analyst Career Path', 'Trilha gratuita estruturada da Cisco cobrindo fundamentos de redes, sistemas operacionais, defesa de endpoints e operações iniciais de SOC.', 'https://www.netacad.com/careers/junior-cybersecurity-analyst', 'Cisco Networking Academy', 'Curso Oficial Gratuito', 'courses_platforms', 'course', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://www.netacad.com/careers/junior-cybersecurity-analyst' and archived_at is null;
  if v_res_id is not null and v_t32 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t32, v_res_id, 'complementary', 2) on conflict do nothing;
  end if;

  -- 23
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'LetsDefend — Blue Team & SOC Training Platform', 'Ambiente prático de simulação de fila de alertas de SOC com SIEM, EDR, análise de e-mails e playbooks de triagem N1.', 'https://letsdefend.io/', 'LetsDefend', 'Plataforma de Laboratórios', 'labs_practice', 'lab', 'beginner', 'en', false)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://letsdefend.io/' and archived_at is null;
  if v_res_id is not null and v_t32 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t32, v_res_id, 'practice_lab', 3) on conflict do nothing;
  end if;

  -- 24
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Blue Team Labs Online (BTLO)', 'Plataforma de investigações práticas defensivas baseadas em artefatos reais de logs, PCAPs, Windows/Linux e resposta a incidentes.', 'https://blueteamlabs.online/', 'Security Blue Team', 'Plataforma de Laboratórios', 'labs_practice', 'lab', 'intermediate', 'en', false)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://blueteamlabs.online/' and archived_at is null;
  if v_res_id is not null and v_t44 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t44, v_res_id, 'practice_lab', 3) on conflict do nothing;
  end if;

  -- 25
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'CyberDefenders — Blue Team Labs & Challenges', 'Desafios práticos de Blue Team, análise de logs, DFIR e Threat Hunting com cenários realistas de investigação SOC.', 'https://cyberdefenders.org/', 'CyberDefenders', 'Plataforma de Laboratórios', 'labs_practice', 'lab', 'intermediate', 'en', false)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://cyberdefenders.org/' and archived_at is null;
  if v_res_id is not null and v_t81 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_t81, v_res_id, 'practice_lab', 2) on conflict do nothing;
  end if;
end $$;
