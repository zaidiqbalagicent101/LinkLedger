export function getCurrencyMinorUnitExponent(currency: string): number {
  const normalizedCurrency = currency.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(normalizedCurrency)) {
    throw new Error("Invalid currency.");
  }

  if (["JPY", "KRW"].includes(normalizedCurrency)) return 0;
  if (["BHD", "IQD", "JOD", "KWD", "LYD", "OMR", "TND"].includes(normalizedCurrency)) return 3;
  return 2;
}