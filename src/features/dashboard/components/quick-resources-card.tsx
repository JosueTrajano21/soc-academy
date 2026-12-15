import Link from "next/link";
import { FileText, Link2, Users, Wrench } from "lucide-react";
import {
  QUICK_RESOURCES,
  type QuickResourceItem,
} from "@/components/layout/navigation-config";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const RESOURCE_ICONS: Record<QuickResourceItem["id"], typeof FileText> = {
  documentacao: FileText,
  "links-uteis": Link2,
  ferramentas: Wrench,
  comunidade: Users,
};

export function QuickResourcesCard() {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">Recursos Rápidos</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {QUICK_RESOURCES.map((item) => {
          const Icon = RESOURCE_ICONS[item.id];
          return (
            <Link
              key={item.id}
              href={item.href}
              className="flex items-center gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)]"
            >
              <Icon
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-[var(--text-secondary)]"
              />
              <span className="truncate text-xs font-medium">{item.label}</span>
            </Link>
          );
        })}
      </CardContent>
    </Card>
  );
}
