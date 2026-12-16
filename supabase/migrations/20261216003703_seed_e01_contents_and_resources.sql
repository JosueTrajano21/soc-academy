-- SOC Academy — Conteúdos Educacionais da Etapa E01 (F1.1 a F1.4) e Recursos Curados
-- Migração estritamente aditiva e idempotente:
-- - Preserva integralmente o tópico piloto SO2.1, UUIDs, slugs, dependências, progresso e os 25 recursos existentes.
-- - Publica conteúdos aprofundados para F1.1, F1.2, F1.3 e F1.4.
-- - Cataloga 25 referências oficiais verificadas (HTTP 200) na Biblioteca e cria vínculos coerentes.

do $$
declare
  v_user_id uuid;
  v_roadmap_id uuid;
  v_f11 uuid;
  v_f12 uuid;
  v_f13 uuid;
  v_f14 uuid;
  v_so22 uuid;
  v_so23 uuid;
  v_r32 uuid;
  v_ap74 uuid;
  v_res_id uuid;
  v_f11_md text;
  v_f12_md text;
  v_f13_md text;
  v_f14_md text;
begin
  select id into v_user_id
  from public.profiles
  where lower(email) = 'josuedev.trajano@gmail.com'
  limit 1;

  if v_user_id is null then
    raise notice 'Perfil autorizado nao encontrado; seed da Etapa E01 ignorado.';
    return;
  end if;

  select id into v_roadmap_id
  from public.roadmaps
  where user_id = v_user_id
    and slug = 'formacao-soc-n1-blue-team-junior'
    and archived_at is null
  limit 1;

  if v_roadmap_id is null then
    raise notice 'Roadmap principal nao encontrado; seed da Etapa E01 ignorado.';
    return;
  end if;

  select id into v_f11 from public.topics where roadmap_id = v_roadmap_id and code = 'F1.1' and archived_at is null limit 1;
  select id into v_f12 from public.topics where roadmap_id = v_roadmap_id and code = 'F1.2' and archived_at is null limit 1;
  select id into v_f13 from public.topics where roadmap_id = v_roadmap_id and code = 'F1.3' and archived_at is null limit 1;
  select id into v_f14 from public.topics where roadmap_id = v_roadmap_id and code = 'F1.4' and archived_at is null limit 1;
  select id into v_so22 from public.topics where roadmap_id = v_roadmap_id and code = 'SO2.2' and archived_at is null limit 1;
  select id into v_so23 from public.topics where roadmap_id = v_roadmap_id and code = 'SO2.3' and archived_at is null limit 1;
  select id into v_r32 from public.topics where roadmap_id = v_roadmap_id and code = 'R3.2' and archived_at is null limit 1;
  select id into v_ap74 from public.topics where roadmap_id = v_roadmap_id and code = 'AP7.4' and archived_at is null limit 1;

  -- =========================================================================
  -- F1.1 — Hardware, Arquitetura de Computadores e Fluxo de Inicialização
  -- =========================================================================
  v_f11_md := $f11_md$
## 1. Introdução: por que começar pelo hardware e pelo boot

Todo servidor corporativo, estação de trabalho, firewall físico ou máquina virtual onde você atuará como profissional de TI e Analista SOC N1 depende de uma base física bem definida: processador, memória, armazenamento, barramentos e firmware de inicialização.

Quando um computador demora para responder, trava sob carga, perde evidências após ser reiniciado ou sofre persistência abaixo do sistema operacional (como um *bootkit*), o diagnóstico só faz sentido para quem compreende **como os componentes físicos se comunicam** e **em que ordem o controle da máquina passa do hardware para o sistema operacional**.

> [!IMPORTANT]
> **Princípio de base:** o sistema operacional e as ferramentas de segurança não operam no vazio. Eles dependem de garantias fornecidas pelo hardware (anéis de privilégio da CPU, isolamento de memória e módulos TPM) e pela cadeia de inicialização (UEFI e Secure Boot).

---

## 2. Componentes Físicos de um Computador e Placa-Mãe

Um computador moderno segue os fundamentos da **arquitetura de von Neumann**, na qual tanto as instruções dos programas quanto os dados que eles manipulam residem na memória principal e trafegam até o processador por barramentos internos.

```text
+-----------------------------------------------------------------------------+
|                                PLACA-MÃE                                    |
|                                                                             |
|  +---------------------------+      Barramento de Memória (alta velocidade) |
|  |           CPU             |<=====================================> [RAM] |
|  |  [CU] [ALU] [Regs] [L1-L3]|                                              |
|  +-------------+-------------+                                              |
|                |  PCIe / DMI (barramentos de sistema)                       |
|  +-------------v---------------------------------------------------------+  |
|  |                         CHIPSET / CONTROLADORES                       |  |
|  +-----+-------------------+----------------------+-------------------+--+  |
|        |                   |                      |                   |     |
|   [SSD NVMe / HDD]    [Placa de Rede (NIC)]   [Flash SPI: UEFI]    [TPM 2.0]|
+-----------------------------------------------------------------------------+
```

### Papel de cada componente essencial

- **Placa-mãe (*Motherboard*) e Chipset:** circuito impresso central que distribui energia e conecta CPU, memória RAM, armazenamento, interfaces de rede e periféricos através de barramentos (como **PCIe** para dispositivos de alta taxa e **SATA/NVMe** para discos).
- **CPU (*Central Processing Unit*):** executa as instruções lógicas e aritméticas dos programas e coordena o fluxo de dados do sistema.
- **Memória RAM (*Random Access Memory*):** memória principal **volátil** (perde o conteúdo ao desligar a energia) onde ficam o sistema operacional em execução, os programas abertos e os dados ativos.
- **Armazenamento persistente (HDD, SSD SATA e SSD NVMe):** preserva arquivos, sistema operacional e logs mesmo sem energia elétrica. Discos rígidos mecânicos (HDD) usam pratos magnéticos; SSDs armazenam carga em memória flash NAND, com **NVMe sobre PCIe** entregando latência muito menor e maior taxa de transferência.
- **NIC (*Network Interface Card*):** traduz quadros de rede entre o barramento interno e o meio físico (cabo Ethernet ou rádio Wi-Fi).
- **Chip SPI Flash e TPM 2.0:** a memória flash na placa-mãe armazena o firmware **UEFI**; o **TPM (*Trusted Platform Module*)** é um coprocessador criptográfico dedicado que armazena chaves e medições de integridade do boot.

---

## 3. Anatomia Interna da CPU e o Ciclo Busca-Decodifica-Executa

Abrir a "caixa-preta" da CPU esclarece como um programa sai do disco e realmente se transforma em operações executadas pela máquina. Dentro de cada núcleo (*core*) do processador trabalham três blocos principais:

1. **Unidade de Controle (CU — *Control Unit*):** coordena a sequência de operações, busca a próxima instrução na memória e envia sinais de controle aos demais circuitos.
2. **Unidade Lógica e Aritmética (ALU — *Arithmetic Logic Unit*):** realiza cálculos matemáticos (soma, subtração) e operações lógicas bit a bit (`AND`, `OR`, `NOT`, `XOR`) e comparações.
3. **Registradores (*Registers*):** pequenas células de memória ultrarrápidas embutidas no próprio silício da CPU. Entre eles destacam-se o **Contador de Programa** (`PC` / `RIP` em x86-64, que guarda o endereço da próxima instrução), o **Registrador de Instrução (`IR`)** e registradores de uso geral (`RAX`, `RBX`, etc.).

### O ciclo de instrução passo a passo

A cada pulso sincronizado pelo relógio interno (**clock**, medido em GHz), a CPU repete continuamente três etapas fundamentais:

```text
  +--------------+        +------------------+        +---------------+
  | 1. BUSCA     | -----> | 2. DECODIFICAÇÃO | -----> | 3. EXECUÇÃO   |
  |   (Fetch)    |        |     (Decode)     |        |   (Execute)   |
  +--------------+        +------------------+        +---------------+
         ^                                                    |
         +--------------- Atualiza PC/RIP --------------------+
```

1. **Busca (*Fetch*):** a Unidade de Controle lê o endereço apontado por `PC`/`RIP` e traz a instrução da cache/RAM para o registrador de instrução.
2. **Decodificação (*Decode*):** a Unidade de Controle interpreta o código binário da instrução (*opcode*) para saber qual operação executar e quais registradores ou endereços de memória usar.
3. **Execução (*Execute*):** a ALU ou unidade de acesso à memória realiza a operação (por exemplo, somar dois valores ou copiar dados de um endereço) e grava o resultado no destino; em seguida, o `PC`/`RIP` avança para a próxima instrução.

### Núcleos (*Cores*), Threads de Hardware e Níveis de Privilégio

Processadores modernos possuem múltiplos **núcleos físicos**, permitindo executar vários fluxos de instruções verdadeiramente em paralelo. Recursos como **SMT (*Simultaneous Multithreading* / Hyper-Threading)** expõem dois conjuntos de registradores por núcleo físico (duas *threads de hardware* lógicas), aproveitando ciclos ociosos de espera por memória.

Além disso, conforme os manuais de arquitetura *Intel 64 e IA-32*, a CPU implementa **níveis de privilégio em hardware (Rings 0 a 3)**. Isso impede que aplicativos comuns alterem diretamente tabelas de memória ou dispositivos físicos — fundamento direto da separação *User Mode* vs. *Kernel Mode* aprofundada em **SO2.1**.

---

## 4. Hierarquia de Memória, Cache e Relação com Desempenho

A CPU é ordens de grandeza mais rápida do que a memória RAM, que por sua vez é muito mais rápida do que um SSD ou HDD. Para evitar que o processador fique parado aguardando dados, os computadores utilizam uma **hierarquia de memória** baseada no princípio da localidade (dados recém-usados ou vizinhos tendem a ser reutilizados em breve):

| Camada | Localização | Volatilidade | Capacidade típica | Latência aproximada | Papel principal |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Registradores** | Núcleo da CPU | Volátil | Bytes a poucos KB | ~0,3–1 ns | Operandos imediatos da instrução atual |
| **Cache L1** | Exclusiva por núcleo | Volátil | 32–80 KB por núcleo | ~1–2 ns | Instruções e dados mais quentes do núcleo |
| **Cache L2** | Exclusiva por núcleo | Volátil | 256 KB – 2 MB | ~3–10 ns | Buffer intermediário de alta velocidade |
| **Cache L3** | Compartilhada entre núcleos | Volátil | 8 MB – 128+ MB | ~10–30 ns | Reduz idas à RAM e compartilha dados entre cores |
| **Memória RAM** | Módulos na placa-mãe | Volátil | 8 GB – 512+ GB | ~60–100 ns | SO em execução, processos, buffers e cache de disco |
| **SSD NVMe / SATA** | Slot M.2 / porta SATA | Persistente | 256 GB – vários TB | ~20–150 µs | Sistema instalado, bancos de dados, arquivos e logs |
| **HDD mecânico** | Porta SATA / SAS | Persistente | 1 TB – 20+ TB | ~5–15 ms | Armazenamento frio de alto volume e retenção longa |

### Como hardware se traduz em desempenho real

- **Gargalo de CPU:** ocorre em compressão pesada, criptografia sem aceleração por hardware, compilação ou correlação intensa de eventos no SIEM.
- **Gargalo de RAM (Swap/Paging):** quando a memória RAM enche, o sistema operacional move páginas menos usadas para o disco (*pagefile.sys* no Windows ou *swap* no Linux). Como o disco é milhares de vezes mais lento que a RAM, a máquina sofre lentidão severa mesmo com CPU ociosa.
- **Gargalo de I/O de disco:** comum em servidores de logs, bancos de dados e múltiplos ambientes virtuais rodando sobre HDD mecânico ou SSD saturado.

> [!TIP]
> **Conexão direta com Forense e Resposta a Incidentes:** como a RAM é volátil, malware sem arquivo em disco (*fileless*), chaves de sessão e conexões abertas desaparecem se o host for desligado abruptamente. Por isso, em incidentes críticos, equipes de resposta coletam artefatos voláteis ou isolam o host na rede antes de desligar a energia.

---

## 5. BIOS, UEFI, POST e o Fluxo Completo de Inicialização

Quando você pressiona o botão de energia, o sistema operacional ainda está "adormecido" como arquivos no disco. Quem acorda o hardware e entrega o controle ao SO é o **firmware da placa-mãe** — historicamente chamado de **BIOS** e substituído nos equipamentos modernos pela especificação **UEFI (*Unified Extensible Firmware Interface*)**.

| Característica | BIOS Legado | UEFI Moderno |
| :--- | :--- | :--- |
| **Modo de operação inicial** | 16 bits (modo real, limite de 1 MB) | 32 ou 64 bits com drivers modulares e suporte a rede/mouse |
| **Tabela de partições** | **MBR** (máx. 4 partições primárias, discos até ~2 TB) | **GPT** (até 128 partições padrão, discos acima de 2 TB, tabela redundante) |
| **Onde fica o bootloader** | Primeiro setor físico do disco (446 bytes no MBR) | Arquivos `.efi` em uma partição dedicada FAT32 (**ESP — EFI System Partition**) |
| **Segurança de inicialização** | Sem validação criptográfica nativa | **Secure Boot** com verificação de assinatura digital antes de executar o bootloader |

### Fluxo passo a passo: da energia ao sistema operacional

```text
[1. Botão Power / Fonte]
          |
          v
[2. Firmware UEFI na Flash SPI] ---> Executa o POST (testa CPU, RAM, chipset, teclado, discos)
          |
          v
[3. Verificação Secure Boot]    ---> Valida assinatura do bootloader contra chaves (PK/KEK/db/dbx)
          |
          v
[4. Bootloader na Partição ESP] ---> Windows Boot Manager (bootmgfw.efi) ou GRUB/systemd-boot (Linux)
          |
          v
[5. Carga do Kernel do SO]      ---> ntoskrnl.exe (Windows) ou vmlinuz + initramfs (Linux)
          |
          v
[6. Inicialização do User Mode] ---> smss.exe -> wininit.exe (Windows) ou PID 1 systemd (Linux)
```

1. **Energia e Reset da CPU:** a fonte estabiliza as tensões e a CPU começa a executar instruções a partir de um endereço fixo mapeado para o chip de firmware na placa-mãe.
2. **POST (*Power-On Self-Test*):** o firmware verifica se os componentes essenciais (CPU, RAM, vídeo, controladoras de armazenamento) respondem corretamente. Falhas nessa etapa geram códigos sonoros (*beeps*), LEDs de diagnóstico ou impedem vídeo na tela.
3. **Localização do Bootloader (NVRAM + ESP):** em sistemas UEFI, o firmware consulta variáveis na NVRAM para identificar a ordem de boot e carrega o gerenciador de inicialização (*bootloader*) localizado na partição **EFI System Partition** (como `\EFI\Microsoft\Boot\bootmgfw.efi` ou `\EFI\ubuntu\grubx64.efi`).
4. **Carregamento do Kernel:** o bootloader carrega o núcleo do sistema operacional e seus drivers críticos na RAM e transfere o controle da CPU para o kernel.
5. **Inicialização do Espaço de Usuário:** o kernel inicializa subsistemas de memória, escalonamento e segurança e inicia os primeiros processos de usuário (que serão detalhados na Etapa E02).

---

## 6. Segurança de Firmware, Secure Boot e Relação com o SOC

Se um atacante consegue modificar o firmware UEFI ou o bootloader antes do sistema operacional subir, ele assume controle total da máquina **abaixo** do antivírus e do agente EDR. Na matriz **MITRE ATT&CK**, essa família de persistência é catalogada como **`T1542 — Pre-OS Boot`** (incluindo *System Firmware* `T1542.001` e *Bootkit* `T1542.003`).

Para defender essa camada, a documentação oficial da Microsoft (*Secure the Windows Boot Process*) e o padrão **NIST SP 800-193 (*Platform Firmware Resiliency Guidelines*)** definem uma cadeia de confiança em múltiplos níveis:

- **UEFI Secure Boot:** utiliza bancos criptográficos em NVRAM — **PK** (*Platform Key*), **KEK** (*Key Exchange Key*), **db** (assinaturas confiáveis) e **dbx** (assinaturas revogadas/bloqueadas) — para impedir que bootloaders ou drivers EFI não assinados ou revogados sejam carregados.
- **Trusted Boot e ELAM (Windows):** após o Secure Boot validar o bootloader, o bootloader valida o kernel do Windows, que valida drivers de inicialização e carrega o **ELAM (*Early Launch Anti-Malware*)** antes de drivers de terceiros.
- **Measured Boot + TPM 2.0:** registra hashes criptográficos de cada etapa do boot nos registradores PCR do chip TPM, permitindo atestação remota e liberação segura de chaves de criptografia de disco (como BitLocker).
- **Resiliência de Firmware (NIST SP 800-193):** estabelece três pilares para hardware corporativo — **Proteção** (impedir escrita não autorizada na flash), **Detecção** (identificar adulteração) e **Recuperação** (restaurar uma cópia íntegra de fábrica).

---

## 7. Exemplos Práticos: Inspeção Segura de Hardware e Boot

Os comandos abaixo são **estritamente de leitura** e permitem observar na prática a arquitetura da sua própria máquina ou de um servidor em auditoria de baseline.

### Windows (PowerShell)

```powershell
# 1. Inspeciona modelo da CPU, núcleos físicos, processadores lógicos e cache L2/L3.
# Finalidade: diferenciar núcleos reais de threads lógicas (SMT) e checar cache.
Get-CimInstance Win32_Processor |
  Select-Object Name, NumberOfCores, NumberOfLogicalProcessors, L2CacheSize, L3CacheSize

# 2. Lista discos físicos, tipo de partição (GPT vs. MBR) e capacidade.
# Finalidade: verificar se o disco do sistema usa GPT compatível com UEFI.
Get-Disk | Select-Object Number, FriendlyName, PartitionStyle, Size

# 3. Verifica versão do firmware e se UEFI Secure Boot está ativo (requer terminal elevado).
# Finalidade: auditar conformidade de segurança da cadeia de boot.
Get-ComputerInfo | Select-Object BiosFirmwareType, BiosSMBIOSBIOSVersion
Confirm-SecureBootUEFI
```

### Linux (Bash)

```bash
# 1. Exibe arquitetura da CPU, núcleos, threads por núcleo, virtualização e tamanhos de cache.
# Finalidade: mapear capacidade real de processamento e suporte a VT-x/AMD-V.
lscpu

# 2. Lista dispositivos de bloco, tipo de tabela de partições (gpt/dos) e pontos de montagem.
# Finalidade: identificar a partição EFI (/boot/efi) e a estrutura de discos.
lsblk -o NAME,SIZE,TYPE,PTTYPE,FSTYPE,MOUNTPOINT

# 3. Confirma se o sistema iniciou via UEFI e consulta o estado do Secure Boot.
# Finalidade: validar se a máquina usa UEFI ativo em vez de BIOS legado.
test -d /sys/firmware/efi && echo "Modo UEFI ativo" || echo "Modo BIOS legado"
mokutil --sb-state 2>/dev/null || echo "mokutil não instalado"
```

---

## 8. Erros Comuns e Conceitos Equivocados

1. **Confundir Memória RAM com Armazenamento:** dizer que um computador "tem 512 GB de memória" ao se referir ao SSD. RAM é memória de trabalho volátil (ex.: 16 GB); SSD/HDD é armazenamento persistente (ex.: 512 GB).
2. **Achar que maior frequência de clock (GHz) garante mais desempenho:** eficiência por ciclo (IPC), quantidade de núcleos, tamanho das caches L1/L2/L3 e velocidade do SSD impactam tanto ou mais que o número isolado de GHz.
3. **Confundir núcleos físicos com threads lógicas:** um processador de 4 núcleos / 8 threads não equivale a 8 núcleos físicos completos, pois cada par de threads compartilha recursos internos do mesmo núcleo.
4. **Acreditar que formatar a partição do sistema sempre elimina qualquer persistência:** bootkits na partição ESP ou implantes em firmware UEFI (`T1542`) sobrevivem a formatações simples se a ESP e o firmware não forem auditados e atualizados.
5. **Desabilitar Secure Boot permanentemente sem necessidade:** muitos tutoriais pedem para desativar Secure Boot em testes rápidos; em ambientes corporativos ou estações de uso diário, mantê-lo ativo reduz drasticamente o risco de manipulação pré-SO.

---

## 9. Conexão com o Restante do Currículo

| Próximo Tópico | Como o conhecimento de F1.1 será utilizado |
| :--- | :--- |
| **F1.2 — Sistemas Numéricos e Binário** | Entendimento dos bits que circulam nos registradores, endereços de memória e instruções da CPU. |
| **F1.4 — Virtualização e Containers** | Uso prático das extensões de hardware da CPU (Intel VT-x / AMD-V) e alocação segura de vCPU, RAM e discos virtuais. |
| **SO2.1 — Arquitetura de SO, Processos e Memória** | Transição dos anéis de privilégio da CPU para User Mode vs. Kernel Mode, memória virtual e MMU. |
| **SO2.3 — Windows Internals Defensivo** | Análise da cadeia de boot pós-kernel (`smss.exe`, `wininit.exe`, drivers assinados e ELAM). |

---

## 10. Referências Oficiais Utilizadas

Todas as referências abaixo estão catalogadas na **Biblioteca de Recursos** e vinculadas a este tópico:

- **Microsoft Learn (Documentação Oficial):** *Secure the Windows Boot Process* — detalhamento de UEFI Secure Boot, bancos `PK/KEK/db/dbx`, Trusted Boot, ELAM e Measured Boot com TPM.
- **NIST (Publicação Especial):** *NIST SP 800-193 — Platform Firmware Resiliency Guidelines* — diretrizes oficiais de proteção, detecção e recuperação de firmware de plataforma.
- **Intel (Documentação Oficial):** *Intel 64 and IA-32 Architectures Software Developer Manuals* — arquitetura de registradores, ciclo de instruções, hierarquia de cache e anéis de proteção.
- **Cisco Networking Academy (Curso Introdutório):** *Computer Hardware Basics* — fundamentos práticos de componentes físicos, placa-mãe, memória e diagnóstico de boot.
- **MITRE ATT&CK (Framework Oficial):** *T1542 — Pre-OS Boot* — mapeamento adversarial de persistência em firmware e bootkits.
$f11_md$;

  -- =========================================================================
  -- F1.2 — Sistemas Numéricos, Binário e Representação de Dados
  -- =========================================================================
  v_f12_md := $f12_md$
## 1. Introdução: a língua nativa dos computadores e dos logs

Por baixo de interfaces gráficas, arquivos PDF, pacotes de rede, permissões Linux e alertas de SIEM, existe uma única realidade física: **sequências de zeros e uns**. Um computador não "enxerga" letras, imagens ou endereços IP como nós; ele manipula estados elétricos interpretados como `0` e `1` de acordo com convenções padronizadas.

Dominar sistemas numéricos e representação de dados não é um exercício acadêmico isolado. No dia a dia de infraestrutura e de um SOC N1, você se depara constantemente com **máscaras de rede em binário**, **permissões Linux em octal (`755`, `640`)**, **endereços MAC, IPv6, hashes e assinaturas de arquivos em hexadecimal**, **textos em UTF-8** e **comandos suspeitos ofuscados em Base64**.

> [!IMPORTANT]
> **Princípio fundamental:** os mesmos bits podem representar um número inteiro, uma letra, um pixel de imagem ou uma instrução de máquina. O significado depende exclusivamente do **contexto e do padrão de codificação** usado para interpretá-los.

---

## 2. Bits, Bytes e Unidades: Armazenamento vs. Transmissão

- **Bit (*binary digit*):** menor unidade de informação (`0` ou `1`).
- **Nibble:** conjunto de **4 bits** (valores de `0` a `15` — corresponde exatamente a **1 dígito hexadecimal**).
- **Byte:** conjunto de **8 bits** (capaz de representar 2⁸ = 256 valores distintos, de `0` a `255` em decimal ou `00` a `FF` em hexadecimal).

### Unidades decimais (SI) vs. binárias (IEC) e bits vs. bytes

Uma confusão recorrente em infraestrutura e redes envolve dois pares de símbolos parecidos:

1. **Letra minúscula `b` = bit · Letra maiúscula `B` = Byte (`1 B = 8 b`):**
   - Velocidades de rede usam **bits por segundo** (`Mbps`, `Gbps`). Uma conexão de **100 Mbps** transfere no máximo `100 ÷ 8` = **12,5 MB/s** teóricos de dados.
2. **Base 1000 (SI) vs. Base 1024 (IEC):**

| Prefixo Decimal (SI — Base 1000) | Valor | Prefixo Binário (IEC — Base 1024) | Valor | Onde aparece |
| :--- | :--- | :--- | :--- | :--- |
| **1 KB** (Kilobyte) | 10³ = 1.000 B | **1 KiB** (Kibibyte) | 2¹⁰ = 1.024 B | Fabricantes de SSD usam SI; Linux/RAM usam IEC |
| **1 MB** (Megabyte) | 10⁶ = 1.000.000 B | **1 MiB** (Mebibyte) | 2²⁰ = 1.048.576 B | Um SSD vendido como "500 GB" aparece como ~465 GiB no SO |
| **1 GB** (Gigabyte) | 10⁹ = 1.000.000.000 B | **1 GiB** (Gibibyte) | 2³⁰ = 1.073.741.824 B | Dimensionamento de VMs, logs e buffers de memória |

---

## 3. As Quatro Bases Numéricas Essenciais (Decimal, Binário, Octal e Hexadecimal)

Todo sistema posicional funciona com a mesma regra: cada posição à esquerda vale uma potência da **base**.

| Base | Nome | Dígitos válidos | Prefixo comum | Onde você encontra na prática |
| :--- | :--- | :--- | :--- | :--- |
| **10** | Decimal | `0`–`9` | *(nenhum)* | Uso humano, portas TCP/UDP (`443`), Event IDs (`4688`) |
| **2** | Binário | `0`, `1` | `0b` | Circuitos da CPU, flags de controle, máscaras de sub-rede IPv4 |
| **8** | Octal | `0`–`7` | `0o` / `0` | Permissões POSIX no Linux (`chmod 644`, `chmod 755`, SUID `4755`) |
| **16** | Hexadecimal | `0`–`9`, `A`–`F` | `0x` | Endereços MAC, IPv6, PIDs no Windows (`0x1a4c`), dumps, magic bytes, hashes |

### Tabela rápida de referência (0 a 15)

Memorizar ou consultar a equivalência entre os 16 primeiros valores torna a leitura de hexadecimal instantânea porque **cada 4 bits equivalem a 1 dígito hexadecimal**:

```text
Dec:  0    1    2    3    4    5    6    7    8    9   10   11   12   13   14   15
Bin: 0000 0001 0010 0011 0100 0101 0110 0111 1000 1001 1010 1011 1100 1101 1110 1111
Hex:  0    1    2    3    4    5    6    7    8    9    A    B    C    D    E    F
```

### Conversões passo a passo

#### 1. Binário → Decimal (soma das potências de 2)
Considere o octeto IPv4 `11000000`:

```text
Posição (potência):  128   64   32   16    8    4    2    1
Bits:                  1    1    0    0    0    0    0    0
Soma ativa:          128 + 64 = 192
```

#### 2. Decimal → Binário (subtração de potências ou divisões sucessivas por 2)
Convertendo `45` para binário de 8 bits:
- Maior potência de 2 menor ou igual a `45` é `32` (sobra `13`), depois `8` (sobra `5`), `4` (sobra `1`) e `1` (sobra `0`) → `00101101` (`32 + 8 + 4 + 1 = 45`).

#### 3. Binário ↔ Hexadecimal (agrupamento de 4 bits)
Um byte (`8 bits`) sempre corresponde a exatamente **2 dígitos hexadecimais**:
- `1100 0000` → `1100` (`C`) e `0000` (`0`) → `0xC0` (= `192`).
- No log Windows Event ID 4688 visto em SO2.1, `NewProcessId: 0x1a4c` converte para:
  `(1 × 4096) + (10 × 256) + (4 × 16) + (12 × 1) = 4096 + 2560 + 64 + 12` = **`6732`**.

#### 4. Binário ↔ Octal (agrupamento de 3 bits — usado em `chmod`)
No Linux, cada trio de permissões `rwx` é um grupo de 3 bits (`r=4`, `w=2`, `x=1`):
- `rwxr-xr-x` = `111 101 101` em binário = **`755`** em octal.
- `rw-r-----` = `110 100 000` em binário = **`640`** em octal.

---

## 4. Representação de Números, Texto (ASCII e UTF-8) e Base64

### Inteiros, números negativos e Endianness

- **Inteiros sem sinal (*unsigned*):** todos os bits representam magnitude (ex.: 8 bits cobrem `0` a `255`).
- **Inteiros com sinal (*Complemento de Dois*):** padrão universal para números negativos em CPUs; o bit mais significativo indica o sinal (`0` positivo, `1` negativo) e permite que a ALU use o mesmo circuito de soma para somar e subtrair.
- **Endianness (ordem dos bytes na memória):**
  - **Big-Endian (*Network Byte Order*):** o byte mais significativo vem primeiro — padrão usado em cabeçalhos de rede TCP/IP (ex.: `0x1A2B` armazenado como `1A 2B`).
  - **Little-Endian:** o byte menos significativo vem primeiro — usado por arquiteturas x86/x86-64 (ex.: `0x1A2B` armazenado na RAM como `2B 1A`).

### Texto: ASCII e Unicode / UTF-8

1. **ASCII (7 bits — `ascii(7)`):** tabela criada na década de 1960 com 128 códigos (`0x00` a `0x7F`), cobrindo caracteres de controle, dígitos (`'0'` = `48` / `0x30`), letras maiúsculas (`'A'` = `65` / `0x41`), minúsculas (`'a'` = `97` / `0x61`) e pontuação inglesa. Não suporta acentos do português nem alfabetos internacionais.
2. **Unicode e UTF-8 (`RFC 3629`):** o padrão Unicode atribui um código único (*Code Point*, ex.: `U+0041` para `'A'`, `U+00E9` para `'é'`) a praticamente todos os símbolos humanos. O **UTF-8** é a codificação dominante na web e no Linux porque:
   - Mantém **100% de compatibilidade retroativa com ASCII** (caracteres `0x00`–`0x7F` ocupam exatamente 1 byte idêntico ao ASCII).
   - Usa de **1 a 4 bytes** conforme o caractere (`'é'` = `C3 A9` em UTF-8).
   - A RFC 3629 proíbe sequências *overlong* (codificar um caractere ASCII como `/` usando mais de 1 byte), pois atacantes historicamente abusaram disso para burlar filtros de *path traversal* em servidores web.

### Base64 (`RFC 4648`): transporte de binário em texto — NÃO é criptografia

Protocolos textuais (e-mail MIME, JSON, cabeçalhos HTTP, argumentos de linha de comando) corrompem bytes arbitrários. O **Base64** resolve isso convertendo cada **3 bytes (24 bits)** de dados binários em **4 caracteres ASCII imprimíveis** de 6 bits cada (`A-Z`, `a-z`, `0-9`, `+`, `/`, completando com `=` quando necessário; na variante **Base64URL**, `+` e `/` viram `-` e `_`).

> [!WARNING]
> **Regra de ouro em segurança:** Base64 é **codificação reversível sem chave**, jamais criptografia. Qualquer pessoa decodifica Base64 em milissegundos. Em alertas de SOC (`MITRE ATT&CK T1027`), atacantes frequentemente usam `powershell.exe -EncodedCommand <Base64>` para esconder o comando real de buscas textuais simples — atenção: o PowerShell espera o texto codificado em **UTF-16LE** (2 bytes por caractere) antes do Base64!

---

## 5. Representação de Arquivos, Imagens e Magic Bytes

Um arquivo no disco é apenas uma sequência de bytes; a extensão do nome (`.pdf`, `.jpg`, `.exe`) é apenas uma convenção visual que qualquer usuário ou atacante pode renomear.

- **Imagens digitais:** em imagens raster (como PNG ou BMP), cada ponto (*pixel*) armazena intensidades numéricas de cor — por exemplo, **RGB de 24 bits** usa 3 bytes por pixel (`R`, `G`, `B`, cada um de `0` a `255`, frequentemente escrito em hex como `#0EA5E9`).
- **Magic Bytes (assinaturas de arquivo):** a maioria dos formatos coloca uma assinatura fixa nos primeiros bytes do arquivo para que o sistema identifique o tipo real independentemente do nome:

| Tipo real do arquivo | Primeiros bytes (Hex) | Equivalente ASCII | Uso em triagem defensiva |
| :--- | :--- | :--- | :--- |
| **Executável Windows (PE)** | `4D 5A` | `MZ` | Detectar executável disfarçado como `fatura.pdf.exe` ou `relatorio.jpg` |
| **Binário Linux (ELF)** | `7F 45 4C 46` | `.ELF` | Identificar binários suspeitos em `/tmp` sem extensão |
| **Documento PDF** | `25 50 44 46 2D` | `%PDF-` | Confirmar se um anexo é realmente PDF antes de analisá-lo |
| **Arquivo ZIP / DOCX / XLSX** | `50 4B 03 04` | `PK..` | Documentos Office modernos (`.docx`/`.xlsx`) são contêineres ZIP por dentro |
| **Imagem PNG** | `89 50 4E 47 0D 0A 1A 0A` | `.PNG....` | Validar se um upload de imagem não contém script ou binário disfarçado |

---

## 6. Operações Lógicas Fundamentais (AND, OR, NOT, XOR)

A ALU da CPU executa operações lógicas bit a bit diretamente sobre registradores. Quatro delas aparecem o tempo todo em redes e cibersegurança:

| `A` | `B` | `A AND B` (ambos `1`) | `A OR B` (ao menos um `1`) | `A XOR B` (diferentes) | `NOT A` (inverte) |
| :---: | :---: | :---: | :---: | :---: | :---: |
| `0` | `0` | `0` | `0` | `0` | `1` |
| `0` | `1` | `0` | `1` | `1` | `1` |
| `1` | `0` | `0` | `1` | `1` | `0` |
| `1` | `1` | `1` | `1` | `0` | `0` |

### Onde essas operações aparecem no cotidiano de TI e SOC

1. **`AND` bit a bit em Redes (Sub-redes IPv4):** roteadores calculam o endereço de rede aplicando `IP AND Máscara`.
   - Exemplo: IP `192.168.10.25` (`...00011001`) `AND` Máscara `/24` (`255.255.255.0` = `...00000000`) = Rede **`192.168.10.0`**.
2. **`XOR` em Criptografia e Ofuscação:** o `XOR` possui uma propriedade reversível elegante: se `Dado XOR Chave = Ofuscado`, então `Ofuscado XOR Chave = Dado`. Por isso aparece tanto em blocos de cifras criptográficas modernas quanto em rotinas simples de ofuscação de malware (`T1027`) analisadas na Etapa E06.

---

## 7. Exemplos Práticos: Inspeção Segura de Bytes e Decodificação

Os comandos abaixo são **somente leitura / conversão segura** e nunca executam o conteúdo decodificado:

### Linux (Bash)

```bash
# 1. Identifica o tipo real de um arquivo pelos Magic Bytes (ignorando a extensão).
# Finalidade: descobrir se um arquivo renomeado como .txt ou .jpg é na verdade ELF ou PE.
file /bin/ls

# 2. Exibe os primeiros 32 bytes em hexadecimal e ASCII lado a lado.
# Finalidade: inspecionar assinatura (ex.: 7f 45 4c 46 = ELF) e cabeçalhos brutos.
hexdump -C -n 32 /bin/ls

# 3. Decodifica uma string Base64 de forma segura apenas exibindo o texto no terminal.
# Finalidade: ler argumentos codificados em alertas sem executar o payload.
printf '%s' 'U09DIEFjYWRlbXk=' | base64 -d; echo
```

### Windows (PowerShell)

```powershell
# 1. Mostra os primeiros 32 bytes de um executável legítimo do Windows em hexadecimal.
# Finalidade: observar a assinatura '4D 5A' (MZ) característica do formato PE.
Format-Hex -Path "C:\Windows\System32\notepad.exe" -Count 32

# 2. Decodifica um texto Base64 (UTF-8) com segurança apenas para exibição.
# Finalidade: inspecionar payloads Base64 observados em logs de proxy, e-mail ou SIEM.
[System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String("U09DIEFjYWRlbXk="))

# 3. Decodifica argumento de PowerShell -EncodedCommand (que usa UTF-16LE / Unicode).
# Finalidade: revelar o comando legível em triagem de alertas Event ID 4688 sem executá-lo.
[System.Text.Encoding]::Unicode.GetString([System.Convert]::FromBase64String("dwBoAG8AYQBtAGkA"))
```

---

## 8. Erros Comuns e Conceitos Equivocados

1. **Achar que Base64 protege segredos ou senhas:** Base64 apenas representa bytes em texto seguro para transporte; jamais substitui criptografia ou hashing.
2. **Esquecer que `powershell -EncodedCommand` usa UTF-16LE:** decodificar um payload `-Enc` como UTF-8 gera caracteres com espaços/nulos intercalados (`w h o a m i`) ou texto truncado.
3. **Confundir `Mbps` com `MB/s`:** medir um link de 100 Mbps esperando baixar arquivos a 100 MB/s (o limite físico é 12,5 MB/s).
4. **Confiar na extensão do arquivo em vez dos Magic Bytes:** um arquivo chamado `comprovante.pdf` cujo cabeçalho começa com `4D 5A` (`MZ`) é um executável Windows, não um PDF.
5. **Confundir `0x10` (hexadecimal = 16) com `10` (decimal):** em logs de sistema e máscaras de permissão do Windows (como `GrantedAccess: 0x1010` no Sysmon ID 10), ignorar o prefixo `0x` leva a interpretações completamente incorretas.

---

## 9. Conexão com o Restante do Currículo

| Próximo Tópico | Como o conhecimento de F1.2 será utilizado |
| :--- | :--- |
| **F1.3 — Software e Arquitetura de Aplicações** | Leitura dos formatos binários PE (`MZ`) e ELF (`7F 45 4C 46`) e integridade de pacotes. |
| **SO2.2 — Linux Essencial para Defesa** | Uso fluente de permissões octais (`chmod 600`, `755`, `4755`) e inspeção de arquivos. |
| **R3.1 — Modelo OSI, TCP/IP e Sub-redes** | Conversão binária e operação `AND` bit a bit para dominar endereçamento IPv4, CIDR e IPv6 em hex. |
| **DR6.3 / DR6.4 — CTI e Triagem de Malware** | Decodificação segura de Base64/Hex/XOR, validação de Magic Bytes e leitura de hashes SHA-256. |

---

## 10. Referências Oficiais Utilizadas

Todas as referências abaixo estão catalogadas na **Biblioteca de Recursos** e vinculadas a este tópico:

- **IETF (Internet Standard — STD 63):** *RFC 3629 — UTF-8, a Transformation Format of ISO 10646* — especificação oficial de UTF-8, compatibilidade ASCII e rejeição de sequências *overlong*.
- **IETF (Standards Track):** *RFC 4648 — The Base16, Base32, and Base64 Data Encodings* — especificação oficial dos alfabetos Base64, Base64URL e Hexadecimal (Base16).
- **Unicode Consortium (Documentação Oficial):** *What is Unicode?* — introdução oficial a *code points* e padronização universal de caracteres.
- **Linux man-pages / man7.org (Documentação Oficial):** *ascii(7)* — tabela oficial octal, decimal e hexadecimal do conjunto ASCII.
- **MITRE ATT&CK (Framework Oficial):** *T1027 — Obfuscated Files or Information* — uso adversarial de codificações, XOR e ofuscação em ataques reais.
$f12_md$;

  -- =========================================================================
  -- F1.3 — Software, Arquitetura de Aplicações e Gerenciamento de Pacotes
  -- =========================================================================
  v_f13_md := $f13_md$
## 1. Introdução: como instruções viram sistemas em produção

Se o hardware fornece a capacidade física de processar e armazenar bits (F1.1 e F1.2), o **software** é o conjunto estruturado de instruções que dá propósito a essa máquina. Todo ambiente corporativo é formado por centenas de softwares interagindo entre si: sistemas operacionais, serviços de rede, bancos de dados, navegadores, agentes de monitoramento e aplicações web.

Para um futuro Analista SOC N1, entender **como softwares são construídos, instalados, atualizados e executados** evita tratar alertas como caixas-pretas. Grande parte dos incidentes reais no mercado nasce exatamente dessa camada: bibliotecas desatualizadas, instaladores comprometidos, serviços rodando com privilégios excessivos ou APIs web expostas sem controle adequado.

> [!IMPORTANT]
> **Princípio de arquitetura:** software não existe isolado. Toda aplicação depende de um sistema operacional, de bibliotecas/runtimes, de permissões de execução e de um ciclo contínuo de atualização para permanecer segura.

---

## 2. Hardware vs. Software e a Classificação do Software

Enquanto **hardware** representa os componentes tangíveis (CPU, RAM, SSD, NIC), **software** são instruções lógicas armazenadas como dados binários que dizem ao hardware o que fazer. Costuma-se dividir o software em três grandes camadas:

| Camada | Função principal | Exemplos reais |
| :--- | :--- | :--- |
| **Firmware** | Software gravado em memória não volátil dentro do hardware para inicializá-lo e expor controles básicos | UEFI da placa-mãe, firmware de roteadores, controladoras NVMe e switches |
| **Software de Sistema** | Gerencia o hardware e oferece uma plataforma estável para outros programas executarem | Sistemas operacionais (Windows, Linux, macOS), drivers de dispositivos, utilitários de sistema |
| **Software Aplicativo** | Resolve tarefas específicas para usuários ou para a operação de negócio | Navegadores, suítes de escritório, SIEMs, servidores web (Nginx), bancos de dados (PostgreSQL) |

### O Sistema Operacional, Processos e Serviços

O **Sistema Operacional (SO)** atua como o grande mediador entre hardware e aplicativos: ele decide qual programa usa a CPU a cada milissegundo, isola a memória de cada aplicativo e aplica permissões sobre arquivos e rede.

Dentro do SO, é fundamental diferenciar três conceitos que você aprofundará em **SO2.1**:

- **Programa:** arquivo estático armazenado no disco (ex.: `nginx`, `notepad.exe`).
- **Processo:** instância ativa de um programa carregada na memória RAM em execução.
- **Serviço (Windows) ou Daemon (Linux):** processo executado em segundo plano sem interface interativa direta, gerenciado pelo SO (via *Service Control Manager* no Windows ou `systemd` no Linux) para manter funções contínuas como DNS, SSH, banco de dados ou agente EDR.

---

## 3. Como Aplicações Executam: Compilado, Interpretado, Bibliotecas e Runtimes

Programadores escrevem código-fonte em linguagens legíveis por humanos (como C, Rust, Go, Python, Java ou TypeScript). Para que a CPU execute esse código, existem três modelos principais:

1. **Código Compilado (binário nativo):** um compilador traduz o código-fonte diretamente para instruções de máquina da CPU alvo (ex.: x86-64 ou ARM64), gerando executáveis nativos:
   - No **Windows**, o formato oficial é o **PE (*Portable Executable*)** — arquivos `.exe` e `.dll` (assinatura `MZ`), documentado na referência *PE Format* da Microsoft, que também armazena flags de mitigação como **ASLR** (randomização de memória) e **DEP/NX** (bloqueio de execução em áreas de dados).
   - No **Linux**, o formato oficial é o **ELF (*Executable and Linking Format*)**, documentado em `elf(5)` (assinatura `7F 45 4C 46`).
2. **Código Interpretado:** um programa chamado **interpretador** lê e executa o código-fonte (ou script) em tempo real — exemplos clássicos no cotidiano de TI e SOC são **Python**, **Bash** e **PowerShell**.
3. **Modelo Híbrido com Runtime Gerenciado (Bytecode / JIT):** o código é compilado para um formato intermediário e executado por um **runtime** (máquina virtual de linguagem), como a **JVM** (Java), o **.NET CLR** (C#) ou o motor **V8** (Node.js / JavaScript).

### Bibliotecas Compartilhadas e Dependências

Em vez de reescrever do zero funções comuns (como abrir conexões TLS, ler arquivos JSON ou renderizar texto), aplicações reutilizam **bibliotecas compartilhadas** — arquivos **`.dll`** (*Dynamic-Link Libraries*) no Windows e **`.so`** (*Shared Objects*) no Linux — além de pacotes de terceiros (*dependências*).

- **Benefício:** reduz tamanho dos programas, economiza RAM e permite corrigir uma vulnerabilidade em uma biblioteca central (como `OpenSSL`) beneficiando dezenas de aplicações dependentes.
- **Risco operacional e de segurança:** se uma biblioteca compartilhada tiver uma falha crítica (ou se um atacante colocar uma DLL maliciosa no caminho de busca de um aplicativo — técnica conhecida como *DLL Search Order Hijacking*), todas as aplicações que a carregam ficam expostas.

---

## 4. Arquiteturas de Aplicações: Desktop, Cliente-Servidor e Web

No mercado corporativo, raramente um sistema roda inteiro em um único computador. Compreender onde cada parte da aplicação vive é essencial para ler logs de rede e investigar incidentes:

```text
  [USUÁRIO / CLIENTE]                  [CAMADA DE APLICAÇÃO]                 [CAMADA DE DADOS]
  +--------------------+    HTTPS      +-------------------------+   SQL     +-------------------+
  | Navegador / App    | ------------> | Proxy Reverso / WAF     |           | Banco de Dados    |
  | (Frontend / UI)    | <------------ |   -> Servidor Web / API | --------> | (PostgreSQL etc.) |
  +--------------------+   HTML/JSON   |   (Regras de Negócio)   | <-------- | Storage / Cache   |
                                       +-------------------------+           +-------------------+
```

- **Aplicação Desktop (Local):** executa integralmente na estação do usuário (ex.: Wireshark, Process Explorer, editores locais). Os dados e a execução ficam no próprio endpoint.
- **Arquitetura Cliente-Servidor:** um software **cliente** envia requisições pela rede para um **servidor** central que processa a solicitação e devolve a resposta (ex.: cliente SSH conectando ao `sshd`, cliente de banco conectando ao PostgreSQL, ou estação consultando o Active Directory).
- **Aplicação Web Moderna (Multi-Camadas):** especialização da arquitetura cliente-servidor baseada no protocolo **HTTP/HTTPS** (documentado na *MDN Web Docs*). O navegador executa o **Frontend**, enquanto o **Backend/API** valida autenticação, aplica regras de negócio e consulta bancos de dados privados. Em ambientes corporativos, um **Proxy Reverso** e/ou **WAF** ficam à frente da API para encerrar TLS, distribuir carga e registrar logs de acesso.

---

## 5. Instaladores, Gerenciadores de Pacotes, Versionamento e Patches

### Instaladores manuais vs. Gerenciadores de Pacotes

Baixar instaladores soltos (`.exe`, `.msi`, `.deb`) diretamente de sites variados dificulta auditoria, controle de versões e atualizações em escala. Por isso, sistemas modernos e equipes de TI adotam **gerenciadores de pacotes**:

| Ecossistema | Gerenciadores principais | Como trazem segurança e organização |
| :--- | :--- | :--- |
| **Linux (Debian / Ubuntu)** | `apt` / `dpkg` (`apt(8)`) | Repositórios oficiais assinados criptograficamente (GPG), resolução automática de dependências e atualização centralizada |
| **Linux (RHEL / Fedora)** | `dnf` / `rpm` | Assinatura de pacotes RPM, histórico transacional e canais de correções de segurança (*errata*) |
| **Windows** | `winget` (Windows Package Manager) | Catálogo oficial validado por manifestos e hashes SHA-256, permitindo instalar, listar e atualizar via CLI |
| **Ecossistemas de código** | `npm` (Node.js), `pip` (Python) | Gerenciam bibliotecas de projeto com arquivos de trava (*lockfiles*) e auditoria de vulnerabilidades (`npm audit`) |

### Versionamento, Vulnerabilidades (CVE) e Gestão de Patches

A maioria dos softwares adota o **Versionamento Semântico (`MAJOR.MINOR.PATCH`, ex.: `2.4.1`)**:
- **`MAJOR`:** mudanças estruturais que podem quebrar compatibilidade.
- **`MINOR`:** novos recursos mantendo compatibilidade.
- **`PATCH`:** correções de bugs e **correções de vulnerabilidades de segurança**.

Quando uma falha é descoberta em um software ou biblioteca, ela recebe um identificador público **CVE (*Common Vulnerabilities and Exposures*)** e uma pontuação de severidade. O guia **NIST SP 800-40 Rev. 4 (*Guide to Enterprise Patch Management Planning*)** enfatiza que aplicar patches não é uma ação improvisada: exige inventário atualizado de ativos, priorização por risco e exposição na internet, testes controlados antes de produção e verificação posterior de que a correção foi realmente aplicada.

---

## 6. Permissões, Execução Segura e Relação com o SOC

Quando uma aplicação inicia, ela **herda o contexto de permissão da conta que a executou**:
- Se um serviço web comprometido executa como `www-data` (conta restrita sem privilégio administrativo), o raio de impacto fica contido.
- Se o mesmo serviço roda indevidamente como `root` ou `SYSTEM`, uma falha na aplicação compromete o servidor inteiro imediatamente.

Na rotina de TI e SOC, quatro práticas protegem a camada de software:
1. **Validar procedência e integridade:** instalar software apenas de repositórios oficiais, conferindo assinatura digital (Authenticode no Windows / GPG no Linux) ou checksum SHA-256.
2. **Aplicar menor privilégio:** usuários diários não devem ter privilégio de instalação irrestrito; contas de serviço devem ter acesso apenas aos diretórios e portas estritamente necessários.
3. **Combater *Shadow IT*:** softwares não homologados instalados fora do inventário escapam do monitoramento e raramente recebem patches de segurança.
4. **Monitorar versões e dependências:** vulnerabilidades exploradas em massa quase sempre atingem softwares conhecidos mantidos sem atualização há semanas ou meses.

---

## 7. Exemplos Práticos: Auditoria Segura de Software e Pacotes

Os comandos abaixo são **somente leitura** e demonstram como inventariar softwares, assinaturas, serviços e bibliotecas compartilhadas:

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
# 1. Lista pacotes instalados e verifica atualizações pendentes no Debian/Ubuntu (somente consulta).
# Finalidade: auditar inventário de software gerenciado pelo APT.
apt list --installed 2>/dev/null | head -n 15

# 2. Inspeciona as bibliotecas compartilhadas (.so) exigidas por um binário ELF.
# Finalidade: visualizar concretamente as dependências dinâmicas de um executável Linux.
ldd /bin/ls

# 3. Lista serviços (daemons) ativos gerenciados pelo systemd.
# Finalidade: conhecer quais serviços de sistema e rede estão rodando no host.
systemctl list-units --type=service --state=running --no-pager | head -n 20
```

---

## 8. Erros Comuns e Conceitos Equivocados

1. **Baixar softwares pelo primeiro link patrocinado de buscadores:** anúncios maliciosos frequentemente imitam páginas de ferramentas legítimas (como PuTTY, Wireshark ou WinSCP) distribuindo instaladores trojanizados (*malvertising*).
2. **Confundir biblioteca com aplicação executável:** tentar "abrir" uma `.dll` ou `.so` diretamente sem entender que ela fornece funções carregadas por outro executável hospedeiro.
3. **Tratar toda atualização como opcional ou "perigosa demais para aplicar":** adiar patches de segurança críticos por meses deixa vulnerabilidades publicamente conhecidas abertas à exploração automatizada; o caminho correto (NIST SP 800-40) é testar em homologação e aplicar em janelas planejadas.
4. **Conceder permissão de administrador/root para resolver erro de permissão de um aplicativo:** mascara o problema real e transforma qualquer bug futuro daquela aplicação em comprometimento total do sistema.
5. **Ignorar o lado cliente vs. servidor em aplicações web:** achar que uma validação feita apenas no navegador (JavaScript) protege a aplicação — toda regra de autenticação e autorização real precisa ser imposta no servidor.

---

## 9. Conexão com o Restante do Currículo

| Próximo Tópico | Como o conhecimento de F1.3 será utilizado |
| :--- | :--- |
| **F1.4 — Virtualização e Containers** | Empacotamento de aplicações e todas as suas dependências/runtimes em imagens de containers Docker. |
| **SO2.1 — Arquitetura de SO, Processos e Memória** | Aprofundamento em como o kernel carrega executáveis PE/ELF, mapeia DLLs/SOs e aplica tokens/permissões. |
| **R3.2 — Protocolos Críticos para SOC** | Estudo detalhado de HTTP/HTTPS, DNS, SSH e SMB que conectam clientes e servidores na rede. |
| **DR6.2 — Detecção de Ataques Web em Logs e WAF** | Análise de logs de servidores web/APIs para identificar tentativas de exploração em aplicações web. |

---

## 10. Referências Oficiais Utilizadas

Todas as referências abaixo estão catalogadas na **Biblioteca de Recursos** e vinculadas a este tópico:

- **Microsoft Learn (Documentação Oficial):** *PE Format (Win32)* e *Dynamic-Link Libraries (DLLs)* — especificação de executáveis Windows, bibliotecas compartilhadas e ordem segura de busca.
- **Linux man-pages / man7.org (Documentação Oficial):** *elf(5)* — estrutura oficial de executáveis e bibliotecas compartilhadas `.so` no Linux.
- **Microsoft Learn (Documentação Oficial):** *Windows Package Manager (WinGet)* — gerenciamento oficial de pacotes, inventário e atualização no Windows.
- **Debian Project (Documentação Oficial):** *apt(8)* — referência oficial de gerenciamento de pacotes e dependências em sistemas Debian/Ubuntu.
- **NIST (Publicação Especial):** *NIST SP 800-40 Rev. 4 — Guide to Enterprise Patch Management Planning* — planejamento corporativo de atualizações e gestão de vulnerabilidades.
- **MDN Web Docs (Guia Técnico):** *An Overview of HTTP* — fundamentos da arquitetura cliente-servidor e aplicações web modernas.
$f13_md$;

  -- =========================================================================
  -- F1.4 — Virtualização, Máquinas Virtuais e Noções de Containers
  -- =========================================================================
  v_f14_md := $f14_md$
## 1. Introdução: múltiplos ambientes isolados em uma única máquina

Antigamente, cada servidor corporativo executava um único sistema operacional e uma única aplicação, desperdiçando grande parte da CPU e da memória física. Hoje, praticamente toda infraestrutura corporativa, provedor de nuvem e **Home Lab de Cibersegurança** opera sobre **virtualização** e **containers**.

Para quem estuda para atuar como Analista SOC N1, dominar virtualização e containers tem duplo impacto imediato:
1. **Prática segura:** permite montar laboratórios completos (SIEM Wazuh, máquina Windows com Sysmon, servidor Linux e máquina de testes) dentro do próprio computador sem arriscar seu sistema principal nem sua rede doméstica.
2. **Realidade de produção:** servidores de clientes, cargas em nuvem e microserviços rodam em hipervisores (KVM, Hyper-V, ESXi) e containers (Docker/Kubernetes), gerando riscos específicos de isolamento que o Blue Team precisa conhecer.

> [!IMPORTANT]
> **Ideia central:** virtualização abstrai o **hardware físico** para rodar vários sistemas operacionais independentes (*Máquinas Virtuais*); containerização abstrai o **espaço de usuário** para rodar processos isolados compartilhando o **mesmo kernel** do sistema hospedeiro.

---

## 2. Como a Virtualização Funciona: Hypervisors Tipo 1 e Tipo 2

A camada de software responsável por criar, executar e isolar Máquinas Virtuais (*VMs*) chama-se **Hypervisor** (ou VMM — *Virtual Machine Monitor*). Para alcançar desempenho próximo ao hardware real, hipervisores modernos dependem de extensões de virtualização assistida por hardware no processador: **Intel VT-x** (em CPUs Intel) e **AMD-V** (em CPUs AMD), habilitadas no firmware UEFI.

```text
   HYPERVISOR TIPO 1 (Bare-Metal)                 HYPERVISOR TIPO 2 (Hosted)
  +----------+  +----------+  +----------+       +----------+  +----------+
  | App / SO |  | App / SO |  | App / SO |       | App / SO |  | App / SO |
  | (VM 1)   |  | (VM 2)   |  | (VM 3)   |       | (VM 1)   |  | (VM 2)   |
  +----------+  +----------+  +----------+       +----------+  +----------+
  +--------------------------------------+       +------------------------+
  |   HYPERVISOR (KVM / Hyper-V / ESXi)  |       | Hypervisor (VirtualBox)|
  +--------------------------------------+       +------------------------+
  |   HARDWARE FÍSICO (CPU VT-x/AMD-V)   |       | SO Hospedeiro (Host)   |
  +--------------------------------------+       +------------------------+
                                                 | HARDWARE FÍSICO        |
                                                 +------------------------+
```

| Tipo de Hypervisor | Onde executa | Exemplos principais | Uso típico |
| :--- | :--- | :--- | :--- |
| **Tipo 1 (Bare-Metal / Nativo)** | Diretamente sobre o hardware físico (sem um SO desktop intermediário) | **KVM/QEMU** (Linux), **Microsoft Hyper-V**, **VMware ESXi**, Proxmox VE | Datacenters corporativos, provedores de nuvem e servidores de produção |
| **Tipo 2 (Hosted / Hospedado)** | Como aplicativo instalado sobre um SO hospedeiro (Windows, Linux ou macOS) | **Oracle VirtualBox**, **VMware Workstation / Fusion** | Notebooks pessoais, testes rápidos e laboratórios de estudo locais |

*Nota arquitetural:* conforme a documentação oficial da Microsoft, o **Hyper-V** é um hipervisor Tipo 1 mesmo quando ativado no Windows 10/11 Pro — o hipervisor assume o controle direto abaixo do hardware e coloca o próprio Windows principal em uma *partição raiz* privilegiada enquanto as VMs rodam em *partições filhas* isoladas.

---

## 3. Anatomia de uma Máquina Virtual e Redes Virtuais

Dentro de uma VM, o sistema operacional instalado (chamado de **Guest / Convidado**) acredita estar rodando em um computador físico completo, composto por dispositivos virtualizados gerenciados pelo **Host / Hospedeiro**:

- **vCPU (CPU virtual):** fatias de tempo agendadas sobre os núcleos físicos da CPU do host. Evite alocar mais vCPUs para uma VM do que o número de núcleos físicos disponíveis.
- **RAM virtual:** porção da memória física reservada para a VM enquanto ela está ligada (a soma da RAM ativa de todas as VMs ligadas não deve sufocar o SO hospedeiro).
- **Disco virtual (`.vdi`, `.vmdk`, `.vhdx`):** um arquivo no sistema de arquivos do host que a VM enxerga como um disco rígido/SSD completo. Pode ser **dinamicamente alocado** (cresce sob demanda até um limite) ou **tamanho fixo** (reserva todo o espaço de imediato).
- **Placa de rede virtual (vNIC):** conecta a VM a switches virtuais definidos pelo hipervisor.

### Modos de rede virtual: escolha crítica para segurança

Escolher o modo de rede errado em um laboratório pode expor acidentalmente um ambiente vulnerável ou uma amostra de malware à sua rede doméstica ou corporativa:

| Modo de Rede Virtual | Acesso à Internet? | Visível na rede física (LAN)? | Comunicação entre VMs? | Quando usar |
| :--- | :---: | :---: | :---: | :--- |
| **NAT** | Sim (saída) | Não | Não (cada VM isolada) | Atualizar pacotes do SO convidado sem expor a VM à LAN |
| **NAT Network** | Sim (saída) | Não | Sim (na mesma rede NAT) | Laboratório com múltiplas VMs que precisam falar entre si e baixar pacotes |
| **Bridged (Ponte)** | Sim | **Sim (recebe IP da LAN física)** | Sim | Somente quando a VM precisa agir como um servidor legítimo na sua rede local |
| **Host-Only** | Não | Não | Sim (+ fala com o Host) | Administração local da VM via SSH/browser do Host sem saída para internet |
| **Internal Network** | **Não** | **Não** | **Sim (apenas entre VMs)** | **Padrão ouro para laboratórios de ataque controlado e triagem isolada** |

---

## 4. Snapshots e Imagens de VM: Poder e Armadilha

- **Imagens / Appliances (`.ova` / `.ovf` / templates):** pacotes portáteis contendo a configuração e o disco de uma VM pronta para replicação ou importação em outro host.
- **Snapshots:** capturam o estado exato de uma VM em um instante específico (disco e, opcionalmente, memória RAM), gravando todas as alterações posteriores em um **arquivo diferencial**. Se um teste quebrar o sistema operacional ou alterar configurações críticas, basta restaurar o snapshot em segundos para voltar ao estado limpo.

> [!WARNING]
> **Snapshot NÃO é backup:** snapshots dependem da cadeia de arquivos de disco original no mesmo armazenamento. Se o arquivo base corromper ou o disco físico falhar, todos os snapshots daquela árvore são perdidos. Além disso, acumular dezenas de snapshots antigos degrada o desempenho de I/O e consome espaço rapidamente.

---

## 5. Containers e Docker: Virtualização em Nível de SO

Enquanto cada VM exige um **sistema operacional convidado inteiro** (kernel próprio, centenas de MB ou vários GB de RAM e dezenas de segundos para iniciar), **containers** empacotam apenas a aplicação, suas bibliotecas e dependências em uma unidade leve que **compartilha o kernel do sistema hospedeiro**.

No Linux — base tecnológica do **Docker** e de runtimes modernos — um container não é "mágica": ele é um conjunto de processos normais do Linux combinados com dois recursos nativos do kernel:

1. **Linux Namespaces (`namespaces(7)`):** isolam o que o processo consegue **enxergar**:
   - `pid`: o processo principal do container vê a si mesmo como PID `1`, sem enxergar processos do host.
   - `net`: pilha de rede própria (IP, portas e tabela de rotas isoladas).
   - `mnt`: sistema de arquivos raiz próprio montado a partir da imagem do container.
   - `uts` e `user`: hostname próprio e mapeamento isolado de usuários/UIDs.
2. **Control Groups (`cgroups(7)`):** limitam o quanto de **recursos físicos** (CPU, memória RAM, I/O de disco e número de processos) o container pode consumir, impedindo que um container travado derrube o servidor hospedeiro.

### Imagens, Camadas e Containers no Docker

- **Imagem Docker:** molde imutável (somente leitura) construído em **camadas** a partir de um arquivo `Dockerfile` (por exemplo: base Linux mínima + runtime Python + código da aplicação).
- **Container:** instância em execução criada a partir de uma imagem, adicionando uma fina camada gravável efêmera por cima.
- **Volume:** armazenamento persistente montado fora da camada efêmera para preservar bancos de dados e logs mesmo quando o container é recriado.

### Comparação direta: Máquinas Virtuais vs. Containers

| Critério | Máquina Virtual (VM) | Container (Docker) |
| :--- | :--- | :--- |
| **Nível de isolamento** | Hardware virtualizado + **kernel próprio** (fronteira mais forte) | Espaço de usuário sobre **kernel compartilhado** do host |
| **Sistemas operacionais suportados** | Qualquer SO (ex.: VM Windows em host Linux ou vice-versa) | Compartilha o kernel do host (containers Linux exigem kernel Linux — no Windows/macOS rodam dentro de uma micro-VM Linux) |
| **Consumo de RAM e disco** | Alto (GBs por VM devido ao SO completo) | Baixo (dezenas a centenas de MB; imagens compartilham camadas) |
| **Tempo de inicialização** | Dezenas de segundos (boot completo do SO) | Frações de segundo a poucos segundos (inicia um processo) |
| **Caso de uso típico no SOC** | Analisar malware Windows/Linux isolado; simular endpoints corporativos (AD + Sysmon) | Subir rapidamente SIEM Wazuh, ferramentas de análise, APIs e serviços de suporte |

---

## 6. Aplicações em Laboratórios de Segurança e Riscos de Isolamento

### Como montar um Home Lab SOC seguro (visão geral)

Na Etapa E07 (`AP7.4`), você combinará VMs e containers para construir um laboratório realista:
- **1 servidor Linux (ou stack Docker)** rodando o SIEM **Wazuh**;
- **1 VM Windows** com **Sysmon** enviando telemetria para o SIEM;
- **1 VM Linux** isolada na mesma rede interna para simular eventos controlados;
- **Snapshots limpos** tirados imediatamente após configurar os agentes, permitindo resetar cenários em segundos.

### Riscos reais de segurança: Escape e Má Configuração

Virtualização e containers reduzem riscos, mas **não oferecem isolamento absoluto se mal configurados**:

- **Escape para o Host (`MITRE ATT&CK T1611 — Escape to Host`):** vulnerabilidades no kernel compartilhado ou em serviços do hipervisor podem permitir que um atacante saia do container ou da VM e alcance o sistema hospedeiro.
- **Containers privilegiados e Socket Docker:** executar um container com `--privileged`, como `root` sem restrições ou montando `/var/run/docker.sock` dentro do container equivale praticamente a conceder controle total (`root`) sobre o servidor hospedeiro.
- **Ponte acidental em laboratórios:** deixar **pastas compartilhadas**, **área de transferência bidirecional** ou rede em modo **Bridged** ativados em uma VM de análise de arquivos suspeitos quebra o isolamento do laboratório.
- **Segurança no ciclo de containers (NIST SP 800-190):** recomenda usar imagens mínimas e confiáveis, escanear vulnerabilidades antes de publicar, rodar processos com usuário não-root, aplicar perfis `seccomp`/AppArmor e restringir capacidades (*capabilities*) do kernel.

---

## 7. Exemplos Práticos: Inspeção Segura de Virtualização e Containers

Os comandos abaixo são **somente leitura** para verificar suporte de hardware, detectar ambientes virtualizados e inspecionar containers:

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

# 3. Inspeciona containers em execução e imagens locais no Docker (se instalado).
# Finalidade: auditar cargas containerizadas ativas e portas publicadas no host.
docker ps --format "table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}"
```

---

## 8. Erros Comuns e Conceitos Equivocados

1. **Achar que um container tem o mesmo isolamento de segurança que uma VM:** containers compartilham o kernel do host; uma falha crítica de kernel ou uma flag `--privileged` pode permitir *Escape to Host* (`T1611`). Para detonação de artefatos desconhecidos, prefira sempre uma VM dedicada isolada (ou sandbox especializada).
2. **Usar rede *Bridged* em VMs vulneráveis de estudo:** conectar uma máquina propositalmente vulnerável em modo *Bridged* expõe serviços inseguros diretamente à rede local da casa ou empresa.
3. **Confundir snapshot com backup:** apagar ou corromper o disco base destrói todos os snapshots; backups reais exigem cópia independente fora da cadeia diferencial.
4. **Adicionar usuários comuns ao grupo `docker` sem avaliar o impacto:** no Linux, membros do grupo `docker` conseguem montar o sistema de arquivos raiz (`/`) do host em um container e obter privilégio `root` efetivo.
5. **Superalocar RAM/vCPU nas VMs:** atribuir 12 GB de RAM a uma VM em um notebook de 16 GB causa *swap* constante no hospedeiro e deixa ambos os sistemas inutilizáveis.

---

## 9. Conexão com o Restante do Currículo

| Próximo Tópico | Como o conhecimento de F1.4 será utilizado |
| :--- | :--- |
| **SO2.2 / SO2.3 — Linux e Windows Defensivo** | Uso de VMs com snapshots limpos para praticar comandos administrativos, logs e serviços com segurança. |
| **R3.3 — Arquitetura e Controles de Rede** | Compreensão prática de NAT, segmentação de rede, switches virtuais e zonas isoladas. |
| **DR6.4 — Triagem de Malware e Sandboxes** | Uso seguro de ambientes isolados, redes sem saída e reversão via snapshot ao lidar com artefatos suspeitos. |
| **AP7.4 — Arquitetura de Home Lab SOC** | Implantação completa do laboratório Wazuh + Windows/Sysmon + Linux usando VMs e containers Docker. |

---

## 10. Referências Oficiais Utilizadas

Todas as referências abaixo estão catalogadas na **Biblioteca de Recursos** e vinculadas a este tópico:

- **Microsoft Learn (Documentação Oficial):** *Hyper-V Technology Overview* — arquitetura de hipervisor Tipo 1, partição raiz/filhas e virtualização no Windows.
- **Linux Kernel Documentation (Documentação Oficial):** *KVM (Kernel-based Virtual Machine)* — virtualização nativa no kernel Linux com VT-x/AMD-V e `/dev/kvm`.
- **Oracle VirtualBox (Documentação Oficial):** *VirtualBox User Manual* — hipervisor Tipo 2, modos de rede virtual (NAT, Host-Only, Internal, Bridged) e snapshots.
- **Docker (Documentação Oficial):** *What is a Container?* e *Docker Engine Documentation* — imagens em camadas, containers, volumes e diferença prática para VMs.
- **Linux man-pages / man7.org (Documentação Oficial):** *namespaces(7)* e *cgroups(7)* — primitivas do kernel Linux que sustentam o isolamento e controle de recursos de containers.
- **NIST (Publicação Especial):** *NIST SP 800-190 — Application Container Security Guide* — riscos e contramedidas para imagens, registros, runtime e host de containers.
- **MITRE ATT&CK (Framework Oficial):** *T1611 — Escape to Host* — técnicas adversariais de fuga de containers e máquinas virtuais.
$f14_md$;

  -- =========================================================================
  -- Publicação idempotente dos 4 conteúdos da Etapa E01 (sem tocar em SO2.1)
  -- =========================================================================

  if v_f11 is not null and not exists (
    select 1 from public.topic_contents
    where user_id = v_user_id and topic_id = v_f11 and archived_at is null
  ) then
    insert into public.topic_contents (
      user_id, topic_id, status, version, summary, body_markdown,
      learning_objectives, key_takeaways, estimated_read_minutes, editorial_notes, published_at
    )
    values (
      v_user_id,
      v_f11,
      'published',
      1,
      'Fundamentos de arquitetura de computadores: componentes físicos, anatomia interna da CPU, ciclo busca-decodifica-executa, hierarquia de memória/cache, firmware BIOS/UEFI, POST, cadeia de boot e segurança pré-SO.',
      trim(v_f11_md),
      jsonb_build_array(
        'Identificar o papel de placa-mãe, barramentos, CPU, memória RAM, armazenamento persistente (HDD/SSD/NVMe), NIC e TPM 2.0 no funcionamento de um computador.',
        'Explicar o ciclo busca-decodifica-executa (Fetch-Decode-Execute) integrando Unidade de Controle, ALU e registradores internos da CPU.',
        'Comparar as camadas da hierarquia de memória (registradores, caches L1/L2/L3, RAM e disco) e diagnosticar como gargalos de hardware afetam o desempenho e a preservação de evidências voláteis.',
        'Descrever a sequência completa de inicialização (energia, UEFI, POST, partição ESP/GPT, bootloader e carga do kernel) e o papel do Secure Boot, Trusted Boot e NIST SP 800-193 contra ameaças pré-SO (T1542).'
      ),
      jsonb_build_array(
        'A CPU executa programas continuamente no ciclo Busca -> Decodificação -> Execução usando Unidade de Controle, ALU e registradores, com anéis de privilégio em hardware.',
        'A hierarquia de memória equilibra velocidade e custo: RAM é rápida e volátil (perde dados sem energia); SSD/NVMe e HDD são persistentes, porém ordens de grandeza mais lentos.',
        'UEFI com tabela GPT e partição ESP substitui o BIOS/MBR legado e habilita Secure Boot com bancos criptográficos (PK, KEK, db, dbx) para validar o bootloader antes do SO.',
        'Persistência em firmware e bootkits (MITRE ATT&CK T1542) operam abaixo do sistema operacional; Secure Boot, ELAM, TPM/Measured Boot e diretrizes NIST SP 800-193 protegem essa cadeia.'
      ),
      30,
      'Conteúdo oficial da Etapa E01 (v0.5.0) fundamentado em Microsoft Learn, NIST SP 800-193, Intel SDM, Cisco NetAcad e MITRE ATT&CK.',
      now()
    );
  end if;

  if v_f12 is not null and not exists (
    select 1 from public.topic_contents
    where user_id = v_user_id and topic_id = v_f12 and archived_at is null
  ) then
    insert into public.topic_contents (
      user_id, topic_id, status, version, summary, body_markdown,
      learning_objectives, key_takeaways, estimated_read_minutes, editorial_notes, published_at
    )
    values (
      v_user_id,
      v_f12,
      'published',
      1,
      'Representação digital de dados na prática: bases decimal, binária, octal e hexadecimal, unidades SI vs. IEC e bits vs. bytes, ASCII/Unicode/UTF-8, Base64, Magic Bytes de arquivos e lógica booleana aplicada a redes e SOC.',
      trim(v_f12_md),
      jsonb_build_array(
        'Converter valores entre decimal, binário, octal e hexadecimal usando potências de 2 e agrupamento rápido de 3 e 4 bits.',
        'Diferenciar bits vs. bytes (Mbps vs. MB/s) e prefixos decimais SI (KB/MB/GB) vs. binários IEC (KiB/MiB/GiB).',
        'Explicar como números (complemento de dois, endianness), textos (ASCII, Unicode e UTF-8 — RFC 3629), imagens e arquivos (Magic Bytes) são representados em bytes.',
        'Decodificar strings Base64 (RFC 4648) com segurança distinguindo codificação de criptografia e aplicar operações lógicas (AND, OR, NOT, XOR) em máscaras IPv4 e análise de ofuscação (T1027).'
      ),
      jsonb_build_array(
        '1 byte = 8 bits = 2 dígitos hexadecimais; velocidades de rede (Mbps) precisam ser divididas por 8 para comparação com transferências em MB/s.',
        'UTF-8 (RFC 3629) preserva compatibilidade direta com ASCII de 7 bits nos códigos 0x00–0x7F e usa de 1 a 4 bytes para caracteres Unicode.',
        'Base64 (RFC 4648) é codificação para transporte textual, nunca criptografia — e no PowerShell (-EncodedCommand) o texto original vem em UTF-16LE.',
        'Magic Bytes (4D 5A = PE/MZ, 7F 45 4C 46 = ELF, 25 50 44 46 = PDF) revelam o tipo real de um arquivo mesmo quando a extensão é falsificada; AND calcula sub-redes IPv4 e XOR é amplamente usado em ofuscação.'
      ),
      25,
      'Conteúdo oficial da Etapa E01 (v0.5.0) fundamentado em RFC 3629, RFC 4648, Unicode Consortium, Linux man-pages ascii(7) e MITRE ATT&CK T1027.',
      now()
    );
  end if;

  if v_f13 is not null and not exists (
    select 1 from public.topic_contents
    where user_id = v_user_id and topic_id = v_f13 and archived_at is null
  ) then
    insert into public.topic_contents (
      user_id, topic_id, status, version, summary, body_markdown,
      learning_objectives, key_takeaways, estimated_read_minutes, editorial_notes, published_at
    )
    values (
      v_user_id,
      v_f13,
      'published',
      1,
      'Como o software nasce, roda e é mantido em produção: camadas de software, binários PE/ELF vs. scripts e runtimes, bibliotecas compartilhadas (DLL/.so), arquitetura cliente-servidor/Web, gerenciadores de pacotes (APT/WinGet) e gestão de patches.',
      trim(v_f13_md),
      jsonb_build_array(
        'Distinguir hardware, firmware, software de sistema e software aplicativo, diferenciando programa em disco, processo em memória e serviço/daemon em segundo plano.',
        'Explicar as diferenças entre software compilado (PE no Windows e ELF no Linux), interpretado e baseado em runtime gerenciado, bem como o papel de bibliotecas compartilhadas (.dll e .so).',
        'Descrever a comunicação em arquiteturas desktop, cliente-servidor e aplicações web em camadas (navegador, proxy/WAF, API backend e banco de dados).',
        'Aplicar boas práticas de instalação via gerenciadores de pacotes (APT, WinGet), versionamento semântico, verificação de assinaturas, menor privilégio e gestão de patches segundo o NIST SP 800-40 Rev. 4.'
      ),
      jsonb_build_array(
        'Programas compilados geram executáveis PE (.exe/.dll) no Windows e ELF no Linux; bibliotecas compartilhadas economizam recursos, mas ampliam o impacto de vulnerabilidades e hijacking.',
        'Em aplicações web multi-camadas, controles reais de autenticação e autorização precisam sempre ser validados no servidor (backend/API), nunca apenas no cliente.',
        'Gerenciadores de pacotes oficiais (apt, dnf, winget) oferecem repositórios assinados, resolução de dependências e inventário auditável, reduzindo o risco de instaladores comprometidos.',
        'Gestão de patches (NIST SP 800-40 Rev. 4) e princípio do menor privilégio limitam diretamente a superfície de ataque explorada no cotidiano do SOC.'
      ),
      28,
      'Conteúdo oficial da Etapa E01 (v0.5.0) fundamentado em Microsoft Learn (PE/DLL/WinGet), Linux elf(5), Debian apt(8), NIST SP 800-40 Rev. 4 e MDN Web Docs.',
      now()
    );
  end if;

  if v_f14 is not null and not exists (
    select 1 from public.topic_contents
    where user_id = v_user_id and topic_id = v_f14 and archived_at is null
  ) then
    insert into public.topic_contents (
      user_id, topic_id, status, version, summary, body_markdown,
      learning_objectives, key_takeaways, estimated_read_minutes, editorial_notes, published_at
    )
    values (
      v_user_id,
      v_f14,
      'published',
      1,
      'Arquitetura prática de virtualização e containers: hypervisors Tipo 1 e Tipo 2 (KVM, Hyper-V, VirtualBox), recursos e redes virtuais, snapshots vs. backups, containers Docker (namespaces e cgroups) e segurança de isolamento em laboratórios e produção.',
      trim(v_f14_md),
      jsonb_build_array(
        'Diferenciar hipervisores Tipo 1 (bare-metal: KVM, Hyper-V, ESXi) e Tipo 2 (hospedados: VirtualBox, VMware Workstation) e o papel das extensões de hardware Intel VT-x e AMD-V.',
        'Configurar corretamente vCPU, RAM, discos virtuais, snapshots e modos de rede (NAT, NAT Network, Bridged, Host-Only e Internal Network) de acordo com o nível de isolamento exigido.',
        'Explicar como containers Docker isolam processos compartilhando o kernel do host por meio de Linux Namespaces e cgroups, contrastando-os objetivamente com Máquinas Virtuais.',
        'Identificar riscos de fuga de ambiente (MITRE ATT&CK T1611), configurações inseguras (--privileged, docker.sock, pastas compartilhadas em análise) e boas práticas do NIST SP 800-190.'
      ),
      jsonb_build_array(
        'Máquinas virtuais virtualizam o hardware e executam um kernel próprio (isolamento mais forte); containers compartilham o kernel do host usando namespaces e cgroups (mais leves e rápidos).',
        'Para laboratórios de segurança e análise controlada, use Internal Network ou Host-Only sem pastas compartilhadas ou clipboard bidirecional — evite Bridged em VMs vulneráveis.',
        'Snapshots restauram rapidamente estados limpos de estudo, mas nunca substituem backups independentes porque dependem da cadeia de discos no mesmo host.',
        'Containers rodando como --privileged, como root irrestrito ou com acesso a /var/run/docker.sock rompem o isolamento e viabilizam Escape to Host (T1611).'
      ),
      28,
      'Conteúdo oficial da Etapa E01 (v0.5.0) fundamentado em Microsoft Learn (Hyper-V), Linux Kernel KVM, VirtualBox Manual, Docker Docs, namespaces(7), cgroups(7), NIST SP 800-190 e MITRE ATT&CK T1611.',
      now()
    );
  end if;

  -- =========================================================================
  -- 25 Referências Oficiais Verificadas (HTTP 200) para a Etapa E01 + vínculos
  -- =========================================================================

  -- F1.1 (1..5)
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Secure the Windows Boot Process — Microsoft Learn', 'Documentação oficial da Microsoft sobre a cadeia de inicialização segura: UEFI Secure Boot (PK/KEK/db/dbx), Trusted Boot, ELAM e Measured Boot com TPM.', 'https://learn.microsoft.com/en-us/windows/security/operating-system-security/system-security/secure-the-windows-10-boot-process', 'Microsoft Learn', 'Documentação Oficial', 'official_docs', 'documentation', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://learn.microsoft.com/en-us/windows/security/operating-system-security/system-security/secure-the-windows-10-boot-process' and archived_at is null;
  if v_res_id is not null and v_f11 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f11, v_res_id, 'primary_reference', 1) on conflict do nothing;
  end if;
  if v_res_id is not null and v_so23 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_so23, v_res_id, 'complementary', 10) on conflict do nothing;
  end if;

  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'NIST SP 800-193 — Platform Firmware Resiliency Guidelines', 'Publicação especial oficial do NIST definindo os três pilares de resiliência de firmware de hardware: Proteção, Detecção e Recuperação.', 'https://csrc.nist.gov/pubs/sp/800/193/final', 'NIST', 'Padrão Oficial', 'frameworks', 'guide', 'intermediate', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://csrc.nist.gov/pubs/sp/800/193/final' and archived_at is null;
  if v_res_id is not null and v_f11 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f11, v_res_id, 'official_doc', 2) on conflict do nothing;
  end if;

  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Intel 64 and IA-32 Architectures Software Developer Manuals', 'Manuais oficiais de arquitetura de processadores Intel cobrindo registradores, execução de instruções, hierarquia de cache e anéis de privilégio.', 'https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html', 'Intel', 'Documentação Oficial', 'official_docs', 'documentation', 'intermediate', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html' and archived_at is null;
  if v_res_id is not null and v_f11 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f11, v_res_id, 'official_doc', 3) on conflict do nothing;
  end if;

  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Cisco Networking Academy — Computer Hardware Basics', 'Curso gratuito da Cisco NetAcad sobre componentes físicos de computadores, placa-mãe, memória RAM, armazenamento e fundamentos de inicialização.', 'https://www.netacad.com/courses/computer-hardware-basics', 'Cisco Networking Academy', 'Curso Gratuito', 'courses_platforms', 'course', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://www.netacad.com/courses/computer-hardware-basics' and archived_at is null;
  if v_res_id is not null and v_f11 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f11, v_res_id, 'complementary', 4) on conflict do nothing;
  end if;

  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'MITRE ATT&CK — T1542: Pre-OS Boot', 'Catalogação oficial de técnicas adversariais de persistência abaixo do sistema operacional, incluindo modificação de firmware UEFI/BIOS e bootkits.', 'https://attack.mitre.org/techniques/T1542/', 'MITRE ATT&CK', 'Framework Oficial', 'frameworks', 'framework', 'intermediate', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://attack.mitre.org/techniques/T1542/' and archived_at is null;
  if v_res_id is not null and v_f11 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f11, v_res_id, 'complementary', 5) on conflict do nothing;
  end if;

  -- F1.2 (6..10)
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'IETF RFC 3629 — UTF-8, a Transformation Format of ISO 10646', 'Padrão oficial da Internet (STD 63) definindo a codificação UTF-8 de 1 a 4 bytes, compatibilidade retroativa com ASCII e regras de segurança contra overlong encodings.', 'https://www.rfc-editor.org/info/rfc3629/', 'IETF', 'Padrão Oficial', 'official_docs', 'documentation', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://www.rfc-editor.org/info/rfc3629/' and archived_at is null;
  if v_res_id is not null and v_f12 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f12, v_res_id, 'primary_reference', 1) on conflict do nothing;
  end if;

  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'IETF RFC 4648 — The Base16, Base32, and Base64 Data Encodings', 'Especificação oficial do IETF para codificação de dados binários em Base64, Base64URL e Hexadecimal (Base16) amplamente observados em protocolos e logs.', 'https://www.rfc-editor.org/info/rfc4648/', 'IETF', 'Padrão Oficial', 'official_docs', 'documentation', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://www.rfc-editor.org/info/rfc4648/' and archived_at is null;
  if v_res_id is not null and v_f12 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f12, v_res_id, 'primary_reference', 2) on conflict do nothing;
  end if;

  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Unicode Consortium — What is Unicode?', 'Introdução técnica oficial do Consórcio Unicode explicando code points universais e interoperabilidade de texto entre sistemas operacionais e aplicações.', 'https://www.unicode.org/standard/WhatIsUnicode.html', 'Unicode Consortium', 'Documentação Oficial', 'official_docs', 'documentation', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://www.unicode.org/standard/WhatIsUnicode.html' and archived_at is null;
  if v_res_id is not null and v_f12 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f12, v_res_id, 'official_doc', 3) on conflict do nothing;
  end if;

  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Linux Manual Page — ascii(7)', 'Página oficial do manual Linux apresentando a tabela completa de caracteres ASCII em octal, decimal e hexadecimal.', 'https://man7.org/linux/man-pages/man7/ascii.7.html', 'Linux man-pages (man7.org)', 'Documentação Oficial', 'official_docs', 'documentation', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://man7.org/linux/man-pages/man7/ascii.7.html' and archived_at is null;
  if v_res_id is not null and v_f12 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f12, v_res_id, 'official_doc', 4) on conflict do nothing;
  end if;

  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'MITRE ATT&CK — T1027: Obfuscated Files or Information', 'Framework oficial detalhando como adversários usam Base64, XOR, codificações e empacotamento para dificultar a detecção estática em endpoints e logs.', 'https://attack.mitre.org/techniques/T1027/', 'MITRE ATT&CK', 'Framework Oficial', 'frameworks', 'framework', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://attack.mitre.org/techniques/T1027/' and archived_at is null;
  if v_res_id is not null and v_f12 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f12, v_res_id, 'complementary', 5) on conflict do nothing;
  end if;

  -- F1.3 (11..17)
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'PE Format — Win32 Apps (Microsoft Learn)', 'Especificação oficial do formato Portable Executable (.exe e .dll) no Windows, incluindo cabeçalhos, seções e flags de segurança ASLR, DEP e CFG.', 'https://learn.microsoft.com/en-us/windows/win32/debug/pe-format', 'Microsoft Learn', 'Documentação Oficial', 'official_docs', 'documentation', 'intermediate', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://learn.microsoft.com/en-us/windows/win32/debug/pe-format' and archived_at is null;
  if v_res_id is not null and v_f13 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f13, v_res_id, 'primary_reference', 1) on conflict do nothing;
  end if;
  if v_res_id is not null and v_so23 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_so23, v_res_id, 'complementary', 11) on conflict do nothing;
  end if;

  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Linux Manual Page — elf(5)', 'Documentação oficial do Executable and Linking Format (ELF) utilizado por binários executáveis e bibliotecas compartilhadas (.so) em sistemas Linux.', 'https://man7.org/linux/man-pages/man5/elf.5.html', 'Linux man-pages (man7.org)', 'Documentação Oficial', 'official_docs', 'documentation', 'intermediate', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://man7.org/linux/man-pages/man5/elf.5.html' and archived_at is null;
  if v_res_id is not null and v_f13 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f13, v_res_id, 'primary_reference', 2) on conflict do nothing;
  end if;
  if v_res_id is not null and v_so22 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_so22, v_res_id, 'complementary', 10) on conflict do nothing;
  end if;

  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Dynamic-Link Libraries (DLLs) — Microsoft Learn', 'Referência oficial Win32 sobre bibliotecas dinâmicas compartilhadas, vinculação em tempo de carga/execução e ordem segura de busca de DLLs.', 'https://learn.microsoft.com/en-us/windows/win32/dlls/dynamic-link-libraries', 'Microsoft Learn', 'Documentação Oficial', 'official_docs', 'documentation', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://learn.microsoft.com/en-us/windows/win32/dlls/dynamic-link-libraries' and archived_at is null;
  if v_res_id is not null and v_f13 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f13, v_res_id, 'official_doc', 3) on conflict do nothing;
  end if;

  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Windows Package Manager (WinGet) — Microsoft Learn', 'Documentação oficial do gerenciador de pacotes WinGet para instalar, inventariar e atualizar aplicações Windows com manifestos validados.', 'https://learn.microsoft.com/en-us/windows/package-manager/winget/', 'Microsoft Learn', 'Documentação Oficial', 'official_docs', 'documentation', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://learn.microsoft.com/en-us/windows/package-manager/winget/' and archived_at is null;
  if v_res_id is not null and v_f13 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f13, v_res_id, 'official_doc', 4) on conflict do nothing;
  end if;

  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Debian Manual Page — apt(8)', 'Manual oficial do gerenciador de pacotes APT no Debian/Ubuntu cobrindo repositórios assinados, dependências e atualizações de segurança.', 'https://manpages.debian.org/stable/apt/apt.8.en.html', 'Debian Project', 'Documentação Oficial', 'official_docs', 'documentation', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://manpages.debian.org/stable/apt/apt.8.en.html' and archived_at is null;
  if v_res_id is not null and v_f13 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f13, v_res_id, 'official_doc', 5) on conflict do nothing;
  end if;
  if v_res_id is not null and v_so22 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_so22, v_res_id, 'complementary', 11) on conflict do nothing;
  end if;

  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'NIST SP 800-40 Rev. 4 — Guide to Enterprise Patch Management Planning', 'Guia oficial do NIST sobre manutenção preventiva de software, grupos de manutenção, priorização por risco e verificação de aplicação de patches.', 'https://csrc.nist.gov/pubs/sp/800/40/r4/final', 'NIST', 'Padrão Oficial', 'frameworks', 'guide', 'intermediate', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://csrc.nist.gov/pubs/sp/800/40/r4/final' and archived_at is null;
  if v_res_id is not null and v_f13 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f13, v_res_id, 'complementary', 6) on conflict do nothing;
  end if;

  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'MDN Web Docs — An Overview of HTTP', 'Guia técnico de referência explicando a arquitetura cliente-servidor na Web, proxies reversos, mensagens HTTP e componentes de aplicações web.', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview', 'MDN Web Docs (Mozilla)', 'Guia Técnico', 'technical_guides', 'guide', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview' and archived_at is null;
  if v_res_id is not null and v_f13 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f13, v_res_id, 'complementary', 7) on conflict do nothing;
  end if;
  if v_res_id is not null and v_r32 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_r32, v_res_id, 'official_doc', 1) on conflict do nothing;
  end if;

  -- F1.4 (18..25)
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Hyper-V Technology Overview — Microsoft Learn', 'Documentação oficial da Microsoft sobre o hipervisor Tipo 1 Hyper-V, arquitetura de partições isoladas, switches virtuais e virtualização em Windows/Server.', 'https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/overview', 'Microsoft Learn', 'Documentação Oficial', 'official_docs', 'documentation', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/overview' and archived_at is null;
  if v_res_id is not null and v_f14 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f14, v_res_id, 'primary_reference', 1) on conflict do nothing;
  end if;

  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Linux Kernel Documentation — KVM (Kernel-based Virtual Machine)', 'Documentação oficial do kernel Linux detalhando o hipervisor KVM, interface /dev/kvm e aceleração por hardware Intel VT-x e AMD-V.', 'https://www.kernel.org/doc/html/latest/virt/kvm/index.html', 'Linux Kernel Documentation', 'Documentação Oficial', 'official_docs', 'documentation', 'intermediate', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://www.kernel.org/doc/html/latest/virt/kvm/index.html' and archived_at is null;
  if v_res_id is not null and v_f14 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f14, v_res_id, 'primary_reference', 2) on conflict do nothing;
  end if;

  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Oracle VirtualBox — Official User Manual', 'Manual oficial do VirtualBox cobrindo criação de máquinas virtuais, discos virtuais, snapshots e modos de rede (NAT, Host-Only, Internal Network e Bridged).', 'https://www.virtualbox.org/manual/UserManual.html', 'Oracle VirtualBox', 'Documentação Oficial', 'official_docs', 'documentation', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://www.virtualbox.org/manual/UserManual.html' and archived_at is null;
  if v_res_id is not null and v_f14 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f14, v_res_id, 'official_doc', 3) on conflict do nothing;
  end if;
  if v_res_id is not null and v_ap74 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_ap74, v_res_id, 'complementary', 10) on conflict do nothing;
  end if;

  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Docker Docs — What is a Container?', 'Guia oficial da Docker explicando arquitetura de containers, camadas de imagens, isolamento de processos e comparação objetiva com máquinas virtuais.', 'https://docs.docker.com/learn/content/what-is-a-container/', 'Docker', 'Documentação Oficial', 'official_docs', 'documentation', 'beginner', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://docs.docker.com/learn/content/what-is-a-container/' and archived_at is null;
  if v_res_id is not null and v_f14 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f14, v_res_id, 'primary_reference', 4) on conflict do nothing;
  end if;
  if v_res_id is not null and v_ap74 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_ap74, v_res_id, 'complementary', 11) on conflict do nothing;
  end if;

  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Linux Manual Page — namespaces(7)', 'Referência oficial dos namespaces do kernel Linux (pid, net, mnt, uts, user) que fornecem o isolamento de visão de recursos para containers.', 'https://man7.org/linux/man-pages/man7/namespaces.7.html', 'Linux man-pages (man7.org)', 'Documentação Oficial', 'official_docs', 'documentation', 'intermediate', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://man7.org/linux/man-pages/man7/namespaces.7.html' and archived_at is null;
  if v_res_id is not null and v_f14 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f14, v_res_id, 'official_doc', 5) on conflict do nothing;
  end if;

  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'Linux Manual Page — cgroups(7)', 'Documentação oficial dos Control Groups do kernel Linux para limitação, contabilidade e isolamento de CPU, memória e I/O em containers.', 'https://man7.org/linux/man-pages/man7/cgroups.7.html', 'Linux man-pages (man7.org)', 'Documentação Oficial', 'official_docs', 'documentation', 'intermediate', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://man7.org/linux/man-pages/man7/cgroups.7.html' and archived_at is null;
  if v_res_id is not null and v_f14 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f14, v_res_id, 'official_doc', 6) on conflict do nothing;
  end if;

  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'NIST SP 800-190 — Application Container Security Guide', 'Guia oficial do NIST sobre riscos e controles de segurança para imagens, registros, orquestradores, runtime e sistema hospedeiro de containers.', 'https://csrc.nist.gov/pubs/sp/800/190/final', 'NIST', 'Padrão Oficial', 'frameworks', 'guide', 'intermediate', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://csrc.nist.gov/pubs/sp/800/190/final' and archived_at is null;
  if v_res_id is not null and v_f14 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f14, v_res_id, 'official_doc', 7) on conflict do nothing;
  end if;

  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (v_user_id, 'MITRE ATT&CK — T1611: Escape to Host', 'Técnica oficial do MITRE ATT&CK cobrindo vetores de fuga de containers e máquinas virtuais para comprometimento do sistema operacional hospedeiro.', 'https://attack.mitre.org/techniques/T1611/', 'MITRE ATT&CK', 'Framework Oficial', 'frameworks', 'framework', 'intermediate', 'en', true)
  on conflict do nothing;
  select id into v_res_id from public.resources where user_id = v_user_id and url = 'https://attack.mitre.org/techniques/T1611/' and archived_at is null;
  if v_res_id is not null and v_f14 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order) values (v_user_id, v_f14, v_res_id, 'complementary', 8) on conflict do nothing;
  end if;
end;
$$;
