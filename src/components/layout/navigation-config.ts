export type NavIconKey =
  | "home"
  | "roadmap"
  | "library"
  | "courses"
  | "tracks"
  | "assessments"
  | "journal"
  | "resources"
  | "settings";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: NavIconKey;
  description: string;
  availability: "active" | "upcoming";
  targetPhase?: string;
}

export const SIDEBAR_NAV_ITEMS: readonly NavItem[] = [
  {
    id: "inicio",
    label: "Início",
    href: "/",
    icon: "home",
    description: "Visão geral da jornada, indicadores e acessos rápidos",
    availability: "active",
  },
  {
    id: "roadmap",
    label: "Roadmap",
    href: "/roadmap",
    icon: "roadmap",
    description: "Mapa estruturado de módulos, tópicos e pré-requisitos",
    availability: "upcoming",
    targetPhase: "Fase 5",
  },
  {
    id: "biblioteca",
    label: "Biblioteca",
    href: "/biblioteca",
    icon: "library",
    description: "Materiais técnicos, referências oficiais e links vinculados",
    availability: "upcoming",
    targetPhase: "Fase 6",
  },
  {
    id: "cursos",
    label: "Cursos",
    href: "/cursos",
    icon: "courses",
    description: "Páginas de estudo estruturadas por tópico e módulo",
    availability: "upcoming",
    targetPhase: "Fase 6",
  },
  {
    id: "trilhas",
    label: "Trilhas",
    href: "/trilhas",
    icon: "tracks",
    description: "Organização de trilhas de formação SOC N1, Blue Team e N2",
    availability: "upcoming",
    targetPhase: "Fase 5",
  },
  {
    id: "avaliacoes",
    label: "Avaliações",
    href: "/avaliacoes",
    icon: "assessments",
    description: "Verificação objetiva de aprendizagem e histórico de tentativas",
    availability: "upcoming",
    targetPhase: "Fase 7",
  },
  {
    id: "diario",
    label: "Diário de Estudos",
    href: "/diario",
    icon: "journal",
    description: "Registro de sessões, horas estudadas, dificuldades e próximos passos",
    availability: "upcoming",
    targetPhase: "Fase 8",
  },
  {
    id: "recursos",
    label: "Recursos",
    href: "/recursos",
    icon: "resources",
    description: "Documentação oficial, links úteis, ferramentas SOC e comunidade",
    availability: "active",
  },
  {
    id: "configuracoes",
    label: "Configurações",
    href: "/configuracoes",
    icon: "settings",
    description: "Perfil do usuário, preferências e segurança da conta",
    availability: "active",
  },
] as const;

export interface QuickResourceItem {
  id: "documentacao" | "links-uteis" | "ferramentas" | "comunidade";
  label: string;
  href: string;
  summary: string;
}

export const QUICK_RESOURCES: readonly QuickResourceItem[] = [
  {
    id: "documentacao",
    label: "Documentação",
    href: "/recursos#documentacao",
    summary: "Normas NIST, MITRE ATT&CK, OWASP e documentação oficial de SIEM/SO.",
  },
  {
    id: "links-uteis",
    label: "Links Úteis",
    href: "/recursos#links-uteis",
    summary: "Portais oficiais de referência técnica e consulta rápida para SOC.",
  },
  {
    id: "ferramentas",
    label: "Ferramentas",
    href: "/recursos#ferramentas",
    summary: "Wazuh, Splunk, Wireshark, Sysmon, SigmaHQ e utilitários de triagem.",
  },
  {
    id: "comunidade",
    label: "Comunidade",
    href: "/recursos#comunidade",
    summary: "Plataformas de laboratórios defensivos e ecossistema Blue Team.",
  },
] as const;

export interface EditorialTip {
  id: string;
  category: string;
  text: string;
}

export const EDITORIAL_SECURITY_TIPS: readonly EditorialTip[] = [
  {
    id: "tip-sources",
    category: "Triagem e Fontes",
    text: "Sempre valide suas fontes e indicadores em mais de uma referência confiável. Em cibersegurança, evidência verificável separa um falso positivo de um incidente real.",
  },
  {
    id: "tip-timestamps",
    category: "Correlação de Logs",
    text: "Padronize toda linha do tempo de investigação em UTC antes de correlacionar eventos de endpoint, firewall, proxy e identidade.",
  },
  {
    id: "tip-parent-child",
    category: "Monitoramento Windows",
    text: "Ao analisar o Sysmon Event ID 1 ou Windows Event ID 4688, avalie sempre a relação processo pai-filho e a linha de comando completa, não apenas o nome do binário.",
  },
  {
    id: "tip-phishing",
    category: "Análise de E-mail",
    text: "Em suspeitas de phishing, inspecione o cabeçalho completo (Received, Return-Path, SPF, DKIM e DMARC) antes de confiar no campo visual From.",
  },
] as const;
