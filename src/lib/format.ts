const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
});

const monthFormatter = new Intl.DateTimeFormat("pt-BR", {
  month: "long",
  year: "numeric",
});

export function formatMoney(value: string | number): string {
  const amount = typeof value === "string" ? Number(value) : value;
  return currencyFormatter.format(amount);
}

export function formatSignedMoney(value: string | number): string {
  const amount = typeof value === "string" ? Number(value) : value;
  const formatted = currencyFormatter.format(Math.abs(amount));
  return amount < 0 ? `-${formatted}` : formatted;
}

export function formatShortDate(isoDate: string): string {
  return dateFormatter.format(new Date(`${isoDate}T00:00:00`));
}

export function formatMonthLabel(isoMonth: string): string {
  const label = monthFormatter.format(new Date(`${isoMonth}-01T00:00:00`));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

const MONTH_ABBREVIATIONS = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

export function formatMonthShortLabel(isoMonth: string): string {
  const [year, month] = isoMonth.split("-").map(Number);
  return `${MONTH_ABBREVIATIONS[month - 1]}/${String(year).slice(2)}`;
}

export function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function shiftMonth(isoMonth: string, delta: number): string {
  const [year, month] = isoMonth.split("-").map(Number);
  const date = new Date(year, month - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

const quantityFormatter = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 8 });

const percentFormatter = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Quantidade de ativo: sem casas fixas, até 8 (Tesouro e fundos usam frações). */
export function formatQuantity(value: string | number): string {
  const amount = typeof value === "string" ? Number(value) : value;
  return quantityFormatter.format(amount);
}

/** Percentual já calculado pela API ("2.53" → "2,53%"). */
export function formatPercent(value: string | number): string {
  const amount = typeof value === "string" ? Number(value) : value;
  return `${percentFormatter.format(amount)}%`;
}

/** Percentual com sinal, para resultado ("2.53" → "+2,53%", "-1.2" → "-1,20%"). */
export function formatSignedPercent(value: string | number): string {
  const amount = typeof value === "string" ? Number(value) : value;
  const formatted = formatPercent(Math.abs(amount));
  if (amount > 0) return `+${formatted}`;
  if (amount < 0) return `-${formatted}`;
  return formatted;
}
