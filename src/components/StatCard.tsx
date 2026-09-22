import { Card } from "./Card";

interface StatCardProps {
  label: string;
  value: string;
  tone?: "neutral" | "positive" | "negative";
  hint?: string;
}

export function StatCard({ label, value, tone = "neutral", hint }: StatCardProps) {
  return (
    <Card className="stat-card">
      <span className="stat-card__label">{label}</span>
      <strong className={`stat-card__value stat-card__value--${tone} money`}>{value}</strong>
      {hint && <span className="stat-card__hint">{hint}</span>}
    </Card>
  );
}
