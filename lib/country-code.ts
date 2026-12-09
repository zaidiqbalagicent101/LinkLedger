import {
  alpha3ToAlpha2,
  getAlpha2Code,
  isValid,
  registerLocale,
} from "i18n-iso-countries";
import enLocale from "i18n-iso-countries/langs/en.json";

registerLocale(enLocale);

export function publisherCountryCode(country: string) {
  const normalized = country.trim();
  const alpha2 = normalized.length === 2 && isValid(normalized)
    ? normalized.toUpperCase()
    : alpha3ToAlpha2(normalized.toUpperCase()) ?? getAlpha2Code(normalized, "en")?.toUpperCase();
  if (!alpha2) throw new Error("Set your publisher profile country to a recognized country name.");
  return alpha2;
}