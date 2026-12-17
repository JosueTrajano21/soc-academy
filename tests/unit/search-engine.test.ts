import { describe, expect, it } from "vitest";
import {
  executeGlobalSearch,
  extractContextualSnippet,
  normalizeSearchText,
  parseSearchCategory,
  sanitizeSearchQuery,
} from "@/features/search/domain/search-engine";
import type { GlobalSearchCorpus } from "@/features/search/domain/types";

function createTestCorpus(): GlobalSearchCorpus {
  return {
    tracks: [
      {
        id: "r1",
        slug: "formacao-soc-n1-blue-team-junior",
        title: "Formação em Computação, Infraestrutura e Analista de SOC N1",
        description: "Jornada progressiva em 7 etapas e 43 tópicos.",
        status: "active",
        isPrimary: true,
        modulesCount: 7,
        topicsCount: 43,
      },
      {
        id: "r2",
        slug: "transicao-soc-n2-blue-team-intermediario",
        title: "Transição para SOC N2 e Blue Team Intermediário",
        description: "Threat Hunting, DFIR e Detection Engineering.",
        status: "planned",
        isPrimary: false,
        modulesCount: 0,
        topicsCount: 0,
      },
    ],
    stages: [
      {
        id: "m1",
        roadmapSlug: "formacao-soc-n1-blue-team-junior",
        code: "E01",
        title: "Fundamentos de Computação e Arquitetura de Sistemas",
        description: "Hardware, representação binária, software e virtualização.",
        practicalFocus: "Inspecionar boot, Base64 e VMs isoladas.",
        topicsCount: 4,
        publishedTopicsCount: 4,
      },
    ],
    topics: [
      {
        id: "t-f11",
        roadmapSlug: "formacao-soc-n1-blue-team-junior",
        moduleCode: "E01",
        moduleTitle: "Fundamentos de Computação e Arquitetura de Sistemas",
        code: "F1.1",
        slug: "e01-hardware-arquitetura-computadores-inicializacao",
        title: "Hardware, Arquitetura de Computadores e Fluxo de Inicialização",
        description: "CPU, RAM, cache L1/L2/L3, UEFI e Secure Boot.",
        objective: "Compreender hardware e cadeia de inicialização.",
        status: "in_progress",
        isPublished: true,
        estimatedMinutes: 75,
      },
      {
        id: "t-f12",
        roadmapSlug: "formacao-soc-n1-blue-team-junior",
        moduleCode: "E01",
        moduleTitle: "Fundamentos de Computação e Arquitetura de Sistemas",
        code: "F1.2",
        slug: "e01-sistemas-numericos-binario-representacao-dados",
        title: "Sistemas Numéricos, Binário e Representação de Dados",
        description: "Bits, bytes, UTF-8, Base64 e operações XOR/AND.",
        objective: "Converter bases numéricas e decodificar Base64.",
        status: "locked",
        isPublished: true,
        estimatedMinutes: 60,
      },
      {
        id: "t-r34",
        roadmapSlug: "formacao-soc-n1-blue-team-junior",
        moduleCode: "E03",
        moduleTitle: "Redes de Computadores e Infraestrutura",
        code: "RD3.4",
        slug: "m02-analise-trafego-pcap-wireshark",
        title: "Análise de Tráfego e Capturas PCAP com Wireshark",
        description: "Inspeção de pacotes em PCAP.",
        objective: "Reconstruir fluxos suspeitos no Wireshark.",
        status: "locked",
        isPublished: false,
        estimatedMinutes: 90,
      },
    ],
    contents: [
      {
        id: "c-f11",
        topicId: "t-f11",
        topicCode: "F1.1",
        topicSlug: "e01-hardware-arquitetura-computadores-inicializacao",
        topicTitle: "Hardware, Arquitetura de Computadores e Fluxo de Inicialização",
        moduleCode: "E01",
        moduleTitle: "Fundamentos de Computação e Arquitetura de Sistemas",
        roadmapSlug: "formacao-soc-n1-blue-team-junior",
        version: 1,
        summary: "Fundamentos de hardware, ciclo busca-decodifica-executa e UEFI.",
        bodyMarkdown:
          "## Segurança de Firmware\n\nO UEFI Secure Boot utiliza bancos criptográficos PK, KEK, db e dbx para bloquear bootkits.",
        learningObjectives: ["Explicar a sequência UEFI, POST e bootloader."],
        keyTakeaways: ["UEFI com GPT substitui BIOS legado."],
        estimatedReadMinutes: 30,
      },
      {
        id: "c-f12",
        topicId: "t-f12",
        topicCode: "F1.2",
        topicSlug: "e01-sistemas-numericos-binario-representacao-dados",
        topicTitle: "Sistemas Numéricos, Binário e Representação de Dados",
        moduleCode: "E01",
        moduleTitle: "Fundamentos de Computação e Arquitetura de Sistemas",
        roadmapSlug: "formacao-soc-n1-blue-team-junior",
        version: 1,
        summary: "Representação digital em binário, hexadecimal, UTF-8 e Base64.",
        bodyMarkdown:
          "## Magic Bytes\n\nAssinaturas como 4D 5A (MZ) revelam executáveis Windows renomeados como PDF.",
        learningObjectives: ["Converter decimal, binário, octal e hexadecimal."],
        keyTakeaways: ["Base64 é codificação reversível, nunca criptografia."],
        estimatedReadMinutes: 25,
      },
    ],
    lessons: [
      {
        id: "lesson-f11-8",
        topicId: "t-f11",
        topicCode: "F1.1",
        topicSlug: "e01-hardware-arquitetura-computadores-inicializacao",
        topicTitle: "Hardware, Arquitetura de Computadores e Fluxo de Inicialização",
        moduleCode: "E01",
        moduleTitle: "Fundamentos de Computação e Arquitetura de Sistemas",
        roadmapSlug: "formacao-soc-n1-blue-team-junior",
        slug: "remanescencia-e-higienizacao-de-dados",
        title: "Remanescência de dados e higienização segura (NIST SP 800-88 Rev. 2)",
        summary: "Clear, Purge e Destroy segundo a NIST SP 800-88 Rev. 2 (2025).",
        objective: "Selecionar métodos de higienização de mídia.",
        bodyMarkdown:
          "## NIST SP 800-88 Rev. 2\n\nO desgaste de SSDs via wear leveling impede que sobrescritas simples removam blocos ocultos.",
        keyTakeaways: ["Use Purge ou Destroy conforme a sensibilidade da mídia."],
        estimatedMinutes: 9,
        sortOrder: 8,
      },
    ],
    resources: [
      {
        id: "res-1",
        title: "NIST SP 800-193 — Platform Firmware Resiliency Guidelines",
        description: "Diretrizes oficiais do NIST para resiliência de firmware.",
        url: "https://csrc.nist.gov/pubs/sp/800/193/final",
        institution: "NIST",
        sourceLabel: "Padrão Oficial",
        category: "frameworks",
        materialType: "guide",
        isOfficial: true,
        linkedTopicCodes: ["F1.1"],
      },
      {
        id: "res-unsafe",
        title: "Link malicioso de teste",
        description: "Deve ser descartado pelo sanitizador de URL.",
        url: "javascript:alert(1)",
        institution: "Inseguro",
        sourceLabel: "Teste",
        category: "reference_articles",
        materialType: "article",
        isOfficial: false,
        linkedTopicCodes: [],
      },
    ],
    assessments: [
      {
        id: "asmt-f11",
        slug: "prova-f11-hardware-arquitetura-inicializacao",
        title: "Avaliação Teórica: Hardware, Arquitetura e Fluxo de Inicialização",
        description:
          "Prova objetiva cobrindo Von Neumann, cache, UEFI e NIST SP 800-88.",
        topicCode: "F1.1",
        moduleCode: "E01",
        roadmapSlug: "formacao-soc-n1-blue-team-junior",
        passingScorePercent: 70,
      },
    ],
    activities: [
      {
        id: "act-f11",
        slug: "lab-f11-auditoria-hardware-uefi-higienizacao",
        title: "Laboratório Prático: Auditoria de Hardware, Secure Boot e Higienização",
        description:
          "Coleta somente leitura de BIOS/UEFI, TPM 2.0 e plano de descarte.",
        topicCode: "F1.1",
        moduleCode: "E01",
        roadmapSlug: "formacao-soc-n1-blue-team-junior",
      },
    ],
    navigation: [
      {
        id: "configuracoes",
        label: "Configurações",
        description: "Perfil do usuário, preferências e segurança da conta",
        href: "/configuracoes",
        availability: "active",
      },
    ],
  };
}

describe("search-engine (Busca Global SOC Academy)", () => {
  it("normaliza acentos, espaços e parâmetros de categoria com segurança", () => {
    expect(normalizeSearchText("  Sistemas   Numéricos e Binário  ")).toBe(
      "sistemas numericos e binario",
    );
    expect(sanitizeSearchQuery("   UEFI   Secure   Boot  ")).toBe("UEFI Secure Boot");
    expect(parseSearchCategory("content")).toBe("content");
    expect(parseSearchCategory("invalid_value")).toBe("all");
  });

  it("retorna acesso rápido real quando a busca está vazia", () => {
    const res = executeGlobalSearch(createTestCorpus(), "");
    expect(res.total).toBeGreaterThan(0);
    expect(res.counts.content).toBe(2);
    expect(res.counts.topic).toBe(3);
    // Recurso com protocolo javascript: nunca entra nos resultados
    expect(res.results.some((item) => item.id === "resource-res-unsafe")).toBe(false);
  });

  it("busca sem sensibilidade a acentos em tópicos e conteúdos publicados com trecho contextual", () => {
    const res = executeGlobalSearch(createTestCorpus(), "binario");
    expect(res.counts.topic).toBe(1);
    expect(res.counts.content).toBe(1);
    const topicResult = res.results.find((item) => item.kind === "topic");
    expect(topicResult?.code).toBe("F1.2");
    expect(topicResult?.href).toContain(
      "/estudos/e01-sistemas-numericos-binario-representacao-dados",
    );

    // Termo presente apenas no corpo Markdown do conteúdo publicado
    const deepRes = executeGlobalSearch(createTestCorpus(), "bootkits");
    expect(deepRes.counts.content).toBe(1);
    expect(deepRes.results[0]?.kind).toBe("content");
    expect(deepRes.results[0]?.snippet).toContain("bootkits");
  });

  it("direciona tópico em preparação para o Roadmap e tópico publicado para /estudos", () => {
    const res = executeGlobalSearch(createTestCorpus(), "Wireshark");
    const topicResult = res.results.find((item) => item.kind === "topic");
    expect(topicResult?.code).toBe("RD3.4");
    expect(topicResult?.href).toBe(
      "/roadmap?slug=formacao-soc-n1-blue-team-junior&topic=m02-analise-trafego-pcap-wireshark",
    );
  });

  it("filtra por categoria preservando os contadores globais e respeitando URLs externas", () => {
    const res = executeGlobalSearch(createTestCorpus(), "firmware", "resource");
    expect(res.counts.resource).toBe(1);
    expect(res.counts.content).toBe(1);
    expect(res.results).toHaveLength(1);
    expect(res.results[0]?.kind).toBe("resource");
    expect(res.results[0]?.external).toBe(true);
    expect(res.results[0]?.href).toBe("https://csrc.nist.gov/pubs/sp/800/193/final");
  });

  it("extrai trecho contextual preservando acentuação em português", () => {
    const snippet = extractContextualSnippet(
      "## Seção\n\nO **UEFI Secure Boot** valida assinaturas criptográficas antes do sistema operacional iniciar.",
      "criptograficas",
      90,
    );
    expect(snippet).toBeDefined();
    expect(snippet).toContain("criptográficas");
  });

  it("indexa lições modulares publicadas com link direto para /estudos/[slug]/[lessonSlug]", () => {
    const res = executeGlobalSearch(createTestCorpus(), "remanescencia");
    const lessonMatch = res.results.find((item) => item.kind === "lesson");
    expect(lessonMatch).toBeDefined();
    expect(lessonMatch?.category).toBe("content");
    expect(lessonMatch?.href).toBe(
      "/estudos/e01-hardware-arquitetura-computadores-inicializacao/remanescencia-e-higienizacao-de-dados?roadmap=formacao-soc-n1-blue-team-junior",
    );
    expect(lessonMatch?.badge).toContain("Lição 8");
  });

  it("indexa avaliações teóricas e laboratórios práticos publicados na Busca Global", () => {
    const asmtRes = executeGlobalSearch(createTestCorpus(), "Von Neumann");
    const asmtMatch = asmtRes.results.find((item) => item.kind === "assessment");
    expect(asmtMatch).toBeDefined();
    expect(asmtMatch?.href).toBe(
      "/avaliacoes/provas/prova-f11-hardware-arquitetura-inicializacao?roadmap=formacao-soc-n1-blue-team-junior",
    );

    const labRes = executeGlobalSearch(createTestCorpus(), "TPM 2.0");
    const labMatch = labRes.results.find((item) => item.kind === "activity");
    expect(labMatch).toBeDefined();
    expect(labMatch?.href).toBe(
      "/avaliacoes/laboratorios/lab-f11-auditoria-hardware-uefi-higienizacao?roadmap=formacao-soc-n1-blue-team-junior",
    );
  });
});
