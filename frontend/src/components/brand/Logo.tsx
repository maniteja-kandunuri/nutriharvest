import React from "react";
import { cn } from "@/lib/utils";

export function BrandLogo({
  light = false,
  className,
}: {
  light?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle
          cx="16"
          cy="16"
          r="14.5"
          stroke={light ? "#DFCEA9" : "#173F32"}
          strokeWidth="1.2"
          strokeOpacity={light ? "0.7" : "0.25"}
        />
        <path
          d="M9.5 22.5C9.5 14.5 15.2 9.2 22.5 9.5C22.2 16.8 17 22.5 9.5 22.5Z"
          fill={light ? "#DFCEA9" : "#173F32"}
          fillOpacity={light ? "0.95" : "0.92"}
        />
        <path
          d="M11 21L18.5 13.5"
          stroke={light ? "#173F32" : "#F7F3E9"}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-serif text-[1.45rem] font-semibold tracking-[0.02em]",
            light ? "text-cream" : "text-forest"
          )}
        >
          Nutri<span className={light ? "text-gold-soft" : "text-gold-dark"}>Harvest</span>
        </span>
        <span
          className={cn(
            "text-[9px] uppercase tracking-[0.22em] mt-0.5 font-medium",
            light ? "text-cream/65" : "text-muted"
          )}
        >
          Natural Foods
        </span>
      </span>
    </span>
  );
}
