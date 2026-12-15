import { cn } from "@/lib/utils";

interface SocLogoProps {
  compact?: boolean;
  className?: string;
}

export function SocLogo({ compact = false, className }: SocLogoProps) {
  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M18 2.5L5.5 7.5V17.2C5.5 25.1 10.9 31.3 18 33.5C25.1 31.3 30.5 25.1 30.5 17.2V7.5L18 2.5Z"
          fill="#0E2240"
          stroke="#38BDF8"
          strokeWidth="2"
        />
        <path
          d="M18 5.2L8.2 9.1V17.1C8.2 23.4 12.4 28.4 18 30.4V5.2Z"
          fill="#1D4ED8"
          fillOpacity="0.6"
        />
        <path
          d="M13 18.2L16.5 21.6L23.5 14.4"
          stroke="#38BDF8"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {!compact ? (
        <div className="flex flex-col leading-none">
          <span className="text-lg font-bold tracking-wide text-[var(--text-primary)]">
            SOC
          </span>
          <span className="mt-0.5 text-[10px] font-medium tracking-[0.22em] text-[var(--text-secondary)]">
            ACADEMY
          </span>
        </div>
      ) : null}
    </div>
  );
}
