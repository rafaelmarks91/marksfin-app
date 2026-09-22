import type { ReactNode } from "react";

type Tone = "neutral" | "positive" | "negative" | "warning" | "brand";

interface BadgeProps {
  children: ReactNode;
  tone?: Tone;
}

export function Badge({ children, tone = "neutral" }: BadgeProps) {
  return <span className={`badge badge--${tone}`}>{children}</span>;
}
