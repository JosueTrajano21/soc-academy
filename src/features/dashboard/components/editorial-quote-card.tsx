import { Shield } from "lucide-react";
import { Card } from "@/components/ui/card";

export function EditorialQuoteCard() {
  return (
    <Card className="relative overflow-hidden p-5">
      <Shield
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-3 -right-2 h-16 w-16 text-[var(--border-strong)] opacity-35"
      />
      <blockquote className="relative z-10 space-y-2">
        <p className="text-sm italic leading-relaxed text-[var(--text-primary)]">
          &ldquo;O conhecimento é a melhor defesa.&rdquo;
        </p>
        <footer className="text-xs text-[var(--text-muted)]">— SOC Academy</footer>
      </blockquote>
    </Card>
  );
}
