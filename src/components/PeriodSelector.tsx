import { formatMonthLabel, shiftMonth } from "../lib/format";

interface PeriodSelectorProps {
  month: string;
  onChange: (month: string) => void;
}

export function PeriodSelector({ month, onChange }: PeriodSelectorProps) {
  return (
    <div className="period-selector" role="group" aria-label="Selecionar período">
      <button
        type="button"
        className="period-selector__nav"
        onClick={() => onChange(shiftMonth(month, -1))}
        aria-label="Mês anterior"
      >
        ‹
      </button>
      <span className="period-selector__label">{formatMonthLabel(month)}</span>
      <button
        type="button"
        className="period-selector__nav"
        onClick={() => onChange(shiftMonth(month, 1))}
        aria-label="Próximo mês"
      >
        ›
      </button>
    </div>
  );
}
