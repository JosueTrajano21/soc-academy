-- SOC Academy — 17 Lições Modulares de F1.1 (10 lições) e F1.2 (7 lições) + NIST SP 800-88 Rev. 2 (2025)
-- Idempotente, sem diagramas ASCII, com fotografias técnicas reais (CC/Domínio Público) e diagramas SVG próprios.

do $$
declare
  v_user_id uuid;
  v_roadmap_id uuid;
  v_f11 uuid;
  v_f12 uuid;
  v_res_id uuid;
begin
  select id into v_user_id from public.profiles where lower(email) = 'josuedev.trajano@gmail.com' limit 1;
  if v_user_id is null then return; end if;

  select id into v_roadmap_id from public.roadmaps
  where user_id = v_user_id and slug = 'formacao-soc-n1-blue-team-junior' and archived_at is null limit 1;
  if v_roadmap_id is null then return; end if;

  select id into v_f11 from public.topics where roadmap_id = v_roadmap_id and code = 'F1.1' and archived_at is null limit 1;
  select id into v_f12 from public.topics where roadmap_id = v_roadmap_id and code = 'F1.2' and archived_at is null limit 1;

  -- Referência oficial verificada (HTTP 200): NIST SP 800-88 Rev. 2 (2025)
  insert into public.resources (user_id, title, description, url, institution, source_label, category, material_type, level, language, is_official)
  values (
    v_user_id,
    'NIST SP 800-88 Rev. 2 (2025) — Guidelines for Media Sanitization',
    'Publicação oficial do NIST (setembro de 2025, substituindo a Rev. 1) sobre programa corporativo de higienização de mídias (Clear, Purge, Destroy), armazenamento em nuvem/flash (ISM), referência ao padrão IEEE 2883, Cryptographic Erase e verificação/validação.',
    'https://csrc.nist.gov/pubs/sp/800/88/r2/final',
    'NIST',
    'Padrão Oficial',
    'frameworks',
    'guide',
    'intermediate',
    'en',
    true
  )
  on conflict do nothing;

  select id into v_res_id from public.resources
  where user_id = v_user_id and url = 'https://csrc.nist.gov/pubs/sp/800/88/r2/final' and archived_at is null limit 1;

  if v_res_id is not null and v_f11 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order)
    values (v_user_id, v_f11, v_res_id, 'official_doc', 6)
    on conflict do nothing;
  end if;

  -- =========================================================================
  -- F1.1 — 10 LIÇÕES MODULARES (Hardware, Arquitetura e Inicialização)
  -- =========================================================================
  if v_f11 is not null then
    -- Lição 1
    insert into public.topic_lessons (user_id, topic_id, slug, title, summary, objective, body_markdown, key_takeaways, estimated_minutes, sort_order, status, published_at)
    values (
      v_user_id, v_f11,
      'introducao-hardware-seguranca-informacao',
      'Introdução: por que estudar hardware em segurança da informação',
      'Por que todo analista de infraestrutura e SOC N1 precisa compreender a base física que sustenta sistemas operacionais, memória volátil e cadeia de inicialização.',
      'Compreender como o hardware sustenta o sistema operacional, a preservação de evidências voláteis e as defesas abaixo do sistema operacional.',
      trim($l1$
## Por que começar pelo hardware?

Quando um alerta surge no console de um Security Operations Center (SOC), ele quase sempre aparece em camadas altas: um processo PowerShell suspeito, um login fora do horário ou uma conexão incomum na porta 443. Contudo, **nenhum software existe no vazio** — cada linha de código só executa porque existe uma cadeia física sustentando essa execução: processador, memória RAM, armazenamento persistente, barramentos e firmware de inicialização.

![Camadas de computação do hardware à telemetria SOC](/images/diagrams/f11-layers-soc.svg "Diagrama SOC Academy — Da camada física à telemetria defensiva no SOC")

## Onde o hardware impacta a prática real de um Analista SOC N1

1. **Fronteira de privilégios em hardware:** o isolamento entre aplicativos comuns (*User Mode*) e núcleo do sistema (*Kernel Mode*) depende dos anéis de privilégio implementados no silício da CPU.
2. **Evidências voláteis na RAM:** malware sem arquivo em disco (*fileless*), chaves de sessão e conexões abertas vivem na memória RAM. Desligar abruptamente um servidor comprometido pode apagar evidências cruciais para a equipe de Resposta a Incidentes.
3. **Ameaças abaixo do sistema operacional:** ataques de firmware e *bootkits* (`MITRE ATT&CK T1542`) executam **antes** do antivírus ou do agente EDR iniciarem. Entender UEFI, Secure Boot e TPM explica como essa camada é defendida.
4. **Higienização segura e descarte de equipamentos:** ao descomissionar um notebook corporativo ou SSD de servidor, apenas "deletar arquivos" não elimina os dados reais — tema normatizado pelo **NIST SP 800-88 Rev. 2 (2025)**.

> [!IMPORTANT]
> **Visão de formação:** estudar hardware não serve apenas para montar computadores. Serve para entender onde dados ficam gravados, por que certos ataques sobrevivem a formatações e como o hardware impõe limites de segurança ao sistema operacional.
$l1$),
      jsonb_build_array(
        'Todo software e controle de segurança depende de garantias físicas fornecidas pela CPU, memória, armazenamento, TPM e firmware.',
        'A memória RAM é volátil: desligar um host comprometido pode destruir evidências de ataques em memória.',
        'Persistência em firmware/boot executa abaixo do sistema operacional e exige defesas dedicadas como UEFI Secure Boot e TPM.'
      ),
      6, 1, 'published', now()
    ) on conflict do nothing;

    -- Lição 2
    insert into public.topic_lessons (user_id, topic_id, slug, title, summary, objective, body_markdown, key_takeaways, estimated_minutes, sort_order, status, published_at)
    values (
      v_user_id, v_f11,
      'componentes-fisicos-e-placa-mae',
      'Componentes físicos do computador e anatomia da placa-mãe',
      'Mapeamento visual e funcional de placa-mãe, chipset, soquete da CPU, slots DIMM, barramentos PCIe/SATA/NVMe, NIC, chip SPI Flash e TPM 2.0.',
      'Identificar os principais componentes físicos de um computador na placa-mãe e explicar o papel de cada barramento e controlador.',
      trim($l2$
## A placa-mãe como espinha dorsal física

A **placa-mãe (*motherboard*)** é o circuito impresso principal que distribui energia estabilizada (vinda da fonte ATX/servidor) e interconecta todos os subsistemas do computador através de trilhas elétricas chamadas **barramentos (*buses*)**.

![Fotografia real de uma placa-mãe ATX moderna com soquete de CPU, slots de memória DIMM, PCIe, M.2, SATA e bateria CMOS](/images/lessons/motherboard-real.jpg "Placa-mãe ATX moderna (ASUS ROG Strix Z390-F) — Foto: PantheraLeo1359531 / Wikimedia Commons (CC BY 4.0)")

Observe na fotografia real acima como os componentes críticos são distribuídos fisicamente de acordo com a velocidade exigida:

- **Soquete da CPU (*Socket*) e VRM:** o soquete recebe o processador; ao redor dele ficam os reguladores de tensão (VRM, sob os dissipadores metálicos) que garantem energia limpa para o clock do processador.
- **Slots DIMM (Memória RAM):** posicionados imediatamente ao lado da CPU para minimizar a latência elétrica, operando em canais paralelos (*Dual Channel* em desktops, *Quad/Octa Channel* em servidores).
- **Slots PCIe (*Peripheral Component Interconnect Express*) e M.2:** trilhas seriais de altíssima velocidade (`x1`, `x4`, `x8`, `x16`) ligadas diretamente à CPU para placas de vídeo (GPU), placas de rede 10/25/100 Gbps e **SSDs NVMe**.
- **Chipset (PCH — *Platform Controller Hub*):** gerencia portas SATA, USB, áudio, rede integrada e interfaces de baixo nível ligadas à flash de firmware e ao módulo de segurança.
- **Bateria CMOS (`CR2032`), Chip SPI Flash e TPM 2.0:** a bateria mantém o relógio de tempo real (RTC) quando o PC está fora da tomada; o **chip SPI Flash** guarda o firmware UEFI; e o **TPM 2.0** (chip discreto na placa ou integrado ao processador como *fTPM*) fornece uma raiz criptográfica em hardware.

![Diagrama técnico de interconexão de barramentos da placa-mãe](/images/diagrams/f11-motherboard-buses.svg "Diagrama SOC Academy — Caminhos de alta velocidade ligados à CPU vs. periféricos no Chipset (PCH)")

## Relação com infraestrutura e segurança

Em servidores corporativos e estações de trabalho, o risco físico inclui dispositivos conectados indevidamente a barramentos de acesso direto à memória (**ataques DMA** via PCIe/Thunderbolt), adulteração do chip SPI Flash ou alteração da ordem de boot quando a interface UEFI não é protegida por senha administrativa. Controles modernos como **IOMMU** (*Intel VT-d* / *AMD-Vi*) restringem quais regiões da RAM um dispositivo PCIe pode acessar.
$l2$),
      jsonb_build_array(
        'CPU, RAM e slots PCIe primários (GPU/NVMe) comunicam-se diretamente para reduzir latência; SATA, USB, Flash UEFI e TPM passam pelo Chipset (PCH).',
        'O chip SPI Flash armazena o firmware UEFI de forma não volátil e o TPM 2.0 fornece armazenamento seguro de chaves e medições de integridade.',
        'Dispositivos ligados a barramentos rápidos como PCIe/Thunderbolt exigem proteção via IOMMU (VT-d/AMD-Vi) contra ataques de acesso direto à memória (DMA).'
      ),
      10, 2, 'published', now()
    ) on conflict do nothing;

    -- Lição 3 (NOVA — Lacuna do PDF!)
    insert into public.topic_lessons (user_id, topic_id, slug, title, summary, objective, body_markdown, key_takeaways, estimated_minutes, sort_order, status, published_at)
    values (
      v_user_id, v_f11,
      'modelos-arquitetura-von-neumann-harvard',
      'Modelos de arquitetura: Von Neumann e Harvard',
      'Como surgiram os modelos Von Neumann e Harvard, o que é o gargalo de Von Neumann, como CPUs modernas usam Harvard Modificada e a relação direta com proteção DEP/NX.',
      'Diferenciar as arquiteturas de Von Neumann, Harvard e Harvard Modificada, explicando seus impactos em desempenho e segurança de memória.',
      trim($l3$
## Por que existem diferentes modelos de arquitetura?

Todo computador precisa armazenar duas coisas fundamentais: **instruções** (o programa que diz o que fazer) e **dados** (as informações manipuladas pelo programa). A forma como a CPU acessa instruções e dados define os dois modelos clássicos da engenharia de computação: **Arquitetura de Von Neumann** e **Arquitetura Harvard**.

![Comparativo visual entre Von Neumann, Harvard Pura e Harvard Modificada](/images/diagrams/f11-von-neumann-harvard.svg "Diagrama SOC Academy — Arquitetura de Von Neumann vs. Harvard vs. Harvard Modificada (CPUs modernas)")

## 1. Arquitetura de Von Neumann (Memória Unificada)

Proposta na década de 1940, armazena **instruções e dados na mesma memória principal**, compartilhando o mesmo barramento de comunicação com a CPU.

- **Vantagem:** extrema flexibilidade — o mesmo espaço de RAM pode ser usado dinamicamente por um editor de texto, um banco de dados ou um compilador (que trata código como dado para gerar um novo executável).
- **Limitação (*Gargalo de Von Neumann*):** como instruções e dados disputam o mesmo barramento, a CPU não consegue buscar uma instrução e ler um dado simultaneamente na mesma via, limitando a taxa de transferência.
- **Impacto histórico em segurança:** como código e dados vivem juntos na mesma RAM sem separação física, erros de programação (como *buffer overflow*) permitiram durante décadas que atacantes gravassem bytes maliciosos em uma área de dados (*stack* ou *heap*) e desviassem a CPU para **executá-los como instruções**.

## 2. Arquitetura Harvard (Memórias e Barramentos Separados)

Mantém **memória física e barramentos independentes** para instruções e para dados.

- **Vantagem:** a CPU pode buscar a próxima instrução e ler/gravar dados ao mesmo tempo, oferecendo desempenho previsível. Além disso, dados gravados na memória de dados não podem ser executados diretamente como código.
- **Uso típico:** microcontroladores industriais, sistemas embarcados e processadores de sinais digitais (DSPs).

## 3. Arquitetura Harvard Modificada (CPUs Modernas)

Computadores, servidores e smartphones atuais (`x86-64` e `ARM`) adotam um modelo híbrido inteligente chamado **Harvard Modificada**:

- **Na RAM e nas caches L2/L3:** comporta-se como **Von Neumann** (espaço unificado e flexível para o sistema operacional carregar qualquer programa).
- **Dentro do núcleo (Cache L1):** divide-se como **Harvard** em **Cache L1i** (*Instruction Cache*) e **Cache L1d** (*Data Cache*) com caminhos paralelos, eliminando boa parte do gargalo.
- **Defesa em hardware (Bit NX / DEP):** para restaurar a segurança sem perder a flexibilidade da RAM unificada, os processadores modernos permitem marcar páginas de memória como **não executáveis** (*No-Execute* / *Data Execution Prevention*). Assim, se um atacante tentar executar *shellcode* gravado em uma página de dados (`RW`), a própria CPU bloqueia a execução e dispara uma exceção ao sistema operacional.

| Critério | Von Neumann | Harvard Pura | Harvard Modificada (Atual) |
| :--- | :--- | :--- | :--- |
| **Memória principal** | Unificada (código + dados) | Separada fisicamente | RAM unificada + **L1i / L1d separadas** |
| **Acesso simultâneo** | Não (disputa de barramento) | Sim (2 barramentos) | Sim no nível L1 |
| **Uso principal** | Computadores clássicos / modelo lógico da RAM | Microcontroladores e DSPs | Desktops, servidores x86-64 e ARM |
| **Controle de execução** | Exige proteção lógica (DEP/NX) | Isolamento físico nativo | **Bit NX / DEP em hardware** sobre páginas |
$l3$),
      jsonb_build_array(
        'Von Neumann compartilha memória e barramento entre código e dados, oferecendo flexibilidade mas sofrendo com o gargalo de barramento único.',
        'Harvard separa fisicamente memória/barramento de instruções e dados, muito usada em sistemas embarcados e DSPs.',
        'CPUs modernas usam Harvard Modificada (L1i/L1d separadas sobre RAM unificada) combinada ao bit NX/DEP em hardware para impedir que dados sejam executados como código.'
      ),
      9, 3, 'published', now()
    ) on conflict do nothing;

    -- Lição 4
    insert into public.topic_lessons (user_id, topic_id, slug, title, summary, objective, body_markdown, key_takeaways, estimated_minutes, sort_order, status, published_at)
    values (
      v_user_id, v_f11,
      'cpu-unidades-internas-ciclo-instrucao',
      'CPU, unidades internas e ciclo busca-decodifica-executa',
      'Como o processador transforma código binário em ação através da Unidade de Controle, ALU, registradores, clock, núcleos físicos e anéis de privilégio.',
      'Explicar o papel de CU, ALU e registradores internos e rastrear passo a passo o ciclo Fetch-Decode-Execute.',
      trim($l4$
## Por dentro do silício do processador

A **CPU (*Central Processing Unit*)** é o circuito que efetivamente lê e executa instruções de máquina. Na fotografia microscópica real abaixo, é possível observar a organização interna do silício (*die*) de um processador moderno, com blocos distintos para núcleos de processamento, controladores e grandes matrizes regulares de memória cache integrada.

![Fotografia microscópica real do silício (die) de um processador Intel Core i5](/images/lessons/cpu-die-real.jpg "Silício (die) de um processador Intel Core i5 Ivy Bridge — Foto: cole8888 / Wikimedia Commons (CC BY-SA 2.0)")

Dentro de cada núcleo físico operam três elementos fundamentais:

1. **Unidade de Controle (CU):** maestro do núcleo. Busca a próxima instrução, decodifica o código binário (*opcode*) e envia sinais elétricos coordenando memória, registradores e ALU.
2. **Unidade Lógica e Aritmética (ALU / ULA):** executa cálculos matemáticos (soma, subtração) e operações lógicas bit a bit (`AND`, `OR`, `NOT`, `XOR`) e comparações.
3. **Registradores (*Registers*):** pequenas células de armazenamento embutidas no núcleo com acesso em menos de 1 nanossegundo:
   - **`PC` / `RIP` (*Instruction Pointer*):** guarda o endereço da próxima instrução a executar.
   - **`IR` (*Instruction Register*):** guarda a instrução atualmente em decodificação.
   - **Registradores de uso geral (`RAX`, `RBX`, `RCX`, `RDX`) e `RSP` (ponteiro de pilha):** guardam operandos e endereços temporários.

## O ciclo Busca → Decodificação → Execução

Sincronizada pelo **clock** (medido em GHz — bilhões de pulsos por segundo), cada núcleo repete continuamente três etapas:

![Diagrama do ciclo Fetch-Decode-Execute e anéis de privilégio da CPU](/images/diagrams/f11-fetch-decode-execute.svg "Diagrama SOC Academy — Ciclo de instrução da CPU (Fetch-Decode-Execute), registradores e anéis de privilégio")

1. **Busca (*Fetch*):** lê o endereço em `PC`/`RIP` e traz a instrução da Cache L1i (ou RAM) para o `IR`.
2. **Decodificação (*Decode*):** a Unidade de Controle traduz os bits da instrução para identificar qual operação realizar e quais registradores/endereços utilizar.
3. **Execução (*Execute*):** a ALU ou a unidade de memória executa a operação, grava o resultado e avança o `PC`/`RIP` para a instrução seguinte.

## Núcleos físicos, SMT e Anéis de Privilégio

- **Multi-core:** múltiplos núcleos físicos no mesmo chip executam tarefas em paralelo real.
- **SMT (*Simultaneous Multithreading* / Hyper-Threading):** cada núcleo físico expõe dois conjuntos de registradores lógicos para aproveitar pausas de espera por memória — por isso 4 núcleos / 8 threads não equivalem a 8 núcleos físicos completos.
- **Anéis de privilégio (Ring 0 a Ring 3):** segundo os *Intel 64 and IA-32 Software Developer Manuals*, instruções críticas (alterar tabelas de memória virtual, controlar interrupções, acessar dispositivos) só podem rodar em **Ring 0 (Kernel Mode)**; aplicativos em **Ring 3 (User Mode)** precisam solicitar esses serviços ao kernel por meio de *syscalls* — fundamento aprofundado em **SO2.1**.
$l4$),
      jsonb_build_array(
        'Cada núcleo da CPU combina Unidade de Controle (CU), ALU e registradores ultrarrápidos (RIP, IR, RSP, RAX) repetindo o ciclo Fetch -> Decode -> Execute.',
        'Clock isolado não define desempenho: IPC (instruções por ciclo), núcleos físicos e tamanho de cache são igualmente decisivos.',
        'Os anéis de privilégio em hardware (Ring 0 vs. Ring 3) garantem que aplicativos comuns não manipulem diretamente memória do kernel ou hardware.'
      ),
      10, 4, 'published', now()
    ) on conflict do nothing;

    -- Lição 5 (NOVA — Lacuna do PDF!)
    insert into public.topic_lessons (user_id, topic_id, slug, title, summary, objective, body_markdown, key_takeaways, estimated_minutes, sort_order, status, published_at)
    values (
      v_user_id, v_f11,
      'tipos-execucao-e-cpus-especificas',
      'Tipos de execução e estruturas de CPU específicas para aplicações',
      'Arquiteturas CISC vs. RISC, pipelining, execução fora de ordem/especulativa e processadores dedicados (GPU, FPGA, ASIC, NPU e SoC) em infraestrutura e segurança.',
      'Distinguir CISC vs. RISC, técnicas modernas de execução de CPU e o papel de aceleradores especializados (GPU, FPGA, ASIC e SoC) em cenários de TI e segurança.',
      trim($l5$
## CISC vs. RISC: duas filosofias de conjunto de instruções (ISA)

O **ISA (*Instruction Set Architecture*)** é o vocabulário de instruções binárias que um processador entende:

- **CISC (*Complex Instruction Set Computer* — ex.: `x86` / `x86-64` da Intel e AMD):** possui instruções ricas e de tamanho variável capazes de realizar múltiplas etapas em uma única instrução. Dominante em estações Windows e servidores corporativos tradicionais.
- **RISC (*Reduced Instruction Set Computer* — ex.: `ARM64` e `RISC-V`):** adota instruções mais simples e de tamanho fixo, facilitando decodificação rápida e altíssima eficiência energética. Dominante em smartphones, dispositivos IoT, notebooks modernos e instâncias em nuvem (como AWS Graviton).

## Tipos de execução dentro da CPU moderna

Para extrair mais desempenho sem aumentar indefinidamente o clock, processadores atuais combinam:

1. **Pipelining (linha de montagem):** enquanto a instrução #1 está em *Execução*, a #2 já está em *Decodificação* e a #3 em *Busca*.
2. **Execução superescalar e fora de ordem (*Out-of-Order*):** o núcleo despacha várias instruções por ciclo e reordena instruções independentes para não ficar ocioso aguardando dados lentos da RAM.
3. **Execução especulativa (*Speculative Execution*):** quando encontra um desvio condicional (`if/else`), a CPU prevê o caminho provável e executa instruções antecipadamente.

> [!WARNING]
> **Segurança em nível de microarquitetura (Spectre e Meltdown):** embora resultados especulativos incorretos sejam descartados antes de alterar registradores visíveis, eles podem deixar rastros temporais na **Cache da CPU**. Vulnerabilidades de canal lateral (*side-channel*), como Spectre e Meltdown, exploraram esse efeito para inferir dados de memória isolada — exigindo atualizações de microcódigo da CPU e mitigações no kernel do SO.

## Estruturas de CPU específicas para aplicações

Nem toda tarefa computacional se beneficia de uma CPU de uso geral. Ambientes corporativos, redes e segurança empregam hardware especializado:

![Comparativo entre CPU de uso geral, GPU, FPGA, ASIC e SoC](/images/diagrams/f11-cpu-architectures.svg "Diagrama SOC Academy — Estruturas de CPU e aceleradores específicos para aplicações")

| Arquitetura | Como funciona | Onde aparece na prática | Relação com Segurança e SOC |
| :--- | :--- | :--- | :--- |
| **CPU (x86-64 / ARM)** | Poucos núcleos muito versáteis e de baixa latência | Sistemas operacionais, bancos de dados, SIEM | Base de endpoints e servidores monitorados |
| **GPU** | Milhares de núcleos simples em paralelo massivo | Gráficos 3D, treinamento de IA/ML | Usada ofensiva e defensivamente em **auditoria/quebra rápida de hashes** (Hashcat) e detecção com ML |
| **FPGA** | Matriz lógica reprogramável em campo após fabricação | Telecomunicações, sensores de rede 40–100 Gbps | Aceleração de captura de pacotes (PCAP) e inspeção de tráfego sem perda de quadros |
| **ASIC** | Circuito projetado no silício para uma única função | Switches de datacenter, firewalls NGFW, chips **TPM** | Garante vazão multi-gigabit em firewalls e operações criptográficas isoladas |
| **SoC (*System on a Chip*)** | Integra CPU, GPU, NPU, controladores e rede em um único chip | Smartphones, roteadores, câmeras IP e IoT | Superfície crítica em redes corporativas: IoT/roteadores frequentemente ficam sem atualização de firmware |
$l5$),
      jsonb_build_array(
        'CISC (x86-64) prioriza instruções ricas e compatibilidade histórica; RISC (ARM64/RISC-V) prioriza instruções simples, previsibilidade e eficiência energética.',
        'Pipelining e execução especulativa aceleram a CPU, mas introduziram a classe de ataques de canal lateral em cache (como Spectre/Meltdown), mitigados por microcódigo e patches do SO.',
        'GPU (paralelismo), FPGA (reprogramável), ASIC (função fixa como firewalls/TPM) e SoC (IoT/mobile) atendem cargas onde uma CPU comum não seria ideal.'
      ),
      9, 5, 'published', now()
    ) on conflict do nothing;

    -- Lição 6
    insert into public.topic_lessons (user_id, topic_id, slug, title, summary, objective, body_markdown, key_takeaways, estimated_minutes, sort_order, status, published_at)
    values (
      v_user_id, v_f11,
      'hierarquia-e-tipos-de-memoria',
      'Hierarquia de memória, tipos de memória e áreas de utilização',
      'Diferenças entre SRAM, DRAM (DDR4/DDR5), ROM/EEPROM/Flash e NVRAM, como a pirâmide de memória equilibra latência e custo e como gargalos de RAM/swap afetam o sistema.',
      'Comparar as camadas da hierarquia de memória (registradores, cache SRAM, RAM DRAM, ROM/Flash e disco) e identificar a área de uso e o impacto de cada tipo.',
      trim($l6$
## Por que existe uma hierarquia de memória?

Uma CPU moderna executa instruções em frações de nanossegundo, mas acessar um SSD leva dezenas de microssegundos (dezenas de milhares de vezes mais lento). Como memórias ultrarrápidas são caras e ocupam muito silício, os computadores combinam camadas complementares apoiadas no **princípio da localidade** (dados recém-usados ou vizinhos tendem a ser acessados novamente em breve).

![Pirâmide da hierarquia de memória: velocidade, volatilidade e capacidade](/images/diagrams/f11-memory-hierarchy.svg "Diagrama SOC Academy — Pirâmide de Hierarquia de Memória e memória não volátil de firmware")

## Tipos de memória e onde cada um é utilizado

### 1. Memórias Voláteis (perdem dados sem energia)

- **SRAM (*Static RAM* — Caches L1, L2 e L3):** usa circuitos de transistores que mantêm o bit sem precisar de recarga periódica. É extremamente rápida e cara, ficando integrada dentro do próprio chip da CPU:
  - **Cache L1:** menor (32–80 KB por núcleo), exclusiva de cada núcleo, dividida em L1i e L1d (~1–2 ns).
  - **Cache L2:** intermediária (256 KB–2 MB por núcleo, ~3–10 ns).
  - **Cache L3:** compartilhada entre todos os núcleos (8–128+ MB, ~10–30 ns).
- **DRAM (*Dynamic RAM* — Memória Principal DDR4/DDR5):** armazena cada bit em um capacitor microscópico que precisa ser recarregado (*refresh*) milhares de vezes por segundo. Muito mais barata e densa que SRAM, abriga o sistema operacional em execução, os processos ativos, o cache de arquivos e as conexões de rede.

![Fotografia real de um módulo de memória RAM DDR4 DIMM](/images/lessons/ram-ddr4-real.jpg "Módulo de memória RAM DDR4 DIMM — Foto: ElooKoN / Wikimedia Commons (CC BY-SA 4.0)")

### 2. Memórias Não Voláteis (preservam dados sem energia)

- **ROM / PROM / EPROM / EEPROM:** memórias historicamente usadas para gravar código permanente de baixo nível; a **EEPROM** permite reescrita elétrica byte a byte.
- **Flash NOR (chip SPI da placa-mãe):** leitura rápida por endereço direto, ideal para armazenar o firmware **UEFI**.
- **Flash NAND (SSDs, pendrives, cartões SD):** altíssima densidade e baixo custo por GB, operada em páginas e blocos (base dos SSDs SATA e NVMe).
- **NVRAM (variáveis UEFI):** pequena região persistente usada pela placa-mãe para guardar ordem de boot e bancos de chaves do Secure Boot.

## Gargalo de RAM e paginação (*Swap* / `pagefile.sys`)

Quando os aplicativos consomem toda a RAM física disponível, o sistema operacional transfere páginas menos ativas para o disco (*swap* no Linux ou `pagefile.sys` no Windows). Como o disco é ordens de grandeza mais lento que a DRAM, o sistema sofre lentidão severa (*thrashing*) mesmo com a CPU abaixo de 20% de uso — um diagnóstico clássico em servidores de SIEM e máquinas virtuais mal dimensionadas.

> [!TIP]
> **Atenção em investigação defensiva:** em ataques *fileless* (scripts carregados direto na RAM), a DRAM contém artefatos que nunca tocaram o SSD. Em incidentes de alta criticidade, isolar a rede do endpoint (mantendo-o ligado) preserva a memória volátil para coleta forense antes de qualquer reinicialização.
$l6$),
      jsonb_build_array(
        'SRAM (caches L1/L2/L3) é ultrarrápida e embutida na CPU; DRAM (RAM DDR4/DDR5) é a memória principal volátil de trabalho do sistema operacional.',
        'Flash NOR armazena firmware UEFI na placa-mãe; Flash NAND fornece armazenamento persistente de alta densidade em SSDs.',
        'Esgotar a RAM força uso de swap/pagefile em disco, derrubando drasticamente o desempenho; desligar um host comprometido apaga evidências voláteis da DRAM.'
      ),
      10, 6, 'published', now()
    ) on conflict do nothing;

    -- Lição 7
    insert into public.topic_lessons (user_id, topic_id, slug, title, summary, objective, body_markdown, key_takeaways, estimated_minutes, sort_order, status, published_at)
    values (
      v_user_id, v_f11,
      'armazenamento-hdd-ssd-sata-nvme',
      'Armazenamento persistente: HDD, SSD SATA e SSD NVMe',
      'Como funcionam discos magnéticos mecânicos (HDD) vs. memória Flash NAND (SSD SATA e NVMe), tabelas de partição MBR vs. GPT e a partição EFI (ESP).',
      'Comparar tecnicamente HDD, SSD SATA e SSD NVMe e explicar o papel das tabelas de partição MBR, GPT e da partição ESP.',
      trim($l7$
## Armazenamento mecânico vs. estado sólido

Todo sistema operacional, banco de dados, binário e arquivo de log precisa permanecer gravado após o desligamento da energia. As três tecnologias dominantes no mercado corporativo e doméstico são:

### 1. HDD (*Hard Disk Drive* — Disco Rígido Mecânico)

Grava bits alterando a polarização magnética de **pratos metálicos giratórios** (5.400 a 15.000 RPM) lidos por um braço atuador mecânico.

![Fotografia real de um disco rígido HDD aberto mostrando o prato magnético e o braço atuador](/images/lessons/hdd-platter-real.jpg "Interior de um disco rígido mecânico (HDD): prato magnético e braço atuador — Foto: Zzubnik / Wikimedia Commons (Domínio Público)")

- **Ponto forte:** menor custo por terabyte, excelente para retenção fria de grandes volumes de logs e backups sequenciais.
- **Limitação:** alta latência mecânica (~5–15 ms) e baixa taxa de operações aleatórias por segundo (IOPS), tornando-se um gargalo severo para sistemas operacionais e bancos de dados ativos.

### 2. SSD SATA e SSD NVMe (Memória Flash NAND)

Armazenam dados em células eletrônicas de memória **Flash NAND** sem partes móveis. A fotografia real abaixo compara o formato tradicional **SSD 2,5" SATA** com o formato compacto **M.2 2280** (observe nas especificações impressas a menção direta a **3D TLC NAND**, **DRAM Buffer** e **Wear Leveling**):

![Comparativo fotográfico real entre SSD SATA de 2,5 polegadas e SSD M.2 2280](/images/lessons/ssd-sata-m2-real.jpg "Comparativo físico: SSD 2,5\" SATA (esquerda) vs. SSD M.2 2280 (direita) com especificações 3D TLC NAND e Wear Leveling — Foto: Solomon203 / Wikimedia Commons (CC BY-SA 4.0)")

| Tecnologia | Interface / Protocolo | Latência típica | Velocidade sequencial típica | Uso ideal |
| :--- | :--- | :---: | :---: | :--- |
| **HDD Mecânico** | SATA / SAS | 5–15 ms | 120–250 MB/s | Retenção fria de logs, arquivos grandes e backup econômico |
| **SSD SATA (2,5" ou M.2 SATA)** | SATA III (AHCI) | 50–150 µs | Até ~550 MB/s | Estações de trabalho e servidores legados (limitado pelo barramento SATA) |
| **SSD NVMe (M.2 / U.2)** | **PCIe direto + NVMe** | 15–50 µs | 3.000–14.000+ MB/s | Bancos de dados, indexação SIEM, VMs simultâneas e sistemas modernos |

> [!NOTE]
> **Atenção para não confundir formato com protocolo:** **M.2** é apenas o formato físico do conector na placa-mãe. Um SSD M.2 pode operar tanto no protocolo antigo **SATA** (limitado a ~550 MB/s) quanto no protocolo moderno **NVMe sobre PCIe** (múltiplas filas paralelas e altíssima vazão).

## Tabelas de partição: MBR vs. GPT e a Partição ESP

Para que o sistema operacional divida um disco físico em volumes lógicos, o início do disco guarda uma **tabela de partições**:

- **MBR (*Master Boot Record* — legado):** limita discos a ~2 TB e no máximo 4 partições primárias; guarda o código inicial de boot nos primeiros 446 bytes do disco (sem cópia de redundância).
- **GPT (*GUID Partition Table* — padrão UEFI moderno):** suporta discos muito acima de 2 TB, até 128 partições por padrão, armazena uma cópia de backup da tabela no final do disco com verificação de integridade (CRC32) e utiliza uma partição dedicada FAT32 chamada **ESP (*EFI System Partition*)** para armazenar os bootloaders `.efi`.
$l7$),
      jsonb_build_array(
        'HDDs usam pratos magnéticos (baratos por TB, lentos em acesso aleatório); SSDs usam Flash NAND (baixa latência e alto IOPS).',
        'M.2 é o formato físico; NVMe é o protocolo sobre PCIe que elimina o gargalo de ~550 MB/s do barramento SATA.',
        'GPT substitui MBR em sistemas UEFI modernos, oferecendo suporte a discos > 2 TB, redundância de tabela e a partição dedicada ESP para bootloaders.'
      ),
      8, 7, 'published', now()
    ) on conflict do nothing;

    -- Lição 8 (NOVA — Lacuna do PDF com NIST SP 800-88 Rev. 2 (2025)!)
    insert into public.topic_lessons (user_id, topic_id, slug, title, summary, objective, body_markdown, key_takeaways, estimated_minutes, sort_order, status, published_at)
    values (
      v_user_id, v_f11,
      'remanescencia-e-higienizacao-de-dados',
      'Remanescência de dados e higienização segura (NIST SP 800-88 Rev. 2)',
      'Por que apagar arquivos não remove os bytes reais da mídia, como o wear leveling afeta SSDs e como aplicar Clear, Purge e Destroy segundo a NIST SP 800-88 Rev. 2 (2025).',
      'Explicar o fenômeno da remanescência de dados e selecionar o método adequado de higienização (Clear, Purge ou Destroy) conforme o NIST SP 800-88 Rev. 2 (2025).',
      trim($l8$
## O problema da remanescência de dados (*Data Remanence*)

Quando um usuário exclui um arquivo confidencial e esvazia a Lixeira — ou mesmo executa uma formatação rápida — **os bytes originais do arquivo continuam fisicamente gravados no disco**. O sistema operacional apenas marca aqueles blocos como "livres" na tabela do sistema de arquivos para economizar tempo. Essa persistência residual de informações após tentativas comuns de remoção chama-se **remanescência de dados**.

Em computadores descartados, devolvidos de locação ou enviados para manutenção sem higienização formal, ferramentas forenses básicas conseguem recuperar documentos, planilhas financeiras, logs e credenciais inteiras.

### Por que SSDs exigem atenção redobrada (*Wear Leveling*)

Em HDDs magnéticos, sobrescrever um setor lógico atinge o mesmo setor físico. Já em **SSDs (Flash NAND)**, a controladora executa **Wear Leveling** (nivelamento de desgaste) e mantém blocos sobressalentes (*over-provisioning*) ocultos do sistema operacional. Por isso, uma sobrescrita simples feita por software comum pode gravar em blocos novos e **deixar cópias intactas dos dados antigos em blocos ocultos**, além de desgastar desnecessariamente a memória flash.

## Diretrizes Oficiais: NIST SP 800-88 Rev. 2 (2025)

Publicada pelo NIST em **setembro de 2025** (substituindo a histórica Rev. 1 de 2014), a **NIST SP 800-88 Rev. 2 — *Guidelines for Media Sanitization*** estabelece um **programa corporativo formal de higienização** abrangendo **ISM (*Information Storage Media*)** — incluindo SSDs/flash, dispositivos móveis, equipamentos de rede e armazenamento lógico em nuvem — e referencia padrões técnicos modernos como o **IEEE 2883** para comandos nativos de higienização de armazenamento sólido.

![Fluxo de decisão de higienização de mídias segundo NIST SP 800-88 Rev. 2 (2025)](/images/diagrams/f11-data-sanitization-nist88r2.svg "Diagrama SOC Academy — Clear, Purge e Destroy + Verificação e Validação conforme NIST SP 800-88 Rev. 2 (2025)")

### Os três métodos fundamentais

| Método | Nível de Garantia | Como funciona na prática | Quando aplicar |
| :--- | :--- | :--- | :--- |
| **1. Clear (Limpar)** | Protege contra técnicas simples/não invasivas de recuperação | Sobrescrita lógica padrão ou comando básico de reset acessível ao usuário/SO | Mídia que continuará **dentro da mesma organização** sob controle equivalente |
| **2. Purge (Expurgar)** | Torna a recuperação inviável mesmo com técnicas laboratoriais avançadas | Comandos nativos de firmware da controladora (`NVMe Sanitize` / `ATA Secure Erase` via **IEEE 2883**), **Cryptographic Erase (CE)** com zeroização verificada da chave de criptografia (alinhada à ISO/IEC 19790), ou *degaussing* (**estritamente para mídias magnéticas legadas**) | Descarte, devolução, venda ou reaproveitamento de mídias com dados sensíveis |
| **3. Destroy (Destruir)** | Impede completamente a reutilização física da mídia | Trituração (*shredding*), desintegração, pulverização ou incineração certificada | Mídias com dados críticos que **falharam eletronicamente** (não aceitam *Purge*) ou sob exigência regulatória |

## Pontos críticos atualizados pela Rev. 2 (2025)

1. **Múltiplas passadas de sobrescrita são desnecessárias:** técnicas antigas de "7 ou 35 passadas" não aumentam segurança em mídias modernas e apenas danificam SSDs.
2. **Degaussing não funciona em SSD:** campos magnéticos intensos apagam discos magnéticos (HDD/fitas) — tratados como *Purge* na Rev. 2 — mas têm **zero efeito** sobre cargas elétricas em memória Flash NAND.
3. **Verificação vs. Validação e Certificado:** a Rev. 2 exige distinguir **verificação** (confirmar que o comando/processo completou sem erro) de **validação** (assegurar que a recuperação dos dados é inviável), registrando tudo em um **Certificado de Higienização** auditável para conformidade (LGPD / ISO 27001).

> [!IMPORTANT]
> **Ligação com Forense e IR:** o mesmo princípio de remanescência que representa risco no descarte é um aliado em investigações forenses — arquivos apagados por um atacante em um disco muitas vezes ainda podem ser recuperados se o espaço não foi sobrescrito ou higienizado.
$l8$),
      jsonb_build_array(
        'Excluir arquivos ou fazer formatação rápida remove apenas ponteiros lógicos, deixando os bytes recuperáveis (remanescência de dados).',
        'A NIST SP 800-88 Rev. 2 (2025) substituiu a Rev. 1, adotando programa corporativo formal, escopo de nuvem/flash (ISM), referência ao padrão IEEE 2883 e distinção clara entre verificação e validação.',
        'Em SSDs, wear leveling invalida sobrescritas lógicas simples e degaussing não tem efeito: utilize Purge via firmware/IEEE 2883, Cryptographic Erase ou destruição física (Destroy).'
      ),
      9, 8, 'published', now()
    ) on conflict do nothing;

    -- Lição 9
    insert into public.topic_lessons (user_id, topic_id, slug, title, summary, objective, body_markdown, key_takeaways, estimated_minutes, sort_order, status, published_at)
    values (
      v_user_id, v_f11,
      'firmware-bios-uefi-post-inicializacao',
      'Firmware (BIOS/UEFI), POST e fluxo completo de inicialização',
      'Diferenças estruturais entre BIOS legado e UEFI moderno, o papel do POST e o caminho exato da energia elétrica até a subida do kernel e do espaço de usuário.',
      'Descrever a sequência completa de inicialização de um computador moderno (energia, UEFI, POST, partição ESP, bootloader, kernel e espaço de usuário).',
      trim($l9$
## Quem acorda o computador antes do sistema operacional?

No instante em que o botão de energia é pressionado, o Windows ou o Linux ainda está gravado em disco como arquivos passivos e a RAM está completamente vazia. Quem inicializa a placa-mãe, testa o hardware básico e entrega o controle ao sistema operacional é o **firmware** — historicamente chamado de **BIOS** e substituído nos sistemas modernos pela especificação **UEFI (*Unified Extensible Firmware Interface*)**.

![Tela real de configuração do firmware UEFI mostrando ordem de boot NVMe/HDD e aba Security](/images/lessons/uefi-setup-real.jpg "Interface real de configuração UEFI (Lenovo ThinkPad Setup: Boot Order, NVMe0 e aba Security) — Foto: Paowee / Wikimedia Commons (CC BY-SA 4.0)")

## BIOS Legado vs. UEFI Moderno

| Característica | BIOS Legado | UEFI Moderno |
| :--- | :--- | :--- |
| **Arquitetura inicial** | 16 bits (modo real, limite de 1 MB) | 32 ou 64 bits com drivers modulares e suporte a rede |
| **Tabela de partições** | MBR (até ~2 TB, 4 partições primárias) | **GPT** (acima de 2 TB, redundância e verificação CRC) |
| **Armazenamento do bootloader** | Primeiros 446 bytes físicos do disco | Executáveis `.efi` na partição **ESP** (FAT32) |
| **Verificação de assinatura** | Inexistente | **UEFI Secure Boot** nativo antes do bootloader |

## Passo a passo do fluxo de inicialização

![Cadeia de inicialização UEFI do botão de energia ao espaço de usuário](/images/diagrams/f11-boot-chain-secure.svg "Diagrama SOC Academy — Sequência completa de inicialização UEFI, Secure Boot, Bootloader, Kernel e TPM")

1. **Energia e Reset da CPU:** a fonte estabiliza as tensões e a CPU começa executando instruções mapeadas diretamente do chip **SPI Flash** onde reside o firmware UEFI.
2. **POST (*Power-On Self-Test*):** o firmware verifica se CPU, RAM, chipset, vídeo e controladoras de disco respondem corretamente. Falhas críticas interrompem o boot com códigos sonoros (*beeps*) ou LEDs de diagnóstico.
3. **Leitura de NVRAM e carga do Bootloader na ESP:** o UEFI consulta as entradas de boot na NVRAM e executa o gerenciador de inicialização armazenado na partição **ESP** — por exemplo, `\EFI\Microsoft\Boot\bootmgfw.efi` no Windows ou `\EFI\ubuntu\grubx64.efi` no Linux.
4. **Carregamento do Kernel:** o bootloader lê o núcleo do sistema operacional (`ntoskrnl.exe` no Windows; `vmlinuz` + `initramfs` no Linux) para a RAM e transfere o controle da CPU.
5. **Inicialização do Espaço de Usuário:** o kernel inicializa memória virtual, drivers e controles de acesso e cria os primeiros processos de usuário (`smss.exe` → `wininit.exe` no Windows; PID `1` `systemd` no Linux), assunto aprofundado na Etapa E02.
$l9$),
      jsonb_build_array(
        'O firmware UEFI na Flash SPI executa antes do sistema operacional, realiza o POST e carrega o bootloader .efi a partir da partição ESP em discos GPT.',
        'UEFI supera o BIOS legado por operar em 64 bits, usar GPT e habilitar verificação criptográfica nativa (Secure Boot).',
        'A cadeia segue ordem rigorosa: Energia -> UEFI/POST -> Secure Boot -> Bootloader (ESP) -> Kernel -> Espaço de Usuário.'
      ),
      9, 9, 'published', now()
    ) on conflict do nothing;

    -- Lição 10
    insert into public.topic_lessons (user_id, topic_id, slug, title, summary, objective, body_markdown, key_takeaways, estimated_minutes, sort_order, status, published_at)
    values (
      v_user_id, v_f11,
      'seguranca-hardware-secure-boot-tpm-soc',
      'Segurança de hardware, Secure Boot, TPM e aplicação prática no SOC',
      'Como UEFI Secure Boot (PK/KEK/db/dbx), Trusted Boot, ELAM, TPM 2.0 e NIST SP 800-193 defendem contra bootkits (T1542), além de comandos seguros de auditoria em Windows e Linux.',
      'Aplicar conceitos de Secure Boot, TPM, NIST SP 800-193 e comandos somente leitura para auditar hardware e conformidade da cadeia de boot em endpoints.',
      trim($l10$
## Por que atacantes miram a camada pré-SO (`MITRE ATT&CK T1542`)

Se um adversário altera o firmware UEFI (`T1542.001`) ou o bootloader (`T1542.003 — Bootkit`), o código malicioso executa **antes** do kernel, do antivírus e do agente EDR. Isso permite ocultar arquivos, desabilitar telemetria e sobreviver até mesmo à reinstalação simples do sistema operacional.

## A cadeia de confiança defensiva

Segundo a documentação oficial da Microsoft (*Secure the Windows Boot Process*) e o padrão **NIST SP 800-193 (*Platform Firmware Resiliency Guidelines*)**, a defesa dessa camada exige quatro pilares coordenados:

1. **UEFI Secure Boot:** mantém quatro bancos criptográficos na NVRAM:
   - **PK (*Platform Key*):** estabelece confiança entre o proprietário/fabricante e o firmware.
   - **KEK (*Key Exchange Key*):** autoriza atualizações nos bancos de assinaturas.
   - **`db` (assinaturas permitidas):** certificados/hashes de bootloaders e drivers confiáveis.
   - **`dbx` (assinaturas revogadas):** lista de bloqueio de bootloaders vulneráveis ou comprometidos (sempre sobrepõe o `db`).
2. **Trusted Boot e ELAM (Windows):** o bootloader valida a assinatura do kernel, que por sua vez valida os drivers críticos e inicia o **ELAM (*Early Launch Anti-Malware*)** antes de qualquer driver de terceiros.
3. **Measured Boot + TPM 2.0:** registra hashes de cada etapa nos registradores PCR do chip TPM. Se o bootloader for adulterado, os PCRs mudam e o TPM **recusa liberar a chave de criptografia de disco (BitLocker)** e acusa falha na atestação corporativa.
4. **Resiliência de Firmware (NIST SP 800-193):** exige **Proteção** contra escrita indevida na flash SPI, **Detecção** de integridade e **Recuperação** automática para uma cópia íntegra.

## Prática segura: comandos somente leitura para auditoria de baseline

Os comandos abaixo realizam apenas inspeção (leitura) e permitem auditar hardware, partições GPT e conformidade do Secure Boot em estações e laboratórios:

### Windows (PowerShell)

```powershell
# 1. Inspeciona modelo da CPU, núcleos físicos, processadores lógicos e caches L2/L3.
Get-CimInstance Win32_Processor |
  Select-Object Name, NumberOfCores, NumberOfLogicalProcessors, L2CacheSize, L3CacheSize

# 2. Lista discos físicos e confirma uso de tabela de partição GPT (padrão UEFI).
Get-Disk | Select-Object Number, FriendlyName, PartitionStyle, Size

# 3. Audita tipo de firmware e estado do UEFI Secure Boot (requer terminal elevado).
Get-ComputerInfo | Select-Object BiosFirmwareType, BiosSMBIOSBIOSVersion
Confirm-SecureBootUEFI
```

### Linux (Bash)

```bash
# 1. Mapeia arquitetura da CPU, núcleos, threads, caches e suporte a virtualização (VT-x/AMD-V).
lscpu

# 2. Exibe discos, tabela de partições (gpt/dos) e localização da partição EFI (/boot/efi).
lsblk -o NAME,SIZE,TYPE,PTTYPE,FSTYPE,MOUNTPOINT

# 3. Confirma modo UEFI ativo e estado do Secure Boot.
test -d /sys/firmware/efi && echo "Modo UEFI ativo" || echo "Modo BIOS legado"
mokutil --sb-state 2>/dev/null || echo "mokutil não instalado"
```

## Erros comuns a evitar na rotina profissional

- **Desabilitar Secure Boot permanentemente** para facilitar testes pontuais, deixando a estação exposta a *bootkits*.
- **Confundir RAM com armazenamento** ou julgar desempenho de servidor apenas pela frequência em GHz ignorando cache, IOPS de SSD e swap.
- **Esquecer de atualizar o banco `dbx` e o firmware UEFI** nos ciclos de manutenção corporativa.
$l10$),
      jsonb_build_array(
        'UEFI Secure Boot valida assinaturas antes do boot usando PK, KEK, db (permitidos) e dbx (revogados); dbx sempre prevalece sobre db.',
        'Trusted Boot + ELAM protegem a carga do kernel e drivers; Measured Boot + TPM 2.0 selam chaves de disco e detectam adulteração pré-SO.',
        'Comandos seguros como Confirm-SecureBootUEFI, Get-Disk, lscpu, lsblk e mokutil permitem auditar hardware e conformidade de boot sem risco.'
      ),
      10, 10, 'published', now()
    ) on conflict do nothing;

    -- Atualiza metadados do curso F1.1 em topic_contents (sem ASCII)
    update public.topic_contents
    set
      summary = 'Curso estruturado em 10 lições progressivas: componentes da placa-mãe, modelos Von Neumann e Harvard, CPU e arquiteturas especializadas, hierarquia de memória, armazenamento HDD/SATA/NVMe, remanescência e higienização (NIST SP 800-88 Rev. 2), BIOS/UEFI, POST, Secure Boot e TPM.',
      estimated_read_minutes = 90,
      body_markdown = trim($f11_clean$
## Visão Geral do Curso F1.1

Este tópico foi estruturado em **10 lições sequenciais** para construção sólida de fundamentos de hardware, arquitetura de computadores, higienização de mídias (**NIST SP 800-88 Rev. 2**) e segurança de inicialização (**UEFI Secure Boot, TPM e NIST SP 800-193**). Utilize o sumário de lições para avançar passo a passo.

![Camadas de computação do hardware à telemetria SOC](/images/diagrams/f11-layers-soc.svg "Diagrama SOC Academy — Da camada física à telemetria SOC")
$f11_clean$)
    where user_id = v_user_id and topic_id = v_f11 and archived_at is null;
  end if;

  -- =========================================================================
  -- F1.2 — 7 LIÇÕES MODULARES (Sistemas Numéricos, Binário e Dados)
  -- =========================================================================
  if v_f12 is not null then
    -- Lição 1
    insert into public.topic_lessons (user_id, topic_id, slug, title, summary, objective, body_markdown, key_takeaways, estimated_minutes, sort_order, status, published_at)
    values (
      v_user_id, v_f12,
      'bits-bytes-e-unidades-armazenamento-transmissao',
      'Bits, bytes e unidades: armazenamento (SI/IEC) vs. transmissão',
      'Entenda bit, nibble e byte, a diferença prática entre prefixos decimais SI e binários IEC e como converter velocidades de rede (Mbps para MB/s).',
      'Diferenciar bits, nibbles e bytes, prefixos decimais SI (KB/MB/GB) vs. binários IEC (KiB/MiB/GiB) e velocidades de rede (Mbps vs. MB/s).',
      trim($f12l1$
## A menor unidade de informação digital

Por baixo de qualquer sistema operacional, arquivo PDF, pacote de rede ou alerta no SIEM existem apenas estados elétricos interpretados como **`0`** e **`1`**.

- **Bit (*binary digit*):** menor unidade de informação (`0` ou `1`).
- **Nibble:** agrupamento de **4 bits** (representa valores de `0` a `15` — exatamente **1 dígito hexadecimal**).
- **Byte:** agrupamento de **8 bits** (representa 2⁸ = **256 valores distintos**, de `0` a `255` em decimal ou `00` a `FF` em hexadecimal).

![Anatomia do Byte (8 bits = 2 nibbles) e diferença entre Mbps e MB/s](/images/diagrams/f12-bits-bytes-units.svg "Diagrama SOC Academy — Anatomia do Byte, fator 8x em redes e prefixos SI vs. IEC")

## Armazenamento vs. Transmissão: duas armadilhas clássicas

1. **`b` minúsculo = bit · `B` maiúsculo = Byte (`1 B = 8 b`):**
   - Operadoras de internet e interfaces de rede medem banda em **bits por segundo** (`Mbps`, `Gbps`).
   - Sistemas de arquivos e navegadores medem downloads em **Bytes por segundo** (`MB/s`).
   - Logo, uma conexão de **100 Mbps** entrega no máximo `100 ÷ 8` = **12,5 MB/s** teóricos (e um link **1 Gbps** entrega ~125 MB/s).
2. **Prefixos SI (Base 1000) vs. Prefixos IEC (Base 1024):**

| Decimal (SI — Base 1000) | Valor Exato | Binário (IEC — Base 1024) | Valor Exato | Onde aparece na prática |
| :--- | :--- | :--- | :--- | :--- |
| **1 KB** (Kilobyte) | 1.000 B | **1 KiB** (Kibibyte) | 1.024 B | Fabricantes de SSD usam SI; RAM e Linux usam IEC |
| **1 MB** (Megabyte) | 1.000.000 B | **1 MiB** (Mebibyte) | 1.048.576 B | Um SSD de "500 GB" aparece como ~465 GiB no SO |
| **1 GB** (Gigabyte) | 1.000.000.000 B | **1 GiB** (Gibibyte) | 1.073.741.824 B | Dimensionamento de RAM de VMs e retenção de logs SIEM |
$f12l1$),
      jsonb_build_array(
        '1 Byte = 8 bits = 2 nibbles = 2 dígitos hexadecimais (valores de 0 a 255).',
        'Velocidades de rede em Mbps devem ser divididas por 8 para estimar a taxa máxima em MB/s.',
        'Prefixos SI usam base 1000 (KB/MB/GB) enquanto prefixos IEC usam base 1024 (KiB/MiB/GiB).'
      ),
      7, 1, 'published', now()
    ) on conflict do nothing;

    -- Lição 2
    insert into public.topic_lessons (user_id, topic_id, slug, title, summary, objective, body_markdown, key_takeaways, estimated_minutes, sort_order, status, published_at)
    values (
      v_user_id, v_f12,
      'sistemas-decimal-binario-octal-hexadecimal',
      'Sistemas decimal, binário, octal e hexadecimal na prática',
      'Como funcionam os quatro sistemas posicionais usados em computação e onde cada base aparece em redes, permissões Linux e telemetria Windows.',
      'Identificar as bases decimal, binária, octal e hexadecimal e reconhecer onde cada uma aparece em infraestrutura e análise SOC.',
      trim($f12l2$
## Por que quatro bases numéricas diferentes?

Todo sistema numérico posicional segue a mesma regra: cada dígito à esquerda vale uma potência da **base**. Usar apenas binário seria exaustivo para humanos (um endereço IPv6 de 128 bits teria 128 zeros e uns!). Por isso, computação e segurança adotam **octal** e **hexadecimal** como formas compactas de ler grupos de bits.

| Base | Sistema | Dígitos válidos | Prefixo comum | Onde você encontra no dia a dia de TI e SOC |
| :---: | :--- | :--- | :---: | :--- |
| **10** | Decimal | `0`–`9` | *(nenhum)* | Portas TCP/UDP (`443`, `3389`), Event IDs (`4688`), octetos IPv4 |
| **2** | Binário | `0`, `1` | `0b` | Registradores da CPU, flags TCP, máscaras de sub-rede IPv4 |
| **8** | Octal | `0`–`7` | `0o` / `0` | Permissões POSIX no Linux (`chmod 755`, `chmod 600`, SUID `4755`) |
| **16** | Hexadecimal | `0`–`9`, `A`–`F` | `0x` | Endereços MAC, IPv6, PIDs no Windows (`0x1a4c`), dumps, Magic Bytes, hashes SHA-256 |

## Tabela de referência essencial (0 a 15)

| Decimal | Binário (4 bits) | Hexadecimal | Decimal | Binário (4 bits) | Hexadecimal |
| :---: | :---: | :---: | :---: | :---: | :---: |
| `0` | `0000` | `0` | `8` | `1000` | `8` |
| `1` | `0001` | `1` | `9` | `1001` | `9` |
| `2` | `0010` | `2` | `10` | `1010` | `A` |
| `3` | `0011` | `3` | `11` | `1011` | `B` |
| `4` | `0100` | `4` | `12` | `1100` | `C` |
| `5` | `0101` | `5` | `13` | `1101` | `D` |
| `6` | `0110` | `6` | `14` | `1110` | `E` |
| `7` | `0111` | `7` | `15` | `1111` | `F` |

> [!WARNING]
> **Erro clássico em logs:** nunca confunda `0x10` (hexadecimal = **16** em decimal) com `10` (decimal). Em eventos de segurança do Windows (como `NewProcessId` no Event ID 4688 ou `GrantedAccess` no Sysmon ID 10), o prefixo `0x` indica base 16.
$f12l2$),
      jsonb_build_array(
        'Hexadecimal compacta 4 bits em 1 dígito (0–F); Octal compacta 3 bits em 1 dígito (0–7).',
        'Em Linux, permissões chmod (755, 640, 4755) usam base octal; em Windows logs, MAC, IPv6 e hashes, usa-se hexadecimal.',
        'Observe sempre o prefixo 0x em logs de telemetria para não confundir valores hexadecimais com decimais.'
      ),
      9, 2, 'published', now()
    ) on conflict do nothing;

    -- Lição 3
    insert into public.topic_lessons (user_id, topic_id, slug, title, summary, objective, body_markdown, key_takeaways, estimated_minutes, sort_order, status, published_at)
    values (
      v_user_id, v_f12,
      'conversoes-entre-bases-passo-a-passo',
      'Conversões entre bases passo a passo',
      'Métodos diretos e confiáveis para converter entre decimal, binário, hexadecimal e octal aplicados a octetos IPv4, PIDs do Windows e permissões Linux.',
      'Converter valores entre decimal, binário, octal e hexadecimal utilizando soma de potências de 2 e agrupamento rápido de 3 e 4 bits.',
      trim($f12l3$
## 1. Binário → Decimal (soma das potências de 2)

Cada posição de um byte vale uma potência de 2 da direita para a esquerda (`128, 64, 32, 16, 8, 4, 2, 1`). Basta somar os pesos onde o bit é `1`:

| Peso | `128` | `64` | `32` | `16` | `8` | `4` | `2` | `1` | Resultado |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`11000000`** | `1` | `1` | `0` | `0` | `0` | `0` | `0` | `0` | `128 + 64 = 192` |
| **`00101101`** | `0` | `0` | `1` | `0` | `1` | `1` | `0` | `1` | `32 + 8 + 4 + 1 = 45` |

## 2. Decimal → Binário (subtração de potências)

Para converter `45` em 8 bits:
1. Qual a maior potência de 2 menor ou igual a `45`? **`32`** (`bit 32 = 1`, resta `13`).
2. `16` não cabe em `13` (`bit 16 = 0`).
3. **`8`** cabe em `13` (`bit 8 = 1`, resta `5`).
4. **`4`** cabe em `5` (`bit 4 = 1`, resta `1`).
5. `2` não cabe em `1` (`bit 2 = 0`); **`1`** cabe em `1` (`bit 1 = 1`, resta `0`).
6. Resultado: **`00101101`**.

## 3. Atalhos profissionais: Binário ↔ Hexadecimal e Binário ↔ Octal

![Conversão rápida de binário para hexadecimal (4 bits) e octal (3 bits)](/images/diagrams/f12-number-bases-conversions.svg "Diagrama SOC Academy — Conversão de PID Windows 0x1A4C e permissões Linux chmod 755")

- **Binário ↔ Hexadecimal (4 bits por dígito):**
  - `1100 0000` → `1100` (`C`) e `0000` (`0`) → **`0xC0`** (`192`).
  - No Windows Event ID 4688 (`NewProcessId: 0x1A4C`): `(1 × 4096) + (10 × 256) + (4 × 16) + (12 × 1)` = **PID `6732`**.
- **Binário ↔ Octal (3 bits por dígito — `chmod` no Linux):**
  - Cada permissão tem peso fixo: `r = 4`, `w = 2`, `x = 1`.
  - `rwxr-xr-x` = `111 101 101` = **`755`**.
  - `rw-r-----` = `110 100 000` = **`640`**.
$f12l3$),
      jsonb_build_array(
        'Para ler qualquer octeto binário de 8 bits, some as potências de 2 ativas (128, 64, 32, 16, 8, 4, 2, 1).',
        'Separe bits de 4 em 4 para converter instantaneamente entre binário e hexadecimal; separe de 3 em 3 para octal (chmod).',
        'Converter PIDs hexadecimais do Windows (como 0x1A4C -> 6732) é tarefa corriqueira ao cruzar logs Security 4688 com Sysmon.'
      ),
      10, 3, 'published', now()
    ) on conflict do nothing;

    -- Lição 4
    insert into public.topic_lessons (user_id, topic_id, slug, title, summary, objective, body_markdown, key_takeaways, estimated_minutes, sort_order, status, published_at)
    values (
      v_user_id, v_f12,
      'representacao-numeros-e-endianness',
      'Representação de números inteiros e Endianness',
      'Inteiros sem sinal vs. complemento de dois para números negativos e a diferença crítica entre Little-Endian (x86) e Big-Endian (redes TCP/IP).',
      'Explicar representação de inteiros negativos em complemento de dois e distinguir Little-Endian de Big-Endian ao ler dumps de memória e pacotes de rede.',
      trim($f12l4$
## Números sem sinal vs. Complemento de Dois

- **Inteiros sem sinal (*unsigned*):** todos os bits representam magnitude positiva (8 bits cobrem `0` a `255`; 16 bits cobrem `0` a `65.535` — exatamente o limite das portas TCP/UDP!).
- **Inteiros com sinal (*Complemento de Dois*):** padrão universal nas CPUs modernas para armazenar números negativos. O bit mais significativo (à esquerda) indica o sinal (`0` positivo, `1` negativo). Sua grande vantagem é permitir que a ALU utilize o **mesmo circuito somador** tanto para somar quanto para subtrair, sem duplicar o zero (`+0` e `-0`).
- **Risco de *Integer Overflow*:** se um contador sem sinal de 8 bits em `255` (`11111111`) recebe `+1`, ele "dá a volta" para `0` (`00000000`). Em programas C/C++ mal validados, estouros de inteiro causam alocações menores que o esperado e vulnerabilidades críticas de memória.

## Endianness: a ordem dos bytes na memória e na rede

Quando um valor ocupa mais de 1 byte (como `0x1A2B`, 2 bytes), qual byte é gravado no menor endereço de memória primeiro?

![Ordem de bytes Little-Endian vs Big-Endian e estrutura UTF-8](/images/diagrams/f12-endianness-utf8.svg "Diagrama SOC Academy — Endianness (Big-Endian em redes vs. Little-Endian em x86) e estrutura UTF-8")

- **Big-Endian (*Network Byte Order*):** o byte mais significativo (`1A`) vem primeiro (`1A 2B`). É o padrão adotado nos cabeçalhos de protocolos de rede TCP/IP (RFC 1700).
- **Little-Endian:** o byte menos significativo (`2B`) vem primeiro (`2B 1A`). É o padrão das CPUs `x86` e `x86-64` na memória RAM e em estruturas binárias do Windows (como cabeçalhos PE e texto **UTF-16LE** do PowerShell!).

> [!TIP]
> **Onde isso aparece na prática:** ao inspecionar uma captura de pacotes no Wireshark, portas e IPs aparecem em **Big-Endian**; já ao analisar um executável Windows ou um dump de memória RAM x86, inteiros de 16/32/64 bits aparecem em **Little-Endian**.
$f12l4$),
      jsonb_build_array(
        'Inteiros de 16 bits sem sinal vão de 0 a 65.535 (intervalo exato das portas TCP/UDP); complemento de dois é o padrão para inteiros negativos.',
        'Redes TCP/IP utilizam Big-Endian (Network Byte Order); processadores x86/x86-64 utilizam Little-Endian na memória RAM.',
        'Entender Endianness evita erros graves ao ler dumps de memória, cabeçalhos binários e strings UTF-16LE do Windows.'
      ),
      8, 4, 'published', now()
    ) on conflict do nothing;

    -- Lição 5
    insert into public.topic_lessons (user_id, topic_id, slug, title, summary, objective, body_markdown, key_takeaways, estimated_minutes, sort_order, status, published_at)
    values (
      v_user_id, v_f12,
      'texto-ascii-unicode-e-utf8',
      'Texto em computadores: ASCII, Unicode e UTF-8 (RFC 3629)',
      'Como letras e símbolos viram bytes: tabela ASCII de 7 bits, code points Unicode, funcionamento do UTF-8 e segurança contra sequências overlong.',
      'Explicar a evolução de ASCII para Unicode/UTF-8 (RFC 3629) e o impacto de codificações de texto em logs, scripts e segurança web.',
      trim($f12l5$
## Como computadores representam texto

Computadores armazenam apenas números. Para representar texto, convenciona-se uma tabela que associa cada caractere a um número inteiro.

### 1. ASCII (7 bits — `ascii(7)`)

Criado na década de 1960, o padrão **US-ASCII** define **128 códigos** (`0x00` a `0x7F`):
- `0x00`–`0x1F`: caracteres de controle (quebra de linha `LF = 0x0A`, retorno `CR = 0x0D`, caractere nulo `NUL = 0x00`).
- `0x30`–`0x39`: dígitos `'0'` (`48`) a `'9'` (`57`).
- `0x41`–`0x5A`: maiúsculas `'A'` (`65`) a `'Z'` (`90`).
- `0x61`–`0x7A`: minúsculas `'a'` (`97`) a `'z'` (`122`).

Como 128 posições não comportam acentos do português (`ç`, `é`, `ã`) nem alfabetos como cirílico, árabe ou japonês, surgiu o padrão universal **Unicode**.

### 2. Unicode e UTF-8 (`IETF RFC 3629 — STD 63`)

O **Unicode Consortium** separa dois conceitos:
- **Code Point:** identificador único de cada símbolo humano (ex.: `'A'` = `U+0041`, `'é'` = `U+00E9`).
- **Codificação (UTF-8 / UTF-16):** forma concreta de gravar esses *code points* como bytes.

O **UTF-8**, padronizado pela **RFC 3629**, tornou-se o padrão absoluto da Web, APIs e sistemas Linux por três razões técnicas:
1. **Compatibilidade retroativa com ASCII:** códigos `0x00`–`0x7F` ocupam exatamente **1 byte idêntico ao ASCII**.
2. **Comprimento variável eficiente (1 a 4 bytes):** caracteres acentuados do português ocupam 2 bytes (ex.: `'é'` = `C3 A9`), enquanto símbolos raros usam 3 ou 4 bytes.
3. **Regra de segurança contra *Overlong Encodings*:** a RFC 3629 obriga decodificadores a **rejeitar** representações mais longas que o mínimo necessário (por exemplo, codificar `/` usando 2 bytes em vez de `0x2F`). Historicamente, atacantes exploraram *overlong UTF-8* para contornar filtros de segurança e realizar *Path Traversal* (`../../etc/passwd`) em servidores web.

> [!NOTE]
> **Windows e UTF-16LE:** internamente, APIs nativas do Windows e o parâmetro `-EncodedCommand` do PowerShell utilizam **UTF-16LE** (2 bytes por caractere ASCII, como `'w'` = `77 00`). Saber distinguir UTF-8 de UTF-16LE evita erros ao decodificar alertas no SOC.
$f12l5$),
      jsonb_build_array(
        'ASCII cobre 128 caracteres em 7 bits (0x00–0x7F); Unicode atribui um code point universal a praticamente qualquer caractere do mundo.',
        'UTF-8 (RFC 3629) mantém 100% de compatibilidade com ASCII nos primeiros 128 códigos e proíbe sequências overlong usadas para evasão de filtros web.',
        'Internamente o Windows e o PowerShell (-EncodedCommand) usam UTF-16LE, enquanto Web e Linux padronizam em UTF-8.'
      ),
      9, 5, 'published', now()
    ) on conflict do nothing;

    -- Lição 6
    insert into public.topic_lessons (user_id, topic_id, slug, title, summary, objective, body_markdown, key_takeaways, estimated_minutes, sort_order, status, published_at)
    values (
      v_user_id, v_f12,
      'base64-imagens-e-magic-bytes',
      'Base64 (RFC 4648), imagens digitais e Magic Bytes de arquivos',
      'Como Base64 transporta binários em texto (sem ser criptografia), como pixels formam imagens e como Magic Bytes desmascaram extensões falsificadas.',
      'Decodificar Base64 com segurança (UTF-8 e UTF-16LE) e identificar o tipo real de arquivos pelos seus Magic Bytes em hexadecimal.',
      trim($f12l6$
## Base64 (`RFC 4648`): transporte textual — nunca criptografia

Muitos protocolos textuais (e-mail MIME, JSON, cabeçalhos HTTP, linhas de comando) corrompem bytes arbitrários. O **Base64** resolve isso convertendo cada **3 bytes (24 bits)** em **4 caracteres ASCII imprimíveis** de 6 bits cada (`A–Z`, `a–z`, `0–9`, `+`, `/`, completando o final com `=`; na variante **Base64URL**, `+` e `/` são substituídos por `-` e `_`).

![Fluxo de codificação Base64 e tabela visual de Magic Bytes](/images/diagrams/f12-base64-magic-bytes.svg "Diagrama SOC Academy — Transformação Base64 (3×8 -> 4×6 bits) e Magic Bytes de arquivos comuns")

> [!WARNING]
> **Conceito crítico de segurança:** Base64 **não tem chave secreta** e **não protege confidencialidade**. Em alertas de SOC (`MITRE ATT&CK T1027`), atacantes usam `powershell.exe -Enc <Base64>` apenas para dificultar buscas simples por palavras-chave no SIEM — qualquer analista decodifica o texto em segundos (lembrando que PowerShell usa **UTF-16LE**!).

## Imagens digitais e Magic Bytes de arquivos

- **Imagens raster (PNG/BMP/JPEG):** cada ponto (*pixel*) armazena intensidades numéricas de cor — em **RGB 24 bits**, cada pixel ocupa 3 bytes (`R`, `G`, `B` de `0` a `255`, frequentemente expresso em hex como `#38BDF8`).
- **Magic Bytes (assinaturas de arquivo):** a extensão do nome (`.pdf`, `.jpg`, `.txt`) é apenas texto editável por qualquer pessoa. O tipo real de um arquivo fica nos seus primeiros bytes:

| Formato Real | Magic Bytes (Hex) | ASCII | Alerta Clássico no SOC |
| :--- | :--- | :---: | :--- |
| **Executável Windows (PE)** | `4D 5A` | `MZ` | Anexo `fatura.pdf` que começa com `4D 5A` é um executável `.exe` disfarçado |
| **Binário Linux (ELF)** | `7F 45 4C 46` | `.ELF` | Arquivo sem extensão em `/tmp` revelando binário compilado |
| **Documento PDF** | `25 50 44 46 2D` | `%PDF-` | Confirma que o artefato é genuinamente PDF antes de inspeção |
| **ZIP / DOCX / XLSX** | `50 4B 03 04` | `PK..` | Documentos Office modernos são pacotes ZIP contendo XML (e possíveis macros) |
| **Imagem PNG** | `89 50 4E 47 0D 0A 1A 0A` | `.PNG` | Valida uploads de imagem contra scripts/webshells disfarçados |
$f12l6$),
      jsonb_build_array(
        'Base64 (RFC 4648) converte 3 bytes em 4 caracteres ASCII para transporte seguro, jamais substituindo criptografia.',
        'Magic Bytes (4D 5A = MZ/PE, 7F 45 4C 46 = ELF, 25 50 44 46 = PDF) revelam o tipo real de um arquivo independentemente da extensão.',
        'Ao triar alertas de powershell -EncodedCommand, decodifique Base64 interpretando os bytes resultantes como UTF-16LE.'
      ),
      9, 6, 'published', now()
    ) on conflict do nothing;

    -- Lição 7
    insert into public.topic_lessons (user_id, topic_id, slug, title, summary, objective, body_markdown, key_takeaways, estimated_minutes, sort_order, status, published_at)
    values (
      v_user_id, v_f12,
      'operacoes-logicas-redes-e-pratica-soc',
      'Operações lógicas (AND, OR, NOT, XOR) em redes e prática SOC',
      'Tabela verdade das portas lógicas fundamentais, aplicação de AND em máscaras de sub-rede IPv4, propriedade reversível do XOR e comandos seguros de inspeção.',
      'Aplicar operações lógicas AND, OR, NOT e XOR em cálculo de sub-redes IPv4 e análise de ofuscação, executando comandos seguros de leitura de bytes e decodificação.',
      trim($f12l7$
## Operações lógicas bit a bit

A ALU da CPU executa operações lógicas diretamente sobre os bits dos registradores:

| `A` | `B` | `A AND B` *(ambos 1)* | `A OR B` *(ao menos um 1)* | `A XOR B` *(diferentes)* | `NOT A` *(inverte)* |
| :---: | :---: | :---: | :---: | :---: | :---: |
| `0` | `0` | `0` | `0` | `0` | `1` |
| `0` | `1` | `0` | `1` | `1` | `1` |
| `1` | `0` | `0` | `1` | `1` | `0` |
| `1` | `1` | `1` | `1` | `0` | `0` |

![Operações AND em sub-redes IPv4 e XOR reversível em segurança](/images/diagrams/f12-boolean-subnet-xor.svg "Diagrama SOC Academy — AND bit a bit em redes IPv4 e propriedade reversível do XOR")

- **`AND` em Redes (`RD3.1`):** roteadores descobrem a rede de qualquer endereço IPv4 aplicando `IP AND Máscara` bit a bit.
- **`XOR` em Segurança (`IR6.7` / `T1027`):** como `(Dado XOR Chave) XOR Chave = Dado`, o `XOR` aparece tanto no núcleo de cifras criptográficas modernas quanto em rotinas simples de ofuscação usadas por malware para esconder strings e URLs de comando e controle (C2).

## Prática segura: inspeção de bytes e decodificação sem execução

Todos os comandos abaixo são **somente leitura / conversão segura** e nunca executam o conteúdo analisado:

### Linux (Bash)

```bash
# 1. Identifica o tipo real de um arquivo pelos Magic Bytes (ignorando a extensão).
file /bin/ls

# 2. Exibe os primeiros 32 bytes em hexadecimal e ASCII lado a lado (7f 45 4c 46 = ELF).
hexdump -C -n 32 /bin/ls

# 3. Decodifica string Base64 UTF-8 exibindo apenas texto no terminal.
printf '%s' 'U09DIEFjYWRlbXk=' | base64 -d; echo
```

### Windows (PowerShell)

```powershell
# 1. Exibe os primeiros 32 bytes de um executável Windows em hex (4D 5A = MZ / formato PE).
Format-Hex -Path "C:\Windows\System32\notepad.exe" -Count 32

# 2. Decodifica Base64 UTF-8 com segurança (resultado: "SOC Academy").
[System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String("U09DIEFjYWRlbXk="))

# 3. Decodifica argumento Base64 de PowerShell -EncodedCommand em UTF-16LE (resultado: "whoami").
[System.Text.Encoding]::Unicode.GetString([System.Convert]::FromBase64String("dwBoAG8AYQBtAGkA"))
```
$f12l7$),
      jsonb_build_array(
        'AND bit a bit calcula o endereço de rede IPv4 a partir do IP e da máscara de sub-rede.',
        'XOR é reversível com a mesma chave, sendo base de cifras criptográficas e de técnicas comuns de ofuscação de malware (T1027).',
        'file, hexdump, base64 -d e Format-Hex permitem inspecionar assinaturas reais e decodificar payloads sem risco de execução.'
      ),
      8, 7, 'published', now()
    ) on conflict do nothing;

    update public.topic_contents
    set
      summary = 'Curso estruturado em 7 lições progressivas: bits/bytes e unidades (SI/IEC, Mbps/MB/s), bases decimal/binária/octal/hexadecimal, conversões práticas, complemento de dois e Endianness, ASCII/Unicode/UTF-8 (RFC 3629), Base64 (RFC 4648), Magic Bytes e lógica booleana (AND/XOR).',
      estimated_read_minutes = 60,
      body_markdown = trim($f12_clean$
## Visão Geral do Curso F1.2

Este tópico está organizado em **7 lições sequenciais** para domínio prático de sistemas numéricos, unidades de medida, representação de números, texto (`RFC 3629`), Base64 (`RFC 4648`), Magic Bytes e álgebra booleana aplicada a redes e triagem SOC.

![Anatomia do Byte e unidades SI vs IEC](/images/diagrams/f12-bits-bytes-units.svg "Diagrama SOC Academy — Anatomia do Byte e conversões de unidades")
$f12_clean$)
    where user_id = v_user_id and topic_id = v_f12 and archived_at is null;
  end if;
end;
$$;
