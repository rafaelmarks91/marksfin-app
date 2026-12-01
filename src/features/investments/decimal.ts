/** "1.234,5678" ou "1234.5678" → "1234.5678", sem arredondar. Null se inválido. */
export function parseDecimalInput(text: string, maxDecimals: number): string | null {
  let normalized = text.replace(/R\$|\s/g, "");
  if (normalized.includes(",")) normalized = normalized.replace(/\./g, "").replace(",", ".");
  const pattern = new RegExp(`^\\d+(\\.\\d{1,${maxDecimals}})?$`);
  if (!pattern.test(normalized)) return null;
  return normalized.replace(/^0+(?=\d)/, "");
}
