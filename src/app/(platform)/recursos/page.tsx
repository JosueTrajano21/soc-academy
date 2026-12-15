import type { Metadata } from "next";
import { ExternalLink, FileText, Link2, Users, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Recursos",
};

export const dynamic = "force-dynamic";

const RESOURCE_SECTIONS = [
  {
    id: "documentacao",
    title: "Documentação",
    description:
      "Normas, frameworks e documentações técnicas oficiais que embasam os roadmaps da SOC Academy.",
    icon: FileText,
    items: [
      {
        name: "MITRE ATT&CK Enterprise",
        detail: "Matriz oficial de táticas, técnicas e procedimentos (TTPs).",
        url: "https://attack.mitre.org/",
      },
      {
        name: "NIST SP 800-61 Rev. 3",
        detail: "Guia oficial de resposta a incidentes alinhado ao NIST CSF 2.0.",
        url: "https://csrc.nist.gov/pubs/sp/800/61/r3/final",
      },
      {
        name: "CISA Incident Response Playbooks",
        detail:
          "Playbooks operacionais padronizados de detecção, contenção e recuperação.",
        url: "https://www.cisa.gov/resources-tools/resources/federal-government-cybersecurity-incident-and-vulnerability-response-playbooks",
      },
      {
        name: "OWASP Top 10",
        detail: "Referência para detecção defensiva de ataques web em logs e WAF.",
        url: "https://owasp.org/www-project-top-ten/",
      },
    ],
  },
  {
    id: "links-uteis",
    title: "Links Úteis",
    description:
      "Portais oficiais de referência e trilhas gratuitas utilizadas como apoio na formação SOC N1.",
    icon: Link2,
    items: [
      {
        name: "NIST NICE Framework",
        detail:
          "Taxonomia de competências para Cyber Defense Analyst e Incident Responder.",
        url: "https://www.nist.gov/itl/applied-cybersecurity/nice/nice-framework-resource-center",
      },
      {
        name: "Microsoft Learn — SC-200",
        detail: "Trilha oficial gratuita em KQL, Microsoft Sentinel e Defender XDR.",
        url: "https://learn.microsoft.com/credentials/certifications/security-operations-analyst/",
      },
      {
        name: "Cisco NetAcad — Junior Cybersecurity Analyst",
        detail:
          "Trilha gratuita estruturada de redes, endpoints e defesa de perímetro.",
        url: "https://www.netacad.com/careers/junior-cybersecurity-analyst",
      },
    ],
  },
  {
    id: "ferramentas",
    title: "Ferramentas",
    description:
      "Tecnologias e documentações oficiais das ferramentas centrais da rotina de um SOC.",
    icon: Wrench,
    items: [
      {
        name: "Wazuh Documentation",
        detail: "SIEM/XDR open source: agentes, decoders, regras XML, FIM e MITRE.",
        url: "https://documentation.wazuh.com/",
      },
      {
        name: "Splunk Documentation",
        detail: "Consultas SPL, correlação de eventos, alertas e dashboards SOC.",
        url: "https://docs.splunk.com/",
      },
      {
        name: "Microsoft Sysinternals Sysmon",
        detail: "Telemetria avançada de processos, rede e acesso à memória no Windows.",
        url: "https://learn.microsoft.com/en-us/sysinternals/downloads/sysmon",
      },
      {
        name: "SigmaHQ",
        detail: "Formato aberto YAML para regras de detecção portáveis entre SIEMs.",
        url: "https://sigmahq.io/",
      },
      {
        name: "Wireshark",
        detail: "Análise de pacotes e inspeção de capturas PCAP.",
        url: "https://www.wireshark.org/",
      },
    ],
  },
  {
    id: "comunidade",
    title: "Comunidade e Plataformas Práticas",
    description:
      "Ambientes reconhecidos para prática externa em VMs e investigações de artefatos.",
    icon: Users,
    items: [
      {
        name: "LetsDefend",
        detail: "Simulador de fila de SOC, SIEM, EDR e playbooks de triagem.",
        url: "https://letsdefend.io/",
      },
      {
        name: "TryHackMe",
        detail: "Trilhas guiadas Pre Security, SOC Level 1 e SOC Level 2.",
        url: "https://tryhackme.com/paths",
      },
      {
        name: "Blue Team Labs Online (BTLO)",
        detail: "Investigações defensivas baseadas em artefatos reais e BTL1.",
        url: "https://blueteamlabs.online/",
      },
      {
        name: "CyberDefenders",
        detail: "Laboratórios técnicos de Blue Team, DFIR e Threat Hunting.",
        url: "https://cyberdefenders.org/",
      },
    ],
  },
] as const;

export default function ResourcesPage() {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
              Recursos Rápidos
            </h1>
            <Badge variant="accent">Referências Oficiais</Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Diretório estático de fontes oficiais verificadas na pesquisa pedagógica. O
            cadastro dinâmico e vínculo com tópicos entra na Biblioteca (Fase 6).
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {RESOURCE_SECTIONS.map((section) => {
          const Icon = section.icon;
          return (
            <Card key={section.id} id={section.id} className="scroll-mt-20">
              <CardHeader>
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Icon
                      aria-hidden="true"
                      className="h-4 w-4 text-[var(--accent-cyan)]"
                    />
                    <span>{section.title}</span>
                  </CardTitle>
                  <CardDescription className="mt-1">
                    {section.description}
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {section.items.map((item) => (
                  <a
                    key={item.url}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3 transition-colors hover:border-[var(--border-accent)] hover:bg-[var(--bg-surface-hover)]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[var(--text-primary)]">
                        {item.name}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        {item.detail}
                      </p>
                    </div>
                    <ExternalLink
                      aria-hidden="true"
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]"
                    />
                  </a>
                ))}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
